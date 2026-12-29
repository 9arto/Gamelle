// Tests de bout en bout dans un vrai navigateur (Playwright). Ignorés si Playwright n'est pas installé.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) { /* non installé */ }
// GAMELLE_BROWSER=webkit (npm run test:webkit) : mêmes tests avec le moteur de Safari
const BROWSER = process.env.GAMELLE_BROWSER || 'chromium';
if (chromium && BROWSER !== 'chromium') chromium = require('playwright')[BROWSER];
// L'accueil en 3 étapes s'affiche au tout premier lancement : on le considère comme déjà vu dans les tests (sauf celui qui le vérifie)
if (chromium) {
  const realLaunch = chromium.launch.bind(chromium);
  chromium.launch = async (...args) => {
    const b = await realLaunch(...args);
    const newContext = b.newContext.bind(b);
    b.newContext = async (o) => { const c = await newContext(o);
      // Jamais la vraie base du foyer depuis les tests : fausse base vide (un test peut la remplacer par la sienne)
      await c.route('**/*.firebasedatabase.app/**', (r) => r.fulfill({ status: r.request().method() === 'PUT' ? 204 : 200, contentType: /event-stream/.test(r.request().headers().accept || '') ? 'text/event-stream' : 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, PUT', 'access-control-allow-headers': 'content-type' }, body: r.request().method() === 'PUT' ? '' : 'null' }));
      await c.addInitScript(() => { try { if (!localStorage.getItem('gamelle_onboarded')) localStorage.setItem('gamelle_onboarded', '1'); } catch (e) { /* stockage indisponible */ } }); return c; };
    return b;
  };
}

// Seul Chromium sait imprimer un PDF : on l'utilise pour fabriquer le ticket, quel que soit le navigateur testé
async function printPdf(html, opts) {
  const b = await require('playwright').chromium.launch();
  try { const p = await b.newPage(); await p.setContent(html); return await p.pdf(opts); } finally { await b.close(); }
}
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      res.end(fs.readFileSync(f));
    }).listen(0, () => resolve(srv));
  });
}

