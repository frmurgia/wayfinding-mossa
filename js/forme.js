/* =====================================================================
   FORME — forme parametriche per la segnaletica della biblioteca,
   con i pittogrammi disegnati dagli studenti (pittogrammi/index.html)
   Tutte le misure in mm. Il pezzo è disegnato piatto sul piano XY.
   Angolo di piega: + verso l'alto (lato stampato in superficie),
                    − verso il basso (lato appoggiato al piatto).
   ===================================================================== */
(function (root) {
  'use strict';

  const PI = Math.PI;
  const rett = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const cerchio = (cx, cy, r, n) => {
    n = n || 28;
    const p = [];
    for (let i = 0; i < n; i++) p.push([cx + r * Math.cos(2 * PI * i / n), cy + r * Math.sin(2 * PI * i / n)]);
    return p;
  };

  /* ---------- pittogrammi monolinea su griglia 10×10 ---------- */
  /* ---------- i pittogrammi ----------
     Solo i segni scelti dalla classe: js/scelti.js (root.SEGNI_SCELTI),
     polilinee su una griglia 10 × 10 con il loro spessore di linea. */
  const GLIFI = { nessuno: { nome: '— nessuno —', tratti: [] } };
  // in questo esercizio solo i pezzi della biblioteca
  const SCELTI = (root.SEGNI_SCELTI || (typeof require === 'function' ? require('./scelti.js') : [])).filter(s => /BIBLIOTECA|SILENZIO/.test(s.nome));
  for (const s of SCELTI) GLIFI[s.id] = { nome: s.nome, tratti: s.tratti, linea: s.linea, mm: s.mm, idSegno: 'scelto-' + s.id };
  for (const s of (root.SEGNI_BIBLIOTECA || [])) GLIFI[s.id] = { nome: s.nome, tratti: s.tratti, linea: s.linea, mm: s.mm, idSegno: 'scelto-' + s.id };
  // il segno proposto quando si sceglie una forma: il primo dei scelti
  const GLIFO_INIZIALE = SCELTI.length ? SCELTI[0].id : 'nessuno';
  const idDelSegno = (idSegno) => Object.keys(GLIFI).find(k => GLIFI[k].idSegno === idSegno) || null;

  // pittogramma -> tratti in mm (centro, lato, rotazione in gradi)
  function glifo(id, cx, cy, lato, rot, specchiaY) {
    const g = GLIFI[id] || GLIFI.nessuno;
    const a = (rot || 0) * PI / 180, c = Math.cos(a), s = Math.sin(a), k = lato / 10;
    return g.tratti.map(t => ({
      chiusa: !!t.chiusa, w: (g.linea || 0.53) * k,
      pts: t.pts.map(p => {
        const x = (p[0] - 5) * k, y = (specchiaY ? 5 - p[1] : p[1] - 5) * k;
        return [cx + x * c - y * s, cy + x * s + y * c];
      })
    }));
  }

  // l'elenco per i menu «Pittogramma»: un solo array, così chi aggiunge un segno lo aggiorna per tutte le forme
  const opzGlifi = [];
  function aggiornaOpzioni() {
    opzGlifi.length = 0;
    for (const k of Object.keys(GLIFI)) opzGlifi.push([k, GLIFI[k].nome]);
  }
  aggiornaOpzioni();
  function aggiungiGlifo(id, g) { GLIFI[id] = g; aggiornaOpzioni(); }
  // sul retro di un pezzo ripiegato a U il segno va capovolto, così si legge dritto
  const glifoRetro = (id, cx, cy, lato) => glifo(id, cx, cy, lato, 180);

  // il menu «Rotazione del pittogramma»: a passi di 90°, così il segno resta dentro il quadrato.
  // Il valore è quanto il segno gira in senso orario, guardando il pezzo finito.
  const opzRotazione = [['0', 'Dritto'], ['90', 'Girato a destra (90°)'], ['180', 'Capovolto (180°)'], ['270', 'Girato a sinistra (90°)']];
  const rotazione = (p) => +p.rot || 0;
  // gli angoli di glifo() girano in senso antiorario guardando il lato stampato in alto. Sul pezzo da scaffale
  // quel lato resta fuori, dalla parte di chi guarda: il senso è lo stesso della tessera.
  const SENSO_TESSERA = -1, SENSO_SCAFFALE = -1;

  // fascia cerniera sul lato mobile (dove la plastica si curva)
  function zonaCurva(a, b, latoNormale, lunghezza, extra) {
    // a,b: linea di piega; latoNormale: +1/-1 rispetto alla normale (-dy,dx)
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    const nx = -dy / l * latoNormale, ny = dx / l * latoNormale;
    const c = lunghezza / 2;
    return { a: [a[0] + nx * c, a[1] + ny * c], b: [b[0] + nx * c, b[1] + ny * c], larghezza: lunghezza + (extra || 3) };
  }
  const lungCurva = (r, t, gradi) => (r + t / 2) * Math.abs(gradi) * PI / 180;
  const FORO_VITE = 3.4;      // foro passante per vite M3, lo stesso delle basi quadrate (cartelli-3d/genera-basi.py)

  /* ---------- FORME ---------- */
  const FORME = {
    scaffale: {
      nome: 'Pezzo da scaffale (piega a 90°)',
      parametri: [
        { k: 'faccia', nome: 'Sulla faccia', tipo: 'sel', opzioni: [['base', 'Base quadrata avvitata (4 fori per viti M3)'], ['segno', 'Pittogramma a incastro nel pezzo']], def: 'base' },
        { k: 'A', nome: 'Lato della faccia', min: 60, max: 150, passo: 1, def: 75 },
        { k: 'fl', nome: 'Aletta sul ripiano', min: 15, max: 120, passo: 1, def: 40 },
        { k: 'r', nome: 'Raggio della piega', min: 1, max: 30, passo: 0.5, def: 6 },
        { k: 'glifo', nome: 'Pittogramma', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE, se: (p) => p.faccia === 'segno' },
        { k: 'rot', nome: 'Rotazione del pittogramma', tipo: 'sel', opzioni: opzRotazione, def: '0', se: (p) => p.faccia === 'segno' }
      ],
      // l'aletta si appoggia sul ripiano (sotto i libri), la faccia sta in piedi sul bordo
      costruisci(p, t) {
        const { A, fl, r } = p;
        const Lc = lungCurva(r, t, 90);
        if (p.faccia !== 'segno') {
          // SUPPORTO PER LA BASE QUADRATA (quelle stampate a parte: 75 × 75 × 4 con due fori svasati per viti M3).
          // La curva sta tutta sotto la faccia: la faccia resta piana e grande quanto la base, A × A.
          // I fori sono dove li hanno le basi: a metà altezza, a 8 mm dai lati (5,5 sotto i 50 mm). Sono quattro,
          // a croce, così la base si avvita anche girata di 90°.
          const xp = -A / 2 - Lc;
          const piega = { nome: 'aletta', a: [xp, -A / 2 - 1], b: [xp, A / 2 + 1], angolo: -90, raggio: r, fase: 1 };
          const d = A / 2 - (A < 50 ? 5.5 : 8);
          const centri = [[0, d], [0, -d], [d, 0], [-d, 0]];
          return {
            area: [rett(xp - fl, -A / 2, A / 2, A / 2)],
            fori: centri.map(c => cerchio(c[0], c[1], FORO_VITE / 2, 24)),
            pieni: centri.map(c => cerchio(c[0], c[1], 4.6, 28)),      // un anello pieno attorno a ogni foro: ci appoggia il dado
            pieghe: [piega],
            cerniere: [zonaCurva(piega.a, piega.b, -1, Lc, 4)],
            rilievi: [],
            base: [xp - fl / 2, 0],
            origineTrama: [0, 0],                                      // la trama parte dal centro della faccia: resta simmetrica
            nota: `fori come nelle basi ${A} × ${A} · 2 viti M3 × 10 con dado`,
            vistaRuota: [0, 180, 0]
          };
        }
        const piega = { nome: 'aletta', a: [-A / 2, -A / 2 - 1], b: [-A / 2, A / 2 + 1], angolo: -90, raggio: r, fase: 1 };
        return {
          area: [rett(-A / 2 - Lc - fl, -A / 2, A / 2, A / 2)],
          pieghe: [piega],
          cerniere: [zonaCurva(piega.a, piega.b, -1, Lc, 4)],
          rilievi: glifo(p.glifo, 0, 0, A - 18, -90 + SENSO_SCAFFALE * rotazione(p)),
          base: [-A / 2 - Lc - fl / 2, 0],
          vistaRuota: [0, 180, 0]
        };
      }
    },

    tessera: {
      nome: 'Tessera pittogramma (piatta)',
      parametri: [
        { k: 'A', nome: 'Lato', min: 30, max: 200, passo: 1, def: 75 },
        { k: 'glifo', nome: 'Pittogramma', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE },
        { k: 'rot', nome: 'Rotazione del pittogramma', tipo: 'sel', opzioni: opzRotazione, def: '0' }
      ],
      costruisci(p) {
        return {
          area: [rett(-p.A / 2, -p.A / 2, p.A / 2, p.A / 2)],
          pieghe: [], cerniere: [],
          rilievi: glifo(p.glifo, 0, 0, p.A - 18, SENSO_TESSERA * rotazione(p)),
          base: [0, 0]
        };
      }
    }
  };

  function parametriDefault(idForma) {
    const o = {};
    for (const q of FORME[idForma].parametri) o[q.k] = q.def;
    return o;
  }

  /* ---------- ESEMPI per la presentazione del corso ---------- */
  const ESEMPI = [
    {
      id: 'scaffale', forma: 'scaffale', titolo: 'Il pezzo da scaffale', lezione: 'Biblioteca — dentro le librerie',
      testo: 'Un supporto a trama, veloce da stampare: l’aletta si appoggia sul ripiano, sotto i libri, e la faccia resta in piedi sul bordo. Sulla faccia si avvita la base quadrata da 75 mm con il suo pittogramma.',
      aggancio: 'aletta sul ripiano',
      trama: { tipo: 'griglia', passo: 7.5, larghezza: 1.2, angolo: 0, bordo: 2.4 }, strati: 10, colore: 'bianco', coloreRilievo: 'blu'
    },
    {
      id: 'tessera', forma: 'tessera', titolo: 'Il pittogramma', lezione: 'Biblioteca — il modulo da 75 mm',
      testo: 'Il modulo piatto da 75 mm con il segno scelto dalla classe.',
      aggancio: '—',
      trama: { tipo: 'pieno', passo: 6, larghezza: 1.2, angolo: 0, bordo: 2.4 }, strati: 10, colore: 'bianco', coloreRilievo: 'blu'
    }
  ];

  const COLORI = {
    bianco: { nome: 'Bianco', hex: '#f2f1ec' },
    giallo: { nome: 'Giallo', hex: '#f1d82a' },
    nero: { nome: 'Nero', hex: '#262626' },
    grigio: { nome: 'Grigio', hex: '#9da3a6' },
    blu: { nome: 'Blu', hex: '#2f64c8' },
    verde: { nome: 'Verde', hex: '#4f9a62' },
    rosso: { nome: 'Rosso', hex: '#d6423a' },
    arancio: { nome: 'Arancio', hex: '#ee8a2a' },
    marrone: { nome: 'Marrone', hex: '#7a5232' }
  };

  const Forme = { FORME, ESEMPI, GLIFI, opzGlifi, COLORI, glifo, parametriDefault, rett, cerchio, idDelSegno, aggiungiGlifo, glifoIniziale: () => GLIFO_INIZIALE };
  root.Forme = Forme;
  if (typeof module !== 'undefined' && module.exports) module.exports = Forme;
})(typeof self !== 'undefined' ? self : globalThis);
