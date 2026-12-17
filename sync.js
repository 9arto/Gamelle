// Synchro du foyer en direct (Firebase Realtime Database, par simple HTTP), chiffrement, messages de contrôle, sauvegarde/restauration.
// Script classique chargé avant app.js (portée globale partagée).
// ==========================================
// MOTEUR DE SYNCHRONISATION FOYER EN DIRECT
// ==========================================

// Adresse de la base Firebase (publique par nature : ce n'est pas un secret, les règles d'accès sont dans docs/firebase-regles.json).
// window.GAMELLE_SYNC_URL sert uniquement aux tests.
const SYNC_URL = window.GAMELLE_SYNC_URL || 'https://gamelle-2ae7c-default-rtdb.europe-west1.firebasedatabase.app';

// Un foyer = /foyers/<empreinte du code> avec deux cases chiffrées : « etat » (dernier état complet) et « ctrl » (dernier message de contrôle).
// Le code lui-même n'est jamais envoyé : il sert à déchiffrer.
async function syncNode(code) { return `${SYNC_URL}/foyers/${await GL.householdId(code)}`; }

// Étape de connexion mémorisée : '1' = en service ; 'join' = vient de rejoindre, doit LIRE avant d'écrire ;
// '' = foyer d'avant la v89 (ntfy) : on demande quelle liste garder avant tout échange.
function syncPhase() { return safeGetItem('gamelle_sync_fb') || ''; }

async function attemptJoinHousehold(raw) {
  const code = cleanStr(raw, 60).toUpperCase();
  if (isWeakHouseholdCode(code)) {
    // Le code sert de mot de passe : un code faible est refusé (pas d'option « utiliser quand même »)
    showToast('Code trop faible : utilisez « Générer un code sécurisé » ou le code complet donné par l\'autre téléphone', { duration: 6000 });
    return;
  }
  setHouseholdCode(code);
}

// options : { silent } sans message ; { keepState } on garde ses données et on les diffuse tout de suite (changement de code)
function setHouseholdCode(code, opts = {}) {
  const clean = cleanStr(code || '', 60).toUpperCase();
  if (!clean) return;

  state.householdCode = clean;
  safeSetItem('gamelle_household_code', clean);
  state.lastSyncTimestamp = 0;
  safeSetItem('gamelle_last_sync', 0);
  state.joinReceived = false;
  safeSetItem('gamelle_sync_fb', opts.keepState ? '1' : 'join');
  state.sync.noPush = !!opts.noPush;
  state.sync.postponed = false;
  updateSyncStatusUI();
  initHouseholdSync(); // en rejoignant : lit d'abord l'état du foyer, n'envoie le sien que si le foyer est vide
  if (opts.keepState) broadcastSync(true);
  if (!opts.silent) showToast('Foyer connecté : synchronisation en direct');
}

function disconnectHousehold() {
  if (state.syncEventSource) {
    try { state.syncEventSource.close(); } catch(e) {}
    state.syncEventSource = null;
  }
  state.householdCode = '';
  safeRemoveItem('gamelle_household_code');
  safeRemoveItem('gamelle_sync_fb');
  clearTimeout(state.syncDebounceTimer);
  state.sync.pending = false;
  state.sync.fail = false;
  updateStatusBanner();
  updateSyncStatusUI();
  showSyncToast('Déconnecté du foyer');
}