test('navigateur : parcours complet sans erreur et sans perte des données utilisateur', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    // Données d'un utilisateur existant : ancien identifiant fusionné, favoris, placard, case cochée, code foyer
    await page.addInitScript(() => {
      if (localStorage.getItem('seeded')) return;
      localStorage.setItem('seeded', '1');
      localStorage.setItem('gamelle_plan', JSON.stringify(['pad-thai-aux-crevettes', 'poulet-mafe-riz']));
      localStorage.setItem('gamelle_favorites', JSON.stringify(['pad-thai-aux-crevettes', 'pad-thai-crevettes-cacahuetes']));
      localStorage.setItem('gamelle_checked', JSON.stringify({ 'riz blanc (basmati ou jasmin)': true }));
      localStorage.setItem('gamelle_staples', JSON.stringify([{ id: 's1', name: 'Bananes', checked: false }]));
      localStorage.setItem('gamelle_portions', '6');
      localStorage.setItem('gamelle_pantry', JSON.stringify(['riz blanc (basmati ou jasmin)']));
      localStorage.setItem('gamelle_pantry_expiry', JSON.stringify({ 'riz blanc (basmati ou jasmin)': 1 }));
    });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    const st = await page.evaluate(() => ({ plan: state.plan, fav: state.favorites, checked: state.checkedGroceries, staples: state.staples.length, portions: state.portions }));
    assert.deepEqual(st.plan, ['pad-thai-crevettes-cacahuetes', 'poulet-mafe-riz'], 'ancien identifiant redirigé');
    assert.deepEqual(st.fav, ['pad-thai-crevettes-cacahuetes'], 'favoris fusionnés sans doublon');
    assert.equal(st.checked['riz blanc (basmati ou jasmin)'], true);
    assert.equal(st.staples, 1);
    assert.equal(st.portions, 6);
    assert.deepEqual(await page.evaluate(() => [localStorage.getItem('gamelle_pantry'), localStorage.getItem('gamelle_pantry_expiry')]), [null, null], 'v87 : ancien placard effacé');

    assert.equal(await page.textContent('#planning-title'), 'Mes 2 repas', 'titre évolutif');
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#weekly-days-list img')].every((i) => /img\/recettes\/mini\/|304x304|data:|pexels|unsplash/.test(i.src))), 'vignettes légères');

    // Composer les 7 repas avec filtres
    await page.click('#btn-generate-menu');
    await page.click('.gen-chip[data-group="seasons"][data-value="hiver"]');
    await page.click('.gen-flag[data-flag="noPork"]');
    await page.click('#btn-gen-go');
    await page.waitForFunction(() => state.plan.length === 7);
    const plan = await page.evaluate(() => state.plan.map((id) => state.recipes.find((r) => r.id === id)).map((r) => ({ s: GL.recipeSeasons(r), pork: GL.containsPork(r) })));
    assert.equal(plan.length, 7);
    assert.ok(plan.every((p) => p.s.includes('hiver') && !p.pork));
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('gamelle_gen_filters')).seasons), ['hiver'], 'filtres mémorisés');

    // Courses : plus de placard (v87), épices
    await page.evaluate(() => switchTab('tab-courses'));
    assert.equal(await page.evaluate(() => document.querySelectorAll('.btn-pantry').length), 0, 'plus de bouton « J\'en ai déjà »');
    assert.equal(await page.evaluate(() => 'pantry' in state || !!document.getElementById('scan-modal')), false, 'placard et scanner retirés');
    await page.click('#pantry-card summary');
    await page.click('.spice-chip >> nth=0');
    assert.equal(await page.evaluate(() => state.spices.length), 1, 'une épice cochée');
    await page.click('.spice-all[data-all="1"]');
    assert.equal(await page.evaluate(() => state.spices.length === GL.SPICES.length), true);
    assert.match(await page.textContent('#courses-budget-label'), /Budget ≈ \d+ €/);

    // Produits courants : suggestions à la frappe
    await page.fill('#staple-input', 'cer');
    await page.waitForSelector('#staple-suggest li');
    assert.match(await page.textContent('#staple-suggest'), /Céréales/);
    await page.dispatchEvent('#staple-suggest li >> nth=0', 'pointerdown');
    assert.equal(await page.inputValue('#staple-input'), 'Céréales');

    // Catalogue : filtres saison / style
    await page.evaluate(() => { switchTab('tab-recettes'); });
    assert.ok(await page.isHidden('#more-filters'), 'filtres secondaires repliés');
    await page.click('#btn-more-filters');
    await page.click('.filter-btn[data-filter="style:street"]');
    assert.ok(await page.isHidden('#more-filters'));
    assert.match(await page.textContent('#btn-more-filters'), /Street food/);
    const n = await page.evaluate(() => state.recipes.filter((r) => GL.recipeStyles(r).includes('street')).length);
    assert.match(await page.textContent('#recipes-count-label'), new RegExp(String(n)));

    // Finir mes restes
    await page.evaluate(() => switchTab('tab-planning'));
    const planBefore = await page.evaluate(() => state.plan.length);
    await page.click('[data-menu="planning-more-menu"]');
    await page.click('#btn-open-leftovers');
    await page.fill('#leftovers-input', 'pou');
    await page.waitForSelector('#leftovers-suggest li');
    await page.dispatchEvent('#leftovers-suggest li >> nth=0', 'pointerdown');
    await page.waitForSelector('.leftover-add');
    assert.ok(await page.evaluate(() => state.leftovers.length === 1));
    assert.match(await page.textContent('#leftovers-results'), /Utilise : /);
    await page.click('.leftover-add >> nth=0');
    assert.equal(await page.evaluate(() => state.plan.length), planBefore + 1);
    await page.click('#btn-close-leftovers');

    assert.equal(await page.textContent('#planning-title'), 'Mes 8 repas');
    // Recettes : ordre aléatoire + bouton Mélanger
    await page.evaluate(() => switchTab('tab-recettes'));
    const order = () => page.evaluate(() => [...document.querySelectorAll('#recipes-catalog-grid [data-recipe-id]')].map((e) => e.dataset.recipeId).slice(0, 6));
    await page.click('.filter-btn[data-filter="all"]');
    const ids1 = await page.evaluate(() => catalogFiltered.slice(0, 8).map((r) => r.id));
    await page.click('#btn-reshuffle');
    const ids2 = await page.evaluate(() => catalogFiltered.slice(0, 8).map((r) => r.id));
    assert.notDeepEqual(ids1, ids2, 'Mélanger change l\'ordre');
    await page.selectOption('#recipe-sort-select', 'default');
    assert.ok(await page.isHidden('#btn-reshuffle'));
    // Avis
    await page.evaluate(() => openRecipeDetail('poulet-mafe-riz'));
    await page.click('#btn-note-like');
    await page.click('#btn-note-cooked');
    const note = await page.evaluate(() => state.notes['poulet-mafe-riz']);
    assert.equal(note.r, 1);
    assert.ok(note.cooked > 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : nutrition sur la fiche recette, infos Open Food Facts (réseau simulé)', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|ERR_/.test(m.text())) errors.push(m.text()); });
    await page.route('**/search.openfoodfacts.org/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ hits: [
      { code: '1', product_name: 'x', nutriscore_grade: 'b', nova_group: 3, allergens_tags: ['en:milk'] }, { code: '2', product_name: 'y', nutriscore_grade: 'b', nova_group: 3, allergens_tags: ['en:milk'] }] }) }));
    await page.route('**/world.openfoodfacts.org/api/v2/product/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ status: 1, product: { product_name: 'Pâtes penne', brands: 'Marque', nutriscore_grade: 'a', nova_group: 3, allergens_tags: ['en:gluten'], nutriments: { 'energy-kcal_100g': 350 } } }) }));
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);

    // Fiche recette : calories, macros, allergènes
    await page.evaluate(() => openRecipeDetail('spaghetti-bolognese-express'));
    const txt = await page.textContent('#detail-nutrition');
    assert.match(txt, /\d+\s*kcal/);
    assert.match(txt, /Allergènes : .*gluten/);
    await page.click('#btn-close-detail');

    // Courses : Nutri-Score de la liste
    await page.evaluate(() => { state.plan = ['spaghetti-bolognese-express', 'poulet-mafe-riz']; saveToLocalStorage(); switchTab('tab-courses'); });
    await page.click('#pantry-card summary');
    await page.click('.off-load');
    await page.waitForFunction(() => Object.keys(state.off).length > 0);
    await page.waitForFunction(() => document.querySelectorAll('#grand-frais-aisles-container [title^="Nutri-Score"]').length > 0);

    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : météo invisible (localisation simulée)', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', geolocation: { latitude: 48.85, longitude: 2.35 }, permissions: ['geolocation'] });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route('**/api.open-meteo.com/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ current: { weather_code: 3 }, daily: { temperature_2m_max: [4, 5, 3], precipitation_sum: [0, 0, 0] } }) }));
    await page.route('**/*.firebasedatabase.app/**', (r) => r.fulfill({ status: 200, contentType: /event-stream/.test(r.request().headers().accept || '') ? 'text/event-stream' : 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, PUT', 'access-control-allow-headers': 'content-type' }, body: 'null' }));
    await page.addInitScript(() => { if (!localStorage.getItem('s')) { localStorage.setItem('s', '1'); localStorage.setItem('gamelle_household_code', 'FOYER-TEST-AAAA-BBBB'); localStorage.setItem('gamelle_sync_fb', '1'); localStorage.setItem('gamelle_member_name', 'Chloé'); } });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);

    // Météo : aucune trace dans l'interface, mais le tirage en tient compte
    await page.click('#btn-generate-menu');
    await page.click('#btn-gen-go');
    await page.waitForFunction(() => state.weatherMood && state.weatherMood.temp === 'froid');
    assert.ok(!/météo|meteo|°C|température/i.test(await page.evaluate(() => document.body.innerText)), 'rien de météo à l\'écran');
    assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('gamelle_geo')).lat === 48.9), 'position arrondie');

    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : quantité sur produit courant, menu « … », bandeau d\'état, aucune erreur CSP', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);

    // Planning : un seul bouton principal visible, le reste dans « … »
    assert.ok(await page.isVisible('#btn-generate-menu'));
    assert.ok(!(await page.isVisible('#btn-open-leftovers')), 'actions secondaires rangées');
    await page.click('[data-menu="planning-more-menu"]');
    assert.ok(await page.isVisible('#btn-open-leftovers'));
    await page.click('body', { position: { x: 5, y: 400 } });
    assert.ok(!(await page.isVisible('#btn-open-leftovers')), 'le menu se ferme');

    // Produits courants : même nom = quantité
    await page.evaluate(() => switchTab('tab-courses'));
    for (let i = 0; i < 3; i++) { await page.fill('#staple-input', 'Lait'); await page.press('#staple-input', 'Escape'); await page.click('#form-add-staple button[type="submit"]'); }
    assert.deepEqual(await page.evaluate(() => state.staples.map((s) => [s.name, s.qty])), [['Lait', 3]]);
    assert.ok((await page.innerText('#grand-frais-aisles-container')).includes('×3'));
    assert.equal(await page.evaluate(() => state.stapleHistory.Lait.n), 3, 'habituels mémorisés');
    assert.ok(!(await page.innerText('#staple-habituals')).includes('Lait'), 'déjà dans la liste : pas proposé');

    // Hors ligne : bandeau explicite
    await ctx.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await page.waitForFunction(() => !document.getElementById('banner-status').classList.contains('hidden'));
    await ctx.setOffline(false);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : planning vide accueillant, pastilles, rayon « tout cocher », filtres d\'historique, recherches récentes, budget', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    await page.addInitScript(() => { if (!localStorage.getItem('s')) { localStorage.setItem('s', '1'); localStorage.setItem('gamelle_plan', '[]'); } });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);

    // Planning vide : grand bouton « Composer mes 7 repas »
    assert.ok(await page.isVisible('#btn-empty-compose'));
    assert.ok(!(await page.isVisible('#btn-add-meal-slot')), "pas d'en-tête « 0 repas »");
    await page.click('#btn-empty-compose');
    assert.ok(await page.isVisible('#gen-body'), 'ouvre « Composer mes 7 repas »');
    await page.evaluate(() => { state.plan = state.recipes.slice(0, 4).map((r) => r.id); saveToLocalStorage(); renderAll(); document.getElementById('generate-modal').classList.add('hidden'); });
    assert.equal(await page.locator('.meal-dot').count(), 4, 'une pastille par repas');
    await page.click('.meal-dot >> nth=3');

    // Courses : compteur par rayon, tout cocher, rayon terminé
    await page.evaluate(() => switchTab('tab-courses'));
    assert.match(await page.innerText('.rayon-head >> nth=0'), /\b0\/\d+/);
    await page.click('.rayon-checkall >> nth=0');
    assert.match(await page.innerText('.rayon-head >> nth=0'), /Terminé/);
    await page.click('.rayon-checkall >> nth=0'); // décoche
    assert.match(await page.innerText('.rayon-head >> nth=0'), /\b0\/\d+/);

    // Rayon réduit : seuls les articles cochés disparaissent
    const rows = page.locator('#grand-frais-aisles-container .ios-card:has(.rayon-head) >> nth=0').locator('.grocery-row');
    const total = await rows.count();
    await rows.nth(0).locator('.grocery-check').click();
    await page.click('.rayon-head >> nth=0');
    assert.equal(await rows.count(), total - 1);
    assert.equal(await rows.locator('.grocery-check:checked').count(), 0);
    await page.click('.rayon-head >> nth=0');
    assert.equal(await rows.count(), total);
    await page.click('.rayon-checkall >> nth=0');
    await page.click('.rayon-checkall >> nth=0'); // tout décoché pour la suite

    // Historique : jamais cuisiné / cuisiné récemment
    const id = await page.evaluate(() => state.plan[0]);
    await page.evaluate((i) => setNote(i, { cooked: Date.now() }), id);
    await page.evaluate(() => switchTab('tab-recettes'));
    await page.evaluate(() => { state.activeFilter = 'recent'; renderCatalog(true); });
    assert.equal(await page.evaluate(() => catalogFiltered.length), 1);
    await page.evaluate(() => { state.activeFilter = 'jamais'; renderCatalog(true); });
    assert.equal(await page.evaluate(() => catalogFiltered.length), (await page.evaluate(() => state.recipes.length)) - 1);
    await page.evaluate(() => { state.activeFilter = 'all'; renderCatalog(true); });

    // Recherche récente mémorisée
    await page.fill('#recipe-search-input', 'poulet');
    await page.press('#recipe-search-input', 'Enter');
    await page.fill('#recipe-search-input', '');
    await page.dispatchEvent('#recipe-search-input', 'input');
    await page.waitForFunction(() => !document.getElementById('recent-searches').classList.contains('hidden'));
    assert.match(await page.innerText('#recent-searches'), /poulet/);

    // Budget : deux tickets → moyenne affichée
    await page.evaluate(() => { const D = 86400000; state.trips = [{ t: Date.now() - 14 * D, total: 60, est: 50, items: 20 }, { t: Date.now() - 7 * D, total: 70, est: 55, items: 22 }, { t: Date.now(), total: 65, est: 52, items: 21 }]; saveToLocalStorage(); renderGroceries(); });
    assert.match(await page.textContent('#budget-card-body'), /65 €\s*ticket moyen.*par semaine/s);
    // v88 : carte repliée par défaut, résumé visible ; 3 barres (une par ticket)
    assert.equal(await page.evaluate(() => document.getElementById('budget-card').open), false);
    assert.match(await page.textContent('#budget-summary'), /≈ \d+ € par semaine/);
    assert.equal(await page.$$eval('#budget-card-body .bud-col', (e) => e.length), 3);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

