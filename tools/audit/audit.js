/* Audit d'interface Gamelle (outil de test, repris de Kinetiks v0.34.3 ; non chargé par l'appli).
   Mesure, sur l'écran affiché : contraste des textes (WCAG AA), taille des zones touchables,
   petites polices, champs < 16 px (zoom iOS), débordements horizontaux, boutons sans nom. */
(function () {
  function parse(c) {
    const m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  function blend(top, bot) {
    const a = top.a + bot.a * (1 - top.a);
    if (!a) return { r: 0, g: 0, b: 0, a: 0 };
    const f = (k) => (top[k] * top.a + bot[k] * bot.a * (1 - top.a)) / a;
    return { r: f('r'), g: f('g'), b: f('b'), a };
  }
  function lum(c) {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  // Fond effectif : on remonte les parents en mélangeant les couleurs semi-transparentes.
  function bgOf(el) {
    const layers = [];
    let unknown = false;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const c = parse(cs.backgroundColor);
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && !(c && c.a >= 1)) { unknown = true; break; }
      if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    const root = parse(getComputedStyle(document.body).backgroundColor);
    if (root && root.a) base = root;
    for (let i = layers.length - 1; i >= 0; i--) base = blend(layers[i], base);
    return { c: base, unknown };
  }
  function visible(el) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
    }
    return true;
  }
  function opacityOf(el) { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) o *= parseFloat(getComputedStyle(e).opacity); return o; }
  function name(el) {
    const t = (el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
    return t.slice(0, 40) || ('<' + el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') + '>');
  }
  const MODALS = '[id$="-modal"]';
  function scope() {
    const dlg = document.querySelector('.dlg-backdrop');
    if (dlg && visible(dlg)) return dlg;
    const open = [...document.querySelectorAll(MODALS)].filter((m) => !m.classList.contains('hidden') && visible(m));
    return open.length ? open[open.length - 1] : document.body;
  }
  /* ---------- v0.34 : contrôles du thème ----------
     shape  : bouton/pastille du thème pas en capsule ou hauteur hors de la liste (36, 40, 44, 48, 56)
     font   : texte de bouton sans taille propre (13,3 px du navigateur) ou < 13 px
     case   : case à cocher / bouton radio natif visible (doit être dessiné par l'appli)
     coupé  : texte court avec un chiffre, ou libellé de bouton, coupé sur 2 lignes
     centre : texte d'un bouton/pastille d'une ligne pas centré en hauteur (> 3 px)
     durée  : transition d'un bouton hors des durées du thème (.15 / .25 / .35 s)
     chevauche : deux éléments touchables qui se recouvrent (v0.34.1)
     déborde : texte plus large que son bouton (v0.34.3) */
  /* Pas des capsules, par choix (29/12/2026) : titre de rayon (ligne entière), « Tout cocher » et « Vider la liste » (liens de texte), flèches d'ordre, photos rondes des repas. */
  const SHAPE = 'button:not(.rayon-head):not(.rayon-checkall):not(.aisle-move):not(.meal-dot):not(#btn-clear-menu):not(.nav-tab-btn):not(.more-item):not(.underline):not(.no-theme):not(.ob-opt):not(.dlg-x), .seg-btn';
  const HEIGHTS = [36, 40, 44, 48, 56];
  const DUR = [0, 0.15, 0.25, 0.35];
  // Lignes occupées par le texte seul (les icônes ne comptent pas).
  const lines = (tns) => { const tops = new Set(); let t = 1e9, b = -1e9, l = 1e9, rr = -1e9; for (const n of tns) { const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 1) { tops.add(Math.round((r.top + r.height / 2) / 6)); t = Math.min(t, r.top); b = Math.max(b, r.bottom); l = Math.min(l, r.left); rr = Math.max(rr, r.right); } } return { n: tops.size, rect: { top: t, height: b - t, left: l, right: rr } }; };
  function themeCheck(root, th) {
    const sty = window._kNoAnim; if (sty && sty.sheet) sty.sheet.disabled = true;
    // 29/12/2026 : remettre les styles relance les animations d'entrée (opacité 0) et rendait l'écran invisible pour ce contrôle : on les mène à leur fin.
    document.getAnimations().forEach((an) => { try { an.finish(); } catch (e) { /* boucle sans fin */ } });
    try {
      for (const el of root.querySelectorAll('button, label.tag, .chip, input[type="checkbox"], input[type="radio"], .mono, .num, b, span, small, td')) {
        if (el.closest(MODALS + ':not(.hidden), .dlg-backdrop') && root === document.body) continue;
        if (el.closest('svg') || !visible(el)) continue;
        const cs = getComputedStyle(el), tag = el.tagName.toLowerCase(), cls = String(el.className).slice(0, 30);
        const r = el.getBoundingClientRect();
        if (tag === 'input' && !/checkbox|radio/.test(el.type)) continue;
        if (tag === 'input') { if (cs.appearance !== 'none' && cs.webkitAppearance !== 'none' && parseFloat(cs.opacity) > 0.05 && r.width > 2) th.push({ k: 'case', cls: el.type + ' ' + cls }); continue; }
        const btn = tag === 'button' || el.matches('label.tag, .chip');
        if (el.matches(SHAPE) && !el.matches('.no-theme')) {
          const h = Math.round(r.height), rad = parseFloat(cs.borderTopLeftRadius) || 0;
          if (rad < h / 2 - 1) th.push({ k: 'shape', n: name(el), cls, h, rad });
          else if (!HEIGHTS.some((x) => Math.abs(x - h) <= 1)) th.push({ k: 'shape', n: name(el), cls, h });
        }
        const ownTxt = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (btn) {
          const fs = parseFloat(cs.fontSize);
          if (ownTxt || (el.innerText || '').trim())
          if (Math.abs(fs - 13.33) < 0.05 || fs < 13) th.push({ k: 'font', n: name(el), cls, fs });
          if (!el.matches('.nav-tab-btn')) {
            const ds = cs.transitionDuration.split(',').map((x) => parseFloat(x) * (/ms/.test(x) ? 0.001 : 1));
            const bad = ds.find((d) => !DUR.some((x) => Math.abs(x - d) < 0.006));
            if (bad != null) th.push({ k: 'durée', n: name(el), cls, d: cs.transitionDuration });
          }
        }
        // Texte direct de l'élément
        const tn = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
        if (!tn.length) continue;
        const txt = tn.map((n) => n.textContent.trim()).join(' ');
        const L = lines(tn);
        const isBtnLabel = btn && txt.length <= 28 && !el.querySelector('br');
        // Chaque morceau de texte court avec un chiffre (« 42,5 kg × 11 ») doit tenir sur une ligne.
        const numCut = tn.find((n) => { const t = n.textContent.trim(); return /\d/.test(t) && t.length <= 18 && lines([n]).n > 1; });
        if (((L.n > 1 && isBtnLabel) || numCut) && !el.closest('.no-wrap-audit')) th.push({ k: 'coupé', t: (numCut ? numCut.textContent.trim() : txt).slice(0, 30), cls, lignes: L.n });
        // v0.34.3 : texte qui dépasse de son bouton (« Classement » trop large pour son onglet)
        { const m = el.matches(SHAPE) ? 4 : -1; // capsule : 4 px de marge au moins ; autre bouton : le texte ne sort pas de sa boîte
          if (btn && L.rect.right > L.rect.left && (L.rect.left < r.left + m || L.rect.right > r.right - m) && cs.textOverflow !== 'ellipsis') th.push({ k: 'déborde', t: txt.slice(0, 30), cls, px: Math.round(Math.max(r.left + m - L.rect.left, L.rect.right - r.right + m)) }); }
        if (btn && L.n === 1 && r.height <= 60 && !el.querySelector('br, div, p')) {
          const bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
          const mid = r.top + bt + (r.height - bt - bb) / 2, tmid = L.rect.top + L.rect.height / 2;
          const kids = [...el.children].filter((c) => visible(c) && c.tagName.toLowerCase() !== 'svg');
          if (!kids.length && Math.abs(mid - tmid) > 3) th.push({ k: 'centre', t: txt.slice(0, 30), cls, ecart: +(tmid - mid).toFixed(1) });
        }
      }
      // v0.34.1 : deux éléments touchables qui se chevauchent (boutons à la suite sur plusieurs lignes sans écart, etc.)
      const tap = [...root.querySelectorAll('button, a[href], label.tag, .chip, [role="button"]')].filter((el) => visible(el) && !el.closest('#bottom-nav, svg') && !(el.closest('details:not([open])') && !el.closest('summary')) && !(root === document.body && el.closest(MODALS + ':not(.hidden), .dlg-backdrop')))
        .map((el) => {
          // Partie réellement visible (coupée par les parents qui masquent ce qui dépasse) et « couche » (fenêtre fixe au-dessus de la page)
          const b = el.getBoundingClientRect(); let r = { left: b.left, right: b.right, top: b.top, bottom: b.bottom }, layer = null;
          for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
            const c = getComputedStyle(a);
            if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { const q = a.getBoundingClientRect(); r = { left: Math.max(r.left, q.left), right: Math.min(r.right, q.right), top: Math.max(r.top, q.top), bottom: Math.min(r.bottom, q.bottom) }; }
            if (!layer && (c.position === 'fixed' || c.position === 'sticky' || a.matches('.more-menu'))) layer = a; // menu « ⋯ » : posé par-dessus la page
          }
          return { el, r: Object.assign(r, { width: r.right - r.left, height: r.bottom - r.top }), layer };
        }).filter((x) => x.r.width > 4 && x.r.height > 4);
      for (let i = 0; i < tap.length; i++) for (let j = i + 1; j < tap.length; j++) {
        const A = tap[i], B = tap[j];
        if (A.el.contains(B.el) || B.el.contains(A.el) || A.layer !== B.layer) continue;
        const ox = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left), oy = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
        // Capsules collées (moins de 4 px entre deux boutons du thème, côte à côte ou l'un sous l'autre) : sur l'iPhone, les contours se confondent
        if (A.el.matches(SHAPE) && B.el.matches(SHAPE) && !(A.el.matches('.seg-btn') && A.el.parentElement === B.el.parentElement) && ((ox > 2 && oy > -4 && oy <= 2) || (oy > 2 && ox > -4 && ox <= 2))) th.push({ k: 'chevauche', t: 'collés : ' + (A.el.textContent || '').trim().slice(0, 14) + ' / ' + (B.el.textContent || '').trim().slice(0, 14), cls: String(A.el.className).slice(0, 20), px: Math.round(Math.min(ox, oy)) });
        if (ox > 2 && oy > 2) th.push({ k: 'chevauche', t: ((A.el.textContent || A.el.getAttribute('aria-label') || '').trim().slice(0, 16) + ' / ' + (B.el.textContent || B.el.getAttribute('aria-label') || '').trim().slice(0, 16)), cls: String(A.el.className).slice(0, 20), px: Math.round(Math.min(ox, oy)) });
      }
    } finally { if (sty && sty.sheet) sty.sheet.disabled = false; }
    const s = new Set();
    for (let i = th.length - 1; i >= 0; i--) { const x = th[i], key = x.k + '|' + x.cls + '|' + (x.h || x.fs || x.d || x.t || ''); if (s.has(key)) th.splice(i, 1); else s.add(key); }
    if (th.length > 40) th.length = 40;
  }
  window.kAudit = function (label) {
    const root = scope();
    const W = window.innerWidth;
    const out = { screen: label, contrast: [], small: [], inputs: [], targets: [], overflow: [], noname: [], theme: [] };
    // v0.34 : contrôles du thème (formes, cases, retours à la ligne, centrage, durées) : voir themeCheck plus bas.
    const TH = window.kTheme || {};
    const all = root.querySelectorAll('*');
    for (const el of all) {
      if (el.closest(MODALS + ':not(.hidden), .dlg-backdrop') && root === document.body) continue;
      if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
      if (!visible(el)) continue;
      const cs = getComputedStyle(el);
      // Texte direct.
      const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
      if (own && !el.disabled && !el.closest('[disabled]')) {
        const fs = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight, 10) >= 700;
        const fg = parse(cs.color); const bg = bgOf(el);
        if (fg) {
          fg.a *= opacityOf(el);
          const r = ratio(blend(fg, bg.c), bg.c);
          const large = fs >= 24 || (bold && fs >= 18.66);
          const need = large ? 3 : 4.5;
          if (r < need && !bg.unknown) out.contrast.push({ t: own.slice(0, 40), r: +r.toFixed(2), need, fs, color: cs.color, cls: String(el.className).slice(0, 30) });
        }
        if (fs < 11) out.small.push({ t: own.slice(0, 30), fs, cls: String(el.className).slice(0, 30) });
      }
      const tag = el.tagName.toLowerCase();
      if ((tag === 'input' && !/checkbox|radio|range|button|submit|file|color/.test(el.type)) || tag === 'textarea' || tag === 'select') {
        if (parseFloat(cs.fontSize) < 16) out.inputs.push({ n: name(el) || el.placeholder, fs: parseFloat(cs.fontSize) });
      }
      const clickable = tag === 'button' || tag === 'a' || tag === 'select' || el.hasAttribute('onclick') || (tag === 'input' && /checkbox|radio|range/.test(el.type)) || el.getAttribute('role') === 'button';
      if (clickable && !el.disabled) {
        const r = el.getBoundingClientRect();
        // Une case à cocher dans un label cliquable : c'est le label qui compte.
        const lab = el.closest('label');
        const rr = lab && tag === 'input' ? lab.getBoundingClientRect() : r;
        let w = Math.round(rr.width), h = Math.round(rr.height);
        const ps = getComputedStyle(lab && tag === 'input' ? lab : el, '::after');
        if (ps.content && ps.content !== 'none' && ps.position === 'absolute') { w = Math.max(w, Math.round(parseFloat(ps.width) || 0)); h = Math.max(h, Math.round(parseFloat(ps.height) || 0)); }
        if (w < 44 || h < 44) out.targets.push({ n: name(lab && tag === 'input' ? lab : el), w, h, cls: String(el.className).slice(0, 30) });
        const label = (el.getAttribute('aria-label') || el.innerText || el.textContent || el.getAttribute('title') || el.value || '').trim();
        if (!label && tag !== 'select' && !(tag === 'input')) out.noname.push({ cls: String(el.className).slice(0, 40), html: el.outerHTML.slice(0, 80) });
      }
      const r = el.getBoundingClientRect();
      if (r.right > W + 1 && cs.position !== 'fixed' && !el.closest('.no-x-audit')) {
        // Ignore les enfants d'un conteneur à défilement horizontal volontaire.
        let scrollX = false;
        for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { scrollX = true; break; } }
        if (!scrollX) out.overflow.push({ n: name(el), right: Math.round(r.right), cls: String(el.className).slice(0, 30) });
      }
    }
    themeCheck(root, out.theme);
    if (document.documentElement.scrollWidth > W + 1) out.overflow.unshift({ n: 'PAGE entière', right: document.documentElement.scrollWidth });
    // Dédoublonne par (texte, ratio) ou (nom, taille).
    const dd = (arr, key) => { const s = new Set(); return arr.filter((x) => { const k = key(x); if (s.has(k)) return false; s.add(k); return true; }); };
    out.contrast = dd(out.contrast, (x) => x.cls + '|' + x.r);
    out.targets = dd(out.targets, (x) => x.cls + '|' + x.w + 'x' + x.h);
    out.small = dd(out.small, (x) => x.cls + '|' + x.fs);
    out.overflow = out.overflow.slice(0, 8);
    return out;
  };
})();