function updateSyncStatusUI() {
  const syncBadge = document.getElementById('sync-status-badge');
  const setupBox = document.getElementById('sync-setup-box');
  const activeBox = document.getElementById('sync-active-box');
  const codeLabel = document.getElementById('active-household-code-label');
  const headerPill = document.getElementById('header-sync-pill');
  const live = !!state.householdCode && !state.sync.fail && !!syncPhase(); // « En direct » seulement si les échanges passent vraiment
  const sumBadge = document.getElementById('sync-summary-badge'); // v88 : état visible carte repliée
  if (sumBadge) { sumBadge.textContent = !state.householdCode ? 'Inactif' : live ? 'En direct' : 'En pause'; sumBadge.classList.toggle('is-on', live); }

  if (state.householdCode) {
    if (syncBadge && !live) {
      syncBadge.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 flex items-center gap-1.5 flex-shrink-0';
      syncBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-500"></span> En pause';
    } else if (syncBadge) {
      syncBadge.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1.5 flex-shrink-0';
      syncBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> En direct';
    }
    if (setupBox) setupBox.classList.add('hidden');
    if (activeBox) activeBox.classList.remove('hidden');
    if (codeLabel) codeLabel.textContent = state.householdCode;
    if (headerPill) {
      headerPill.classList.toggle('hidden', !live);
      headerPill.classList.toggle('flex', live);
    }
  } else {
    if (syncBadge) {
      syncBadge.className = 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 flex items-center gap-1.5 flex-shrink-0';
      syncBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-slate-400"></span> Inactif';
    }
    if (setupBox) setupBox.classList.remove('hidden');
    if (activeBox) activeBox.classList.add('hidden');
    if (headerPill) {
      headerPill.classList.add('hidden');
      headerPill.classList.remove('flex');
    }
  }
}

async function initHouseholdSync() {
  const code = state.householdCode;
  if (!code) return;
  if (state.syncEventSource) {
    try { state.syncEventSource.close(); } catch(e) {}
    state.syncEventSource = null;
  }
  pollLatestSync(); // lecture immédiate, sans attendre le flux
  if (typeof EventSource === 'undefined' || !GL.cryptoAvailable()) return;
  try {
    const node = await syncNode(code);
    if (code !== state.householdCode) return; // code changé entre-temps
    if (state.syncEventSource) state.syncEventSource.close();
    const es = state.syncEventSource = new EventSource(`${node}.json`);
    es.addEventListener('put', (event) => {
      if (code !== state.householdCode) return;
      try {
        const { path, data } = JSON.parse(event.data);
        if (path === '/') receiveRemote(data, code);
        else if (syncPhase() !== '1') pollLatestSync(); // état complet nécessaire pour décider
        else if (path === '/etat') receiveRemote({ etat: data }, code);
        else if (path === '/ctrl') receiveRemote({ ctrl: data }, code);
      } catch (err) { console.warn('Synchro illisible :', err); }
    });
  } catch (e) { console.warn('Flux de synchro indisponible :', e); }
}