// ------------------------------------------------------------------------------------------------
// Scanner de codes-barres (ZXing embarqué) et lecture OCR d'un ticket, dans un vrai navigateur.
// (La caméra en direct ne peut pas être testée ici ; on teste le décodage d'une image de code-barres.)
// ------------------------------------------------------------------------------------------------

test('navigateur : photo d\'un ticket → lecture OCR → relecture → prix réels et statistiques', { skip: !chromium && 'Playwright non installé', timeout: 240000 }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    // Ticket « photographié » : texte monospace noir sur fond blanc (rendu par le navigateur)
    const png = await page.evaluate(() => {
      const lines = ['GRAND FRAIS', 'RUE DES LILAS PARIS', '22/11/2026 18:42', '', 'POULET FERMIER                12,40', '1,240 kg x 9,99 EUR/kg', 'COURGETTES                     2,10', 'TOMATES GRAPPE                 3,45',
        'CREME FRAICHE EPAISSE          1,89', 'LAIT DEMI ECREME               2,30', '', 'TOTAL A PAYER                 22,14', 'CB SANS CONTACT               22,14'];
      const c = document.createElement('canvas'); c.width = 900; c.height = 60 + lines.length * 46;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#111'; x.font = 'bold 30px "DejaVu Sans Mono", monospace';
      lines.forEach((l, i) => x.fillText(l, 30, 55 + i * 46));
      return c.toDataURL('image/png').split(',')[1];
    });
    await page.evaluate(() => { switchTab('tab-courses'); openTicketModal(); });
    await page.setInputFiles('#ticket-file-lib', { name: 'ticket.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await page.waitForSelector('#ticket-total', { timeout: 200000 });
    assert.equal(await page.inputValue('#ticket-total'), '22,14', 'total lu');
    const names = await page.$$eval('.ticket-line', (els) => els.length);
    assert.ok(names >= 4, `lignes lues : ${names}`);
    await page.click('#btn-ticket-save');
    const saved = await page.evaluate(() => ({ trips: state.trips, book: state.priceBook }));
    assert.equal(saved.trips.length, 1);
    assert.equal(saved.trips[0].total, 22.14);
    assert.ok(Object.keys(saved.book).length >= 3, 'prix retenus : ' + Object.keys(saved.book).join(', '));
    assert.ok(!(await page.isVisible('#ticket-modal')), 'fenêtre fermée');
    await page.evaluate(() => { const D = 86400000; state.trips.unshift({ t: Date.now() - 8 * D, total: 50, est: 40, items: 10, r: {} }); saveToLocalStorage(); renderGroceries(); });
    const card = await page.textContent('#budget-card-body');
    assert.match(card, /Dépenses par rayon/);
    assert.match(card, /achats fréquents/i);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : ticket PDF (texte lu directement) → vrai ticket Grand Frais : total, remises, rayons et prix au kilo', { skip: !chromium && 'Playwright non installé', timeout: 120000 }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    // PDF fabriqué à partir du texte du vrai ticket (un navigateur sait imprimer un PDF avec du texte sélectionnable)
    const text = fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'ticket-grand-frais.txt'), 'utf8');
    const pdf = await printPdf(`<pre style="font:12px monospace;margin:20px">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`, { width: '9cm', height: '40cm', printBackground: true });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    await page.evaluate(() => { switchTab('tab-courses'); openTicketModal(); });
    await page.setInputFiles('#ticket-file-lib', { name: 'ticket.pdf', mimeType: 'application/pdf', buffer: pdf });
    await page.waitForSelector('#ticket-total', { timeout: 60000 });
    assert.equal(await page.inputValue('#ticket-total'), '110,25');
    assert.ok((await page.$$eval('.ticket-line', (e) => e.length)) >= 40, 'lignes lues');
    assert.ok((await page.innerText('#ticket-body')).includes('17,99 €/kg'), 'prix au kilo affiché');
    await page.click('#btn-ticket-save');
    const saved = await page.evaluate(() => ({ trip: state.trips[0], book: state.priceBook }));
    assert.equal(saved.trip.total, 110.25);
    assert.deepEqual(saved.trip.r, { cremerie: 41.87, 'fruits-legumes': 19.78, boucherie: 33.96, epicerie: 14.64 }, 'dépenses par rayon = sous-totaux du ticket');
    assert.equal(saved.book['tomates fraîches'].kg, 2.99);
    assert.equal(saved.book['cheddar râpé'].kg, 17.07);
    assert.ok(Object.keys(saved.book).length >= 15, 'prix appris : ' + Object.keys(saved.book).length);
    assert.match(await page.textContent('#budget-card-body'), /Dépenses par rayon/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

// ------------------------------------------------------------------------------------------------
// Coût des repas, budget, pack hebdomadaire, restes à consommer, équilibre de la semaine, accueil
// ------------------------------------------------------------------------------------------------
test('navigateur : prix par repas, « pas cher » réel, menu sous budget, équilibre de la semaine', { skip: !chromium && 'Playwright non installé', timeout: 90000 }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    // les coûts de tout le catalogue sont calculés en tâche de fond
    await page.waitForFunction(() => state.recipes.every((r) => costCache[r.id] != null), null, { timeout: 60000 });
    const stats = await page.evaluate(() => {
      const pp = state.recipes.map((r) => recipePP(r)).sort((a, b) => a - b);
      const cheap = state.recipes.filter((r) => r.isBudget).length;
      return { med: pp[Math.floor(pp.length / 2)], cheap, total: state.recipes.length, cheapOk: state.recipes.filter((r) => r.isBudget).every((r) => recipePP(r) <= CHEAP_PP + 1e-9) };
    });
    assert.ok(stats.med > 2 && stats.med < 3.6, `médiane ${stats.med}`);
    assert.ok(stats.cheapOk, '« pas cher » = au plus 2,20 € la portion');
    assert.ok(stats.cheap > stats.total * 0.2 && stats.cheap < stats.total * 0.6, `pas cher : ${stats.cheap}/${stats.total}`);

    // prix affiché sur les cartes et dans le planning
    await page.evaluate(() => switchTab('tab-recettes'));
    assert.match(await page.innerText('#recipes-catalog-grid'), /€\/portion/);
    // pastille de temps verte pour les recettes rapides (20 min ou moins)
    const chips = await page.$$eval('#recipes-catalog-grid .card-chips', (els) => els.map((e) => { const [time] = e.querySelectorAll('.card-chip'); return [parseInt(time.textContent, 10), time.classList.contains('is-cheap')]; }));
    assert.ok(chips.length > 5 && chips.every(([m, green]) => green === (m <= 20)), 'vert si ≤ 20 min');
    await page.evaluate(() => switchTab('tab-planning'));
    assert.match(await page.innerText('#weekly-days-list'), /sélectionnés? · ≈ \d+/);

    // Un repas « gardé » (déjà acheté) n'affiche plus son prix, et le total du menu l'exclut
    const lockInfo = await page.evaluate(() => { state.lockedSlots = []; renderPlanning(); const before = document.getElementById('weekly-days-list').innerText; state.lockedSlots = [0, 1]; renderPlanning(); return { before, after: document.getElementById('weekly-days-list').innerText }; });
    assert.equal((lockInfo.before.match(/≈ \d/g) || []).length, 8, 'total + 7 repas');
    assert.equal((lockInfo.after.match(/≈ \d/g) || []).length, 6, 'total + 5 repas : les 2 gardés sans prix');
    await page.evaluate(() => { state.lockedSlots = state.plan.map((_, i) => i); renderPlanning(); });
    assert.ok(!/≈ \d/.test(await page.innerText('#weekly-days-list')), 'tout est acheté : accueil propre');
    await page.evaluate(() => { state.lockedSlots = []; renderPlanning(); });
    // prix par portion toujours dans la fiche et dans les résultats de recherche
    await page.evaluate(() => { state.lockedSlots = [0]; saveToLocalStorage(); openRecipeDetail(state.plan[0]); });
    assert.match(await page.innerText('#detail-tile-cost'), /\d,\d\d €\s+la portion/);
    await page.evaluate(() => { document.getElementById('recipe-detail-modal').classList.add('hidden'); state.lockedSlots = []; state.searchQuery = 'poulet'; switchTab('tab-recettes'); renderCatalog(true); });
    assert.ok((await page.innerText('#recipes-catalog-grid')).match(/€\/portion/g).length >= 5, 'prix par portion dans la recherche');
    await page.evaluate(() => { state.searchQuery = ''; });

    // « 7 repas à moins de 45 € » (4 portions)
    const cost = await page.evaluate(() => {
      state.portions = 4; state.lockedSlots = [];
      generateBalancedWeek(true, { budgetMax: 45 });
      return { n: state.plan.length, total: state.plan.reduce((s, id) => s + recipeMealCost(state.recipes.find((r) => r.id === id)), 0), msg: state._budgetMsg };
    });
    assert.equal(cost.n, 7);
    assert.ok(cost.total <= 45.01, `coût ${cost.total}`);
    assert.match(cost.msg, /Menu à ≈ \d+/);
    const hard = await page.evaluate(() => { generateBalancedWeek(true, { budgetMax: 10 }); return state._budgetMsg; });
    assert.match(hard, /Impossible sous 10 €/);

    // équilibre de la semaine
    await page.evaluate(() => { generateBalancedWeek(true, {}); });
    const box = await page.innerText('#week-balance');
    assert.match(box, /Équilibre de vos 7 repas/);
    assert.match(box, /Protéines/); assert.match(box, /Légumes et fruits/);

    // budget dans la fenêtre « Composer mes 7 repas »
    await page.evaluate(() => switchTab('tab-planning'));
    await page.click('#btn-generate-menu');
    await page.fill('#gen-budget', '55');
    assert.equal(await page.evaluate(() => genDraft.budgetMax), 55);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : pack de la semaine, prix des produits courants (bananes…) et restes à consommer après un ticket', { skip: !chromium && 'Playwright non installé', timeout: 120000 }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);

    // 1. Ticket PDF réel → carnet de prix (plus de placard depuis v87)
    const text = fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'ticket-grand-frais.txt'), 'utf8');
    const pdf = await printPdf(`<pre style="font:12px monospace;margin:20px">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`, { width: '9cm', height: '40cm' });
    await page.evaluate(() => { switchTab('tab-courses'); openTicketModal(); });
    await page.setInputFiles('#ticket-file-lib', { name: 'ticket.pdf', mimeType: 'application/pdf', buffer: pdf });
    await page.waitForSelector('#ticket-total', { timeout: 60000 });
    await page.click('#btn-ticket-save');
    const st = await page.evaluate(() => ({ pantry: localStorage.getItem('gamelle_pantry'), book: Object.keys(state.priceBook) }));
    assert.equal(st.pantry, null, 'rien n\'entre au placard');
    assert.ok(st.book.includes('banane'), 'la banane (hors recettes) a un prix : ' + st.book.join(','));

    // 2. Plus de bandeau « À finir bientôt » sur l'accueil
    await page.evaluate(() => switchTab('tab-planning'));
    assert.ok(!(await page.evaluate(() => !!document.getElementById('expiry-banner'))));

    // 3. Les bananes ont un prix réel : elles montent le panier
    await page.evaluate(() => { switchTab('tab-courses'); state.staples = []; saveToLocalStorage(); renderGroceries(); });
    const before = await page.innerText('#courses-budget-label');
    await page.evaluate(() => { addStaple('Bananes', 7); });
    const after = await page.innerText('#courses-budget-label');
    assert.notEqual(before, after);
    assert.match(after, /produits courants/);
    assert.match(await page.innerText('#grand-frais-aisles-container'), /≈ 1\,0\d? €|≈ 1 €/);

    // 4. Pack de la semaine
    await page.evaluate(() => { state.staples = []; saveToLocalStorage(); renderGroceries(); });
    await page.click('#btn-add-pack'); // pack vide → éditeur avec le pack proposé
    assert.ok(await page.isVisible('#pack-modal'));
    assert.match(await page.inputValue('.pack-name >> nth=0'), /Bananes/);
    await page.click('#btn-pack-save');
    assert.equal(await page.evaluate(() => state.weeklyPack.length), 6);
    await page.click('#btn-add-pack');
    const names = await page.evaluate(() => state.staples.map((s) => `${s.name}×${s.qty}`));
    assert.ok(names.includes('Bananes×7') && names.length === 6, names.join());
    await page.click('#btn-add-pack'); // 2e fois : les quantités s'additionnent
    assert.equal(await page.evaluate(() => state.staples.find((s) => s.name === 'Bananes').qty), 14);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : accueil en 3 étapes au premier lancement seulement', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => { if (!sessionStorage.getItem('fresh')) { sessionStorage.setItem('fresh', '1'); localStorage.clear(); } });
    await page.goto(url);
    await page.waitForSelector('#onboarding-modal:not(.hidden)');
    assert.match(await page.innerText('#onboarding-body'), /cuisinez à deux/);
    await page.click('#ob-create');
    assert.match(await page.innerText('#ob-msg'), /Votre code : FOYER-/);
    await page.click('#ob-next');
    assert.match(await page.innerText('#onboarding-body'), /Quelles épices/);
    await page.click('[data-spices="none"]');
    await page.click('#ob-next');
    await page.click('[data-regime="noPork"]');
    await page.click('#ob-next'); // Terminer
    await page.waitForSelector('#onboarding-modal', { state: 'hidden' });
    const r = await page.evaluate(() => ({ spices: state.spices, f: state.genFilters, code: state.householdCode, plan: state.plan.map((id) => GL.containsPork(state.recipes.find((x) => x.id === id))) }));
    assert.deepEqual(r.spices, []);
    assert.equal(r.f.noPork, true);
    assert.match(r.code, /^FOYER-/);
    assert.ok(r.plan.length === 7 && r.plan.every((p) => !p), 'le menu d\'exemple respecte « sans porc »');
    // 2e ouverture : plus d'accueil, et les données sont conservées
    await page.reload();
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    assert.ok(!(await page.isVisible('#onboarding-modal')));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : un utilisateur existant ne voit jamais l\'accueil et ses données ne bougent pas', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    await page.addInitScript(() => { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.clear(); localStorage.setItem('gamelle_plan', JSON.stringify(['poulet-mafe-riz'])); localStorage.setItem('gamelle_spices', JSON.stringify(['Cumin en poudre'])); } });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    assert.ok(!(await page.isVisible('#onboarding-modal')));
    assert.deepEqual(await page.evaluate(() => [state.plan, state.spices]), [['poulet-mafe-riz'], ['Cumin en poudre']]);
    assert.equal(await page.evaluate(() => localStorage.getItem('gamelle_onboarded')), '1');
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : bandeau seulement dans Planning, fiche recette (pastilles, liste unique triée), plus de sons ni de notifications', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    // bandeau « Gamelle & Panier · parts » : Planning seulement
    assert.ok(await page.isVisible('header'));
    for (const tab of ['tab-courses', 'tab-recettes', 'tab-partager']) {
      await page.evaluate((t) => switchTab(t), tab);
      assert.ok(!(await page.isVisible('header')), `bandeau masqué dans ${tab}`);
    }
    await page.evaluate(() => switchTab('tab-planning'));
    assert.ok(await page.isVisible('header'));
    // Réglages : ni « sons et vibrations » ni notifications
    await page.evaluate(() => switchTab('tab-partager'));
    const settings = await page.innerText('#tab-partager');
    assert.ok(!/Sons et vibrations/i.test(settings) && !/Recevoir ces notifications|app ntfy|Prévenir l'autre téléphone/i.test(settings), 'réglages épurés');
    // Fiche recette : 3 tuiles égales (temps, prix par portion, prix du plat), liste d'ingrédients unique et triée
    await page.evaluate(() => { switchTab('tab-planning'); state.detailPortions = null; state.portions = 4; openRecipeDetail('poulet-mafe-riz'); });
    const chips = await page.$$eval('#detail-recipe-time, #detail-recipe-cost, #detail-recipe-total', (els) => els.map((e) => [e.textContent.trim(), Math.round(e.closest('.meta-tile').getBoundingClientRect().top), Math.round(e.closest('.meta-tile').getBoundingClientRect().width)]));
    assert.match(chips[0][0], /^\d+ min$/); assert.match(chips[1][0], /^\d+,\d\d €$/); assert.match(chips[2][0], /^\d+,\d\d €$/);
    assert.ok(chips.every((c) => c[1] === chips[0][1] && Math.abs(c[2] - chips[0][2]) <= 1), 'tuiles alignées et de même largeur : ' + JSON.stringify(chips));
    const tot0 = chips[2][0];
    const n0 = await page.evaluate(() => detailPortionsFor('poulet-mafe-riz'));
    await page.click('#btn-detail-portion-plus'); await page.click('#btn-detail-portion-plus');
    const after = await page.evaluate((n) => [document.getElementById('detail-recipe-portions').textContent, document.getElementById('detail-recipe-total').textContent, money(recipePP(state.recipes.find((r) => r.id === 'poulet-mafe-riz')) * (n + 2)) + ' €'], n0);
    assert.equal(after[0], (n0 + 2) + ' portions'); assert.equal(after[1], after[2], 'prix du plat recalculé : ' + tot0 + ' → ' + after[1]);
    await page.evaluate((n) => setDetailPortions('poulet-mafe-riz', n), n0);
    assert.ok(!/pour \d/.test(await page.innerText('#detail-recipe-cost')), 'plus de « pour N »');
    const names = await page.$$eval('#detail-ingredients-list .font-medium', (els) => els.map((e) => e.textContent.trim()));
    assert.equal(await page.$$eval('#detail-ingredients-list > div', (e) => e.length), 1, 'une seule liste, sans titres de rayons');
    const order = await page.evaluate(() => [...document.querySelectorAll('#detail-ingredients-list .font-medium')].map((e) => e.textContent.trim()));
    const idx = (re) => order.findIndex((n) => re.test(n));
    assert.ok(idx(/riz/i) < idx(/huile|bouillon|curry|paprika|épice/i) || idx(/huile|bouillon|curry|paprika|épice/i) === -1, 'féculent avant épices : ' + order.join(' | '));
    assert.ok(idx(/poulet/i) < order.length - 1 && idx(/poulet/i) <= 1, 'la viande est tout en haut : ' + order.join(' | '));
    assert.ok(names.length >= 5);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : « Chloé a ajouté Lait… » à la réception d\'une synchro, prénom dans les réglages, nutrition en 3 colonnes', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    // prénom (réglages) : mémorisé et envoyé avec la synchro
    await page.evaluate(() => switchTab('tab-partager'));
    await page.click('#share-card > summary'); // v88 : carte repliée par défaut
    await page.fill('#member-name', 'Chloé'); await page.dispatchEvent('#member-name', 'change');
    assert.equal(await page.evaluate(() => [localStorage.getItem('gamelle_member_name'), buildSyncPayload().by]).then((r) => r.join()), 'Chloé,Chloé');
    // synchro reçue de l'autre téléphone : 1er échange = silencieux, ensuite = annonce
    const other = (extra) => page.evaluate((x) => {
      state.householdCode = 'FOYER-TEST-AAAA-BBBB';
      const p = { ...buildSyncPayload(), senderId: 'autre', by: 'Paul', timestamp: Date.now() + (window.__t = (window.__t || 1000) + 1000), ...x };
      return handleIncomingSync(p);
    }, extra);
    await page.evaluate(() => { state.joinReceived = false; state.lastSyncTimestamp = 0; });
    await other({ staples: [{ id: 's1', name: 'Pain', checked: false, qty: 1 }] });
    assert.ok(await page.evaluate(() => document.getElementById('banner-activity').classList.contains('hidden')), 'premier échange : pas d\'annonce');
    const withMore = await page.evaluate(() => state.staples.concat([{ id: 's2', name: 'Lait', checked: false, qty: 1 }, { id: 's3', name: 'Avoine', checked: false, qty: 1 }]));
    await other({ staples: withMore });
    assert.equal(await page.innerText('#banner-activity-text'), 'Paul a ajouté Lait, Avoine à la liste de courses');
    await page.click('#btn-banner-activity');
    assert.ok(await page.evaluate(() => document.getElementById('banner-activity').classList.contains('hidden')));
    // nutrition : calories en tête, 3 valeurs sur une ligne
    await page.evaluate(() => { switchTab('tab-planning'); openRecipeDetail('poulet-mafe-riz'); });
    const tops = await page.$$eval('#detail-nutrition .grid > div', (els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    assert.equal(tops.length, 3); assert.ok(tops.every((t) => t === tops[0]), 'protéines, glucides, lipides sur une ligne');
    assert.match(await page.innerText('#detail-nutrition'), /kcal/);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('mise en page : les boutons du bas des fenêtres gardent une marge pour les coins arrondis de l\'iPhone', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    await page.evaluate(() => openRecipeDetail('poulet-mafe-riz'));
    await page.waitForTimeout(700); // fin de l'animation d'ouverture
    const pad = await page.$eval('#btn-detail-add-to-plan', (b) => { const s = getComputedStyle(b.parentElement); return [parseFloat(s.paddingLeft), parseFloat(s.paddingBottom)]; });
    assert.ok(pad[0] >= 24, `marge latérale ${pad[0]}`);
    assert.ok(pad[1] >= 28, `marge basse ${pad[1]}`);
    const r = await page.$eval('#btn-detail-add-to-plan', (b) => { const x = b.getBoundingClientRect(); return [Math.round(x.left), Math.round(innerHeight - x.bottom)]; });
    assert.ok(r[0] >= 24 && r[1] >= 28, `bouton à ${r[0]} px du bord gauche, ${r[1]} px du bas`);
  } finally { await browser.close(); srv.close(); }
});

test('équilibre de la semaine : la barre se remplit et passe au vert quand le repère est atteint', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    await page.evaluate(() => { state.plan = state.recipes.filter((r) => nutritionOf(r).perPortion.protein >= 34).slice(0, 4).map((r) => r.id); renderPlanning(); });
    const bars = await page.$$eval('#week-balance .h-2 > div', (els) => els.map((e) => ({ w: e.getBoundingClientRect().width, full: e.parentElement.getBoundingClientRect().width, bg: getComputedStyle(e).backgroundColor })));
    assert.equal(bars.length, 2);
    assert.ok(bars[0].w > 0 && Math.abs(bars[0].w - bars[0].full) < 1, 'protéines au repère : barre pleine');
    assert.equal(bars[0].bg, 'rgb(16, 185, 129)', 'verte');
    assert.ok(bars.every((b) => b.w > 0), 'aucune barre vide');
  } finally { await browser.close(); srv.close(); }
});

