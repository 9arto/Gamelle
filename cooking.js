// Gamelle & Panier — mode cuisine pas à pas : étapes, minuteurs, alarme de fin, écran maintenu allumé.
// Script classique chargé avant app.js : il utilise à l'exécution l'état et les outils définis dans app.js
// (state, GL, esc, setNote, showToast…). Aucun code n'y est exécuté au chargement, hormis l'écoute de visibilitychange.

// ==========================================
// MODE CUISINE PAS-À-PAS (STYLE JOW)
// ==========================================
function startCookingMode(recipeId) {
  const recipe = state.recipes.find(r => r.id === recipeId);
  if (!recipe) return;

  // Si on change de recette, on remet le minuteur à zéro
  if (!state.cookingRecipe || state.cookingRecipe.id !== recipeId) {
    resetCookingTimer();
  }

  state.cookingRecipe = recipe;
  state.cookingStepIndex = 0;

  document.getElementById('cooking-recipe-title').textContent = recipe.title;
  // En-tête : photo du plat en fond (repli sombre si pas de photo ou hors connexion)
  const head = document.getElementById('cooking-head');
  const hasPhoto = /^(https:|data:image\/)/.test(recipe.image || '') || LOCAL_PHOTO.test(recipe.image || '');
  if (head) {
    head.style.backgroundImage = hasPhoto ? `url(${JSON.stringify(recipe.image)})` : '';
    head.classList.toggle('no-photo', !hasPhoto);
    if (hasPhoto) { const probe = new Image(); probe.onerror = () => head.classList.add('no-photo'); probe.src = recipe.image; }
  }
  document.getElementById('cooking-recipe-tag').textContent = recipe.tag;
  document.getElementById('cooking-recipe-time').textContent = `⏱️ ${recipe.timeMinutes} min`;
  document.getElementById('cooking-recipe-portions').textContent = `🥘 ${detailPortionsFor(recipe.id)} portions`;

  renderCookingStep();
  document.getElementById('cooking-modal').classList.remove('hidden');

  // Demander le WakeLock (garder l'écran allumé)
  requestWakeLock();
}

function renderCookingStep() {
  const recipe = state.cookingRecipe;
  const stepIndex = state.cookingStepIndex;
  const step = recipe.steps[stepIndex];
  const totalSteps = recipe.steps.length;

  document.getElementById('cooking-step-indicator').textContent = `Étape ${stepIndex + 1}/${totalSteps}`;
  document.getElementById('cooking-step-text').textContent = typeof step === 'string' ? step : (step.instruction || '');

  // Ingrédients spécifiques à cette étape
  const ingBox = document.getElementById('cooking-step-ingredients-box');
  const ingList = document.getElementById('cooking-step-ingredients-list');
  ingList.innerHTML = '';

  if (step.ingredients && step.ingredients.length > 0) {
    ingBox.classList.remove('hidden');
    const ratio = (detailPortionsFor(recipe.id) || 4) / (recipe.basePortions || 4);
    step.ingredients.forEach(ingName => {
      const badge = document.createElement('span');
      badge.className = 'text-xs font-semibold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-lg';
      // Cherche l'ingrédient correspondant dans la recette pour afficher la quantité
      const matched = (recipe.ingredients || []).find(i => {
        const iName = (i.name || '').toLowerCase();
        const sName = ingName.toLowerCase();
        return iName === sName
          || iName.includes(sName.split(' ')[0])
          || sName.includes(iName.split(' ')[0]);
      });
      if (matched && matched.quantity) {
        const qty = matched.quantity * ratio;
        const formatted = formatQuantityAndUnit(qty, matched.unit, matched.name);
        badge.textContent = `${formatted} — ${matched.name}`;
      } else {
        badge.textContent = ingName;
      }
      ingList.appendChild(badge);
    });
  } else {
    ingBox.classList.add('hidden');
  }

  // Minuteur intégré pour cette étape
  const timerContainer = document.getElementById('cooking-timer-container');
  if (step.timerMinutes) {
    timerContainer.classList.remove('hidden');
  } else {
    timerContainer.classList.add('hidden');
  }

  // Mettre à jour l'affichage du minuteur sans couper le compte à rebours
  updateCookingTimerUI();

  // Boutons Suivant / Précédent
  const prevBtn = document.getElementById('btn-cooking-prev');
  const nextBtn = document.getElementById('btn-cooking-next');

  prevBtn.disabled = stepIndex === 0;
  prevBtn.classList.toggle('opacity-50', stepIndex === 0);

  if (stepIndex === totalSteps - 1) {
    nextBtn.innerHTML = `<span>Bon appétit</span>`;
    nextBtn.className = " w-2/3 bg-emerald-700 text-white font-bold py-3 rounded-2xl text-xs active:scale-95";
  } else {
    nextBtn.innerHTML = `<span>Étape suivante</span> →`;
    nextBtn.className = " w-2/3 bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-2xl text-xs active:scale-95";
  }
}

