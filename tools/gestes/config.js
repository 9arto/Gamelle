/* Ce que gestes.js doit toucher dans Gamelle & Panier (données de démonstration). Nouvelle animation ou nouveau geste = une ligne dans « gestes ». */
const onglet = (k) => '#bottom-nav [data-tab="tab-' + k + '"]';
const fermer = 'document.querySelectorAll(\'[id$="-modal"], .more-menu\').forEach((m) => m.classList.add("hidden")); updateScrollLock(); ';
const aller = (k) => fermer + 'switchTab("tab-' + k + '")';
const pastille = { mobile: '#bottom-nav .nav-lens', cadre: '#bottom-nav', barre: true, min: 60 };
module.exports = {
  racine: '../..',
  donnees: () => ({ gamelle_onboarded: '1' }),
  pret: () => typeof state !== 'undefined' && state.recipes.length > 300,
  preparer: () => {
    state.plan = state.recipes.slice(0, 7).map((r) => r.id); state.lockedSlots = [0, 1];
    ['Bananes', 'Lait'].forEach((n) => addStaple(n)); saveToLocalStorage(); renderAll();
    const vide = () => { document.querySelectorAll('.dlg-backdrop').forEach((d) => d.remove()); document.querySelectorAll('[id$="-modal"], .more-menu').forEach((m) => m.classList.add('hidden')); updateScrollLock(); };
    const page = (t) => () => { vide(); switchTab('tab-' + t); };
    const fen = (t, f) => () => { vide(); switchTab('tab-' + t); f(); };
    const id0 = state.plan[0];
    window.AUDIT_SCREENS = [
      ['Planning', page('planning')], ['Courses', page('courses')], ['Recettes', page('recettes')], ['Réglages', page('partager')],
      ['Fiche recette', fen('recettes', () => openRecipeDetail(id0))], ['Choisir un repas', fen('planning', () => openSelectMealModal(0))], ['Composer mes 7 repas', fen('planning', () => openGenerateModal())],
      ['Nouvelle recette', fen('recettes', () => openCustomRecipeModal())], ['Mon pack', fen('courses', () => openPackModal())], ['Ticket de caisse', fen('courses', () => openTicketModal())],
      ['Menus enregistrés', fen('planning', () => openSavedMenusModal())], ['Finir mes restes', fen('planning', () => openLeftoversModal())]
    ];
  },
  barre: '#bottom-nav', page: '.tab-content.active', onglets: '#bottom-nav .nav-tab-btn', ecrans: 'AUDIT_SCREENS', actif: '.active',
  fenetre: '[id$="-modal"]:not(.hidden)', contenu: '[id$="-modal"]:not(.hidden) > div > *',
  paralleles: 5, echelle: 2, // appli lourde (474 recettes en photos) : mesures de mouvement seules, puis 5 pages à la fois
  ouvertureMs: 1500, maxMs: 700,
  gestes: [
    Object.assign({ nom: 'Pastille, vers la droite', avant: aller('planning'), toucher: onglet('courses'), cible: onglet('courses') }, pastille),
    Object.assign({ nom: 'Pastille, jusqu\'au bout', avant: aller('planning'), toucher: onglet('partager'), cible: onglet('partager') }, pastille),
    Object.assign({ nom: 'Pastille, retour', avant: aller('partager'), toucher: onglet('planning'), cible: onglet('planning') }, pastille),
    { nom: 'Pastille, touchée en route', avant: aller('planning'), toucher: onglet('partager'), puis: onglet('courses'), mobile: '#bottom-nav .nav-lens' },
    { nom: 'Écran suivant', avant: aller('planning'), toucher: onglet('recettes') },
    { nom: 'Fenêtre qui s\'ouvre', fondu: true, avant: aller('planning'), toucher: '.btn-change-meal', mobile: '#select-meal-modal > div', axe: 'y', min: 15, bas: true }
  ],
  exceptions: [],
  /* Faux défauts : « gestes.js --epreuve » doit tous les voir. */
  epreuves: [
    { nom: 'pastille qui saute', controle: 'gestes', attendu: 'glisse', seuls: ['Pastille, vers la droite'], css: '#bottom-nav .nav-lens{transition:none!important}' },
    { nom: 'pastille qui s\'arrête en route', controle: 'film', attendu: 'arret', seuls: ['Pastille, vers la droite'], css: '#bottom-nav .nav-lens{transition:translate .5s linear(0,.5 40%,.5 70%,1)!important}' },
    { nom: 'rebond qui sort du cadre', controle: 'gestes', attendu: 'cadre', seuls: ['Pastille, jusqu\'au bout'], css: '#bottom-nav .nav-lens{transition:translate .45s cubic-bezier(.3,2.6,.5,1)!important}' },
    { nom: 'animation trop longue', controle: 'gestes', attendu: 'long', seuls: ['Pastille, vers la droite'], css: '#bottom-nav .nav-lens{transition:translate 1.4s!important}' },
    { nom: 'animation lourde (hauteur)', controle: 'gestes', attendu: 'lourd', seuls: ['Pastille, vers la droite'], css: '@keyframes lourde{from{margin-top:20px}} #bottom-nav .nav-tab-btn.active{animation:lourde .3s!important}' },
    { nom: 'barre reconstruite', controle: 'gestes', attendu: 'recree', seuls: ['Pastille, vers la droite'], js: '(() => { const g = window.switchTab; window.switchTab = (t) => { g(t); const l = document.querySelector("#bottom-nav .nav-lens"); l.replaceWith(l.cloneNode()); }; })()' },
    { nom: 'contenu resté invisible', controle: 'gestes', attendu: 'invisible', seuls: ['Écran suivant'], css: '.tab-content.active > :nth-child(1){opacity:0!important;animation:none!important}' },
    { nom: 'vide sous la fenêtre', controle: 'gestes', attendu: 'vide', seuls: ['Fenêtre qui s\'ouvre'], css: '@keyframes rebond{from{transform:translateY(40px)}60%{transform:translateY(-40px)}} #select-meal-modal > div{box-shadow:none!important;animation:rebond .4s!important}' },
    { nom: 'voile opaque sous la barre', controle: 'verre', attendu: 'voile', css: 'body::after{content:"";position:fixed;left:0;right:0;bottom:0;height:130px;z-index:20;background:linear-gradient(transparent,#888 30%)}' },
    { nom: 'barre opaque', controle: 'verre', attendu: 'verre', css: '#bottom-nav{background:#fff!important}' },
    { nom: 'barre sans flou', controle: 'verre', attendu: 'flou', css: '#bottom-nav{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' },
    { nom: 'bouge malgré « Réduire les animations »', controle: 'calme', attendu: 'calme', css: '@keyframes encore{from{opacity:.5}} html body #bottom-nav .nav-tab-btn.active{animation:encore .4s!important}' },
    { nom: 'ancien écran jamais retiré', controle: 'presse', attendu: 'presse', js: '(() => { const g = window.switchTab; window.switchTab = (t) => { g(t); document.body.appendChild(document.createElement("div")); }; })()' },
    { nom: 'bouton muet sous le doigt', controle: 'appuis', attendu: 'appui', css: 'button:active,button:active *{transform:none!important;scale:none!important;opacity:1!important;filter:none!important;transition:none!important}' },
    { nom: 'bas de page caché par la barre', controle: 'appuis', attendu: 'dessous', css: 'body,main,.tab-content.active{padding-bottom:0!important;margin-bottom:0!important}' },
    { nom: 'bouton recouvert', controle: 'appuis', attendu: 'couvert', css: 'body::after{content:"";position:fixed;inset:0;z-index:9999}' }
  ]
};