test('minuteur : écran plein à la fin, sonnerie répétée jusqu\'à « C\'est noté », + 1 min, décompte sur l\'heure réelle', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    // Compte les sonneries sans jouer de son
    await page.evaluate(() => { window.__rings = 0; window.playTimerSound = () => { window.__rings++; }; });
    const step = await page.evaluate(() => {
      const r = state.recipes.find((x) => x.steps.some((s) => s.timerMinutes));
      startCookingMode(r.id);
      state.cookingStepIndex = r.steps.findIndex((s) => s.timerMinutes);
      renderCookingStep();
      return state.cookingStepIndex;
    });
    await page.click('#btn-timer-toggle');
    assert.equal(await page.textContent('#btn-timer-toggle').then((t) => t.trim()), 'Pause');
    // Appli « en pause » pendant tout le minuteur : l'heure de fin est déjà passée de 30 s
    await page.evaluate((i) => { state.activeTimers[i].endAt = Date.now() - 30000; }, step);
    await page.waitForSelector('#timer-alarm.show', { timeout: 3000 });
    const label = await page.evaluate((i) => state.cookingRecipe.steps[i].timerLabel, step);
    assert.ok(label && !/^Étape/.test(label), 'nom parlant issu du catalogue');
    assert.equal(await page.textContent('#timer-alarm-title'), label);
    assert.equal(await page.textContent('#timer-alarm-kicker'), `Minuteur terminé · étape ${step + 1}`);
    assert.match(await page.textContent('#timer-alarm-over'), /^00:3\d$/, 'dépassement compté depuis la vraie fin');
    await page.waitForTimeout(2300);
    assert.ok(await page.evaluate(() => window.__rings) >= 2, 'la sonnerie se répète');
    // + 1 min : relance le minuteur, l'écran disparaît
    await page.click('#btn-timer-alarm-plus');
    assert.equal(await page.isVisible('#timer-alarm'), false);
    const t = await page.evaluate((i) => ({ running: state.activeTimers[i].running, left: timerRemaining(state.activeTimers[i]) }), step);
    assert.ok(t.running && t.left > 55 && t.left <= 60, `relancé pour 1 min (${t.left} s)`);
    // Nouvelle fin, puis « C'est noté » : plus de son, minuteur remis à sa durée
    await page.evaluate((i) => { state.activeTimers[i].endAt = Date.now() - 1000; }, step);
    await page.waitForSelector('#timer-alarm.show', { timeout: 3000 });
    await page.click('#btn-timer-alarm-ok');
    const rings = await page.evaluate(() => window.__rings);
    await page.waitForTimeout(2300);
    assert.equal(await page.evaluate(() => window.__rings), rings, 'la sonnerie s\'arrête');
    assert.equal(await page.isVisible('#timer-alarm'), false);
    const after = await page.evaluate((i) => { const x = state.activeTimers[i]; return x.remainingSeconds === x.totalSeconds && !x.running; }, step);
    assert.ok(after, 'minuteur remis à sa durée');
    assert.equal(await page.textContent('#btn-timer-toggle').then((s) => s.trim()), 'Démarrer');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('mode cuisine : en-tête sans photo, « Étape N/T » dans le bouton Précédent, plus de bouton « Écran allumé »', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.route(/img\/recettes\//, (r) => r.abort());
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    const info = await page.evaluate(() => { startCookingMode('poulet-mafe-riz'); return { img: state.cookingRecipe.image, n: state.cookingRecipe.steps.length }; });
    assert.equal(await page.$$eval('#cooking-head img', (l) => l.length), 0, 'pas de photo en haut');
    assert.equal(await page.$eval('#cooking-head', (e) => e.style.backgroundImage), '');
    assert.equal((await page.textContent('#btn-cooking-prev')).replace(/\s+/g, ' ').trim(), `← Précédent Étape 1/${info.n}`);
    assert.ok(await page.$eval('#btn-cooking-prev', (b) => b.disabled));
    await page.click('#btn-cooking-next');
    assert.equal(await page.textContent('#cooking-step-indicator'), `Étape 2/${info.n}`);
    assert.equal(await page.$('#btn-wake-lock'), null);
    // Recette sans photo : pas d'image, fond sombre
    await page.evaluate(() => { const r = { ...state.recipes[0], id: 'sans-photo', image: '' }; state.recipes.push(r); startCookingMode('sans-photo'); });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('« 7 repas » avec des repas gardés (déjà achetés) : ils restent, 7 NOUVEAUX repas sont générés en plus', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    const r = await page.evaluate(() => {
      state.plan = state.recipes.slice(0, 7).map((x) => x.id);
      state.lockedSlots = [4, 1]; // gardés dans le désordre : ils reviennent dans l'ordre du menu
      const keptIds = [state.plan[1], state.plan[4]];
      const out = { runs: [] };
      for (let k = 0; k < 5; k++) {
        generateBalancedWeek(false, {});
        out.runs.push({ n: state.plan.length, locked: state.lockedSlots.slice(), kept: keptIds.every((id, i) => state.plan[state.lockedSlots[i]] === id), unique: new Set(state.plan).size === state.plan.length });
      }
      state.lockedSlots = []; generateBalancedWeek(false, {}); out.none = state.plan.length;
      state.lockedSlots = state.plan.map((_, i) => i); const before = state.plan.length; generateBalancedWeek(false, {}); out.all = [before, state.plan.length];
      return out;
    });
    r.runs.forEach((x) => { assert.equal(x.n, 9, '2 gardés + 7 nouveaux'); assert.deepEqual(x.locked, [0, 1]); assert.ok(x.kept, 'repas gardés intacts'); assert.ok(x.unique, 'sans doublon'); });
    assert.equal(r.none, 7);
    assert.deepEqual(r.all, [7, 14], 'même si tout est gardé, 7 nouveaux repas');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('portions par plat : la fiche d\'un plat du menu ne change que ce plat ; l\'en-tête s\'applique à tous (v80)', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('gamelle_onboarded', '1'));
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    const ids = await page.evaluate(() => { state.plan = ['poulet-mafe-riz', 'curry-butternut-pois-chiches']; state.lockedSlots = []; state.portions = 4; state.mealPortions = {}; saveToLocalStorage(); renderAll(); return state.plan; });
    const riz = () => page.evaluate(() => { const g = computeGroceries().find((x) => /^riz blanc/i.test(x.name)); return g ? g.quantity : null; });
    const riz4 = await riz();
    assert.ok(riz4 > 0, `riz basmati dans les courses (${riz4})`);
    await page.evaluate((id) => openRecipeDetail(id), ids[0]);
    await page.click('#btn-detail-portion-plus'); await page.click('#btn-detail-portion-plus');
    assert.equal(await page.textContent('#detail-recipe-portions'), '6 portions');
    assert.equal(await page.textContent('#current-portions-badge'), '4 parts', 'le nombre par défaut ne bouge pas');
    const st = await page.evaluate(() => ({ meal: { ...state.mealPortions }, saved: JSON.parse(localStorage.getItem('gamelle_meal_portions')), other: mealPortionsFor('curry-butternut-pois-chiches'), cost: recipeMealCost(state.recipes.find((r) => r.id === 'poulet-mafe-riz')) / recipePP(state.recipes.find((r) => r.id === 'poulet-mafe-riz')) }));
    assert.deepEqual(st.meal, { [ids[0]]: 6 }); assert.deepEqual(st.saved, { [ids[0]]: 6 });
    assert.equal(st.other, 4, 'l\'autre plat reste à 4');
    assert.ok(Math.abs(st.cost - 6) < 1e-9, 'coût du repas sur 6 portions');
    assert.equal((await riz()) - riz4, 140, 'courses : seul le riz du mafé passe de 280 g à 420 g (le curry reste à 4 portions)');
    // Plat hors menu : réglage d'affichage seulement
    await page.evaluate(() => openRecipeDetail('pad-thai-crevettes-cacahuetes'));
    assert.equal(await page.textContent('#detail-recipe-portions'), '4 portions');
    await page.click('#btn-detail-portion-minus');
    assert.equal(await page.textContent('#detail-recipe-portions'), '3 portions');
    assert.deepEqual(await page.evaluate(() => state.mealPortions), { [ids[0]]: 6 }, 'rien d\'enregistré pour un plat hors menu');
    // En-tête : s'applique à tous, efface les réglages par plat
    await page.evaluate(() => document.getElementById('recipe-detail-modal').classList.add('hidden'));
    await page.click('#btn-portion-plus');
    assert.deepEqual(await page.evaluate(() => [state.portions, state.mealPortions, mealPortionsFor('poulet-mafe-riz')]), [5, {}, 5]);
    // Plat retiré du menu : son réglage disparaît
    await page.evaluate(() => { state.mealPortions = { 'poulet-mafe-riz': 2 }; state.plan = ['curry-butternut-pois-chiches']; saveToLocalStorage(); });
    assert.deepEqual(await page.evaluate(() => state.mealPortions), {});
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('fiche recette : glisser vers le bas la ferme, un petit glissé la remet en place (v80)', { skip: (!chromium && 'Playwright non installé') || (process.env.GAMELLE_BROWSER === 'webkit' && 'WebKit de bureau ne simule pas le toucher (new Touch interdit) : à vérifier sur l\'iPhone') }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', hasTouch: true, isMobile: true })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('gamelle_onboarded', '1'));
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    // Glissé simulé : touchstart → touchmove (par pas) → touchend, sur un élément de la fiche
    const swipe = (sel, dist, steps = 8, ms = 25) => page.evaluate(async ([sel, dist, steps, ms]) => {
      const el = document.querySelector(sel); const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + 30;
      const t = (yy) => new Touch({ identifier: 1, target: el, clientX: x, clientY: yy });
      el.dispatchEvent(new TouchEvent('touchstart', { touches: [t(y)], changedTouches: [t(y)], bubbles: true, cancelable: true }));
      for (let i = 1; i <= steps; i++) { await new Promise((r) => setTimeout(r, ms)); const yy = y + dist * i / steps; el.dispatchEvent(new TouchEvent('touchmove', { touches: [t(yy)], changedTouches: [t(yy)], bubbles: true, cancelable: true })); }
      el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(y + dist)], bubbles: true, cancelable: true }));
    }, [sel, dist, steps, ms]);
    const hidden = () => page.$eval('#recipe-detail-modal', (m) => m.classList.contains('hidden'));
    await page.evaluate(() => openRecipeDetail('poulet-mafe-riz'));
    await swipe('.detail-head', 60, 8, 60); // petit glissé lent : reste ouverte
    await page.waitForTimeout(300);
    assert.equal(await hidden(), false, 'petit glissé : la fiche reste');
    assert.equal(await page.$eval('#recipe-detail-modal > div', (d) => d.style.transform), '');
    await swipe('.detail-head', 220); // grand glissé : fermée
    await page.waitForTimeout(350);
    assert.equal(await hidden(), true, 'grand glissé : la fiche se ferme');
    // Contenu défilé : glisser vers le bas fait défiler, ne ferme pas
    await page.evaluate(() => openRecipeDetail('poulet-mafe-riz'));
    await page.waitForTimeout(300);
    await page.$eval('#recipe-detail-modal .overflow-y-auto', (s) => { s.scrollTop = 200; });
    await swipe('#detail-ingredients-list', 220);
    await page.waitForTimeout(350);
    assert.equal(await hidden(), false, 'contenu défilé : pas de fermeture');
    // Revenue en haut du contenu : glisser ferme
    await page.$eval('#recipe-detail-modal .overflow-y-auto', (s) => { s.scrollTop = 0; });
    await swipe('#detail-ingredients-list', 220);
    await page.waitForTimeout(350);
    assert.equal(await hidden(), true, 'contenu en haut : fermeture');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('équilibre des repas : seuls les repas non gardés comptent (v81)', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('gamelle_onboarded', '1'));
    await page.goto(url);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    const title = () => page.evaluate(() => { const b = document.getElementById('week-balance'); return b.classList.contains('hidden') ? null : b.querySelector('h3').textContent; });
    await page.evaluate(() => { state.plan = ['poulet-mafe-riz', 'curry-butternut-pois-chiches', 'paupiettes-de-dinde-pommes-de-terre-legumes']; state.lockedSlots = []; saveToLocalStorage(); renderAll(); });
    assert.equal(await title(), 'Équilibre de vos 3 repas');
    await page.evaluate(() => toggleLockSlot(0));
    assert.equal(await title(), 'Équilibre de vos 2 repas', 'le repas gardé ne compte plus');
    await page.evaluate(() => toggleLockSlot(1));
    assert.equal(await title(), null, 'un seul repas non gardé : bloc masqué (2 repas minimum)');
    await page.evaluate(() => { toggleLockSlot(0); toggleLockSlot(1); });
    assert.equal(await title(), 'Équilibre de vos 3 repas');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});