// ==========================================
// GESTION DES MINUTEURS MULTIPLES & INDÉPENDANTS
// (Chaque étape ayant une durée possède son propre minuteur, qui continue
//  de tourner même en changeant d'étape ou en passant à une autre)
// ==========================================
function formatCookingTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getStepTimer(stepIndex) {
  if (!state.activeTimers) state.activeTimers = {};
  return state.activeTimers[stepIndex];
}

function initStepTimer(stepIndex, durationMinutes) {
  if (!state.activeTimers) state.activeTimers = {};
  if (!state.activeTimers[stepIndex]) {
    state.activeTimers[stepIndex] = {
      stepIndex: stepIndex,
      label: GL.timerLabelFor(state.cookingRecipe?.steps[stepIndex], stepIndex),
      totalSeconds: durationMinutes * 60,
      remainingSeconds: durationMinutes * 60,
      running: false,
      intervalId: null
    };
  }
  return state.activeTimers[stepIndex];
}

// Temps restant calculé sur l'horloge réelle : le décompte reste juste même si
// le téléphone a mis l'app en pause (autre appli, écran éteint).
function timerRemaining(timer) {
  if (!timer.running || !timer.endAt) return timer.remainingSeconds;
  return Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
}

function runStepTimer(timer) {
  timer.running = true;
  timer.endAt = Date.now() + timer.remainingSeconds * 1000;
  if (timer.intervalId) clearInterval(timer.intervalId);
  timer.intervalId = setInterval(() => {
    timer.remainingSeconds = timerRemaining(timer);
    if (timer.remainingSeconds <= 0) finishStepTimer(timer);
    updateCookingTimerUI();
  }, 500);
}

function stopStepTimer(timer) {
  if (timer.intervalId) { clearInterval(timer.intervalId); timer.intervalId = null; }
  timer.running = false;
  timer.endAt = null;
}

function finishStepTimer(timer) {
  const endedAt = timer.endAt || Date.now();
  stopStepTimer(timer);
  timer.remainingSeconds = 0;
  timer.finishedAt = endedAt;
  showTimerAlarm(timer);
}

function toggleCookingTimer(targetStepIndex = null) {
  const stepIdx = targetStepIndex !== null ? targetStepIndex : state.cookingStepIndex;
  const currentStep = state.cookingRecipe?.steps[stepIdx];
  if (!currentStep || !currentStep.timerMinutes) return;

  const timer = initStepTimer(stepIdx, currentStep.timerMinutes);

  if (timer.running) {
    // Pause
    timer.remainingSeconds = timerRemaining(timer);
    stopStepTimer(timer);
  } else {
    // Démarrer ou reprendre (le toucher sert aussi à autoriser le son sur iPhone)
    unlockTimerAudio();
    if (timer.remainingSeconds <= 0) timer.remainingSeconds = timer.totalSeconds;
    timer.finishedAt = null;
    runStepTimer(timer);
  }

  updateCookingTimerUI();
}

function resetCookingTimer(targetStepIndex = null) {
  const stepIdx = targetStepIndex !== null ? targetStepIndex : state.cookingStepIndex;
  const timer = getStepTimer(stepIdx);
  if (timer) {
    stopStepTimer(timer);
    timer.remainingSeconds = timer.totalSeconds;
    timer.finishedAt = null;
  }
  updateCookingTimerUI();
}

function resetAllCookingTimers() {
  if (state.activeTimers) {
    Object.values(state.activeTimers).forEach(t => stopStepTimer(t));
  }
  state.activeTimers = {};
  dismissTimerAlarm();
  updateCookingTimerUI();
}

