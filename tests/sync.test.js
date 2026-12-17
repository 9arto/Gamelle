// Synchro du foyer : deux téléphones simulés face à une fausse base Firebase (lecture, écriture, flux en direct).
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let engine = null;
try { engine = require('playwright')[process.env.GAMELLE_BROWSER || 'chromium']; } catch (e) { /* non installé */ }
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };

test('synchro : adresse Firebase renseignée et autorisée par la CSP', () => {
  const url = /'(https:\/\/[^']+)'/.exec(/const SYNC_URL = .*/.exec(fs.readFileSync(path.join(ROOT, 'sync.js'), 'utf8'))[0])[1];
  assert.ok(!url.includes('A-REMPLIR'), 'adresse de la base Firebase à renseigner dans sync.js avant de publier');
  assert.match(url, /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)?\.firebasedatabase\.app$/);
  assert.match(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), /connect-src[^;]*https:\/\/\*\.firebasedatabase\.app/);
});

function fakeFirebase() {
  const db = {}; const streams = []; const urls = []; const ctl = { down: false };
  const srv = http.createServer((req, res) => {
    const u = req.url.split('?')[0];
    const m = /^\/rtdb\/foyers\/([^/.]+)(?:\/(etat|ctrl))?\.json$/.exec(u);
    if (!m) {
      const f = path.join(ROOT, decodeURIComponent(u).replace(/^\/$/, '/index.html'));
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      return res.end(fs.readFileSync(f));
    }
    urls.push(req.url);
    if (ctl.down) { res.writeHead(403); return res.end('{"error":"Permission denied"}'); }
    const [, id, slot] = m;
    if (req.method === 'PUT') {
      let body = '';
      req.on('data', (c) => { body += c; }).on('end', () => {
        const data = JSON.parse(body);
        (db[id] = db[id] || {})[slot] = data;
        streams.filter((s) => s.id === id).forEach((s) => s.res.write(`event: put\ndata: ${JSON.stringify({ path: '/' + slot, data })}\n\n`));
        res.writeHead(204); res.end();
      });
      return;
    }
    if (/event-stream/.test(req.headers.accept || '')) {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      res.write(`event: put\ndata: ${JSON.stringify({ path: '/', data: db[id] || null })}\n\n`);
      streams.push({ id, res }); return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(db[id] || null));
  });
  return new Promise((ok) => srv.listen(0, () => ok({ srv, db, urls, ctl, base: `http://localhost:${srv.address().port}` })));
}

const CODE = 'FOYER-7K2M-9QXD-4TNB';
async function phone(browser, fb, seed) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.addInitScript(({ base, seed }) => {
    window.GAMELLE_SYNC_URL = base + '/rtdb';
    if (localStorage.getItem('seeded')) return;
    localStorage.setItem('seeded', '1'); localStorage.setItem('gamelle_onboarded', '1'); localStorage.setItem('gamelle_plan', '["poulet-mafe-riz"]');
    Object.entries(seed).forEach(([k, v]) => localStorage.setItem(k, v));
  }, { base: fb.base, seed });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) page.errors.push(m.text()); });
  await page.goto(fb.base + '/index.html');
  await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300);
  return page;
}
const staple = (n) => JSON.stringify([{ id: 's-' + n, name: n, checked: false, qty: 1 }]);
const names = (p) => p.evaluate(() => state.staples.map((s) => s.name));
const waitName = (p, n) => p.waitForFunction((x) => state.staples.some((s) => s.name === x), n, { timeout: 8000 });
const add = (p, n) => p.evaluate((x) => { state.staples.push({ id: 's-' + x, name: x, checked: false, qty: 1 }); saveToLocalStorage(); }, n);
const sent = (p) => p.waitForFunction(() => !state.sync.pending && !state.sync.fail, null, { timeout: 8000 });