/* Passe sur tous les écrans et fenêtres de Gamelle. Retourne un résumé par écran. */
window.kRunAll = async function () {
  const noAnim = document.createElement('style');
  noAnim.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
  document.head.appendChild(noAnim);
  window._kNoAnim = noAnim;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const res = [];
  const closeAll = async () => {
    for (let i = 0; i < 4; i++) { document.querySelectorAll('.dlg-backdrop').forEach((d) => d.remove()); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); }
    document.querySelectorAll('[id$="-modal"]').forEach((m) => m.classList.add('hidden'));
    document.querySelectorAll('.more-menu').forEach((m) => m.classList.add('hidden'));
    if (typeof updateScrollLock === 'function') updateScrollLock();
    await wait(80);
  };
  const go = async (label, fn) => {
    try { await closeAll(); await fn(); await wait(window.kFast ? 350 : 700); const r = kAudit(label); res.push(r);
      if (window.kShot && (window.kShotAll || ['contrast', 'small', 'inputs', 'targets', 'overflow', 'noname', 'theme'].some((k) => r[k] && r[k].length))) await window.kShot(res.length, label); }
    catch (e) { res.push({ screen: label, error: String(e).slice(0, 160) }); }
  };
  const tab = (t, y) => async () => { switchTab(t); window.scrollTo(0, y || 0); };
  const scrollTo = (sel, block) => { const x = document.querySelector(sel); if (x) x.scrollIntoView({ block: block || 'center' }); };
  const id0 = state.plan.find(Boolean) || state.recipes[0].id;
  await go('Planning (haut)', tab('tab-planning'));
  await go('Planning (repas)', async () => { switchTab('tab-planning'); window.scrollTo(0, 500); });
  await go('Planning (bas)', async () => { switchTab('tab-planning'); window.scrollTo(0, document.body.scrollHeight); });
  await go('Planning : menu ⋯', async () => { switchTab('tab-planning'); document.querySelector('#tab-planning .more-menu-btn').click(); });
  await go('Courses (haut)', tab('tab-courses'));
  await go('Courses (liste)', async () => { switchTab('tab-courses'); window.scrollTo(0, 600); });
  await go('Courses (bas)', async () => { switchTab('tab-courses'); window.scrollTo(0, document.body.scrollHeight); });
  await go('Courses : menu ⋯', async () => { switchTab('tab-courses'); document.getElementById('btn-groceries-more').click(); });
  await go('Courses : épices & rayons', async () => { switchTab('tab-courses'); const d = document.getElementById('pantry-card'); d.open = true; d.querySelectorAll('details').forEach((x) => { x.open = true; }); d.scrollIntoView({ block: 'start' }); });
  await go('Courses : épices & rayons (bas)', async () => { switchTab('tab-courses'); const d = document.getElementById('pantry-card'); d.open = true; d.querySelectorAll('details').forEach((x) => { x.open = true; }); d.scrollIntoView({ block: 'end' }); });
  await go('Recettes (haut)', tab('tab-recettes'));
  await go('Recettes (liste)', async () => { switchTab('tab-recettes'); window.scrollTo(0, 700); });
  await go('Réglages (haut)', tab('tab-partager'));
  await go('Réglages (milieu)', async () => { switchTab('tab-partager'); window.scrollTo(0, 700); });
  await go('Réglages (bas)', async () => { switchTab('tab-partager'); window.scrollTo(0, document.body.scrollHeight); });
  await go('Réglages (Partager ouvert)', async () => { switchTab('tab-partager'); const d = document.getElementById('share-card'); if (d) { d.open = true; d.scrollIntoView(); window.scrollBy(0, -60); } });
  await go('Réglages (Budget ouvert)', async () => { switchTab('tab-partager'); document.getElementById('share-card') && (document.getElementById('share-card').open = false); const d = document.getElementById('budget-card'); if (d) { d.open = true; d.scrollIntoView(); window.scrollBy(0, -60); } });
  await go('Réglages (Budget, bas)', async () => { switchTab('tab-partager'); const d = document.getElementById('budget-card'); if (d) { d.open = true; window.scrollTo(0, d.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 100); } });
  const modals = [
    ['Fiche recette', () => openRecipeDetail(id0)],
    ['Fiche recette (bas)', () => { openRecipeDetail(id0); const s = document.querySelector('#recipe-detail-modal .overflow-y-auto'); if (s) s.scrollTop = s.scrollHeight; }],
    ['Choisir un repas', () => openSelectMealModal(0)],
    ['Ajouter au planning (jour)', () => openSelectDayForRecipe(id0)],
    ['Composer mes 7 repas', () => openGenerateModal()],
    ['Menus enregistrés', () => openSavedMenusModal()],
    ['Finir mes restes', () => openLeftoversModal()],
    ['Ticket de caisse', () => openTicketModal()],
    ['Mon pack', () => openPackModal()],
    ['Nouvelle recette', () => openCustomRecipeModal()],
    ['Accueil (étape 1)', () => { onboardStep = 0; onboardDraft = { spices: 'basic', regimes: [] }; renderOnboarding(); document.getElementById('onboarding-modal').classList.remove('hidden'); }],
    ['Accueil (étape 2)', () => { onboardStep = 1; renderOnboarding(); document.getElementById('onboarding-modal').classList.remove('hidden'); }],
    ['Accueil (étape 3)', () => { onboardStep = 2; renderOnboarding(); document.getElementById('onboarding-modal').classList.remove('hidden'); }],
    ['Mode cuisine', () => startCookingMode(id0)],
    ['Boîte de dialogue', () => { promptDialog({ title: 'Quantité', message: 'Combien ?', value: '2' }); }],
  ];
  for (const [l, f] of modals) await go(l, f);
  await closeAll();
  if (typeof closeCookingMode === 'function') try { closeCookingMode(); } catch (e) { /* rien */ }
  noAnim.remove();
  return res;
};
