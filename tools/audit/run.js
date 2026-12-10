/* Audit rapide de l'interface Gamelle (repris de Kinetiks ; outil local, l'appli ne le charge pas).
   Lance 4 passes EN MÊME TEMPS dans un navigateur invisible au moteur de Safari (WebKit) :
   sombre/clair × 390×844 et 375×667, avec des données de démonstration (aucune donnée perso).
   Utilise tools/audit/audit.js (mêmes écrans, mêmes mesures). Vérifie d'abord que l'outil
   détecte bien un texte illisible (contrôle), puis rapporte les alertes et les erreurs JS.
   Lancer :  node tools/audit/run.js            (captures des écrans avec alerte)
             node tools/audit/run.js --shots    (captures de tous les écrans)
             node tools/audit/run.js --only=dark-390   (une seule passe)
   Résultats : tools/audit/out/ (non suivi par git) (rapport.txt, rapport.json, captures). */
const http = require('http'), fs = require('fs'), path = require('path');
const { webkit } = require('../../node_modules/playwright');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(__dirname, 'out');
const args = process.argv.slice(2);
const SHOTS_ALL = args.includes('--shots');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const F = ['contrast', 'small', 'inputs', 'targets', 'overflow', 'noname', 'theme'];
const PASSES = [
  { id: 'dark-390', theme: 'dark', w: 390, h: 844 },
  { id: 'light-390', theme: 'light', w: 390, h: 844 },
  { id: 'dark-375', theme: 'dark', w: 375, h: 667 },
  { id: 'light-375', theme: 'light', w: 375, h: 667 },
].filter((p) => !ONLY || ONLY.split(',').includes(p.id));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