// ==========================================
// ALARME DE FIN DE MINUTEUR (plein écran, sonne jusqu'à « C'est noté »)
// ==========================================
const TIMER_RING_EVERY_MS = 2000;
const TIMER_RING_MAX_MS = 3 * 60 * 1000; // au-delà, l'écran reste affiché mais ne sonne plus
let timerAudioCtx = null;
const timerAlarm = { timers: [], ringId: null, tickId: null, startedAt: 0 };

function unlockTimerAudio() {
  try {
    // iPhone : jouer même si le bouton silencieux est activé (Safari 17+)
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    if (!timerAudioCtx) timerAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (timerAudioCtx.state === 'suspended') timerAudioCtx.resume();
    // Son vide joué pendant le toucher : débloque l'audio sur iOS
    const buf = timerAudioCtx.createBuffer(1, 1, 22050);
    const src = timerAudioCtx.createBufferSource();
    src.buffer = buf; src.connect(timerAudioCtx.destination); src.start(0);
  } catch (e) { /* audio indisponible */ }
}

function timerAlarmEl() {
  let el = document.getElementById('timer-alarm');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'timer-alarm';
  el.className = 'timer-alarm';
  el.setAttribute('role', 'alertdialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'timer-alarm-title');
  el.innerHTML = `
    <div class="timer-alarm-icon" aria-hidden="true">⏰</div>
    <div id="timer-alarm-kicker" class="timer-alarm-kicker">Minuteur terminé</div>
    <div id="timer-alarm-title" class="timer-alarm-title"></div>
    <div class="timer-alarm-over">Dépassé de <b id="timer-alarm-over">00:00</b></div>
    <button type="button" id="btn-timer-alarm-ok" class="timer-alarm-ok">C'est noté</button>
    <button type="button" id="btn-timer-alarm-plus" class="timer-alarm-plus">+ 1 min</button>`;
  document.body.appendChild(el);
  el.querySelector('#btn-timer-alarm-ok').addEventListener('click', () => dismissTimerAlarm());
  el.querySelector('#btn-timer-alarm-plus').addEventListener('click', () => {
    unlockTimerAudio();
    const t = timerAlarm.timers[timerAlarm.timers.length - 1];
    timerAlarm.timers = timerAlarm.timers.filter(x => x !== t);
    if (t) { t.remainingSeconds = 60; t.finishedAt = null; runStepTimer(t); }
    if (!timerAlarm.timers.length) dismissTimerAlarm(); else renderTimerAlarm();
    updateCookingTimerUI();
  });
  return el;
}

function renderTimerAlarm() {
  const el = timerAlarmEl();
  const list = timerAlarm.timers;
  if (!list.length) return;
  el.querySelector('#timer-alarm-title').textContent = list.map(t => t.label).join(' · ');
  el.querySelector('#timer-alarm-kicker').textContent = list.length > 1
    ? `${list.length} minuteurs terminés`
    : `Minuteur terminé · étape ${list[0].stepIndex + 1}`;
  const first = Math.min(...list.map(t => t.finishedAt || Date.now()));
  el.querySelector('#timer-alarm-over').textContent = formatCookingTime(Math.max(0, Math.floor((Date.now() - first) / 1000)));
}

function showTimerAlarm(timer) {
  if (!timerAlarm.timers.includes(timer)) timerAlarm.timers.push(timer);
  const el = timerAlarmEl();
  renderTimerAlarm();
  el.classList.add('show');
  try { el.querySelector('#btn-timer-alarm-ok').focus({ preventScroll: true }); } catch (e) {}
  if (!timerAlarm.ringId) {
    timerAlarm.startedAt = Date.now();
    const ring = () => {
      if (Date.now() - timerAlarm.startedAt > TIMER_RING_MAX_MS) { clearInterval(timerAlarm.ringId); return; }
      playTimerSound();
      if ('vibrate' in navigator) { try { navigator.vibrate([400, 150, 400]); } catch (e) {} }
    };
    ring();
    timerAlarm.ringId = setInterval(ring, TIMER_RING_EVERY_MS);
  }
  if (!timerAlarm.tickId) timerAlarm.tickId = setInterval(renderTimerAlarm, 1000);
}

function dismissTimerAlarm() {
  clearInterval(timerAlarm.ringId); timerAlarm.ringId = null;
  clearInterval(timerAlarm.tickId); timerAlarm.tickId = null;
  timerAlarm.timers.forEach(t => { t.remainingSeconds = t.totalSeconds; t.finishedAt = null; });
  timerAlarm.timers = [];
  const el = document.getElementById('timer-alarm');
  if (el) el.classList.remove('show');
  if ('vibrate' in navigator) { try { navigator.vibrate(0); } catch (e) {} }
  updateCookingTimerUI();
}

function updateCookingTimerUI() {
  const currentStep = state.cookingRecipe?.steps[state.cookingStepIndex];
  const stepTimerBox = document.getElementById('cooking-timer-container');
  const stepTimerDisplay = document.getElementById('timer-display');
  const stepTimerToggle = document.getElementById('btn-timer-toggle');
  const stepTimerReset = document.getElementById('btn-timer-reset');

  // 1. Mise à jour du timer de l'étape courante
  if (currentStep && currentStep.timerMinutes) {
    if (stepTimerBox) stepTimerBox.classList.remove('hidden');
    const timer = getStepTimer(state.cookingStepIndex);
    const remaining = timer ? timer.remainingSeconds : currentStep.timerMinutes * 60;
    const isRunning = timer ? timer.running : false;

    if (stepTimerDisplay) stepTimerDisplay.textContent = formatCookingTime(remaining);
    if (stepTimerToggle) {
      stepTimerToggle.textContent = isRunning ? 'Pause' : (timer && timer.remainingSeconds < timer.totalSeconds ? 'Reprendre' : 'Démarrer');
      stepTimerToggle.className = isRunning
        ? "bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3 py-1.5 rounded-xl shadow-sm active:scale-95"
        : "bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-1.5 rounded-xl shadow-sm active:scale-95";
    }
    if (stepTimerReset) {
      if (timer && timer.remainingSeconds < timer.totalSeconds) {
        stepTimerReset.classList.remove('hidden');
      } else {
        stepTimerReset.classList.add('hidden');
      }
    }
  } else {
    if (stepTimerBox) stepTimerBox.classList.add('hidden');
  }

  // 2. Bannière sticky en haut : affiche tous les minuteurs actifs ou en pause
  const stickyBanner = document.getElementById('sticky-cooking-timer-banner');
  if (stickyBanner) {
    const activeTimersList = Object.values(state.activeTimers || {}).filter(t => t.running || (t.remainingSeconds > 0 && t.remainingSeconds < t.totalSeconds));
    if (activeTimersList.length > 0) {
      stickyBanner.classList.remove('hidden');
      let timersContainer = stickyBanner.querySelector('.timers-list');
      if (!timersContainer) {
        timersContainer = document.createElement('div');
        timersContainer.className = 'timers-list px-4 py-2 flex flex-col gap-2';
        stickyBanner.appendChild(timersContainer);
      }
      timersContainer.innerHTML = '';

      activeTimersList.forEach(t => {
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-2 py-0.5 border-b border-emerald-700/50 last:border-0';
        row.innerHTML = `
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-xs">${t.running ? '⏳' : '⏸️'}</span>
            <span class="font-mono font-bold text-sm bg-emerald-900/90 px-2 py-0.5 rounded-md tracking-wider text-emerald-200">
              ${formatCookingTime(t.remainingSeconds)}
            </span>
            <span class="text-xs font-semibold truncate text-white">
              ${esc(t.label)} ${t.running ? '' : '(en pause)'}
            </span>
          </div>
          <div class="flex items-center gap-1.5 flex-shrink-0">
            <button class="btn-sub-timer-toggle bg-white text-emerald-800 hover:bg-emerald-50 font-bold text-[11px] px-2.5 py-1 rounded-lg active:scale-95 shadow-xs" data-step="${t.stepIndex}">
              ${t.running ? 'Pause' : 'Reprendre'}
            </button>
            <button class="btn-sub-timer-reset bg-emerald-700 hover:bg-emerald-900 text-white text-[11px] px-2 py-1 rounded-lg active:scale-95" data-step="${t.stepIndex}" title="Réinitialiser">
              ↺
            </button>
          </div>
        `;

        row.querySelector('.btn-sub-timer-toggle').addEventListener('click', () => {
          toggleCookingTimer(t.stepIndex);
        });
        row.querySelector('.btn-sub-timer-reset').addEventListener('click', () => {
          resetCookingTimer(t.stepIndex);
        });

        timersContainer.appendChild(row);
      });
    } else {
      stickyBanner.classList.add('hidden');
    }
  }
}

function playTimerSound() {
  try {
    if (!timerAudioCtx) timerAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = timerAudioCtx;
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + 0.02;
    // « Marimba » (v82, choisi le 06/12/2026) : Sol-Si-Ré-Sol montant, notes rondes et courtes (< 1,2 s, rejoué toutes les 2 s)
    const comp = ctx.createDynamicsCompressor(); // évite la saturation quand les notes se chevauchent
    comp.connect(ctx.destination);
    const PARTIALS = [[1, 1, 1], [4, 0.3, 0.25], [10, 0.08, 0.08]]; // [multiple, amplitude, part de la durée]
    [[783.99, 0], [987.77, 0.13], [1174.66, 0.26], [1567.98, 0.42]].forEach(([f, d]) => {
      const t = t0 + d, dur = 0.7;
      PARTIALS.forEach(([mult, amp, decay]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * mult, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.55 * amp, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur * decay);
        osc.connect(gain); gain.connect(comp);
        osc.start(t); osc.stop(t + dur * decay + 0.05);
      });
    });
  } catch (e) {
    console.log("Audio not allowed", e);
  }
}

