/* Contrôle des gestes, des animations et du verre (outil local, jamais publié).
   L'audit (audit.js) regarde des écrans FIGÉS, animations coupées. Celui-ci touche vraiment l'appli dans le moteur
   de Safari (WebKit), suit ce qui bouge image par image et mesure ce qu'on voit à travers la barre.
   Lancer :  node tools/gestes/gestes.js                  (l'appli du projet)
             node tools/gestes/gestes.js <dossier app>    (une autre version, ex. une sauvegarde)
             node tools/gestes/gestes.js --epreuve        (glisse de faux défauts : chacun doit être vu)
   Propre à chaque appli : config.js, à côté. Sortie : 0 = rien à signaler, 1 = défauts, 2 = l'outil n'a pas pu finir. */
const http = require('http'), fs = require('fs'), path = require('path');
const C = require('./config.js');
const pw = [path.join(__dirname, '../audit/node_modules/playwright'), path.join(__dirname, '../../node_modules/playwright'), path.join(process.env.HOME, 'Documents/CLAUDE/Kinetiks/tools/audit/node_modules/playwright')].find((p) => fs.existsSync(p));
if (!pw) { console.error('Playwright introuvable (voir LISEZMOI du skill appli-iphone, outils/audit_rapide).'); process.exit(2); }
const { webkit } = require(pw);
const args = process.argv.slice(2), EPREUVE = args.includes('--epreuve');
const ROOT = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, C.racine || '../../app'));
/* Réglages propres à l'appli (config.js), avec les valeurs d'En soi et du modèle par défaut. */
const REG = { fenetre: C.fenetre || '.sheet-backdrop.open',               // fenêtre ouverte
  contenu: C.contenu || '.sheet-backdrop.open .sheet-panel > *',          // ce qu'elle contient
  actif: C.actif || '[aria-current="page"]' };                            // marque de l'onglet affiché
const MAX = C.maxMs || 700;                 // durée totale d'une animation après un toucher
const LOURD = /^(width|height|min-?height|max-?height|top|left|right|bottom|margin|padding|inset|font-?size|line-?height|grid|flex|filter|backdrop|box-?shadow|clip)/i; // recalcule toute la page
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

function serveur() {
  const M = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
  return new Promise((ok) => { const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': M[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
  }).listen(0, '127.0.0.1', () => ok(s)); });
}