function serve() {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(res);
    }).listen(0, '127.0.0.1', () => ok(srv));
  });
}
const safe = (s) => s.replace(/[^\wÀ-ÿ'-]+/g, '_').slice(0, 60);

async function pass(browser, base, P) {
  const t0 = Date.now();
  const dir = path.join(OUT, P.id);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: P.w, height: P.h }, deviceScaleFactor: 2, colorScheme: P.theme, serviceWorkers: 'block', locale: 'fr-FR', bypassCSP: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await page.exposeFunction('kShot', async (n, label) => { await page.screenshot({ path: path.join(dir, String(n).padStart(3, '0') + '_' + safe(label) + '.png') }); });
  await page.addInitScript((theme) => { localStorage.setItem('gamelle_onboarded', '1'); localStorage.setItem('gamelle_theme', theme); }, P.theme);
  await page.goto(base + '/index.html');
  await page.waitForFunction(() => typeof state !== 'undefined' && state.recipes.length > 300, null, { timeout: 20000 });
  // Données de démonstration : 7 repas, 2 gardés, produits courants, pack, 2 tickets
  await page.evaluate(() => {
    const ids = state.recipes.slice(0, 7).map((r) => r.id);
    state.plan = ids; state.lockedSlots = [0, 1];
    ['Bananes', 'Lait', 'Yaourts nature'].forEach((n) => addStaple(n));
    state.weeklyPack = [{ name: 'Lait', qty: 1 }, { name: 'Bananes', qty: 6 }];
    const R = GRAND_FRAIS_RAYONS.slice(0, 4).map((r) => r.id);
    state.trips = [132.6, 96.4, 118.2, 87.9, 141.3, 119].map((total, i, all) => ({ t: Date.now() - (all.length - i) * 7 * 864e5, total, est: total * 0.95, items: 30,
      r: { [R[0]]: total * 0.32, [R[1]]: total * 0.24, [R[2]]: total * 0.23, [R[3]]: total * 0.2 } }));
    state.priceBook = { 'pâtes de blé (penne, fusilli ou coquillettes)': { kg: 2.58, n: 3, t: Date.now() }, 'crème fraîche (épaisse ou liquide)': { kg: 3.98, n: 2, t: Date.now() },
      'cheddar râpé': { kg: 18.9, n: 2, t: Date.now() }, 'crevettes cuites décortiquées': { u: 4.99, n: 2, t: Date.now() }, 'champignons de paris frais': { u: 1.75, n: 2, t: Date.now() } };
    state.favorites = ids.slice(0, 2);
    saveToLocalStorage(); renderAll();
  });
  await page.addScriptTag({ path: path.join(__dirname, 'audit.js') });
  // Contrôle : l'outil doit voir un texte illisible avant qu'on se fie à « 0 alerte ».
  const control = await page.evaluate(() => { const d = document.createElement('p'); d.textContent = 'Texte test illisible'; d.style.cssText = 'color:#ddd;background:#fff;font-size:15px';
    // v0.34 : faux défauts de thème (case native, pastille carrée, chiffre coupé, texte décentré, durée hors thème, boutons qui se chevauchent)
    const z = document.createElement('div'); z.style.cssText = 'width:300px';
    z.innerHTML = '<label><input type="checkbox" style="-webkit-appearance:checkbox;appearance:auto;width:20px;height:20px;opacity:1">x</label>'
      + '<button type="button" class="chip" style="border-radius:6px">Carré</button>'
      + '<p style="width:40px;font-size:15px"><b>72,5 kg ×</b> <b style="display:inline">12</b><b>53,8 kg avant</b></p>'
      + '<button type="button" class="btn-secondary" style="display:block;height:48px;padding:0 0 20px 14px;line-height:20px">Décalé</button>'
      + '<button type="button" class="btn-secondary" style="transition:transform .7s">Lent</button>'
      + '<div class="segmented seg-4" style="width:200px;grid-template-columns:repeat(4,minmax(0,1fr))"><button type="button">Fil</button><button type="button">Défis</button><button type="button">Planning</button><button type="button">Classement</button></div>'
      + '<div><button type="button" class="btn-secondary" style="display:block;height:48px;border-radius:24px">Dessus</button><button type="button" class="btn-secondary" style="margin-top:-20px;display:block;height:48px;border-radius:24px">Dessous</button></div>';
    z.querySelectorAll('.chip').forEach((x) => x.classList.add('seg-btn'));
    document.body.prepend(d); document.body.prepend(z); const r = kAudit('contrôle'); d.remove(); z.remove();
    const ks = new Set((r.theme || []).map((x) => x.k));
    const miss = ['case', 'shape', 'coupé', 'centre', 'durée', 'chevauche', 'déborde'].filter((k) => !ks.has(k));
    if (miss.length) console.error('Contrôle du thème : non détecté → ' + miss.join(', '));
    window._kMiss = miss; return r.contrast.some((x) => /illisible/.test(x.t)) && !miss.length; });
  const miss = await page.evaluate(() => window._kMiss);
  const bg = await page.evaluate(async (theme) => { gamelleTheme.set(theme); window.kFast = true; await new Promise((r) => setTimeout(r, 200)); return getComputedStyle(document.body).backgroundColor; }, P.theme);
  if (SHOTS_ALL) await page.evaluate(() => { window.kShotAll = true; });
  const res = await page.evaluate(() => kRunAll());
  const bad = res.filter((x) => x.error || F.some((k) => x[k] && x[k].length)).map((x) => { const o = { screen: x.screen }; if (x.error) o.error = x.error; F.forEach((k) => { if (x[k] && x[k].length) o[k] = x[k].slice(0, 40); }); return o; });
  await ctx.close();
  return { id: P.id, screens: res.length, control, miss, bg, bad, errors: [...new Set(errors)], sec: Math.round((Date.now() - t0) / 1000) };
}

(async () => {
  const t0 = Date.now();
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await webkit.launch();
  const out = await Promise.all(PASSES.map((P) => pass(browser, base, P).catch((e) => ({ id: P.id, crash: String(e).slice(0, 300) }))));
  await browser.close(); srv.close();
  const lines = [];
  let alerts = 0;
  for (const r of out) {
    if (r.crash) { lines.push('✗ ' + r.id + ' : PLANTAGE ' + r.crash); alerts++; continue; }
    lines.push((r.bad.length || r.errors.length || !r.control ? '✗ ' : '✓ ') + r.id + ' : ' + r.screens + ' écrans, ' + r.bad.length + ' avec alerte, contrôle ' + (r.control ? 'OK' : 'ÉCHEC (' + (r.miss || []).join(', ') + ')') + ', fond ' + r.bg + ', ' + r.sec + ' s');
    if (!r.control) alerts++;
    for (const b of r.bad) { alerts++; lines.push('   - ' + b.screen + ' : ' + JSON.stringify(Object.fromEntries(Object.entries(b).filter(([k]) => k !== 'screen'))).slice(0, 400)); }
    for (const e of r.errors) { alerts++; lines.push('   ! erreur JS : ' + e); }
  }
  lines.push((alerts ? alerts + ' problème(s)' : 'Aucune alerte') + ' — ' + Math.round((Date.now() - t0) / 1000) + ' s au total. Captures : ' + path.relative(process.cwd(), OUT));
  fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify(out, null, 1));
  fs.writeFileSync(path.join(OUT, 'rapport.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  process.exit(alerts ? 1 : 0);
})();