test('son de fin de minuteur « marimba » : 4 notes jouées sans erreur (v82)', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const url = `http://localhost:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    const logs = [];
    page.on('pageerror', (e) => logs.push(e.message));
    page.on('console', (m) => { if (/Audio not allowed/.test(m.text())) logs.push(m.text()); });
    await page.addInitScript(() => {
      // Compte les notes (fréquences de base) demandées au moteur audio
      window.__freqs = [];
      const orig = (window.AudioContext || window.webkitAudioContext).prototype.createOscillator;
      AudioContext.prototype.createOscillator = function () { const o = orig.call(this); const set = o.frequency.setValueAtTime.bind(o.frequency); o.frequency.setValueAtTime = (v, t) => { window.__freqs.push(Math.round(v)); return set(v, t); }; return o; };
      localStorage.setItem('gamelle_onboarded', '1');
    });
    await page.goto(url);
    await page.waitForFunction(() => typeof playTimerSound === 'function');
    const f = await page.evaluate(() => { playTimerSound(); return window.__freqs; });
    assert.deepEqual(f.filter((x) => [784, 988, 1175, 1568].includes(x)), [784, 988, 1175, 1568], 'Sol-Si-Ré-Sol');
    assert.equal(f.length, 12, '4 notes × 3 harmoniques');
    assert.deepEqual(logs, []);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : la barre d\'onglets se réduit en descendant et revient en remontant', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block' })).newPage();
    await page.goto(`http://localhost:${srv.address().port}/index.html`);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    await page.evaluate(() => switchTab('tab-recettes'));
    const at = async (y) => {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      // attendre la fin de l'animation : deux mesures identiques à 150 ms d'écart
      let prev = '';
      for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(150);
        const now = await page.evaluate(() => { const n = document.getElementById('bottom-nav'); const l = n.querySelector('.nav-lens').getBoundingClientRect(); return n.className + n.getBoundingClientRect().width + n.getBoundingClientRect().height + l.left + l.height + l.width + getComputedStyle(n.querySelector('.nav-tab-btn span')).opacity; });
        if (now === prev) break; prev = now;
      }
      return page.evaluate(() => {
        const n = document.getElementById('bottom-nav'), r = n.getBoundingClientRect(), b = n.querySelector('.nav-tab-btn.active'), q = b.getBoundingClientRect(), l = n.querySelector('.nav-lens').getBoundingClientRect();
        return { compact: n.classList.contains('is-compact'), w: Math.round(r.width), h: Math.round(r.height), centre: Math.abs(r.left + r.width / 2 - document.documentElement.clientWidth / 2), bh: q.height, bw: q.width, lens: Math.abs(l.left - q.left) + Math.abs(l.width - q.width) + Math.abs(l.height - q.height), haut: l.top - r.top, bas: r.bottom - l.bottom, nom: +getComputedStyle(b.querySelector('span')).opacity };
      });
    };
    const top = await at(0);
    assert.ok(!top.compact && top.nom === 0 && top.h === 52 && top.w >= 330, JSON.stringify(top)); // v93 : façon Instagram, icônes seules
    const down = await at(500);
    assert.ok(down.compact && down.nom === 0 && Math.abs(down.w - 281) <= 6 && down.h === 48, JSON.stringify(down));
    for (const s of [top, down]) assert.ok(s.bh >= 44 && s.bw >= 44, 'zones à toucher');
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#bottom-nav .nav-tab-btn')].every(b => b.innerText.trim() || b.textContent.trim())), 'chaque onglet garde son nom pour VoiceOver');
    for (const s of [top, down]) { assert.ok(s.lens < 1.5, 'pastille sous l\'onglet actif ' + s.lens); assert.ok(s.centre < 1, 'centrée'); assert.ok(Math.abs(s.haut - s.bas) < 0.6 && s.bas >= 1.5, 'bulle centrée en hauteur ' + s.haut + '/' + s.bas); }
    assert.ok((await at(490)).compact, 'un petit tremblement ne la fait pas bouger');
    assert.ok(!(await at(420)).compact, 'revient en remontant');
    await at(900);
    await page.click('#bottom-nav [data-tab="tab-courses"]');
    await page.waitForTimeout(600);
    assert.deepEqual(await page.evaluate(() => [localStorage.getItem('gamelle_tab'), document.getElementById('bottom-nav').classList.contains('is-compact')]), ['tab-courses', false]);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : « Réduire les animations » n\'empêche pas l\'appli de démarrer ; « Choisir un repas » s\'ouvre vite et complet (v99)', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage();
    await page.goto(`http://localhost:${srv.address().port}/index.html`); // avant v99 : « Page crashed » sous WebKit
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    await page.waitForTimeout(800);
    const n = await page.evaluate(() => { openSelectMealModal(0); openSelectMealModal(0); return document.querySelectorAll('#modal-meal-choices-list .ios-card').length; });
    assert.equal(n, 12, 'premiers plats tout de suite');
    await page.waitForFunction(() => document.querySelectorAll('#modal-meal-choices-list .ios-card').length >= state.recipes.length, null, { timeout: 8000 });
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => { const c = [...document.querySelectorAll('#modal-meal-choices-list .ios-card')]; const d = c[c.length - 1]; d.click(); return { n: c.length, total: state.recipes.length, plat: state.plan[0], attendu: state.recipes[state.recipes.length - 1].id, ferme: document.getElementById('select-meal-modal').classList.contains('hidden') }; });
    assert.equal(r.n, r.total, 'chaque plat une seule fois, même rouverte'); assert.equal(r.plat, r.attendu, 'le dernier plat se choisit'); assert.ok(r.ferme);
  } finally { await browser.close(); srv.close(); }
});