// Lit l'état du foyer. Renvoie 'applied' (nouveautés reprises), 'same', 'empty', 'paused', 'off' ou 'error'
async function pollLatestSync() {
  const code = state.householdCode;
  if (!code || typeof fetch === 'undefined') return 'off';
  try {
    const res = await fetch(`${await syncNode(code)}.json`, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const remote = await res.json();
    if (code !== state.householdCode) return 'off';
    // iOS coupe parfois le flux en arrière-plan : on le rouvre
    if (state.syncEventSource && state.syncEventSource.readyState === 2) { state.syncEventSource = null; setTimeout(initHouseholdSync, 0); }
    const result = await receiveRemote(remote, code);
    if (!state.sync.pending && result !== 'paused') markSyncOk();
    return result;
  } catch (err) {
    console.warn('Erreur lecture synchro :', err);
    markSyncFailed();
    return 'error';
  }
}

async function receiveRemote(remote, code) {
  const open = (raw) => (typeof raw === 'string' ? GL.decryptPayload(code, raw) : null);
  const etat = await open(remote && remote.etat);
  const ctrl = await open(remote && remote.ctrl);
  if (code !== state.householdCode) return 'off';
  const phase = syncPhase();
  if (!phase) return askWhichList(etat, code);
  const mine = !!etat && etat.senderId === state.deviceId;
  const applied = etat ? handleIncomingSync(etat) : false;
  if (phase === 'join') {
    safeSetItem('gamelle_sync_fb', '1');
    const push = (!etat || mine) && !state.sync.noPush;
    state.sync.noPush = false;
    if (push) broadcastSync(true); // foyer vide : ce téléphone est le premier
  }
  if (ctrl) handleIncomingSync(ctrl); // après l'état, pour ne jamais renvoyer une version dépassée
  return applied ? 'applied' : etat ? 'same' : 'empty';
}

// Passage de l'ancien service au nouveau (v89) : les deux téléphones ont pu diverger, la personne choisit la liste à garder.
async function askWhichList(etat, code) {
  if (state.sync.asking || state.sync.postponed) return 'paused';
  state.sync.asking = true;
  try {
    if (etat && etat.senderId !== state.deviceId) {
      const take = await confirmDialog({
        title: 'Reprendre la liste de l\'autre téléphone ?',
        message: 'La synchronisation du foyer est réparée. Le menu et les courses de ce téléphone seront remplacés par ceux de l\'autre téléphone.',
        confirmLabel: 'Reprendre', cancelLabel: 'Non'
      });
      if (code !== state.householdCode) return 'off';
      if (take) {
        safeSetItem('gamelle_sync_fb', '1');
        state.lastSyncTimestamp = 0;
        handleIncomingSync(etat);
        pollLatestSync(); // l'autre téléphone a pu bouger pendant la question
        updateSyncStatusUI();
        return 'applied';
      }
    }
    const send = await confirmDialog({
      title: 'Envoyer la liste de ce téléphone ?',
      message: 'À faire sur le téléphone qui a la bonne liste : son menu et ses courses deviendront ceux du foyer. Sinon, choisissez « Plus tard » et commencez par l\'autre téléphone.',
      confirmLabel: 'Envoyer', cancelLabel: 'Plus tard'
    });
    if (code !== state.householdCode) return 'off';
    if (send) {
      safeSetItem('gamelle_sync_fb', '1');
      await broadcastSync(true);
      updateSyncStatusUI();
      return 'same';
    }
    state.sync.postponed = true; // redemandé au prochain lancement ou avec « Forcer la synchronisation »
    updateSyncStatusUI();
    updateStatusBanner();
    return 'paused';
  } finally { state.sync.asking = false; }
}

// Contenu échangé avec le foyer ET enregistré dans les fichiers de sauvegarde
function buildSyncPayload() {
  const customList = (state.recipes || []).filter(r => r.id.startsWith('custom-'));
  return {
    version: 3,
    timestamp: Date.now(),
    senderId: state.deviceId,
    by: state.memberName || '',   // prénom affiché sur l'autre téléphone (« Chloé a ajouté… »)
    portions: state.portions,
    mealPortions: state.mealPortions || {},
    plan: state.plan,
    lockedSlots: state.lockedSlots || [],
    staples: state.staples || [],
    checkedGroceries: state.checkedGroceries || {},
    customRecipes: customList,
    savedMenus: state.savedMenus || [],
    favorites: state.favorites || [],
    pantryNeeded: state.pantryNeeded || [],
    spices: state.spices || [],
    leftovers: state.leftovers || [],
    stockBasics: !!state.stockBasics,
    aisleOrder: state.aisleOrder || [],
    notes: state.notes || {},
    stapleHistory: state.stapleHistory || {},
    trips: state.trips || [],
    priceBook: state.priceBook || {},
    weeklyPack: state.weeklyPack || []
  };
}

// Applique des données reçues (synchro, restauration, fichier) : tout est validé, un message ne peut pas injecter de code
function applyPayload(payload) {
  if (Array.isArray(payload.plan)) state.plan = sanitizePlan(payload.plan).map(resolveAlias);
  if (payload.portions) state.portions = Math.round(cleanNum(payload.portions, 1, 12, state.portions));
  if (payload.mealPortions && typeof payload.mealPortions === 'object') state.mealPortions = sanitizeMealPortions(payload.mealPortions);
  if (Array.isArray(payload.lockedSlots)) state.lockedSlots = sanitizeSlots(payload.lockedSlots);
  if (Array.isArray(payload.staples)) state.staples = sanitizeStaples(payload.staples);
  if (payload.checkedGroceries && typeof payload.checkedGroceries === 'object') state.checkedGroceries = sanitizeChecked(payload.checkedGroceries);
  if (Array.isArray(payload.savedMenus)) state.savedMenus = sanitizeSavedMenus(payload.savedMenus);
  if (Array.isArray(payload.favorites)) state.favorites = resolveAliasList(sanitizeStringList(payload.favorites));
  if (Array.isArray(payload.pantryNeeded)) state.pantryNeeded = sanitizeStringList(payload.pantryNeeded, 400, 120);
  if (Array.isArray(payload.leftovers)) state.leftovers = sanitizeStringList(payload.leftovers, 30, 60);
  if (Array.isArray(payload.spices)) state.spices = sanitizeSpices(payload.spices);
  else if (payload.spiceLevel !== undefined) { const l = Math.round(cleanNum(payload.spiceLevel, 0, 2, 0)); state.spices = l >= 2 ? [...GL.SPICES_FULL] : l === 1 ? [...GL.SPICES_BASIC] : []; }
  if (typeof payload.stockBasics === 'boolean') state.stockBasics = payload.stockBasics;
  if (Array.isArray(payload.aisleOrder)) state.aisleOrder = sanitizeStringList(payload.aisleOrder, 10, 30);
  if (payload.stapleHistory) state.stapleHistory = sanitizeStapleHistory(payload.stapleHistory);
  if (Array.isArray(payload.trips)) state.trips = sanitizeTrips(payload.trips);
  if (payload.priceBook && typeof payload.priceBook === 'object') state.priceBook = sanitizePriceBook(payload.priceBook);
  if (typeof bumpCosts === 'function' && payload.priceBook) bumpCosts();
  if (Array.isArray(payload.weeklyPack)) { state.weeklyPack = sanitizePack(payload.weeklyPack); if (typeof updatePackButton === 'function') updatePackButton(); }
  // Avis / historique : fusion recette par recette (le plus récent gagne), rien n'est écrasé en bloc
  if (payload.notes && typeof payload.notes === 'object') {
    const incoming = sanitizeNotes(payload.notes);
    Object.keys(incoming).forEach(id => {
      const mine = state.notes[id];
      if (!mine || (incoming[id].t || 0) > (mine.t || 0)) state.notes[id] = { ...incoming[id], cooked: Math.max(incoming[id].cooked || 0, mine ? mine.cooked || 0 : 0) };
      else if (mine && (incoming[id].cooked || 0) > (mine.cooked || 0)) mine.cooked = incoming[id].cooked;
    });
  }
  // Recettes personnalisées
  if (Array.isArray(payload.customRecipes)) {
    const custom = sanitizeRecipeList(payload.customRecipes);
    state.recipes = [...DEFAULT_RECIPES, ...custom];
  }
  persistLocal();
  renderAll();
}

function markSyncOk() {
  state.sync.lastOk = Date.now();
  state.sync.pending = false;
  state.sync.fail = false;
  state.sync.tries = 0;
  safeSetItem('gamelle_sync_ok', state.sync.lastOk);
  updateSyncStatusLine();
  updateSyncStatusUI();
  updateStatusBanner();
}
// Échec : nouvel essai de plus en plus espacé (1, 2, 4… 30 min) pour ne pas harceler le service
function markSyncFailed() {
  state.sync.fail = true;
  state.sync.tries = (state.sync.tries || 0) + 1;
  state.sync.retryAt = Date.now() + Math.min(30, 2 ** (state.sync.tries - 1)) * 60000 - 5000;
  updateSyncStatusLine();
  updateSyncStatusUI();
  updateStatusBanner();
}
// Renvoie d'abord ce qui n'est pas parti, sinon se contente de lire (n'écrase jamais l'autre téléphone pour rien)
function retrySync() { return state.sync.pending ? broadcastSync(true) : pollLatestSync(); }

function handleIncomingSync(payload) {
  if (!payload || typeof payload !== 'object' || typeof payload.timestamp !== 'number' || !isFinite(payload.timestamp)) return false;

  // Ignorer nos propres messages
  if (payload.senderId && payload.senderId === state.deviceId) return false;

  // Messages de contrôle (demande de restauration, changement de code)
  if (payload.op) return handleControlMessage(payload);

  // Ignorer si ce message est plus ancien que notre dernière synchro
  if (payload.timestamp <= (state.lastSyncTimestamp || 0)) return false;

  const firstSync = !state.lastSyncTimestamp || !state.joinReceived; // premier échange après avoir rejoint : tout serait « nouveau »
  const before = { staples: new Set(state.staples.map(x => x.name.toLowerCase())), plan: new Set(state.plan) };
  state.lastSyncTimestamp = payload.timestamp;
  safeSetItem('gamelle_last_sync', payload.timestamp);
  applyPayload(payload);
  state.joinReceived = true;
  markSyncOk();
  // Ce que l'autre téléphone a ajouté (produits courants, repas) : annoncé dans l'app, sans rien installer
  const addedStaples = state.staples.filter(x => !before.staples.has(x.name.toLowerCase())).map(x => x.name);
  const addedMeals = state.plan.filter(id => !before.plan.has(id)).map(id => { const r = state.recipes.find(x => x.id === id); return r ? r.title : null; }).filter(Boolean);
  const text = firstSync || addedStaples.length + addedMeals.length > 20 ? null : GL.activityText({ name: cleanStr(payload.by || '', 30), staples: addedStaples, meals: addedMeals });
  if (text) showActivityBanner(text); else showToast('Synchronisé avec votre foyer');
  return true;
}

// ---- Messages de contrôle échangés entre les téléphones du foyer (chiffrés comme le reste)
async function sendControl(op, extra = {}) {
  const code = state.householdCode;
  if (!code || typeof fetch === 'undefined') return false;
  return putSync(code, 'ctrl', { op, timestamp: Date.now(), senderId: state.deviceId, ...extra });
}
// Écrit une case du foyer, toujours chiffrée (sans chiffrement disponible, rien ne part)
async function putSync(code, slot, obj) {
  try {
    const body = JSON.stringify(await GL.encryptPayload(code, obj));
    const res = await fetch(`${await syncNode(code)}/${slot}.json?print=silent`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body });
    return res.ok;
  } catch (e) { return false; }
}
function handleControlMessage(msg) {
  // La case « ctrl » garde le dernier message : chacun n'est traité qu'une fois
  if (msg.timestamp <= parseInt(safeGetItem('gamelle_last_ctrl') || '0', 10)) return false;
  safeSetItem('gamelle_last_ctrl', msg.timestamp);
  if (msg.op === 'request-state') {
    // un téléphone du foyer demande l'état complet (nouvelle installation, restauration)
    if (Date.now() - msg.timestamp < 10 * 60000) { state.syncDebounceTimer && clearTimeout(state.syncDebounceTimer); broadcastSync(true); }
    return true;
  }
  if (msg.op === 'rekey' && typeof msg.newCode === 'string') {
    const code = cleanStr(msg.newCode, 60).toUpperCase();
    if (isWeakHouseholdCode(code) || Date.now() - msg.timestamp > 6 * 3600000) return false;
    setHouseholdCode(code, { silent: true, noPush: true });
    showToast('Le code du foyer a été changé par l\'autre téléphone');
    return true;
  }
  return false;
}