(async () => {
  const srv = await serveur(), url = 'http://127.0.0.1:' + srv.address().port + '/index.html', b = await webkit.launch();
  const pixels = await (await b.newContext()).newPage();
  /* Luminosité (0-255) des points d'une image PNG, ligne par ligne. */
  const lire = (png) => pixels.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, o = []; for (let k = 0; k < d.length; k += 4) o.push(.2126 * d[k] + .7152 * d[k + 1] + .0722 * d[k + 2]); return o; }, png.toString('base64'));

  async function ouvrir(o, faute) {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', bypassCSP: true }, o));
    const p = await ctx.newPage(); p.err = [];
    p.on('pageerror', (e) => p.err.push(e.message)); p.on('dialog', (d) => d.dismiss().catch(() => {}));
    await p.addInitScript((d) => { for (const k in d) if (!localStorage.getItem(k)) localStorage.setItem(k, d[k]); }, C.donnees ? C.donnees() : {});
    await p.addInitScript(outilsPage, REG);
    await p.goto(url); await p.waitForFunction(C.pret);
    if (C.preparer) await p.evaluate(C.preparer); // données d'essai, liste des écrans
    if (faute && faute.css) await p.addStyleTag({ content: faute.css });
    if (faute && faute.js) await p.evaluate(faute.js);
    await attendre(C.ouvertureMs || 1500);
    return p;
  }

  /* 1. Verre : des rayures noires et blanches sous la barre, puis on mesure combien il en reste. */
  async function verre(theme, A, faute) {
    const p = await ouvrir({ colorScheme: theme }, faute), n = '(' + (theme === 'dark' ? 'sombre' : 'clair') + ') ';
    const m = await p.evaluate(([barre, page]) => {
      const d = document.createElement('div'); d.style.cssText = 'height:300vh;margin:0 -60px;background:repeating-linear-gradient(90deg,#000 0 30px,#fff 30px 60px)';
      document.querySelector(page).prepend(d); window.scrollTo(0, 400);
      const e = document.querySelector(barre), r = e.getBoundingClientRect(), s = getComputedStyle(e), f = s.webkitBackdropFilter || s.backdropFilter || '';
      return { x: r.left, y: r.top, w: r.width, h: r.height, flou: +(/blur\(([\d.]+)/.exec(f) || [0, 0])[1] };
    }, [C.barre, C.page]);
    await attendre(150);
    const passe = async (y) => { const v = (await lire(await p.screenshot({ clip: { x: m.x + m.w * .15, y, width: m.w * .7, height: 1 } }))).sort((a, z) => a - z); return Math.round((v[Math.floor(v.length * .95)] - v[Math.floor(v.length * .05)]) / 2.55); };
    const dedans = await passe(m.y + m.h - 5), dessus = await passe(m.y - 8);
    if (dedans < 40) A.push(['verre', n + 'la barre est presque opaque : ' + dedans + ' % de la page passe à travers (40 % au moins)']);
    if (dessus < 80) A.push(['voile', n + 'un voile cache la page autour de la barre : ' + dessus + ' % visible juste au-dessus']);
    if (m.flou < 10) A.push(['flou', n + 'pas assez de flou derrière la barre (' + m.flou + ' px) : le texte dessous gêne la lecture']);
    A.info.push('verre ' + n + dedans + ' % à travers, ' + dessus + ' % au-dessus, flou ' + m.flou + ' px');
    await p.context().close();
  }

  /* 2. Gestes : toucher, suivre l'objet image par image, vérifier départ, trajet, dépassement et arrivée. */
  async function gestes(A, faute, seuls) {
    const p = await ouvrir({ deviceScaleFactor: C.echelle || 3 }, faute); // comme l'iPhone : à 1x, WebKit arrondit les déplacements au pixel (1,6 px d'écart imaginaire)
    for (const g of C.gestes.filter((x) => !x.puis && (!seuls || seuls.includes(x.nom)))) {
      if (g.avant) await p.evaluate(g.avant); await attendre(g.pause || 700);
      const r = await p.evaluate(kSuivre, { g, barre: C.barre, page: C.page, max: g.max || MAX });
      const dit = (k, t) => A.push([k, g.nom + ' : ' + t]);
      if (r.err) { dit('geste', r.err); continue; }
      if (r.recree) dit('recree', 'la barre est reconstruite à chaque toucher, rien ne peut glisser');
      if (g.mobile && !r.vus) dit('glisse', 'rien ne bouge, le changement est instantané');
      else if (g.mobile) {
        if (r.etapes < 4) dit('glisse', 'le changement est instantané ou saccadé (' + r.etapes + ' position(s) intermédiaire(s))');
        if (g.min && r.trajet < g.min) dit('glisse', 'le mouvement est à peine visible (' + r.trajet + ' px)');
        if (g.sens && r.etapes && Math.sign(r.debut) !== g.sens) dit('sens', 'le mouvement part du mauvais côté');
        if (r.sortie > 6) dit('cadre', 'l\'objet sort de son cadre de ' + r.sortie + ' px');
        if (r.ecart > 1.5) dit('arrivee', 'l\'objet s\'arrête à ' + r.ecart + ' px de sa place');
      }
      [...new Map(r.anims.sort((x, y) => x.fin - y.fin).map((a) => [a.nom, a])).values()].forEach((a) => { // la plus longue de chaque sorte
        const ex = (C.exceptions || []).find((e) => e.nom.test(a.nom) && (!e.geste || e.geste.test(g.nom)));
        if (a.fin > (ex && ex.max || g.max || MAX)) dit('long', '« ' + a.nom + ' » dure ' + Math.round(a.fin) + ' ms (maximum ' + (ex && ex.max || g.max || MAX) + ')');
        const l = a.props.filter((x) => LOURD.test(x)); if (l.length && ex && ex.lourd) A.info.push('ACCEPTÉ : « ' + a.nom + ' » anime ' + l.join(', ') + ' — ' + ex.lourd);
        else if (l.length) dit('lourd', '« ' + a.nom + ' » anime ' + l.join(', ') + ' : saccades probables sur iPhone');
      });
      if (!r.anims.length) dit('muet', 'aucune animation, l\'écran change d\'un coup');
      if (r.caches.length) dit('invisible', 'reste invisible après l\'animation : ' + r.caches.join(', '));
      if (r.large > 1) dit('large', 'la page déborde sur le côté de ' + r.large + ' px');
      if (r.bloque > 120) dit('lent', 'l\'appli met ' + r.bloque + ' ms à répondre au toucher');
      if (g.bas) { // au plus fort du rebond, aucun vide ne doit apparaître sous la fenêtre
        await p.evaluate(g.avant); await attendre(700);
        const s = await p.evaluate(kFiger, g); await attendre(80);
        const v = await lire(await p.screenshot({ clip: { x: 60, y: 838, width: 270, height: 5 } }));
        await p.evaluate(() => document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* boucle */ } })); await attendre(80);
        const f = await lire(await p.screenshot({ clip: { x: 60, y: 838, width: 270, height: 5 } }));
        const d = Math.round(Math.max(...v.map((x, i) => Math.abs(x - f[i])).slice(0, 270)));
        if (s > .5 && Math.abs(v[0] - f[0]) > 8) dit('vide', 'un vide apparaît sous la fenêtre pendant le rebond');
        A.info.push(g.nom + ' : dépasse de ' + Math.round(s) + ' px au plus fort (écart de couleur en bas ' + d + ')');
      }
      A.info.push(g.nom + ' : ' + (g.mobile ? r.etapes + ' positions, trajet ' + r.trajet + ' px, hors cadre ' + r.sortie + ' px, ' : '') + 'fin à ' + Math.round(Math.max(0, ...r.anims.map((a) => a.fin))) + ' ms');
    }
    p.err.forEach((e) => A.push(['erreur', 'erreur dans l\'appli : ' + e])); await p.context().close();
  }

  /* 2 bis. Film : le temps est figé et avancé de 25 ms en 25 ms. On voit ce que l'œil voit : arrêt en plein trajet,
     retour en arrière, clignotement, disparition avant la fin. Ne dépend pas de la vitesse de l'ordinateur. */
  async function film(A, faute, seuls) {
    const p = await ouvrir({}, faute), PAS = 25;
    for (const g of C.gestes.filter((x) => x.mobile && (!seuls || seuls.includes(x.nom)))) {
      if (g.avant) await p.evaluate(g.avant); await attendre(g.pause || 700);
      const dit = (k, t) => A.push([k, g.nom + ' : ' + t]);
      const zone = g.masse && await p.evaluate((s) => { const e = document.querySelector(s).closest('[role=group]'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }, g.cible);
      await p.evaluate(kClap, g);
      const F = [], n = Math.ceil(((g.film || 700) + 250) / PAS);
      for (let i = 0; i <= n; i++) {
        const e = await p.evaluate(kImage, { g, pas: PAS });
        if (zone) { const v = await lire(await p.screenshot({ clip: zone })); e.v = v; }
        F.push(e);
        if (g.puis && i === 5) await p.evaluate((x) => document.querySelector(x).click(), g.puis); // changement d'avis en plein trajet
      }
      await p.evaluate(() => { document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* boucle */ } }); });
      const M = F.filter((f) => f.x != null);
      if (g.puis) { const a = M[5].x, z = M[6].x; if (Math.abs(z - a) > 30) dit('saut', 'touché en plein trajet, l\'objet saute de ' + Math.round(Math.abs(z - a)) + ' px'); }
      else if (M.length > 3) {
        const der = M[M.length - 1].x, tot = Math.abs(der - M[0].x), sens = Math.sign(der - M[0].x);
        if (tot > 30) {
          let arret = 0, recul = 0;
          for (let i = 1; i < M.length; i++) {
            const fait = Math.abs(M[i].x - M[0].x) / tot, d = (M[i].x - M[i - 1].x) * sens;
            if (fait > .04 && fait < .9 && d < tot * .012) arret = Math.max(arret, i * PAS);
            if (fait < .97 && d < -1) recul = i * PAS;
          }
          if (M.findIndex((m) => Math.abs(m.x - M[0].x) > tot * .02) > 3) dit('arret', 'le mouvement tarde à partir');
          if (arret) dit('arret', 'le mouvement s\'arrête en plein trajet (vers ' + arret + ' ms)');
          if (recul) dit('arret', 'le mouvement repart en arrière avant d\'être arrivé (vers ' + recul + ' ms)');
        }
        const pale = !g.fondu && M.find((m) => m.op < .92 && m.dans > .06);
        if (pale) dit('disparait', 'l\'objet s\'efface en plein mouvement (' + Math.round(pale.dans * 100) + ' % encore à l\'écran, opacité ' + Math.round(pale.op * 100) + ' %)');
      }
      if (zone) { // quantité de couleur de la bulle, image par image : elle ne doit jamais faiblir
        const fin = F[F.length - 1].v, tri = [...fin].sort((a, z) => a - z), fond = tri[tri.length >> 1], c = await p.evaluate((s) => { const m = getComputedStyle(document.querySelector(s)).backgroundColor.match(/[\d.]+/g); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }, g.cible);
        const masse = (v) => v.reduce((n, x) => n + (Math.abs(x - c) < Math.min(12, Math.abs(fond - c) / 3) ? 1 : 0), 0), ref = masse(fin);
        const pire = F.map((f, i) => [masse(f.v) / ref, i * PAS]).sort((a, z) => a[0] - z[0])[0];
        if (pire[0] < .7) dit('clignote', 'la bulle clignote : il n\'en reste que ' + Math.round(pire[0] * 100) + ' % vers ' + pire[1] + ' ms');
        A.info.push('film ' + g.nom + ' : bulle au plus bas à ' + Math.round(pire[0] * 100) + ' %');
      }
      if (process.env.POS) console.log(g.nom, F.map((f) => f.x == null ? '-' : Math.round(f.x) + (f.op < .99 ? '(' + f.op.toFixed(2) + ')' : '')).join(' '));
    }
    p.err.forEach((e) => A.push(['erreur', 'film : ' + e])); await p.context().close();
  }

  /* 3. Réglage iPhone « Réduire les animations » : plus rien ne bouge, tout reste visible. */
  async function calme(A, faute) {
    const p = await ouvrir({ reducedMotion: 'reduce' }, faute);
    for (const g of C.gestes.filter((x) => !x.puis)) {
      if (g.avant) await p.evaluate(g.avant); await attendre(60);
      const r = await p.evaluate(kSuivre, { g, barre: C.barre, page: C.page, max: 100 });
      if (r.err) { A.push(['calme', '(animations réduites) ' + g.nom + ' : ' + r.err]); continue; }
      const b = r.anims.find((a) => a.fin > 1); // certaines applis ramènent les durées à .001 ms
      if (b) A.push(['calme', '(animations réduites) ' + g.nom + ' : « ' + b.nom + ' » bouge encore']);
      if (r.caches.length) A.push(['invisible', '(animations réduites) ' + g.nom + ' : invisible : ' + r.caches.join(', ')]);
    }
    await p.context().close();
  }

  /* 4. Doigt pressé : douze touchers à la suite, l'appli doit finir propre et au bon endroit. */
  async function presse(A, faute) {
    const p = await ouvrir({}, faute);
    const n = await p.evaluate((s) => document.querySelectorAll(s).length, C.onglets), base = await p.evaluate(() => document.body.childElementCount);
    for (let i = 0; i < 12; i++) { await p.evaluate(([s, k]) => document.querySelectorAll(s)[k].click(), [C.onglets, (i * 3 + 1) % n]); await attendre(45); }
    await attendre(900);
    const r = await p.evaluate(([s, page, k]) => ({ bon: document.querySelectorAll(s)[k].matches(kReg.actif), enfants: document.body.childElementCount, caches: kCaches(page),
      x: Math.round(document.querySelector(page).getBoundingClientRect().left + document.querySelector(page).getBoundingClientRect().width / 2 - document.documentElement.clientWidth / 2), inerte: document.querySelector(page).inert }), [C.onglets, C.page, (11 * 3 + 1) % n]);
    if (!r.bon) A.push(['presse', 'touchers rapides : le mauvais onglet est affiché']);
    if (r.enfants > base) A.push(['presse', 'touchers rapides : ' + (r.enfants - base) + ' ancien(s) écran(s) restent dans la page']);
    if (r.x || r.inerte || r.caches.length) A.push(['presse', 'touchers rapides : l\'écran reste décalé, bloqué ou invisible']);
    p.err.forEach((e) => A.push(['erreur', 'touchers rapides : ' + e])); await p.context().close();
  }

  /* 5. Boutons : chacun réagit sous le doigt, n'est pas recouvert, et le bas de page se dégage de la barre. */
  async function appuis(A, faute, part, parts, max) {
    const p = await ouvrir({}, faute), vus = new Set();
    const noms = await p.evaluate((s) => window[s].map((x) => x[0]), C.ecrans);
    await p.evaluate(() => addEventListener('click', (e) => { if (window.kMuet) { e.stopImmediatePropagation(); e.preventDefault(); } }, true));
    let boutons = 0;
    for (let i = 0; i < Math.min(noms.length, max || 1e9); i++) {
      await p.evaluate(([s, k]) => window[s][k][1](), [C.ecrans, i]);
      if (i % parts !== part) continue;
      await attendre(750);
      const bas = await p.evaluate(kBas, [C.barre, C.page]);
      if (bas) A.push(['dessous', noms[i] + ' : « ' + bas + ' » reste caché derrière la barre, même tout en bas de la page']);
      for (const c of await p.evaluate(kBoutons, [...vus])) {
        vus.add(c.cle); boutons++;
        if (c.couvert) { A.push(['couvert', noms[i] + ' : « ' + c.nom + ' » est recouvert par « ' + c.couvert + ' »']); continue; }
        const ou = await p.evaluate(kViser, c.n); if (!ou) continue;
        await p.evaluate(() => { window.kMuet = true; }); await p.mouse.move(ou.x, ou.y); await attendre(30);
        const avant = await p.evaluate(kEtat, c.n); await p.mouse.down(); await attendre(110);
        const pendant = await p.evaluate(kEtat, c.n); await p.mouse.up();
        await p.evaluate(() => { window.kMuet = false; });
        if (avant === pendant) A.push(['appui', noms[i] + ' : « ' + c.nom + ' » (' + c.cle + ') ne réagit pas sous le doigt']);
      }
    }
    A.info.push('appuis ' + (part + 1) + '/' + parts + ' : ' + boutons + ' sortes de boutons');
    await p.context().close();
  }

  const neuf = () => { const a = []; a.info = []; return a; }, t0 = Date.now();
  let code = 0;
  try {
    if (args.includes('--film')) { const A = neuf(), N = C.gestes.map((g) => g.nom); await Promise.all([0, 1, 2].map((i) => film(A, null, N.filter((_, k) => k % 3 === i)))); A.forEach((x) => console.log(' - [' + x[0] + '] ' + x[1])); if (A.length) code = 1; }
    else if (EPREUVE) {
      const LOT = Math.min(4, C.paralleles || 4);
      const L = { verre: (A, f) => verre('light', A, f), gestes: (A, f) => gestes(A, f, f.seuls), film: (A, f) => film(A, f, f.seuls), calme, presse, appuis: (A, f) => appuis(A, f, 0, 1, 3) };
      for (let i = 0; i < C.epreuves.length; i += LOT) await Promise.all(C.epreuves.slice(i, i + LOT).map(async (e) => {
        const A = neuf(); await L[e.controle](A, e); const ok = A.some((x) => x[0] === e.attendu);
        console.log((ok ? 'VU      ' : 'MANQUÉ  ') + e.nom + (ok ? ' → ' + A.find((x) => x[0] === e.attendu)[1] : ' (signalé : ' + (A.map((x) => x[0]).join(', ') || 'rien') + ')')); if (!ok) code = 1;
      }));
    } else {
      const A = neuf();
      // Les mesures de mouvement passent d'abord, à deux : tous les contrôles, en parallèle, feraient sauter des images.
      const N = C.gestes.map((g) => g.nom), k = Math.ceil(N.length / 2);
      if (C.paralleles) await gestes(A, null); // appli lourde : seule, sinon ses temps de réponse sont faux
      else await Promise.all([gestes(A, null, N.slice(0, k)), gestes(A, null, N.slice(k))]);
      const reste = [...[0, 1, 2].map((i) => () => film(A, null, N.filter((_, j) => j % 3 === i))), () => verre('light', A), () => verre('dark', A), () => calme(A), () => presse(A), ...[0, 1, 2].map((i) => () => appuis(A, null, i, 3))];
      // Appli lourde (beaucoup de photos) : « paralleles » dans config.js limite les pages ouvertes ensemble, sinon WebKit plante.
      await Promise.all(Array.from({ length: Math.min(C.paralleles || reste.length, reste.length) }, async () => { while (reste.length) await reste.shift()(); }));
      // Lenteur et saccade dépendent de la charge du Mac : remesurées seules, 2 fois. Un vrai défaut revient à chaque fois.
      const TEMPS = ['lent', 'glisse'], flou = N.filter((n) => A.some((x) => TEMPS.includes(x[0]) && x[1].startsWith(n + ' : ')));
      for (let i = 0; i < 2 && flou.length; i++) {
        const B = neuf(); await gestes(B, null, flou);
        for (let j = A.length - 1; j >= 0; j--) { const [t, m] = A[j], n = flou.find((f) => m.startsWith(f + ' : '));
          if (TEMPS.includes(t) && n && !B.some((x) => x[0] === t && x[1].startsWith(n + ' : '))) { A.info.push('non confirmé (Mac chargé, ' + Math.round(require('os').loadavg()[0]) + ') : ' + m); A.splice(j, 1); } }
      }
      [...new Set(A.info)].forEach((x) => console.log('  · ' + x));
      const uniques = [...new Set(A.map((x) => '[' + x[0] + '] ' + x[1]))];
      console.log(uniques.length ? '\n' + uniques.length + ' DÉFAUT(S)\n' + uniques.map((x) => ' - ' + x).join('\n') : '\n0 défaut'); if (uniques.length) code = 1;
    }
  } catch (e) { console.error('L\'outil n\'a pas pu finir : ' + e.stack); code = 2; }
  console.log(Math.round((Date.now() - t0) / 1000) + ' s — ' + ROOT);
  await b.close(); srv.close(); process.exit(code);
})();