// WakeLock API (garde l'écran iPhone allumé)
async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator) {
      state.wakeLock = await navigator.wakeLock.request('screen');
      state.wakeLock.addEventListener?.('release', () => { state.wakeLock = null; });
    }
  } catch (err) {
    console.log('WakeLock non supporté ou refusé', err);
  }
}

// iPhone : l'écran allumé est rendu quand on quitte l'app ; on le redemande au retour si le mode cuisine est ouvert
document.addEventListener('visibilitychange', () => {
  const cooking = document.getElementById('cooking-modal');
  if (document.visibilityState === 'visible' && !state.wakeLock && cooking && !cooking.classList.contains('hidden')) requestWakeLock();
});

function releaseWakeLock() {
  if (state.wakeLock) {
    state.wakeLock.release().then(() => state.wakeLock = null);
  }
}

// Écouteurs du mode cuisine (appelé par setupEventListeners dans app.js)
function setupCookingListeners() {
  // Mode Cuisine
  document.getElementById('btn-close-cooking').addEventListener('click', () => {
    document.getElementById('cooking-modal').classList.add('hidden');
    resetCookingTimer();
    releaseWakeLock();
  });

  // Navigation dans les étapes : conserve le minuteur en arrière-plan sans le remettre à zéro !
  document.getElementById('btn-cooking-prev').addEventListener('click', () => {
    if (state.cookingStepIndex > 0) {
      state.cookingStepIndex--;
      renderCookingStep();
    }
  });

  document.getElementById('btn-cooking-next').addEventListener('click', () => {
    const total = state.cookingRecipe.steps.length;
    if (state.cookingStepIndex < total - 1) {
      state.cookingStepIndex++;
      renderCookingStep();
    } else {
      if (state.cookingRecipe && state.cookingRecipe.id) setNote(state.cookingRecipe.id, { cooked: Date.now() }, true);
      document.getElementById('cooking-modal').classList.add('hidden');
      resetAllCookingTimers();
      releaseWakeLock();
    }
  });

  // Glisser pour changer d'étape (gauche = suivante, droite = précédente ; jamais de fin de recette par un glissement)
  const cookBody = document.getElementById('cooking-step-text').closest('.overflow-y-auto');
  let cx = 0, cy = 0;
  cookBody.addEventListener('touchstart', (e) => { cx = e.touches[0].clientX; cy = e.touches[0].clientY; }, { passive: true });
  cookBody.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - cx, dy = e.changedTouches[0].clientY - cy;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    const total = state.cookingRecipe ? state.cookingRecipe.steps.length : 0;
    if (dx < 0 && state.cookingStepIndex < total - 1) { state.cookingStepIndex++; renderCookingStep(); }
    else if (dx > 0 && state.cookingStepIndex > 0) { state.cookingStepIndex--; renderCookingStep(); }
  }, { passive: true });

  // Contrôles du minuteur (dans l'étape)
  const timerToggleBtn = document.getElementById('btn-timer-toggle');
  if (timerToggleBtn) {
    timerToggleBtn.addEventListener('click', () => toggleCookingTimer());
  }
  const timerResetBtn = document.getElementById('btn-timer-reset');
  if (timerResetBtn) {
    timerResetBtn.addEventListener('click', () => resetCookingTimer());
  }
}