function broadcastSync(immediate = false) {
  const code = state.householdCode;
  if (!code || typeof fetch === 'undefined') return;
  state.sync.pending = true;
  updateStatusBanner();
  clearTimeout(state.syncDebounceTimer);
  const run = async () => {
    if (code !== state.householdCode) return;
    if (syncPhase() !== '1') { await pollLatestSync(); return; } // lire (ou choisir) avant d'écrire
    const payload = buildSyncPayload();
    const ok = await putSync(code, 'etat', payload);
    if (code !== state.householdCode) return;
    if (!ok) { markSyncFailed(); return; }
    if (payload.timestamp > (state.lastSyncTimestamp || 0)) {
      state.lastSyncTimestamp = payload.timestamp;
      safeSetItem('gamelle_last_sync', payload.timestamp);
    }
    markSyncOk();
  };
  if (immediate) return run();
  state.syncDebounceTimer = setTimeout(run, 400);
}

// Bandeau « Chloé a ajouté Lait à la liste de courses » (s'efface seul au bout de 20 s ou d'un toucher)
let activityTimer = null;
function showActivityBanner(text) {
  const el = document.getElementById('banner-activity');
  if (!el) { showToast(text, { duration: 6000 }); return; }
  document.getElementById('banner-activity-text').textContent = text;
  el.classList.remove('hidden');
  clearTimeout(activityTimer);
  activityTimer = setTimeout(() => el.classList.add('hidden'), 20000);
}
