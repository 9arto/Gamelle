/* Résumé de l'audit : chaque défaut une seule fois, avec les écrans et passes où il apparaît.
   Lancer après run.js :  node tools/audit/resume.js */
const fs = require('fs'), path = require('path');
const R = JSON.parse(fs.readFileSync(path.join(__dirname, 'out', 'rapport.json'), 'utf8'));
const map = new Map();
for (const p of R) for (const b of (p.bad || [])) for (const [k, arr] of Object.entries(b)) {
  if (k === 'screen' || !Array.isArray(arr)) continue;
  for (const x of arr) {
    const key = k + ' | ' + (x.k || '') + ' | ' + (x.t || x.n || '').slice(0, 30) + ' | ' + (x.cls || '').slice(0, 30);
    const e = map.get(key) || { n: 0, ex: x, screens: new Set(), passes: new Set() };
    e.n++; e.screens.add(b.screen); e.passes.add(p.id); map.set(key, e);
  }
}
const rows = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
for (const [k, e] of rows) {
  const d = Object.entries(e.ex).filter(([kk]) => !['t', 'n', 'cls', 'k'].includes(kk)).map(([kk, v]) => kk + '=' + v).join(' ');
  console.log(k + ' | ' + d + ' | ' + [...e.passes].join(',') + ' | ' + [...e.screens].slice(0, 3).join(' ; ') + (e.screens.size > 3 ? ' …+' + (e.screens.size - 3) : ''));
}
console.log(rows.length + ' défauts distincts');