test('synchro : reprise d\'un foyer existant, direct, panne, changement de code', { skip: !engine && 'Playwright non installé' }, async () => {
  const fb = await fakeFirebase();
  const browser = await engine.launch();
  try {
    const old = Date.now() - 1e6;
    const seed = (n, d) => ({ gamelle_household_code: CODE, gamelle_last_sync: String(old), gamelle_device_id: d, gamelle_staples: staple(n) });
    // Passage de l'ancien service : rien ne part sans réponse
    const a = await phone(browser, fb, seed('Pain', 'dev-a'));
    await a.waitForSelector('.dlg-backdrop');
    assert.match(await a.innerText('.dlg-backdrop'), /Envoyer la liste de ce téléphone/);
    assert.deepEqual(fb.db, {}, 'rien envoyé avant le choix');
    await a.click('.dlg-primary');
    await sent(a);
    const b = await phone(browser, fb, seed('Vieux', 'dev-b'));
    await b.waitForSelector('.dlg-backdrop');
    assert.match(await b.innerText('.dlg-backdrop'), /Reprendre la liste de l'autre téléphone/);
    assert.deepEqual(await names(b), ['Vieux'], 'rien remplacé avant le choix');
    await b.click('.dlg-primary');
    await waitName(b, 'Pain');
    assert.deepEqual(await names(b), ['Pain']);

    // Direct, dans les deux sens
    await add(a, 'Lait'); await waitName(b, 'Lait');
    await add(b, 'Avoine'); await waitName(a, 'Avoine');
    assert.equal(await a.textContent('#sync-summary-badge'), 'En direct');

    // Confidentialité : ni le code ni le contenu ne circulent en clair
    const dump = JSON.stringify(fb.db) + fb.urls.join();
    assert.ok(!/7K2M-9QXD|"staples"|poulet-mafe|s-Avoine/i.test(decodeURIComponent(dump)), 'contenu chiffré, code jamais envoyé');

    // Service en panne : voyant honnête, modification gardée puis envoyée
    fb.ctl.down = true;
    await add(a, 'Beurre');
    await a.waitForFunction(() => state.sync.fail);
    assert.equal(await a.textContent('#sync-summary-badge'), 'En pause');
    assert.ok(await a.evaluate(() => state.sync.pending), 'modification en attente');
    fb.ctl.down = false;
    await a.evaluate(() => retrySync());
    await waitName(b, 'Beurre');
    assert.equal(await a.textContent('#sync-summary-badge'), 'En direct');

    // Retour du réseau sans modification : on lit, on n'écrase pas
    await b.evaluate(() => { state.syncEventSource.close(); });
    await add(a, 'Riz'); await sent(a);
    await b.evaluate(() => { window.dispatchEvent(new Event('online')); });
    await waitName(b, 'Riz');
    assert.ok((await names(a)).includes('Riz'));
    await b.evaluate(() => initHouseholdSync());

    // Un nouveau téléphone qui rejoint reçoit l'état sans l'écraser
    const c = await phone(browser, fb, { gamelle_device_id: 'dev-c', gamelle_staples: staple('Inconnu') });
    await c.evaluate((x) => attemptJoinHousehold(x), CODE);
    await waitName(c, 'Riz');
    assert.ok(!(await names(a)).includes('Inconnu') && !(await names(c)).includes('Inconnu'));

    // Changement de code : les autres suivent, rien n'est perdu
    await a.evaluate(() => { changeHouseholdCode(); });
    await a.click('.dlg-primary');
    await a.waitForFunction((x) => state.householdCode !== x, CODE);
    const fresh = await a.evaluate(() => state.householdCode);
    await b.waitForFunction((x) => state.householdCode === x, fresh, { timeout: 8000 });
    await sent(a); await b.waitForTimeout(800);
    await add(b, 'Sel'); await waitName(a, 'Sel');
    assert.ok(['Pain', 'Lait', 'Avoine', 'Beurre', 'Riz', 'Sel'].every((n, i, l) => l.includes(n)));
    assert.deepEqual((await names(a)).sort(), ['Avoine', 'Beurre', 'Lait', 'Pain', 'Riz', 'Sel']);

    // « Récupérer depuis l'autre téléphone »
    await b.evaluate(() => { state.staples = []; persistLocal(); restoreFromHousehold(); });
    await b.click('.dlg-primary');
    await waitName(b, 'Sel');
    for (const p of [a, b, c]) assert.deepEqual(p.errors, []);
  } finally { await browser.close(); fb.srv.closeAllConnections(); fb.srv.close(); }
});

test('bandeaux : jamais sous l\'heure ni dans la bande floutée de l\'iPhone', { skip: !engine && 'Playwright non installé' }, async () => {
  const fb = await fakeFirebase();
  const browser = await engine.launch();
  try {
    const p = await phone(browser, fb, {});
    await p.addStyleTag({ content: ':root { --safe-top: 75px !important; }' });
    for (const tab of ['tab-courses', 'tab-recettes', 'tab-partager']) {
      for (const id of ['banner-status', 'banner-activity', 'banner-update']) {
        const r = await p.evaluate(([t, b]) => {
          const el = document.getElementById(b); const main = document.querySelector('main');
          switchTab(t); el.classList.remove('hidden');
          const out = { top: el.getBoundingClientRect().top, gap: parseFloat(getComputedStyle(main).paddingTop) };
          el.classList.add('hidden'); out.alone = parseFloat(getComputedStyle(main).paddingTop);
          return out;
        }, [tab, id]);
        assert.ok(r.top >= 75, `${tab} ${id} : ${r.top}px`);
        assert.equal(r.gap, 16, 'pas de double marge'); assert.equal(r.alone, 91, 'sans bandeau, marge inchangée');
      }
    }
  } finally { await browser.close(); fb.srv.closeAllConnections(); fb.srv.close(); }
});
