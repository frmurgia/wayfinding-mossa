/* Legge gli SVG dei pittogrammi scelti dalla classe (griglia 12 × 12, linea 0,4 caselle,
   come li salva la pagina pittogrammi) e scrive js/scelti.js, l'elenco che PIEGA mostra nei menu.
   Uso:  node tools/importa-scelti.js "<cartella con gli SVG>"
   Nome del file: "13 BIBLIOTECA - AUTORE.svg" → numero 13, nome BIBLIOTECA (l'autore non viene pubblicato). */
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
if (!dir) { console.error('Manca la cartella degli SVG.'); process.exit(1); }
const N = 12, k = 10 / N, f = v => +(+v).toFixed(3);
const punto = (x, y) => [f(x * k), f((N - y) * k)];        // griglia 10 × 10, y verso l'alto
const scelti = [];
for (const file of fs.readdirSync(dir).filter(n => /\.svg$/i.test(n)).sort()) {
  const m = file.normalize('NFC').match(/^(\d+)\s+(.+?)(?:\s+-\s+[^-]+)?\.svg$/i);
  if (!m) { console.warn('salto', file); continue; }
  const svg = fs.readFileSync(path.join(dir, file), 'utf8');
  const linea = +(svg.match(/stroke-width="([^"]+)"/) || [0, 0.4])[1];
  const tratti = [];
  for (const e of svg.matchAll(/<(polyline|polygon) points="([^"]+)"|<circle cx="([^"]+)" cy="([^"]+)"/g)) {
    if (e[1]) tratti.push(Object.assign({ pts: e[2].trim().split(/\s+/).map(p => punto(...p.split(',').map(Number))) }, e[1] === 'polygon' ? { chiusa: true } : {}));
    else { const p = punto(+e[3], +e[4]); tratti.push({ pts: [p, [f(p[0] + 0.02), p[1]]] }); }   // pallino
  }
  scelti.push({ id: 'c' + m[1], nome: m[1] + ' ' + m[2], linea: f(linea * k), mm: 60, tratti });
}
const out = '/* I pittogrammi scelti dalla classe 3a L. File generato da tools/importa-scelti.js: non modificare a mano. */\n' +
  '(function (root) {\n  root.SEGNI_SCELTI = [\n' + scelti.map(s => '    ' + JSON.stringify(s)).join(',\n') + '\n  ];\n' +
  "  if (typeof module !== 'undefined' && module.exports) module.exports = root.SEGNI_SCELTI;\n})(typeof self !== 'undefined' ? self : globalThis);\n";
fs.writeFileSync(path.join(__dirname, '..', 'js', 'scelti.js'), out);
console.log(scelti.map(s => `${s.nome} (${s.tratti.length})`).join('\n'));
