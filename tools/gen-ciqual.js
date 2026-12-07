// Génère le bloc CIQUAL de nutrition.js à partir de tools/ciqual-map.json (article → code Ciqual, poids d'une c. à soupe)
// et de la table Ciqual 2025 (ANSES) au format de Kinetiks (app/js/data/ciqual.js).
// Usage : node tools/gen-ciqual.js [chemin de ciqual.js]   (par défaut : ../../Kinetiks/app/js/data/ciqual.js)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SRC = process.argv[2] || path.join(ROOT, '..', '..', 'Kinetiks', 'app', 'js', 'data', 'ciqual.js');
const sandbox = {}; new Function('self', fs.readFileSync(SRC, 'utf8'))(sandbox);
const rows = Object.fromEntries(sandbox.K_CIQUAL.rows.map((r) => [String(r[0]), r]));
const map = JSON.parse(fs.readFileSync(path.join(__dirname, 'ciqual-map.json'), 'utf8'));
const lines = [];
for (const [article, m] of Object.entries(map).sort((a, b) => a[0].localeCompare(b[0], 'fr'))) {
  let v;
  if (m.code) {
    const r = rows[String(m.code)];
    if (!r) throw new Error(`Code Ciqual inconnu ${m.code} pour « ${article} »`);
    v = [String(m.code), r[3], r[4], r[5], r[6], r[7], r[8], r[9]];
  } else {
    if (!Array.isArray(m.manuel) || m.manuel.length !== 7) throw new Error(`« ${article} » : ni code Ciqual ni 7 valeurs manuelles`);
    v = [null, ...m.manuel];
  }
  v = v.map((x, i) => (i === 0 ? x : (x == null || x === '' ? 0 : Number(x))));
  v.push(m.cs ? Number(m.cs) : null);
  lines.push(`    ${JSON.stringify(article)}: ${JSON.stringify(v)},${m.code ? ' // ' + rows[String(m.code)][1].replace(/\*\//g, '') : ''}`);
}
const file = path.join(ROOT, 'nutrition.js');
const s = fs.readFileSync(file, 'utf8');
const a = s.indexOf('// CIQUAL:DEBUT'), b = s.indexOf('  // CIQUAL:FIN');
if (a < 0 || b < 0) throw new Error('Marqueurs CIQUAL introuvables dans nutrition.js');
fs.writeFileSync(file, s.slice(0, a) + '// CIQUAL:DEBUT\n  const CIQUAL = {\n' + lines.join('\n') + '\n  };\n' + s.slice(b));
console.log(`${lines.length} articles écrits dans nutrition.js`);