/* ---- Fonctions exécutées dans la page ---- */
function outilsPage(reg) {
  window.kReg = reg;
  window.kPlie = (e) => { const d = e.closest('details:not([open])'); return !!d && !e.closest('summary'); }; // contenu d'un volet fermé : absent de l'écran
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  window.kCaches = (page) => [...document.querySelectorAll(page + ' > *, ' + reg.contenu)].filter((e) => visible(e) && +getComputedStyle(e).opacity < .05).map((e) => e.className || e.tagName).slice(0, 3);
  const nomAnim = (a) => a.id || a.animationName || (a.transitionProperty ? 'transition ' + a.transitionProperty : 'animation');
  window.kSuivreDansPage = async ({ g, barre, page, max }) => {
    const q = (s) => document.querySelector(s), t = q(g.toucher); if (!t) return { err: 'bouton introuvable (' + g.toucher + ')' };
    const nav = q(barre), m0 = g.barre && g.mobile && q(g.mobile); [nav, ...nav.children].forEach((e) => { e.kVu = 1; });
    const A = new Map(), pos = []; let vus = 0;
    const noter = () => document.getAnimations().forEach((a) => {
      const ti = a.effect.getComputedTiming(); if (ti.iterations === Infinity || typeof ti.endTime !== 'number' || A.has(a)) return; // sans fin, ou liée au défilement
      const props = a.transitionProperty ? [a.transitionProperty] : [...new Set(a.effect.getKeyframes().flatMap((k) => Object.keys(k)))].filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k));
      A.set(a, { nom: nomAnim(a), props, fin: ti.endTime });
    });
    document.getAnimations().forEach((a) => A.set(a, null)); // celles d'avant le toucher ne comptent pas
    const t0 = performance.now(); t.click(); const bloque = Math.round(performance.now() - t0);
    const centre = (r) => (g.axe === 'y' ? r.top + r.height / 2 : r.left + r.width / 2), t1 = performance.now();
    let sortie = 0;
    while (performance.now() - t1 < max + 80) {
      noter(); const m = g.mobile && q(g.mobile);
      if (m) { vus++; const r = m.getBoundingClientRect(); pos.push(centre(r)); const c = g.cadre && q(g.cadre); if (c) { const k = c.getBoundingClientRect(); sortie = Math.max(sortie, k.left - r.left, r.right - k.right); } }
      await new Promise(requestAnimationFrame);
    }
    const c = g.cible && q(g.cible), fin = c ? centre(c.getBoundingClientRect()) : pos[pos.length - 1];
    const dif = pos.map((x) => x - fin), etapes = new Set(dif.filter((x) => Math.abs(x) > .5).map((x) => Math.round(x))).size;
    return { vus, etapes, debut: dif[0] || 0, trajet: Math.round(Math.max(0, ...dif.map(Math.abs))), sortie: Math.round(sortie), ecart: pos.length ? Math.round(Math.abs(dif[dif.length - 1]) * 10) / 10 : 0,
      recree: !!g.barre && (!nav.isConnected || (m0 && !m0.isConnected) || ![...nav.children].every((e) => e.kVu)), anims: [...A.values()].filter(Boolean), caches: kCaches(page), bloque, large: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
  };
}
function kSuivre(o) { return kSuivreDansPage(o); }
/* Fige la fenêtre au plus haut de son rebond ; rend le dépassement en px. */
async function kFiger(g) {
  document.querySelector(g.toucher).click(); await new Promise(requestAnimationFrame);
  const m = document.querySelector(g.mobile), a = m.getAnimations().filter((x) => x.transitionProperty || x.animationName)[0]; if (!a) return 0;
  a.pause(); const d = a.effect.getComputedTiming().endTime; let best = 0, t = 0;
  for (let k = .4; k < 1; k += .02) { a.currentTime = d * k; const v = innerHeight - m.getBoundingClientRect().bottom; if (v > best) { best = v; t = d * k; } }
  a.currentTime = t || d * .7; return best;
}
function kBas([barre, page]) {
  const nav = document.querySelector(barre); if (!nav.offsetHeight || !nav.childElementCount || document.querySelector(kReg.fenetre)) return null;
  const y = scrollY; window.scrollTo(0, 1e6); const h = nav.getBoundingClientRect().top;
  const e = [...document.querySelectorAll(page + ' button, ' + page + ' p, ' + page + ' textarea')].find((x) => { const r = x.getBoundingClientRect(); return r.height && r.bottom > h && !kPlie(x); });
  window.scrollTo(0, y); return e ? (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 40) : null;
}
function kBoutons(vus) {
  const zone = document.querySelector(kReg.fenetre) || document.body, out = [], pris = new Set(vus);
  document.querySelectorAll('[data-kn]').forEach((e) => { delete e.dataset.kn; }); // numéros de l'écran précédent
  [...zone.querySelectorAll('button')].forEach((e, n) => {
    if (e.disabled || !e.offsetWidth || kPlie(e)) return;
    const cle = (e.className || 'sans classe').split(' ').filter((c) => !/^(lv-|mt-|on$|active$|bump$)/.test(c)).join('.') + ' dans .' + (e.parentElement.className || e.parentElement.tagName).split(' ')[0];
    if (pris.has(cle)) return;
    e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return;
    pris.add(cle); e.dataset.kn = n; const d = document.elementFromPoint(x, y);
    out.push({ n, cle, nom: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40), couvert: d && !e.contains(d) ? (d.className || d.tagName).toString().slice(0, 40) : '' });
  });
  return out;
}
function kViser(n) { const e = document.querySelector('[data-kn="' + n + '"]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
function kEtat(n) { const e = document.querySelector('[data-kn="' + n + '"]'); if (!e) return 'parti'; const f = (x) => { const s = getComputedStyle(x); return [s.transform, s.scale, s.opacity, s.backgroundColor, s.filter, s.boxShadow].join('|'); }; return [e, ...e.children].map(f).join('#'); }
/* Film : toucher puis figer aussitôt toutes les animations ; kImage avance chacune depuis son image de naissance. */
function kClap(g) { window.kN = new Map(); document.getAnimations().forEach((a) => { if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); }); window.kI = 0; document.querySelector(g.toucher).click(); }
async function kImage({ g, pas }) {
  const t = window.kI++ * pas, figer = () => document.getAnimations().forEach((a) => {
    const e = a.effect.getComputedTiming(); if (e.iterations === Infinity) return;
    if (!kN.has(a)) kN.set(a, t); const c = t - kN.get(a);
    try { if (c >= e.endTime) a.finish(); else { a.pause(); a.currentTime = c; } } catch (x) { /* retirée */ }
  });
  figer(); await new Promise(requestAnimationFrame); figer(); await new Promise(requestAnimationFrame);
  const m = document.querySelector(g.mobile); if (!m) return { x: null };
  const r = m.getBoundingClientRect(); let op = 1; for (let e = m; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); op *= s.visibility === 'hidden' ? 0 : +s.opacity; }
  return { x: g.axe === 'y' ? r.top : r.left + r.width / 2, op, dans: g.axe === 'y' ? Math.max(0, Math.min(1, (innerHeight - r.top) / r.height)) : 1 };
}