test('navigateur : un article coché se décoche si le menu en demande plus ; un repas gardé puis changé rejoint les courses (v99)', { skip: !chromium && 'Playwright non installé' }, async () => {
  const srv = await serve();
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    await page.goto(`http://localhost:${srv.address().port}/index.html`);
    await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
    const P = 'poivrons (rouges ou tricolores)', PORC = 'saute-porc-caramel-poivrons', AUTRE = 'wok-dinde-poivrons-cajou';
    const r = await page.evaluate(async ({ P, PORC, AUTRE }) => {
      const out = {}, coche = () => !!state.checkedGroceries[P];
      const depart = (plan, locked = []) => { state.plan = plan; state.lockedSlots = locked; state.portions = 2; state.mealPortions = {}; state.checkedGroceries = { [P]: true }; saveToLocalStorage(); renderAll(); };
      const choisir = async (slot, id) => {
        openSelectMealModal(slot);
        const titre = state.recipes.find(x => x.id === id).title;
        for (let i = 0; i < 80; i++) {
          const c = [...document.querySelectorAll('#modal-meal-choices-list .ios-card')].find(x => x.querySelector('h4').textContent === titre);
          if (c) { c.click(); return; }
          await new Promise(ok => setTimeout(ok, 100));
        }
        throw new Error('plat introuvable');
      };
      depart([AUTRE]); addRecipeToPlan(PORC); out.ajout = coche();
      const ligne = [...document.querySelectorAll('.grocery-row')].find(x => x.dataset.id === P); out.barre = !!ligne.querySelector('.item-checked');
      depart([AUTRE]); removeMealSlot(0); addRecipeToPlan(PORC); out.retirePuisAjout = coche();
      depart(['saumon-brocolis-teriyaki']); await choisir(0, PORC); out.change = coche();
      depart([PORC], [0]); toggleLockSlot(0); out.remis = coche();
      depart([PORC]); document.getElementById('btn-portion-plus').click(); out.portionsPlus = coche();
      depart([PORC]); setDetailPortions(PORC, 4); out.fichePlus = coche();
      depart([PORC]); document.getElementById('btn-portion-minus').click(); out.portionsMoins = coche();
      depart([PORC]); addRecipeToPlan('saumon-brocolis-teriyaki'); out.sansRapport = coche();
      depart([PORC, AUTRE]); removeMealSlot(1); out.retrait = coche();
      depart(['saumon-brocolis-teriyaki'], [0]); await choisir(0, PORC); out.garde = state.lockedSlots.length; out.dansCourses = computeGroceries().some(i => i.id === P);
      return out;
    }, { P, PORC, AUTRE });
    assert.deepEqual(r, { ajout: false, barre: false, retirePuisAjout: false, change: false, remis: false, portionsPlus: false, fichePlus: false,
      portionsMoins: true, sansRapport: true, retrait: true, garde: 0, dansCourses: true });
  } finally { await browser.close(); srv.close(); }
});
