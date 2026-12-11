/* ============================================================
   COMPONI — la proposta del gruppo: lastre da 600 mm, moduli da 75 mm
   da trascinare, ruotare e contare. Tutto resta nel browser (e nel file salvato).
   ============================================================ */
(function () {
  'use strict';
  // in questo esercizio solo i pezzi della biblioteca: due segni della classe e quelli delle sezioni
  const DI_BIBLIOTECA = (s) => /^bib_/.test(s.id) || /BIBLIOTECA|SILENZIO/.test(s.nome);
  const SEGNI = (window.SEGNI_SCELTI || []).concat(window.SEGNI_BIBLIOTECA || []);
  const P = 37.5, LW = 600, SCAFF = 115;            // passo della griglia, lunghezza lastra, pezzo da scaffale (75 + aletta 40)
  const BLU = '#2f49d1', BIANCO = '#ffffff', GIALLO = '#f2b600';
  const PLA = 'url(#plastica)';                     // la plastica riciclata blu/bianco, al posto del blu pieno
  const GENERATIVI = ['labirinto', 'archi', 'cerchi', 'trattini', 'triangoli'];   // ogni modulo è diverso: lo decide il seme
  const MOTIVI = GENERATIVI.concat(['righe', 'rombi', 'puntini', 'onde', 'liscia']);
  const FORMATI = [[37.5, 37.5], [75, 37.5], [75, 75], [150, 75], [225, 75], [150, 150]];
  const CHIAVE = 'biblioteca-proposta-v1';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (v) => String(v).replace('.', ',');
  const svg = $('svg');

  const vuoto = () => ({ classe: '', gruppo: '', studenti: '', rid: '', bianche: [], sezioni: {}, moduli: [], pannelli: [{ id: 'sw', h: 300, pos: null }], n: 1 });
  const eP = (zid) => /^sw/.test(zid || '');             // i pannelli della scuola: sw, sw2, sw3…
  let DOCENTE = location.hash === '#docente';
  // vista docente: la consegna aperta (una riga della tabella) e se il docente l'ha cambiata senza salvare
  let APERTA = null, MODIFICATO = false, SALVATO = '';   // SALVATO: la consegna aperta com'è nel database
  const fermo = () => DOCENTE && !APERTA;              // il docente modifica solo dopo aver aperto una consegna
  const PAGINE = { lastre: '1 · Biblioteca: lastre', scuola: '3 · Scuola' };      // la parte 2, il pezzo da scaffale in 3D, è piega.html
  let PAG = PAGINE[location.hash.slice(1)] ? location.hash.slice(1) : 'lastre';
  const paginaDi = (zid) => zid === 'sc' ? 'scaffali' : eP(zid) || zid === 'mp' ? 'scuola' : 'lastre';
  let S = vuoto(), sel = null, drag = null, ZONE = [], TUTTE = [];

  /* ---------------------------------------------------------------- zone */
  function zone() {
    const z = [
      { id: 'b1', nome: 'LASTRA 1 · blu/bianco 150 × 600', h: 150, col: 'blu' },
      { id: 'b2', nome: 'LASTRA 2 · blu/bianco 150 × 600', h: 150, col: 'blu' },
      { id: 'b3', nome: 'LASTRA 3 · blu/bianco 75 × 600', h: 75, col: 'blu' }
    ];
    S.bianche.forEach((b, i) => z.push({ id: b.id, nome: `LASTRA ${4 + i} · bianco madreperla ${b.h} × 600`, h: b.h, col: 'bianco' }));
    S.pannelli.forEach((q, i) => z.push({ id: q.id, nome: `PANNELLO ${i + 1} · 600 × ${q.h}`, h: q.h, col: 'libero', pann: i + 1 }));
    z.push({ id: 'mp', nome: 'DOVE VANNO I PANNELLI · pianta del piano della biblioteca', h: 262, col: 'pianta' });
    TUTTE = z;
    const v = z.filter(q => paginaDi(q.id) === PAG);       // si disegna solo la pagina aperta
    let y = 4;
    for (const q of v) { y += 20; q.y0 = y; y += q.h + 8 + (q.pann ? 12 : 0); }
    v.alt = y + 4;
    return v;
  }
  const zona = (id) => TUTTE.find(z => z.id === id);

  /* -------------------------------------------------------------- disegno */
  const tracciati = {};
  function tracciato(id) {
    if (tracciati[id]) return tracciati[id];
    const g = SEGNI.find(s => s.id === id);
    if (!g) return (tracciati[id] = { d: '', w: 0.4, nome: '?' });
    const d = g.tratti.map(t => 'M' + t.pts.map(p => (+p[0].toFixed(3)) + ' ' + (+(10 - p[1]).toFixed(3))).join('L') + (t.chiusa ? 'Z' : '')).join('');
    return (tracciati[id] = { d, w: g.linea, nome: g.nome });
  }
  const linea = (fg, w) => `fill="none" stroke="${fg}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

  // un segno cavo: sotto si vede la lastra; il bordo scuro è l'ombra del taglio e lo fa leggere meglio
  const BORDO = '#16307f';
  const cavo = (attr, fg, w, scala) => (fg === PLA ? `<path ${attr} ${linea(BORDO, w + 1.1 / scala)}/>` : '') + `<path ${attr} ${linea(fg, w)}/>`;
  /* la pianta del piano (ridisegnata dalla planimetria esposta a scuola): stanze in punti della foto, poi in scala */
  const KM = 0.12, PW = 600; let attivo = null;                           // il pannello in miniatura sulla pianta
  const STANZE = [
    [137, 208, 297, 345, 'BIBLIOTECA'], [297, 208, 405, 345, 'AULA 63'], [410, 222, 508, 328, 'WC'],
    [508, 288, 626, 375, 'AULA 10'], [626, 288, 742, 375, 'AULA 12'], [742, 288, 860, 375, 'AULA 14'],
    [860, 288, 980, 375, 'AULA CAD 16'], [980, 288, 1103, 375, 'AULA CAD 17'], [1103, 218, 1245, 330, 'WC'],
    [137, 375, 410, 460, ''], [478, 424, 585, 485, 'SCALA 3'],
    [742, 428, 865, 515, 'AULA 13'], [865, 428, 988, 515, 'AULA 15'], [990, 428, 1035, 530, 'SCALA 4'], [1065, 428, 1100, 500, 'SCALA 5'],
    [1135, 428, 1243, 510, 'ARCHIVIO 65A'], [1068, 510, 1135, 595, 'UFFICIO 64'], [1135, 510, 1243, 595, 'ARCHIVIO 65B'],
    [508, 508, 626, 598, 'AULA 09'], [626, 508, 742, 598, 'AULA 11'], [165, 508, 508, 648, 'AUDITORIUM']
  ];
  const SCRITTE_PIANTA = [[300, 478, 'ANDITO'], [664, 450, 'ANDRONE'], [900, 402, 'ANDITO']];
  const SAGOMA = [[137, 208], [405, 208], [405, 222], [508, 222], [508, 288], [1103, 288], [1103, 218], [1245, 218], [1245, 595], [1068, 595], [1068, 530], [988, 530], [988, 515], [742, 515], [742, 598], [508, 598], [508, 648], [165, 648], [165, 490], [137, 490]];
  function pianta(y0) {
    const X = (x) => +((x - 135) * 0.535 + 2).toFixed(1), Y = (y) => +((y - 205) * 0.535 + y0 + 10).toFixed(1);
    let s = `<path d="M${SAGOMA.map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}Z" fill="#eef0fb" stroke="${BLU}" stroke-width=".5"/>`;
    for (const [a, b, c, d, n] of STANZE) {
      s += `<rect x="${X(a)}" y="${Y(b)}" width="${(X(c) - X(a)).toFixed(1)}" height="${(Y(d) - Y(b)).toFixed(1)}" fill="#fff" stroke="${BLU}" stroke-width=".7"/>`;
      if (n) s += `<text x="${X(a) + 2}" y="${Y(b) + 6}" font-size="${n.length > 9 ? 3.6 : 4.4}" font-weight="400" fill="${BLU}" opacity=".8">${n}</text>`;
    }
    for (const [x, y, n] of SCRITTE_PIANTA) s += `<text x="${X(x)}" y="${Y(y)}" font-size="3.6" fill="${BLU}" opacity=".6" text-anchor="middle">${n}</text>`;
    return s;
  }
  function mini(z) {                                    // i pannelli composti, piccoli, nei punti scelti sulla pianta
    let g = '';
    S.pannelli.forEach((q, i) => {
      if (!q.pos) return;
      const dentro = S.moduli.filter(m => m.z === q.id).map(m => gModulo(m, m.x, m.y, q.id, '')).join('').split('class="mod ').join('class="');
      const mw = PW * KM, mh = q.h * KM;
      g += `<g class="mini" data-p="${q.id}" transform="translate(${q.pos.x} ${z.y0 + q.pos.y}) rotate(${q.rot || 0} ${mw / 2} ${mh / 2})" style="cursor:grab">` +
        (fermo() ? '' : `<g class="gira" data-p="${q.id}" style="cursor:crosshair"><line x1="${mw / 2}" y1="-1.5" x2="${mw / 2}" y2="-9" stroke="${BLU}" stroke-width=".8"/><circle cx="${mw / 2}" cy="-11" r="3.2" fill="#fff" stroke="${BLU}" stroke-width="1"/><circle cx="${mw / 2}" cy="-11" r="7" fill="#fff" fill-opacity="0"/></g>`) + `<rect x="-1.5" y="-1.5" width="${PW * KM + 3}" height="${q.h * KM + 3}" fill="${GIALLO}"/>` +
        `<g transform="scale(${KM})"><rect width="${PW}" height="${q.h}" fill="#fff" stroke="${BLU}" stroke-width="6"/>${dentro}</g>` +
        `<circle cx="-1.5" cy="-1.5" r="5" fill="${BLU}"/><text x="-1.5" y="1" font-size="7" font-weight="700" fill="#fff" text-anchor="middle">${i + 1}</text></g>`;
    });
    const manca = S.pannelli.findIndex(q => !q.pos);
    if (manca >= 0 && !fermo()) g += `<text x="${LW / 2}" y="${z.y0 + z.h - 8}" font-size="6.5" font-weight="400" fill="${BLU}" text-anchor="middle">Clic sulla pianta per piazzare il pannello ${manca + 1}. I pannelli già piazzati si trascinano; il pallino sopra li ruota.</text>`;
    return g;
  }
  function piazza(e) {                                  // sposta sulla pianta il pannello attivo, seguendo il puntatore
    const z = ZONE.find(q => q.id === 'mp'), q = S.pannelli.find(o => o.id === attivo); if (!z || !q || fermo()) return;
    const p = punto(e), w = PW * KM, h = q.h * KM;
    q.pos = { x: +Math.max(0, Math.min(p.x - w / 2, LW - w)).toFixed(1), y: +Math.max(0, Math.min(p.y - z.y0 - h / 2, z.h - h)).toFixed(1) };
    disegna();
  }
  function gira(e) {                                    // ruota liberamente il pannello attivo attorno al suo centro
    const z = ZONE.find(q => q.id === 'mp'), q = S.pannelli.find(o => o.id === attivo); if (!z || !q || !q.pos || fermo()) return;
    const p = punto(e), cx = q.pos.x + PW * KM / 2, cy = z.y0 + q.pos.y + q.h * KM / 2;
    let a = Math.round(Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI + 90);
    for (const k of [0, 90, 180, 270, 360]) if (Math.abs(((a % 360) + 360) % 360 - k) <= 3) a = k;      // vicino agli angoli retti si aggancia
    q.rot = ((a % 360) + 360) % 360;
    disegna();
  }
  function lati(m) {                                   // misure del modulo non ruotato
    if (m.t === 'pitt') return [75, 75];
    if (m.t === 'freccia') return [m.lato, m.lato];
    return [m.w, m.h];
  }
  function dim(m, zid) {                               // ingombro sul tavolo
    if (zid === 'sc') return [75, SCAFF];
    const [w, h] = lati(m);
    return m.rot % 2 ? [h, w] : [w, h];
  }
  function contenuto(m) {
    const [w, h] = lati(m), fg = m.inv ? BIANCO : BLU, bg = m.inv ? PLA : BIANCO;      // i segni restano blu pieno: si leggono meglio
    let s = `<rect width="${w}" height="${h}" fill="${bg}" stroke="${BLU}" stroke-width=".6"/>`;
    if (m.t === 'pitt') {
      const t = tracciato(m.ref);
      s += cavo(`d="${t.d}" transform="translate(9 9) scale(5.7)"`, fg, t.w, 5.7);
    } else if (m.t === 'freccia') {
      s += cavo(`d="M-5 0H5M1.6 -3.4L5 0L1.6 3.4" transform="translate(${w / 2} ${h / 2}) scale(${w / 15})${m.ref === 'diagonale' ? ' rotate(-45)' : ''}"`, fg, 1.1, w / 15);
    } else if (m.t === 'base') {
      if (m.ref !== 'liscia') s += motivo(m, w, h);
    } else if (m.t === 'scritta') {
      const tx = (m.testo || '').toUpperCase();
      // sulla stessa riga (stessa lastra o pannello, stessa altezza) le lettere sono alte uguali: vale la scritta più stretta
      const riga = m.z ? S.moduli.filter(o => o.t === 'scritta' && o.z === m.z && o.y === m.y && (o.rot || 0) % 2 === (m.rot || 0) % 2 && (+o.h || 75) === (+m.h || 75)) : [];
      const f = Math.min(corpoScritta(tx, w, h), ...riga.map(o => corpoScritta(o.testo, +o.w || 75, +o.h || 75)));
      s += `<text class="scr" x="${w / 2}" y="${h / 2}" font-size="${f.toFixed(1)}" font-weight="600" fill="${fg}"${fg === PLA ? ` stroke="${BORDO}" stroke-width=".7" paint-order="stroke" stroke-linejoin="round"` : ''} text-anchor="middle" dominant-baseline="central">${esc(tx)}</text>`;
    }
    return s;
  }
  // il motivo cavo di una tessera: tipo, passo, vuoto e angolo li sceglie il gruppo
  let nMot = 0;
  // grandezza delle lettere che sta nel modulo (Lexend SemiBold, il font della scritta «Biblioteca»)
  function corpoScritta(testo, w, h) { const n = Math.max(String(testo || '').length, 1); return Math.min(h * 0.5, (w - 10) / (n * 0.76)); }
  function motivo(m, w, h) {
    const p = Math.max(3, Math.min(+m.passo || 7.5, 30)), v = Math.max(0.6, Math.min(+m.vuoto || 2.4, p - 1)), c = m.inv ? BIANCO : PLA, id = 'mp' + (nMot++);
    const f = { righe: [p, `<path d="M0 ${p / 2}H${p}" stroke="${c}" stroke-width="${v}"/>`],
      rombi: [p, `<path d="M${p / 2} ${p / 2 - v / 2}L${p / 2 + v / 2} ${p / 2}L${p / 2} ${p / 2 + v / 2}L${p / 2 - v / 2} ${p / 2}Z" fill="${c}"/>`],
      puntini: [p, `<circle cx="${p / 2}" cy="${p / 2}" r="${v / 2}" fill="${c}"/>`],
      onde: [2 * p, `<path d="M0 ${p / 2}Q${p / 2} ${p / 2 - p * 0.7} ${p} ${p / 2}T${2 * p} ${p / 2}" fill="none" stroke="${c}" stroke-width="${v}"/>`] }[m.ref];
    if (GENERATIVI.includes(m.ref)) return genera(m, w, h, p, v, c);
    if (!f) return '';
    const b = 3.75;
    return `<pattern id="${id}" width="${f[0]}" height="${p}" patternUnits="userSpaceOnUse" patternTransform="translate(${w / 2} ${h / 2}) rotate(${+m.ang || 0})">${f[1]}</pattern>` +
      `<rect x="${b}" y="${b}" width="${w - 2 * b}" height="${h - 2 * b}" fill="url(#${id})"/>`;
  }
  // moduli decorativi generativi: una griglia di caselle, in ognuna una scelta a caso (sempre la stessa per lo stesso seme)
  function genera(m, w, h, p, v, c) {
    let seme = (+m.seme || 1) >>> 0;
    const caso = () => { seme = (seme * 1664525 + 1013904223) >>> 0; return seme / 4294967296; };
    const nx = Math.max(1, Math.floor((w - 6) / p)), ny = Math.max(1, Math.floor((h - 6) / p));
    const x0 = (w - nx * p) / 2, y0 = (h - ny * p) / 2, n = (q) => +q.toFixed(2);
    let d = '', pieni = '';
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * p, y = y0 + j * p, r = caso(), q = v / 2 + 0.6;        // q: margine nella casella
      if (m.ref === 'labirinto') d += r < 0.5 ? `M${n(x + q)} ${n(y + q)}L${n(x + p - q)} ${n(y + p - q)}` : `M${n(x + p - q)} ${n(y + q)}L${n(x + q)} ${n(y + p - q)}`;
      else if (m.ref === 'archi') {
        const a = p / 2;
        d += r < 0.5 ? `M${n(x + a)} ${n(y + q)}A${n(a - q)} ${n(a - q)} 0 0 1 ${n(x + q)} ${n(y + a)}M${n(x + a)} ${n(y + p - q)}A${n(a - q)} ${n(a - q)} 0 0 1 ${n(x + p - q)} ${n(y + a)}`
          : `M${n(x + a)} ${n(y + q)}A${n(a - q)} ${n(a - q)} 0 0 0 ${n(x + p - q)} ${n(y + a)}M${n(x + a)} ${n(y + p - q)}A${n(a - q)} ${n(a - q)} 0 0 0 ${n(x + q)} ${n(y + a)}`;
      } else if (m.ref === 'cerchi') {
        const rr = Math.min(v / 2, p / 2 - 0.6) * (0.35 + 0.65 * r);
        pieni += `M${n(x + p / 2 - rr)} ${n(y + p / 2)}a${n(rr)} ${n(rr)} 0 1 0 ${n(2 * rr)} 0a${n(rr)} ${n(rr)} 0 1 0 ${n(-2 * rr)} 0Z`;
      } else if (m.ref === 'trattini') {
        if (r < 0.4) d += `M${n(x + q)} ${n(y + p / 2)}H${n(x + p - q)}`; else if (r < 0.8) d += `M${n(x + p / 2)} ${n(y + q)}V${n(y + p - q)}`;
      } else {                                                                 // triangoli: mezzo quadrato, in uno dei quattro versi
        const k = Math.floor(r * 4), a = 0.7, A = [x + a, y + a], B = [x + p - a, y + a], C = [x + p - a, y + p - a], D = [x + a, y + p - a];
        const t = [[A, B, D], [A, B, C], [B, C, D], [A, C, D]][k];
        pieni += 'M' + t.map(u => n(u[0]) + ' ' + n(u[1])).join('L') + 'Z';
      }
    }
    return (d ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${v}" stroke-linecap="round"/>` : '') + (pieni ? `<path d="${pieni}" fill="${c}"/>` : '');
  }
  function scaffale(m) {                               // pittogramma in piedi, sotto la piega e l'aletta che va sul ripiano
    const fg = BLU, bg = BIANCO, t = tracciato(m.ref);   // solo stampa 3D: base bianca, segno blu a incastro
    return `<rect width="75" height="${SCAFF}" fill="${bg}" stroke="${BLU}" stroke-width=".6"/>` +
      `<path d="${t.d}" transform="translate(9 9) scale(5.7)" ${linea(fg, t.w)}/>` +
      `<path d="M0 76H75M0 82H75" stroke="${fg}" stroke-width=".5" stroke-dasharray="3 2" fill="none"/>` +
      `<text x="37.5" y="96" font-size="5.5" font-weight="700" fill="${fg}" text-anchor="middle">PIEGA 90°</text>` +
      `<text x="37.5" y="105" font-size="4.5" fill="${fg}" text-anchor="middle">aletta sul ripiano</text>`;
  }
  function gModulo(m, x, y, zid, classe, sopra) {
    const [W, H] = dim(m, zid);
    let dentro;
    if (zid === 'sc') dentro = scaffale(m);
    else { const [w, h] = lati(m); dentro = `<g transform="translate(${W / 2} ${H / 2}) rotate(${m.rot * 90}) translate(${-w / 2} ${-h / 2})">${eP(zid) ? contenuto(m).split(PLA).join(BLU) : contenuto(m)}</g>`; }
    return `<g class="mod ${classe || ''}" data-id="${m.id || ''}" transform="translate(${x} ${y})">${dentro}${sopra ? sopra(W, H) : ''}</g>`;
  }
  const cornice = (col) => (W, H) => `<rect x="-1" y="-1" width="${W + 2}" height="${H + 2}" fill="none" stroke="${col}" stroke-width="2.4"/>`;

  function disegna() {
    ZONE = zone();
    let s = '';
    for (const z of ZONE) {
      const ty = z.y0 - 6;
      const [capo, ...coda] = z.nome.split(' · ');
      s += `<text x="0" y="${ty}" font-size="8.5" font-weight="700" fill="${BLU}">${esc(capo)}${coda.length ? `<tspan font-size="6.5" font-weight="400" opacity=".75">  ${esc(coda.join(' · '))}</tspan>` : ''}</text>`;
      if (z.pann && !fermo()) {                  // sotto il pannello, ai due lati: la scelta dell'altezza
        const by = z.y0 + z.h + 9, voce = (h) => `<tspan class="alt" data-z="${z.id}" data-h="${h}" font-weight="${h === z.h ? 700 : 400}"${h === z.h ? '' : ' opacity=".7"'}>${h === z.h ? '●' : '○'} ${h}</tspan>`;
        for (const [x, anc] of [[0, 'start'], [LW, 'end']]) s += `<text x="${x}" y="${by}" font-size="6.5" fill="${BLU}" text-anchor="${anc}" xml:space="preserve"><tspan opacity=".7">Altezza   </tspan>${voce(75)}   ${voce(150)}   ${voce(300)}</text>`;
      }
      if (z.id !== 'sc' && z.id !== 'mp') {
        const cosa = z.pann ? 'LUOGO' : 'SEZIONE', conTogli = z.col === 'bianco' || (z.pann > 1 && !fermo());
        const sx = conTogli ? 562 : LW;
        s += `<text class="sez" data-z="${z.id}" x="${sx}" y="${ty}" font-size="8" fill="${BLU}" text-anchor="end"><tspan font-size="6.5" opacity=".75">${cosa}  </tspan><tspan font-weight="700">${esc(S.sezioni[z.id] || '— scrivi —')}</tspan> ✎</text>`;
        if (conTogli) s += `<text class="togli" data-z="${z.id}" x="${LW}" y="${ty}" font-size="6.5" font-weight="400" fill="#d6423a" text-anchor="end">✕ TOGLI</text>`;
      }
      const fondo = z.col === 'blu' ? PLA : z.col === 'bianco' ? 'url(#perla)' : z.col === 'libero' || z.col === 'pianta' ? '#ffffff' : '#eef0fb';
      s += `<rect x="0" y="${z.y0}" width="${LW}" height="${z.h}" fill="${fondo}" stroke="${BLU}" stroke-width=".8"${z.col === 'scaffali' || z.col === 'libero' ? ' stroke-dasharray="4 3"' : ''}/>`;
      if (z.id === 'mp') { s += `<g class="pianta"><rect x="0" y="${z.y0}" width="${LW}" height="${z.h}" fill="#fff" fill-opacity="0"/>${pianta(z.y0)}${mini(z)}</g>`; continue; }
      const g = z.col === 'blu' ? 'rgba(255,255,255,.28)' : 'rgba(47,73,209,.25)';
      const py = z.id === 'sc' ? SCAFF : 75;
      for (let x = 75; x < LW; x += 75) s += `<line x1="${x}" y1="${z.y0}" x2="${x}" y2="${z.y0 + z.h}" stroke="${g}" stroke-width=".4"/>`;
      for (let y = py; y < z.h; y += py) s += `<line x1="0" y1="${z.y0 + y}" x2="${LW}" y2="${z.y0 + y}" stroke="${g}" stroke-width=".4"/>`;
    }
    for (const m of S.moduli) {
      const z = ZONE.find(q => q.id === m.z); if (!z) continue;
      const via = drag && drag.m === m ? 'via' : '';
      s += gModulo(m, m.x, z.y0 + m.y, m.z, via, m.id === sel && !drag ? cornice(GIALLO) : null);
    }
    s += '<g id="fantasma" pointer-events="none"></g>';
    svg.setAttribute('viewBox', `-8 0 ${LW + 16} ${ZONE.alt}`);
    svg.innerHTML = s;
    aggiornaBarra();
    elenco();
    pagina();
  }

  const CONSEGNE = {
    lastre: '<b>PARTE 1 · LE LASTRE DELLA BIBLIOTECA.</b> Le lastre blu/bianco vanno appese in alto, per le macro sezioni: qui vanno bene anche le frecce. Le lastre bianche si aggiungono solo se servono. Clic su «SEZIONE» per scrivere dove va la lastra.',
    scuola: '<b>PARTE 3 · I PANNELLI PER LA SCUOLA.</b> Componete un pannello per un luogo della scuola, come avete fatto con le lastre. Clic su «LUOGO» per scrivere dove va. Con «+ Pannello» ne aggiungete altri, fino a sei. Poi, nella pianta in fondo, fate clic nel punto dove va appeso ogni pannello: si piazzano uno alla volta, in ordine. Sulla pianta ogni pannello si trascina, e con il pallino sopra si ruota.'
  };
  function pagina() {
    document.querySelectorAll('#pagine a').forEach(a => a.classList.toggle('att', a.dataset.p === PAG));
    document.querySelectorAll('[data-pag]').forEach(e => e.classList.toggle('nascosto', !e.dataset.pag.split(' ').includes(PAG)));
    if (!DOCENTE) $('consegna').innerHTML = CONSEGNE[PAG] + ' Il pulsante «Consegna al docente» invia le lastre (parte 1) e la pianta (parte 3). Il pezzo da scaffale (parte 2) si fa nella sua pagina e non si invia da qui.';
  }

  /* ------------------------------------------------------------ regole */
  function libero(m, z, x, y) {
    if (z.id === 'sc' && m.t !== 'pitt') return 'Negli scaffali vanno solo i pittogrammi.';
    if (z.id === 'mp') return 'I moduli vanno nel pannello qui sopra; sulla pianta si sposta il pannello intero.';
    const [W, H] = dim(m, z.id);
    if (x < -0.01 || y < -0.01 || x + W > LW + 0.01 || y + H > z.h + 0.01) return 'Qui il modulo non entra.';
    for (const o of S.moduli) {
      if (o === m || o.z !== z.id) continue;
      const [w, h] = dim(o, o.z);
      if (x < o.x + w - 0.01 && o.x < x + W - 0.01 && y < o.y + h - 0.01 && o.y < y + H - 0.01) return 'Lì c’è già un altro modulo.';
    }
    return '';
  }
  const passoDi = (lato) => lato % 75 ? P : 75;      // si va di modulo intero (75); a mezzo modulo solo le tessere da 37,5
  const scatto = (v, p, max) => Math.max(0, Math.min(Math.round(v / p) * p, max));
  function posa(m, p, fx, fy) {                         // dove cadrebbe il modulo con il puntatore in p
    const z = ZONE.find(q => p.x >= -6 && p.x <= LW + 6 && p.y >= q.y0 - 2 && p.y <= q.y0 + q.h + 2);
    if (!z) { const [W, H] = dim(m, m.z === 'sc' ? 'sc' : ''); return { z: null, ax: p.x - fx * W, ay: p.y - fy * H }; }
    const [W, H] = dim(m, z.id);
    const x = scatto(p.x - fx * W, passoDi(W), Math.max(0, LW - W));
    const y = scatto(p.y - z.y0 - fy * H, z.id === 'sc' ? SCAFF : passoDi(H), Math.max(0, z.h - H));
    return { z, x, y, ax: x, ay: z.y0 + y, errore: libero(m, z, x, y) };
  }

  /* -------------------------------------------------------- trascinamento */
  function punto(e) {
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  function inizia(e, m, nuovo, fx, fy) {
    e.preventDefault();
    drag = { m, nuovo, fx, fy, r: null, x0: e.clientX, y0: e.clientY, mosso: nuovo };
    sel = nuovo ? null : m.id;
    window.addEventListener('pointermove', muovi);
    window.addEventListener('pointerup', lascia);
    window.addEventListener('pointercancel', annulla);
    disegna(); muovi(e);
  }
  function muovi(e) {
    if (!drag) return;
    if (!drag.mosso && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 4) return;
    drag.mosso = true;
    const r = drag.r = posa(drag.m, punto(e), drag.fx, drag.fy);
    const zid = r.z ? r.z.id : (drag.m.z === 'sc' ? 'sc' : '');
    const col = !r.z ? '#d6423a' : r.errore ? '#d6423a' : GIALLO;
    $('fantasma').innerHTML = `<g opacity="${r.z && !r.errore ? 0.9 : 0.55}">${gModulo(drag.m, r.ax, r.ay, zid, '', cornice(col))}</g>`;
    dici(r.z ? r.errore : (drag.nuovo ? '' : 'Lascia qui fuori per eliminare il modulo.'));
  }
  function fine() {
    window.removeEventListener('pointermove', muovi);
    window.removeEventListener('pointerup', lascia);
    window.removeEventListener('pointercancel', annulla);
    drag = null;
  }
  function annulla() { fine(); dici(''); disegna(); }
  function lascia() {
    const d = drag; fine();
    if (!d) return;
    const r = d.r, m = d.m;
    let msg = '';
    if (d.mosso && r) {
      if (r.z && !r.errore) {
        if (r.z.id === 'sc') m.rot = 0;
        m.z = r.z.id; m.x = r.x; m.y = r.y;
        if (d.nuovo) { m.id = 'm' + (S.n++); S.moduli.push(m); }
        sel = m.id;
      } else if (r.z) msg = r.errore;
      else if (!d.nuovo) { S.moduli = S.moduli.filter(o => o !== m); sel = null; }
    }
    dici(msg); salva(); disegna();
  }

  svg.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const g = e.target.closest('.mod');
    if (g) {
      const m = S.moduli.find(o => o.id === g.dataset.id); if (!m) return;
      const p = punto(e), z = zona(m.z), [W, H] = dim(m, m.z);
      inizia(e, m, false, (p.x - m.x) / W, (p.y - z.y0 - m.y) / H);
      return;
    }
    if (e.target.closest('.pianta')) {
      if (fermo()) return;
      const gi = e.target.closest('.gira');
      if (gi) {
        attivo = gi.dataset.p; e.preventDefault();
        const su = () => { window.removeEventListener('pointermove', gira); window.removeEventListener('pointerup', su); salva(); };
        window.addEventListener('pointermove', gira); window.addEventListener('pointerup', su);
        return;
      }
      const mn = e.target.closest('.mini'), libero_ = S.pannelli.find(q => !q.pos);
      attivo = mn ? mn.dataset.p : libero_ ? libero_.id : null;
      if (!attivo) return dici('Tutti i pannelli sono già sulla pianta: trascinali per spostarli.');
      e.preventDefault(); piazza(e);
      const su = () => { window.removeEventListener('pointermove', piazza); window.removeEventListener('pointerup', su); salva(); };
      window.addEventListener('pointermove', piazza); window.addEventListener('pointerup', su);
      return;
    }
    const sz = e.target.closest('.sez'), tg = e.target.closest('.togli');
    if (sz) return chiediSezione(sz.dataset.z);
    if (tg) return togliLastra(tg.dataset.z);
    const al = e.target.closest('.alt');
    if (al) return altezza(al.dataset.z, +al.dataset.h);
    sel = null; disegna();
  });

  /* --------------------------------------------------------------- azioni */
  let tMsg = 0;
  function dici(t) { $('msg').textContent = t || ''; clearTimeout(tMsg); if (t) tMsg = setTimeout(() => { $('msg').textContent = ''; }, 5000); }
  const scelto = () => S.moduli.find(m => m.id === sel) || null;
  function aggiornaBarra() {
    const m = scelto();
    for (const id of ['bRuota', 'bColore', 'bDuplica', 'bElimina']) $(id).disabled = !m;
    if (m && m.z === 'sc') $('bRuota').disabled = $('bColore').disabled = true;
    const t = $('testo'), mostra = !!m && m.t === 'scritta';
    t.classList.toggle('nascosto', !mostra);
    if (mostra && document.activeElement !== t) t.value = m.testo || '';
    const b = !!m && m.t === 'base';
    $('motCtl').classList.toggle('nascosto', !b);
    const gen = b && GENERATIVI.includes(m.ref);
    $('mGenera').classList.toggle('nascosto', !gen); $('mAng').parentElement.classList.toggle('nascosto', gen);
    if (b) { $('mTipo').value = m.ref; for (const [id, k] of [['mPasso', 'passo'], ['mVuoto', 'vuoto'], ['mAng', 'ang']]) if (document.activeElement !== $(id)) $(id).value = m[k]; }
    $('bPannello').disabled = S.pannelli.length >= 6;
    $('bBianca150').disabled = S.bianche.filter(b => b.h === 150).length >= 2;
    $('bBianca75').disabled = S.bianche.filter(b => b.h === 75).length >= 2;
  }
  function ruota() {
    const m = scelto(); if (!m || m.z === 'sc') return;
    const z = zona(m.z), prima = [m.rot, m.x, m.y];
    m.rot = (m.rot + 1) % 4;
    const [W, H] = dim(m, m.z);
    m.x = Math.min(m.x, Math.max(0, LW - W)); m.y = Math.min(m.y, Math.max(0, z.h - H));
    const err = libero(m, z, m.x, m.y);
    if (err) { [m.rot, m.x, m.y] = prima; dici('Ruotato non ci sta: ' + err); }
    salva(); disegna();
  }
  function colore() { const m = scelto(); if (!m || m.z === 'sc') return; m.inv = !m.inv; salva(); disegna(); }
  function elimina() { const m = scelto(); if (!m) return; S.moduli = S.moduli.filter(o => o !== m); sel = null; salva(); disegna(); }
  function duplica() {
    const m = scelto(); if (!m) return;
    const z = zona(m.z), c = Object.assign({}, m), [W, H] = dim(m, m.z), py = m.z === 'sc' ? SCAFF : passoDi(H);
    for (let y = 0; y + H <= z.h + 0.01; y += py) for (let x = 0; x + W <= LW + 0.01; x += passoDi(W)) {
      if (!libero(c, z, x, y)) { c.id = 'm' + (S.n++); c.x = x; c.y = y; S.moduli.push(c); sel = c.id; salva(); disegna(); return; }
    }
    dici('In questa lastra non c’è più posto.');
  }
  function aggiungiBianca(h) {
    if (S.bianche.filter(b => b.h === h).length >= 2) return;
    S.bianche.push({ id: 'w' + (S.n++), h }); salva(); disegna();
  }
  function altezza(zid, h) {                            // un pannello della scuola può essere alto 75, 150 o 300
    const q = S.pannelli.find(o => o.id === zid);
    if (fermo() || !q || h === q.h) return;
    const sotto = Math.max(0, ...S.moduli.filter(m => m.z === zid).map(m => m.y + dim(m, zid)[1]));
    if (h < sotto) return dici('Prima sposta o togli i moduli che stanno più in basso di ' + h + ' mm.');
    q.h = h;
    if (q.pos) q.pos.y = Math.max(0, Math.min(q.pos.y, 262 - h * KM));
    ZONE = zone(); sel = null; salva(); disegna();
  }
  function aggiungiPannello() {
    if (S.pannelli.length >= 6) return;
    S.pannelli.push({ id: 'sw' + (S.n++), h: 300, pos: null }); salva(); disegna();
  }
  function togliLastra(id) {
    const n = S.moduli.filter(m => m.z === id).length, cosa = eP(id) ? 'questo pannello' : 'questa lastra';
    if (n && !confirm(`Su ${cosa} ci sono ${n} moduli. Lo tolgo lo stesso?`)) return;
    S.bianche = S.bianche.filter(b => b.id !== id); S.pannelli = S.pannelli.filter(q => q.id !== id || q.id === 'sw');
    S.moduli = S.moduli.filter(m => m.z !== id); delete S.sezioni[id];
    sel = null; salva(); disegna();
  }
  let zDlg = null;
  function chiediSezione(id) {
    zDlg = id; const d = $('dlg'); $('dlgIn').value = S.sezioni[id] || '';
    if (d.showModal) d.showModal();
    else { const v = prompt('Sezione di questa lastra', S.sezioni[id] || ''); if (v !== null) { S.sezioni[id] = v.trim(); salva(); disegna(); } }
  }
  $('dlg').addEventListener('close', () => {
    if ($('dlg').returnValue === 'ok' && zDlg) { S.sezioni[zDlg] = $('dlgIn').value.trim(); salva(); disegna(); }
    zDlg = null;
  });

  /* ---------------------------------------------------------- elenco pezzi */
  const sigla = (nome) => nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function voce(m) {
    const col = m.inv ? 'base in plastica riciclata, segno bianco' : 'base bianca, segno blu';
    if (m.z === 'sc') return [`Pezzo da scaffale · ${tracciato(m.ref).nome} · stampa 3D: supporto piegato a trama + base 75 × 75 con il segno blu, avvitata`, `<a href="piega.html#scaffale=${m.ref}">apri il supporto in 3D e scarica l’STL</a>`];
    if (m.t === 'pitt') { const f = sigla(tracciato(m.ref).nome); return [`Pittogramma 75 × 75 · ${tracciato(m.ref).nome} · ${col}`, /^bib_/.test(m.ref) ? 'da preparare' : `${f}_base-sede.stl + ${f}_segno.stl`]; }
    if (m.t === 'freccia') return [`Freccia ${m.ref} · base ${m.lato} × ${m.lato} · ${col}`, `base-${m.lato}x${m.lato}-sede-freccia-${m.ref}.stl + freccia-${m.lato === 75 ? 50 : 100}mm.stl`];
    if (m.t === 'base') return [`Tessera ${m.ref === 'liscia' ? 'liscia' : 'con motivo cavo a ' + m.ref} ${num(m.w)} × ${num(m.h)} · ${m.inv ? 'plastica riciclata' : 'bianca'}`, m.ref === 'liscia' ? `base-liscia_${m.w}x${m.h}.stl` : GENERATIVI.includes(m.ref) ? `da preparare: passo ${num(m.passo)}, vuoto ${num(m.vuoto)}, seme ${m.seme}` : `da preparare: passo ${num(m.passo)}, vuoto ${num(m.vuoto)}, angolo ${m.ang}°`];
    return [`Scritta «${(m.testo || '').toUpperCase()}» ${m.w} × ${m.h} · ${col}`, 'da preparare'];
  }
  function elenco() {
    const sez = TUTTE.map(z => {
      const n = S.moduli.filter(m => m.z === z.id).length;
      return `<tr><td>${n}</td><td>${esc(PAGINE[paginaDi(z.id)] + ' — ' + z.nome)}</td><td>${esc(z.id === 'mp' ? `${S.pannelli.filter(q => q.pos).length} di ${S.pannelli.length} pannelli sulla pianta` : S.sezioni[z.id] || '—')}</td></tr>`;
    }).join('');
    $('elenco').innerHTML =
      `<h2>LE PARTI DELLA PROPOSTA</h2><table><tr><th>Moduli</th><th>Parte</th><th>Sezione o luogo</th></tr>${sez}</table>`;
    intestazione();
  }

  /* ------------------------------------------------------- salva e apri */
  function intestazione() { $('stampaTitolo').textContent = `Classe ${S.classe || '—'} · Gruppo ${S.gruppo || '—'} · ${S.studenti || '—'}`; }
  function salva(unisci) {
    ricorda(unisci);
    if (DOCENTE) { if (APERTA) { MODIFICATO = JSON.stringify(S) !== SALVATO; statoDocente(); } return; }      // il docente salva solo con «Salva le modifiche»
    try { localStorage.setItem(CHIAVE, JSON.stringify(S)); } catch (e) { /* senza memoria si lavora lo stesso */ } }

  /* ------------------------------------------------------ torna indietro */
  // ogni modifica passa da salva(): lì si ricorda com'era prima. Le lettere scritte di seguito in una scritta
  // contano come un solo passo. Aprire una consegna (docente) o la pagina azzera la storia.
  const STORIA = [];
  let ultimo = null, tUltimo = 0, ultimoUnito = false;
  function ricorda(unisci) {
    const ora = JSON.stringify(S);
    if (ultimo !== null && ora !== ultimo && !(unisci && ultimoUnito && Date.now() - tUltimo < 1500)) {
      STORIA.push(ultimo); if (STORIA.length > 60) STORIA.shift();
    }
    ultimo = ora; tUltimo = Date.now(); ultimoUnito = !!unisci;
    if ($('bIndietro')) $('bIndietro').disabled = !STORIA.length;
  }
  function azzeraStoria() { STORIA.length = 0; ultimo = JSON.stringify(S); ultimoUnito = false; if ($('bIndietro')) $('bIndietro').disabled = true; }
  function indietro() {
    if (drag || !STORIA.length) return;
    const prima = STORIA.pop();
    S = JSON.parse(prima); ultimo = prima; ultimoUnito = false; sel = null; ZONE = zone();
    for (const k of ['classe', 'gruppo', 'studenti']) $(k).value = S[k];
    if (DOCENTE) { if (APERTA) { $('classe').value = (APERTA.classe || '').slice(0, -CODA.length).toUpperCase(); MODIFICATO = prima !== SALVATO; } statoDocente(); }
    else try { localStorage.setItem(CHIAVE, prima); } catch (e) { /* senza memoria si lavora lo stesso */ }
    $('bIndietro').disabled = !STORIA.length;
    disegna();
  }
  function carica(o) {
    const n = vuoto();
    if (!o || !Array.isArray(o.moduli)) return false;
    n.gruppo = String(o.gruppo || ''); n.classe = String(o.classe || ''); n.studenti = String(o.studenti || ''); n.rid = String(o.rid || ''); n.n = +o.n || 1;
    n.bianche = (o.bianche || []).filter(b => b && (b.h === 150 || b.h === 75)).map(b => ({ id: String(b.id), h: b.h }));
    for (const k of Object.keys(o.sezioni || {})) n.sezioni[k] = String(o.sezioni[k]);
    const alto = (h) => [75, 150, 300].includes(+h) ? +h : 300;
    const posto = (q, h) => q && isFinite(q.x) && isFinite(q.y) ? { x: Math.max(0, Math.min(+q.x, LW - PW * KM)), y: Math.max(0, Math.min(+q.y, 262 - h * KM)) } : null;
    if (Array.isArray(o.pannelli) && o.pannelli.length) {
      n.pannelli = o.pannelli.filter(q => q && eP(String(q.id))).slice(0, 6).map(q => ({ id: String(q.id), h: alto(q.h), pos: posto(q.pos, alto(q.h)), rot: ((+q.rot || 0) % 360 + 360) % 360 }));
      if (!n.pannelli.find(q => q.id === 'sw')) n.pannelli.unshift({ id: 'sw', h: 300, pos: null });
    } else n.pannelli = [{ id: 'sw', h: alto(o.altezza), pos: posto(o.pannello, alto(o.altezza)) }];   // i file di prima: un pannello solo
    const prima = S; S = n; ZONE = zone();
    for (const m of o.moduli) {
      if (!m || !['pitt', 'freccia', 'base', 'scritta'].includes(m.t) || !zona(m.z) || m.z === 'mp') continue;
      const c = { id: 'm' + (S.n++), t: m.t, ref: String(m.ref || ''), z: m.z, x: +m.x || 0, y: +m.y || 0, rot: (+m.rot || 0) % 4, inv: !!m.inv };
      if (m.t === 'pitt' && !SEGNI.find(s => s.id === c.ref)) continue;
      if (m.t === 'freccia') c.lato = m.lato === 150 ? 150 : 75;
      if (m.t === 'base' || m.t === 'scritta') { c.w = +m.w || 75; c.h = +m.h || 75; }
      if (m.t === 'base') { c.passo = +m.passo || 7.5; c.vuoto = +m.vuoto || 2.4; c.ang = +m.ang || 0; c.seme = +m.seme || 1; }
      if (m.t === 'scritta') c.testo = String(m.testo || '');
      if (!libero(c, zona(c.z), c.x, c.y)) S.moduli.push(c);
    }
    if (!S) S = prima;
    sel = null; for (const k of ['classe', 'gruppo', 'studenti']) $(k).value = S[k]; salva(); disegna();
    return true;
  }
  function scarica() {
    const nome = 'proposta-' + (sigla(S.classe + ' ' + S.gruppo) || 'gruppo') + '.json';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
    a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    dici('Salvato il file ' + nome + '.');
  }


  /* ------------------------------------------- consegna in rete (come i pittogrammi) */
  // stessa tabella della pagina di disegno: una riga per gruppo, nella classe «<codice>-lastre»
  const CLOUD = {
    url: 'https://ktowgkhjttesdawiaqrq.supabase.co',
    chiave: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0b3dna2hqdHRlc2Rhd2lhcXJxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NjU5NjIsImV4cCI6MjExMDM0MTk2Mn0.cB2mBBVNvnMUZWSwnRaXmwV8rYSg-267rj9pk1yUyGU'
  };
  const CODA = '-lastre';
  let db = null;
  const rete = () => db || (window.supabase ? (db = window.supabase.createClient(CLOUD.url, CLOUD.chiave)) : null);
  const nuovoId = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)));
  const diciRete = (t) => { $('statoRete').textContent = t; };
  async function consegna() {
    const c = sigla(S.classe);
    if (!c) return diciRete('Scrivete la classe.');
    if (!S.gruppo.trim()) return diciRete('Scrivete il nome del gruppo.');
    if (S.studenti.trim().split(/\s+/).length < 2) return diciRete('Scrivete nome e cognome di ogni studente.');
    if (!rete()) return diciRete('Senza internet: usate «Salva file».');
    if (!S.rid) S.rid = nuovoId();
    salva(); diciRete('Invio…');
    const { error } = await db.from('pittogrammi_segni').upsert([{ id: S.rid, classe: c + CODA, autori: S.studenti.trim(), nome: S.gruppo.trim(),
      tratti: [{ proposta: S }], aggiornato: new Date().toISOString() }]);
    diciRete(error ? 'Non consegnato: ' + error.message : 'Consegnato alle ' + new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + '. Dopo ogni modifica, consegnate di nuovo.');
  }
  $('bConsegna').addEventListener('click', consegna);

  /* ------------------------------------------------------- vista docente */
  let righe = [];
  async function leggiClassi() {
    if (!rete()) { $('consegne').innerHTML = '<p>Senza internet non riesco a leggere le consegne.</p>'; return; }
    const { data, error } = await db.from('pittogrammi_segni').select('classe').like('classe', '%' + CODA);
    if (error) { $('consegne').innerHTML = `<p>Errore: ${esc(error.message)}</p>`; return; }
    const cl = [...new Set(data.map(r => r.classe))].sort(), s = $('selClasse'), prima = s.value;
    s.innerHTML = '<option value="">— classe —</option>' + cl.map(c => `<option value="${esc(c)}">${esc(c.slice(0, -CODA.length).toUpperCase())}</option>`).join('');
    if (cl.includes(prima)) s.value = prima; else if (cl.length === 1) s.value = cl[0];
    leggiConsegne();
  }
  async function leggiConsegne() {
    const c = $('selClasse').value; righe = [];
    if (c) {
      const { data, error } = await db.from('pittogrammi_segni').select('*').eq('classe', c).order('nome');
      if (error) { $('consegne').innerHTML = `<p>Errore: ${esc(error.message)}</p>`; return; }
      righe = data || [];
    }
    vociConsegne(c);
  }
  const quando = (d) => new Date(d).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const primoTratto = (r) => (r && Array.isArray(r.tratti) && r.tratti[0]) || {};
  function vociConsegne(c) {
    $('consegne').innerHTML = !c ? '<p>Scegli una classe.</p>' : !righe.length ? '<p>Ancora nessuna consegna.</p>' :
      righe.map((r, i) => `<button class="consegna${APERTA && r.id === APERTA.id ? ' att' : ''}" data-i="${i}"><b>${esc(r.nome || '(senza nome)')}</b><small>${esc(r.autori || '')}</small><small>consegnato ${quando(r.aggiornato)}</small>${primoTratto(r).docente ? `<small>modificato dal docente ${quando(primoTratto(r).docente)}</small>` : ''}</button>`).join('') +
      '<p><button class="consegna" id="bAggiorna" style="text-align:center">↻ AGGIORNA</button></p>';
  }
  // il docente può cambiare la consegna aperta e salvarla al posto di quella dello studente.
  // La prima volta la versione dello studente resta nella stessa riga («originale») e si può ripristinare.
  function statoDocente() {
    if (!$('bSalvaDoc')) return;
    const t = primoTratto(APERTA);
    $('bSalvaDoc').disabled = !(APERTA && MODIFICATO);
    $('bOriginale').disabled = !(APERTA && t.originale);
    $('statoDoc').textContent = !APERTA ? 'Apri una consegna per modificarla.' : MODIFICATO ? 'Modifiche non salvate.' : t.docente ? 'Modificata dal docente il ' + quando(t.docente) + '.' : 'Versione dello studente.';
  }
  function apriConsegna(r, p) {
    APERTA = r;
    carica(Object.assign({}, p, { gruppo: r.nome, studenti: r.autori }));
    $('classe').value = (r.classe || '').slice(0, -CODA.length).toUpperCase();
    SALVATO = JSON.stringify(S); MODIFICATO = false; azzeraStoria();
    $('colModuli').classList.remove('nascosto');
    statoDocente();
  }
  async function salvaDocente() {
    if (!APERTA || !MODIFICATO) return;
    if (!rete()) return void ($('statoDoc').textContent = 'Senza internet non posso salvare.');
    const t = primoTratto(APERTA);
    const ora = JSON.stringify(S), tratti = [{ proposta: JSON.parse(ora), originale: t.originale || t.proposta, docente: new Date().toISOString() }];
    $('bSalvaDoc').disabled = true; $('statoDoc').textContent = 'Salvo…';
    // la stessa riga, con gli stessi dati dello studente: cambia solo la proposta (la data di consegna resta quella)
    const { error } = await db.from('pittogrammi_segni').upsert([{ id: APERTA.id, classe: APERTA.classe, autori: APERTA.autori, nome: APERTA.nome, tratti, aggiornato: APERTA.aggiornato }]);
    if (error) { $('bSalvaDoc').disabled = false; $('statoDoc').textContent = 'Non salvato: ' + error.message; return; }
    APERTA.tratti = tratti; SALVATO = ora; MODIFICATO = JSON.stringify(S) !== SALVATO;
    statoDocente(); vociConsegne($('selClasse').value);
  }
  function modoDocente() {
    document.querySelector('.testata h1').textContent = 'WAYFINDING: LE PROPOSTE DEI GRUPPI';
    $('colDocente').classList.remove('nascosto'); $('colModuli').classList.add('nascosto');
    document.querySelectorAll('#pagine a').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); PAG = a.dataset.p; sel = null; disegna(); }));
    for (const id of ['barraFile', 'consegna']) $(id).classList.add('nascosto');
    $('barraFile').insertAdjacentHTML('afterend', '<div class="barra"><button id="bSalvaDoc" class="pieno" disabled>Salva le modifiche</button><button id="bOriginale" disabled>Versione dello studente</button><button id="bStampa2">Stampa / PDF</button><span id="statoDoc"></span></div>');
    $('bStampa2').addEventListener('click', () => window.print());
    $('bSalvaDoc').addEventListener('click', salvaDocente);
    $('bOriginale').addEventListener('click', () => {
      const o = primoTratto(APERTA).originale;
      if (!o || !confirm('Torno alla versione consegnata dallo studente? Diventa definitiva quando premi «Salva le modifiche».')) return;
      carica(Object.assign({}, o, { gruppo: APERTA.nome, studenti: APERTA.autori }));
      statoDocente();                                 // carica() ha già confrontato con la versione salvata
    });
    window.addEventListener('beforeunload', (e) => { if (MODIFICATO) { e.preventDefault(); e.returnValue = ''; } });
    for (const k of ['classe', 'gruppo', 'studenti']) $(k).readOnly = true;
    $('selClasse').addEventListener('change', leggiConsegne);
    $('consegne').addEventListener('click', (e) => {
      if (e.target.closest('#bAggiorna')) return leggiClassi();
      const b = e.target.closest('.consegna'); if (!b) return;
      const r = righe[+b.dataset.i], p = primoTratto(r).proposta;
      if (!p) return dici('Questa consegna non si legge.');
      if (MODIFICATO && !confirm('Le modifiche alla consegna aperta non sono salvate. Apro l’altra e le perdo?')) return;
      apriConsegna(r, p);
      $('consegne').querySelectorAll('.consegna').forEach(x => x.classList.toggle('att', x === b));
    });
    disegna(); statoDocente(); leggiClassi();
  }

  /* ------------------------------------------------ la plastica riciclata */
  // un riquadro che si ripete: fondo blu con venature e scaglie più chiare e bianche, come le lastre blu/bianco
  function plastica(perla) {
    const W = 900, H = 450, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    let seme = 20261209;
    const caso = () => { seme = (seme * 1664525 + 1013904223) >>> 0; return seme / 4294967296; };
    g.fillStyle = '#9fb4e2'; g.fillRect(0, 0, W, H);       // fondo bianco-azzurro, sopra le macchie blu
    const macchia = (x, y, rx, ry, a, col) => {
      for (const dx of [-W, 0, W]) for (const dy of [-H, 0, H]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, a, 0, 6.2832); g.fillStyle = col; g.fill(); }
    };
    if (perla) {                                          // le lastre bianche: madreperla
      g.fillStyle = '#f1efe8'; g.fillRect(0, 0, W, H);
      const toni = ['rgba(255,214,228,.30)', 'rgba(196,222,246,.34)', 'rgba(255,255,255,.65)', 'rgba(214,236,214,.26)', 'rgba(232,214,246,.26)', 'rgba(255,240,205,.30)'];
      for (let i = 0; i < 420; i++) macchia(caso() * W, caso() * H, 25 + caso() * 90, 5 + caso() * 16, -0.25 + (caso() - 0.5) * 0.8, toni[i % 6]);
      return c.toDataURL('image/jpeg', 0.85);
    }
    const blu = ['rgba(20,60,180,.9)', 'rgba(30,80,205,.88)', 'rgba(50,100,215,.8)', 'rgba(14,44,150,.9)'];
    for (let i = 0; i < 140; i++) macchia(caso() * W, caso() * H, 30 + caso() * 80, 8 + caso() * 20, -0.25 + (caso() - 0.5) * 0.5, 'rgba(120,155,225,.28)');
    for (let i = 0; i < 1000; i++) macchia(caso() * W, caso() * H, 6 + caso() * 24, 2.5 + caso() * 7, -0.25 + (caso() - 0.5) * 0.7, blu[i % 4]);
    for (let i = 0; i < 200; i++) macchia(caso() * W, caso() * H, 4 + caso() * 14, 1.5 + caso() * 4, -0.25 + (caso() - 0.5) * 0.7, `rgba(240,245,252,${(0.5 + caso() * 0.4).toFixed(2)})`);
    return c.toDataURL('image/jpeg', 0.85);
  }

  /* ------------------------------------------------------------ tavolozza */
  const PAL = [];
  function pezzo(m, nome) {
    const [w, h] = lati(m), k = PAL.push(m) - 1;
    return `<div class="pezzo" data-k="${k}" title="${esc(nome)}"><svg viewBox="-1 -1 ${w + 2} ${h + 2}" style="height:${Math.max(14, Math.round(44 * h / 75))}px">${contenuto(m).split(PLA).join(BLU)}</svg><small>${esc(nome)}</small></div>`;
  }
  function tavolozza() {
    const d = '';
    $('motivi').innerHTML = d + `<pattern id="plastica" width="300" height="150" patternUnits="userSpaceOnUse"><image href="${plastica()}" width="300" height="150" preserveAspectRatio="none"/></pattern><pattern id="perla" width="300" height="150" patternUnits="userSpaceOnUse"><image href="${plastica(true)}" width="300" height="150" preserveAspectRatio="none"/></pattern>`;
    const nuovo = (o) => Object.assign({ rot: 0, inv: false }, o);
    $('palPitt').innerHTML = SEGNI.filter(DI_BIBLIOTECA).map(s => pezzo(nuovo({ t: 'pitt', ref: s.id }), s.nome)).join('');
    // i numeri delle aule: un modulo per cifra; selezionato, si può scrivere anche un numero a due cifre
    const numeri = () => '0123456789'.split('').map(t => pezzo(nuovo({ t: 'scritta', testo: t, w: 75, h: 75 }), t)).join('');
    const aula = () => pezzo(nuovo({ t: 'scritta', testo: 'AULA', w: 150, h: 75 }), 'AULA');
    // INFO serve anche fuori dalla biblioteca: sta in tutte e due le tavolozze
    $('palScuola').innerHTML = SEGNI.filter(s => !DI_BIBLIOTECA(s) || s.id === 'bib_info').map(s => pezzo(nuovo({ t: 'pitt', ref: s.id }), s.nome)).join('') + numeri();
    if ($('palAula')) $('palAula').innerHTML = aula();
    if ($('palNumeri')) $('palNumeri').innerHTML = numeri();      // gli stessi numeri (e AULA tra le scritte) anche nella pagina delle lastre; il controllo serve se il browser ha ancora la pagina vecchia
    $('palFrecce').innerHTML = [75, 150].map(l => ['dritta', 'diagonale'].map(r => pezzo(nuovo({ t: 'freccia', ref: r, lato: l }), `${r} ${l}`)).join('')).join('');
    $('palSigle').innerHTML = ['IT', 'EN', 'SP', 'DE', 'FR'].map(t => pezzo(nuovo({ t: 'scritta', testo: t, w: 75, h: 75 }), t)).join('');
    $('palScritte').innerHTML = [[150, 'DIZIONARI'], [225, 'LETTERATURA'], [150, 'PRESTITI'], [150, 'INFO'], [150, 'RIVISTE'], [300, 'RIVISTE'], [150, 'NOVITÀ'], [225, 'LIBRO DEL MESE'], [150, 'AULA']].map(([w, t]) => pezzo(nuovo({ t: 'scritta', testo: t, w, h: 75 }), `${w} × 75`)).join('');
    $('palScritteScuola').innerHTML = [[150, 'AULE'], [225, 'LABORATORI'], [150, 'BAGNI'], [225, 'SEGRETERIA'], [225, 'SALA DOCENTI'], [225, 'BIBLIOTECA'], [225, 'AUDITORIUM'], [150, 'PALESTRA'], [150, 'BAR'], [225, 'MACCHINETTE'], [225, 'STAMPA 3D'], [150, 'USCITA'], [150, 'SCALE'], [225, 'PIANO TERRA'], [225, 'PRIMO PIANO'], [300, 'DIFFERENZIATA']].map(([w, t]) => pezzo(nuovo({ t: 'scritta', testo: t, w, h: 75 }), t)).join('');
    $('selMotivo').innerHTML = $('mTipo').innerHTML;
    basi();
  }
  let primaBase = -1;
  function basi() {
    if (primaBase < 0) primaBase = PAL.length; else PAL.length = primaBase;
    const mo = $('selMotivo').value || MOTIVI[0];
    $('palBasi').innerHTML = FORMATI.map(([w, h]) => pezzo({ t: 'base', ref: mo, w, h, rot: 0, inv: false, passo: GENERATIVI.includes(mo) ? 12.5 : 7.5, vuoto: mo === 'cerchi' ? 9 : 2.4, ang: 0, seme: 7 }, `${num(w)} × ${num(h)}`)).join('');
  }
  $('moduli').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.pezzo'); if (!el || e.button) return;
    const nuovo = Object.assign({}, PAL[+el.dataset.k]);
    if (nuovo.t === 'base') nuovo.seme = 1 + Math.floor(Math.random() * 99999);      // ogni modulo decorativo nasce diverso
    inizia(e, nuovo, true, 0.5, 0.5);
  });
  $('selMotivo').addEventListener('change', basi);

  /* --------------------------------------------------------------- comandi */
  $('bRuota').addEventListener('click', ruota);
  $('bColore').addEventListener('click', colore);
  $('bDuplica').addEventListener('click', duplica);
  $('bElimina').addEventListener('click', elimina);
  $('bPannello').addEventListener('click', aggiungiPannello);
  $('bBianca150').addEventListener('click', () => aggiungiBianca(150));
  $('bBianca75').addEventListener('click', () => aggiungiBianca(75));
  $('bSalva').addEventListener('click', scarica);
  $('bStampa').addEventListener('click', () => window.print());
  $('bSvuota').addEventListener('click', () => { if (confirm('Cancello tutta la proposta?')) { const p = S; S = vuoto(); for (const k of ['classe', 'gruppo', 'studenti', 'rid']) S[k] = p[k]; sel = null; salva(); disegna(); } });
  $('bApri').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { let ok = false; try { ok = carica(JSON.parse(t)); } catch (err) { ok = false; } dici(ok ? '' : 'Questo file non è una proposta.'); });
    e.target.value = '';
  });
  for (const k of ['classe', 'gruppo', 'studenti']) $(k).addEventListener('input', () => { S[k] = $(k).value; salva(true); intestazione(); });
  const opzMotivi = '<optgroup label="Generativi">' + GENERATIVI.map(m => `<option value="${m}">${m}</option>`).join('') + '</optgroup><optgroup label="Regolari">' + MOTIVI.filter(m => !GENERATIVI.includes(m)).map(m => `<option value="${m}">${m}</option>`).join('') + '</optgroup>';
  $('mTipo').innerHTML = opzMotivi;
  $('mGenera').addEventListener('click', () => { const m = scelto(); if (m && m.t === 'base') { m.seme = 1 + Math.floor(Math.random() * 99999); salva(); disegna(); } });
  $('mTipo').addEventListener('change', () => { const m = scelto(); if (m && m.t === 'base') { m.ref = $('mTipo').value; salva(); disegna(); } });
  for (const [id, k] of [['mPasso', 'passo'], ['mVuoto', 'vuoto'], ['mAng', 'ang']]) $(id).addEventListener('input', () => {
    const m = scelto(), v = parseFloat($(id).value.replace(',', '.'));
    if (m && m.t === 'base' && isFinite(v)) { m[k] = v; salva(true); disegna(); }
  });
  $('testo').addEventListener('input', () => { const m = scelto(); if (m && m.t === 'scritta') { m.testo = $('testo').value; salva(true); disegna(); } });
  // se il browser ha ancora la pagina vecchia (senza il pulsante), il pulsante lo crea il programma
  if (!$('bIndietro')) $('bElimina').insertAdjacentHTML('afterend', '<button id="bIndietro" title="Annulla l’ultima modifica (Cmd/Ctrl + Z)" disabled>↶ Indietro</button>');
  $('bIndietro').addEventListener('click', indietro);
  window.addEventListener('keydown', (e) => {
    const campo = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !campo && !$('dlg').open) { e.preventDefault(); indietro(); return; }
    if (campo || e.metaKey || e.ctrlKey || $('dlg').open) return;
    const k = e.key.toLowerCase();
    if (k === 'r') ruota(); else if (k === 'c') colore(); else if (k === 'd') duplica();
    else if (k === 'delete' || k === 'backspace') { e.preventDefault(); elimina(); }
    else if (k === 'escape') { if (drag) annulla(); else { sel = null; disegna(); } }
  });

  /* ---------------------------------------------------------------- avvio */
  tavolozza();
  let memoria = null;
  try { memoria = DOCENTE ? null : JSON.parse(localStorage.getItem(CHIAVE) || 'null'); } catch (e) { memoria = null; }
  if (DOCENTE) modoDocente(); else if (!memoria || !carica(memoria)) disegna();
  azzeraStoria();
  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    if (h === 'docente') return location.reload();
    if (PAGINE[h] && h !== PAG) { PAG = h; sel = null; disegna(); $('tavolo').scrollTop = 0; }
  });
  window.COMPONI = { stato: () => S, carica };
})();
