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
     1. I segni scelti dalla classe: js/scelti.js (root.SEGNI_SCELTI), sempre presenti.
     2. I segni che lo studente ha nella pagina di disegno: pittogrammi/index.html li salva nel
        browser (localStorage, chiave CHIAVE_SEGNI) e qui si aggiungono in fondo all'elenco («Mio: …»).
     Tutti sono polilinee su una griglia 10 × 10, con il loro spessore di linea. */
  const CHIAVE_SEGNI = 'segni-della-scuola';

  // la linea con gli angoli arrotondati: stessa funzione svolgi() di pittogrammi/index.html
  function svolgi(t) {
    const p = t.pts, r = t.r, k = p.length;
    if (t.fissa || !r || k < 3) return p;
    const out = [];
    for (let i = 0; i < k; i++) {
      const dentro = t.chiusa || (i > 0 && i < k - 1), rr = dentro ? (r[i] || 0) : 0;
      const a = p[(i - 1 + k) % k], b = p[i], c = p[(i + 1) % k];
      const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
      if (!rr || !la || !lc) { out.push(b); continue; }
      const u = [(a[0] - b[0]) / la, (a[1] - b[1]) / la], v = [(c[0] - b[0]) / lc, (c[1] - b[1]) / lc];
      const th = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
      if (th < 1e-3 || PI - th < 1e-3) { out.push(b); continue; }
      const maxA = !t.chiusa && i === 1 ? la : la / 2, maxC = !t.chiusa && i === k - 2 ? lc : lc / 2;
      const tg = Math.tan(th / 2), d = Math.min(rr / tg, maxA, maxC), re = d * tg;
      const bis = [u[0] + v[0], u[1] + v[1]], lb = Math.hypot(bis[0], bis[1]), dc = re / Math.sin(th / 2);
      const cen = [b[0] + bis[0] / lb * dc, b[1] + bis[1] / lb * dc];
      const a1 = Math.atan2(b[1] + u[1] * d - cen[1], b[0] + u[0] * d - cen[0]);
      let da = Math.atan2(b[1] + v[1] * d - cen[1], b[0] + v[0] * d - cen[0]) - a1;
      while (da > PI) da -= 2 * PI;
      while (da < -PI) da += 2 * PI;
      for (let j = 0; j <= 12; j++) out.push([cen[0] + re * Math.cos(a1 + da * j / 12), cen[1] + re * Math.sin(a1 + da * j / 12)]);
    }
    return out;
  }

  // un segno della pagina pittogrammi -> pittogramma di PIEGA
  //   tratti: polilinee su griglia 10 × 10 · linea: spessore in unità di quella griglia · mm: lato vero del segno
  function daSegno(s, regole) {
    const N = regole.lati === 10 ? 10 : 12, lato = +regole.lato || 5, k = 10 / N;
    const propria = (s.tratti.find(t => t && t.l > 0) || {}).l;
    const largaMm = +s.linea || propria || +regole.linea || 2;
    const tratti = [];
    for (const t of s.tratti || []) {
      if (!t || !Array.isArray(t.pts) || !t.pts.length) continue;
      const pts = svolgi(t).map(p => [p[0] * k, p[1] * k]);
      // un punto solo diventa un trattino cortissimo: con le estremità tonde resta un pallino
      if (pts.length === 1) pts.push([pts[0][0] + 0.02, pts[0][1]]);
      tratti.push({ pts, chiusa: !!t.chiusa });
    }
    return { nome: String(s.nome || 'Segno').trim() || 'Segno', tratti, linea: largaMm / lato * k, mm: N * lato, idSegno: s.id };
  }

  const GLIFI = { nessuno: { nome: '— nessuno —', tratti: [] } };
  const SCELTI = root.SEGNI_SCELTI || (typeof require === 'function' ? require('./scelti.js') : []);
  for (const s of SCELTI) GLIFI[s.id] = { nome: s.nome, tratti: s.tratti, linea: s.linea, mm: s.mm, idSegno: 'scelto-' + s.id };
  // il segno proposto quando si sceglie una forma: il primo dei scelti
  const GLIFO_INIZIALE = SCELTI.length ? SCELTI[0].id : 'nessuno';
  (function leggiSegni() {
    let m = null;
    try { m = JSON.parse(root.localStorage.getItem(CHIAVE_SEGNI)); } catch (e) { /* senza memoria (o in node) non ci sono segni */ }
    if (!m || !Array.isArray(m.segni)) return;
    const regole = Object.assign({ linea: 2, lato: 5, lati: 12 }, m.regole || {});
    m.segni.forEach((s, i) => {
      if (!s || !Array.isArray(s.tratti) || !s.tratti.length) return;
      GLIFI['s' + i] = daSegno(s, regole);
      GLIFI['s' + i].nome = 'Mio: ' + GLIFI['s' + i].nome;
    });
  })();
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

  // fascia cerniera sul lato mobile (dove la plastica si curva)
  function zonaCurva(a, b, latoNormale, lunghezza, extra) {
    // a,b: linea di piega; latoNormale: +1/-1 rispetto alla normale (-dy,dx)
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    const nx = -dy / l * latoNormale, ny = dx / l * latoNormale;
    const c = lunghezza / 2;
    return { a: [a[0] + nx * c, a[1] + ny * c], b: [b[0] + nx * c, b[1] + ny * c], larghezza: lunghezza + (extra || 3) };
  }
  const lungCurva = (r, t, gradi) => (r + t / 2) * Math.abs(gradi) * PI / 180;

  /* ---------- FORME ---------- */
  const FORME = {
    piastra: {
      nome: 'Piastra con una piega',
      parametri: [
        { k: 'L', nome: 'Lunghezza', min: 30, max: 250, passo: 1, def: 120 },
        { k: 'H', nome: 'Larghezza', min: 20, max: 200, passo: 1, def: 70 },
        { k: 'pos', nome: 'Posizione piega', min: 5, max: 245, passo: 1, def: 40 },
        { k: 'ang', nome: 'Angolo', min: -180, max: 180, passo: 5, def: 90 },
        { k: 'r', nome: 'Raggio curva', min: 0, max: 80, passo: 0.5, def: 15 },
        { k: 'glifo', nome: 'Pittogramma', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE }
      ],
      costruisci(p, t) {
        const x = -p.L / 2 + Math.min(p.pos, p.L - 5);
        const piega = { a: [x, -p.H / 2 - 1], b: [x, p.H / 2 + 1], angolo: p.ang, raggio: p.r, fase: 1 };
        return {
          area: [rett(-p.L / 2, -p.H / 2, p.L / 2, p.H / 2)],
          pieghe: [piega],
          cerniere: [zonaCurva(piega.a, piega.b, 1, lungCurva(p.r, t, p.ang), 4)],
          rilievi: p.glifo !== 'nessuno' ? glifo(p.glifo, (x + p.L / 2) / 2, 0, Math.min(p.H, p.L / 2 - p.pos / 2) - 16) : [],
          base: [(x + p.L / 2) / 2, 0]
        };
      }
    },

    clip: {
      nome: 'Tessera a clip sul bordo (U)',
      parametri: [
        { k: 'A', nome: 'Larghezza', min: 30, max: 160, passo: 1, def: 60 },
        { k: 'B', nome: 'Altezza', min: 30, max: 160, passo: 1, def: 60 },
        { k: 'T', nome: 'Spessore del ripiano', min: 3, max: 40, passo: 0.5, def: 6 },
        { k: 'ritorno', nome: 'Aletta sul retro', min: 10, max: 80, passo: 1, def: 30 },
        { k: 'glifo', nome: 'Pittogramma', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE }
      ],
      costruisci(p, t) {
        const { A, B, T } = p;
        const r = T / 2, arcoL = lungCurva(r, t, 180);
        const piega = { nome: 'clip a U', a: [A / 2, -B / 2 - 1], b: [A / 2, B / 2 + 1], angolo: -180, raggio: r, fase: 1 };
        return {
          area: [rett(-A / 2, -B / 2, A / 2 + arcoL + p.ritorno, B / 2)],
          pieghe: [piega],
          cerniere: [zonaCurva(piega.a, piega.b, -1, arcoL, 4)],
          pieni: [rett(A / 2 + arcoL + p.ritorno - 6, -B / 2, A / 2 + arcoL + p.ritorno, B / 2)],
          rilievi: glifo(p.glifo, 0, 0, Math.min(A, B) - 16),
          base: [0, 0],
          riferimento: { tipo: 'lastra', poligono: rett(A / 2 - 150, -B / 2 - 45, A / 2, B / 2 + 45), fori: [], z0: -T, z1: 0 }
        };
      }
    },

    bandiera: {
      nome: 'Segnale a bandiera (prisma)',
      parametri: [
        { k: 'f', nome: 'Larghezza faccia', min: 30, max: 90, passo: 1, def: 60 },
        { k: 'L', nome: 'Lunghezza', min: 60, max: 220, passo: 1, def: 170 },
        { k: 'r', nome: 'Raggio spigoli', min: 0.5, max: 20, passo: 0.5, def: 7 },
        { k: 'g1', nome: 'Pittogramma lato 1', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE },
        { k: 'g2', nome: 'Pittogramma lato 2', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE }
      ],
      costruisci(p, t) {
        const { f, L } = p, r = p.r, ang = -120;
        const Lc = lungCurva(r, t, ang);
        const area = [rett(-1.5 * f, -L / 2, 1.5 * f, L / 2), rett(1.5 * f - 1, -L / 2 + 12, 1.5 * f + 13, L / 2 - 12)];
        const pieghe = [
          { nome: 'spigolo 1', a: [-f / 2, -L / 2 - 1], b: [-f / 2, L / 2 + 1], angolo: ang, raggio: r, fase: 1 },
          { nome: 'spigolo 2', a: [f / 2, -L / 2 - 1], b: [f / 2, L / 2 + 1], angolo: ang, raggio: r, fase: 1 },
          { nome: 'linguetta', a: [1.5 * f, -L / 2 + 11], b: [1.5 * f, L / 2 - 11], angolo: ang, raggio: 0.5, fase: 2 }
        ];
        const fori = [cerchio(0, L / 2 - 12, 2.2), cerchio(0, -L / 2 + 12, 2.2),
          cerchio(1.5 * f + 7, L / 4, 1.8), cerchio(1.5 * f + 7, -L / 4, 1.8),
          cerchio(-1.5 * f + 7, L / 4, 1.8), cerchio(-1.5 * f + 7, -L / 4, 1.8)];
        const pieni = [cerchio(0, L / 2 - 12, 5), cerchio(0, -L / 2 + 12, 5), rett(1.5 * f, -L / 2 + 12, 1.5 * f + 13, L / 2 - 12),
          cerchio(-1.5 * f + 7, L / 4, 4), cerchio(-1.5 * f + 7, -L / 4, 4)];
        const lato = Math.min(f - 18, L - 30);
        return {
          area, pieghe, fori, pieni,
          cerniere: [zonaCurva(pieghe[0].a, pieghe[0].b, -1, Lc, 4), zonaCurva(pieghe[1].a, pieghe[1].b, 1, Lc, 4)],
          rilievi: glifo(p.g1, -f, 0, lato, -90).concat(glifo(p.g2, f, 0, lato, 90)),
          base: [0, 0],
          vistaRuota: [0, 180, 0]
        };
      }
    },

    fascia: {
      nome: 'Fascia curva per colonna',
      parametri: [
        { k: 'L', nome: 'Lunghezza', min: 120, max: 400, passo: 1, def: 240 },
        { k: 'H', nome: 'Altezza', min: 40, max: 160, passo: 1, def: 90 },
        { k: 'Rc', nome: 'Raggio colonna', min: 20, max: 150, passo: 1, def: 45 },
        { k: 'g1', nome: 'Pittogramma 1', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE },
        { k: 'g2', nome: 'Pittogramma 2', tipo: 'sel', opzioni: opzGlifi, def: 'nessuno' },
        { k: 'g3', nome: 'Pittogramma 3', tipo: 'sel', opzioni: opzGlifi, def: 'nessuno' }
      ],
      costruisci(p, t) {
        const { L, H, Rc } = p;
        const x0 = -L / 2 + 12;
        const R = Rc + t / 2;
        const ang = -Math.min(355, (L - 12 - 4) / R * 180 / PI);
        const lato = H - 26, passo = Math.min(lato + 30, (L - 40) / 3);
        const R2 = R; // posizioni dei pittogrammi lungo la fascia
        const cx = (i) => x0 + 10 + lato / 2 + i * passo;
        return {
          area: [rett(-L / 2, -H / 2, L / 2, H / 2)],
          pieghe: [{ nome: 'curvatura', a: [x0, -H / 2 - 1], b: [x0, H / 2 + 1], angolo: ang, raggio: Rc, fase: 1 }],
          cerniere: [],
          rilievi: glifo(p.g1, cx(0), 0, lato).concat(glifo(p.g2, cx(1), 0, lato)).concat(glifo(p.g3, cx(2), 0, lato)),
          base: [-L / 2 + 5, 0],
          riferimento: { tipo: 'colonna', cx: x0, cz: t / 2 - R2, r: Rc - 0.3, y0: -H / 2 - 60, y1: H / 2 + 60 },
          vistaRuota: [90, 0, 0]
        };
      }
    },

    targhetta: {
      nome: 'Targhetta a bandiera da porta',
      parametri: [
        { k: 'L', nome: 'Lunghezza', min: 60, max: 240, passo: 1, def: 150 },
        { k: 'H', nome: 'Altezza', min: 30, max: 120, passo: 1, def: 55 },
        { k: 'fl', nome: 'Flangia a muro', min: 18, max: 70, passo: 1, def: 40 },
        { k: 'r', nome: 'Raggio curva', min: 0.5, max: 25, passo: 0.5, def: 10 },
        { k: 'glifo', nome: 'Pittogramma', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE },
        { k: 'glifo2', nome: 'Secondo pittogramma', tipo: 'sel', opzioni: opzGlifi, def: 'nessuno' }
      ],
      costruisci(p, t) {
        const { L, H, fl, r } = p;
        const piega = { nome: 'flangia', a: [-L / 2, -H / 2 - 1], b: [-L / 2, H / 2 + 1], angolo: -90, raggio: r, fase: 1 };
        const Lc = lungCurva(r, t, 90);
        const xh = -L / 2 - Math.max(Lc + 7, fl * 0.55);
        const R = r + t / 2;
        const xw = -L / 2 - R - t / 2;
        return {
          area: [rett(-L / 2 - fl, -H / 2, L / 2, H / 2)],
          pieghe: [piega],
          cerniere: [zonaCurva(piega.a, piega.b, -1, Lc, 4)],
          fori: [cerchio(xh, H / 4, 2.25), cerchio(xh, -H / 4, 2.25)],
          pieni: [cerchio(xh, H / 4, 5.5), cerchio(xh, -H / 4, 5.5)],
          rilievi: glifo(p.glifo, -L / 2 + H / 2 + 2, 0, H - 16).concat(glifo(p.glifo2, L / 2 - H / 2 - 2, 0, H - 16)),
          base: [0, 0],
          riferimento: { tipo: 'lastra', poligono: rett(xw - 12, -H / 2 - 70, xw, H / 2 + 70), fori: [], z0: -fl - 60, z1: 40, colore: '#d9d6cf' },
          vistaRuota: [90, 0, 0]
        };
      }
    },

    molletta: {
      nome: 'Molletta (striscia ripiegata a U)',
      parametri: [
        { k: 'uso', nome: 'Uso', tipo: 'sel', opzioni: [['porta', 'Appendiporta (sull’anta)'], ['tubo', 'Appesa a un tubo o cavo']], def: 'porta' },
        { k: 'W', nome: 'Larghezza', min: 30, max: 200, passo: 1, def: 70 },
        { k: 'A', nome: 'Gamba davanti', min: 30, max: 200, passo: 1, def: 110 },
        { k: 'B', nome: 'Gamba dietro', min: 20, max: 200, passo: 1, def: 70 },
        { k: 'sp', nome: 'Spessore anta / Ø tubo', min: 4, max: 60, passo: 1, def: 40 },
        { k: 'g1', nome: 'Pittogramma davanti', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE },
        { k: 'g2', nome: 'Pittogramma dietro', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE }
      ],
      costruisci(p, t) {
        const { W, A, B } = p;
        const r = p.sp / 2;                          // raggio interno = metà spessore dell'anta / raggio del tubo
        const Lc = lungCurva(r, t, 180);
        const yf = A;                                // linea di piega in cima alla gamba davanti
        const yB = yf + Lc;                          // inizio della gamba dietro
        const lato = Math.min(W - 16, A - 20);
        const latoB = Math.min(W - 16, B - 14);
        const porta = p.uso !== 'tubo';
        return {
          area: [rett(-W / 2, 0, W / 2, yB + B)],
          pieghe: [{ nome: 'curva a U', a: [-W / 2 - 1, yf], b: [W / 2 + 1, yf], angolo: -180, raggio: r, fase: 1 }],
          cerniere: [],
          rilievi: glifo(p.g1, 0, A / 2, lato).concat(latoB > 12 ? glifoRetro(p.g2, 0, yB + B / 2, latoB) : []),
          base: [0, A / 2],
          riferimento: porta
            ? { tipo: 'lastra', poligono: rett(-W / 2 - 90, yf - 260, W / 2 + 90, yf), fori: [], z0: -2 * r, z1: 0, colore: '#c9a77c' }
            : { tipo: 'tubo', y: yf, z: t / 2 - (r + t / 2), r: Math.max(1, r - 0.3), x0: -W / 2 - 120, x1: W / 2 + 120 },
          vistaRuota: [90, 0, 0]
        };
      }
    },

    tessera: {
      nome: 'Tessera pittogramma (piatta)',
      parametri: [
        { k: 'A', nome: 'Lato', min: 30, max: 200, passo: 1, def: 60 },
        { k: 'glifo', nome: 'Pittogramma', tipo: 'sel', opzioni: opzGlifi, def: GLIFO_INIZIALE }
      ],
      costruisci(p) {
        return {
          area: [rett(-p.A / 2, -p.A / 2, p.A / 2, p.A / 2)],
          pieghe: [], cerniere: [],
          rilievi: glifo(p.glifo, 0, 0, p.A - 16),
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
      id: 'clip', forma: 'clip', titolo: 'La tessera a clip', lezione: 'Lezione 7–8 — Montaggio sulle lastre',
      testo: 'La tessera si piega a U di 180° direttamente sul bordo della lastra (la lastra stessa fa da dima). Raggio interno = metà dello spessore della lastra: si stringe da sola e si sfila quando serve.',
      aggancio: 'B — clip a U termoformata sul bordo',
      trama: { tipo: 'griglia', passo: 6, larghezza: 1.2, angolo: 45, bordo: 2.4 }, strati: 8, colore: 'giallo', coloreRilievo: 'nero'
    },
    {
      id: 'bandiera', forma: 'bandiera', titolo: 'Il segnale a bandiera', lezione: 'Lezione 2 — Wayfinding: leggibile da entrambi i lati',
      testo: 'Una striscia con tre facce si chiude in un prisma dagli spigoli arrotondati: due facce inclinate, leggibili da chi arriva da destra e da sinistra nel corridoio. La terza faccia ha i fori per appenderlo (qui è mostrato capovolto, come un leggio).',
      aggancio: 'C — linguetta interna + 2 rivetti',
      trama: { tipo: 'triangoli', passo: 8, larghezza: 1.2, angolo: 0, bordo: 2.4 }, strati: 8, colore: 'bianco', coloreRilievo: 'nero'
    },
    {
      id: 'fascia', forma: 'fascia', titolo: 'La fascia per colonna', lezione: 'Lezione 5 — Pieghe con raggio grande',
      testo: 'Non tutte le pieghe sono spigoli: con un raggio grande la trama si avvolge attorno a un pilastro. La trama a onde si allunga e si accorcia senza rompersi.',
      aggancio: 'B — chiusura elastica attorno alla colonna',
      trama: { tipo: 'onde', passo: 7, larghezza: 1.2, angolo: 0, bordo: 2.4 }, strati: 6, colore: 'bianco', coloreRilievo: 'nero'
    },
    {
      id: 'appendiporta', forma: 'molletta', par: { uso: 'porta' }, titolo: 'L’appendiporta', lezione: 'Lezione 5 — Dare volume con le curve',
      testo: 'Una sola striscia ripiegata a U con una curva larga quanto lo spessore dell’anta: si appoggia sopra la porta senza viti e si legge dal corridoio e dall’aula. Si piega in acqua calda direttamente sulla porta, o su un listello dello stesso spessore.',
      aggancio: 'B — molletta a U sull’anta',
      trama: { tipo: 'griglia', passo: 6, larghezza: 1.2, angolo: 0, bordo: 2.4 }, strati: 8, colore: 'bianco', coloreRilievo: 'nero'
    },
    {
      id: 'appeso', forma: 'molletta', par: { uso: 'tubo', W: 90, A: 90, B: 90, sp: 16 }, titolo: 'Il cartello appeso', lezione: 'Lezione 2 — Wayfinding: leggibile da entrambi i lati',
      testo: 'La stessa striscia, ripiegata attorno a un tubo o a un cavo teso nel corridoio: due facce uguali, una per chi arriva da ciascun lato. La freccia sul retro è specchiata, così indica la stessa direzione reale.',
      aggancio: 'B — anello attorno al tubo',
      trama: { tipo: 'pallini', passo: 6, larghezza: 1.2, angolo: 0, bordo: 2.4 }, strati: 8, colore: 'giallo', coloreRilievo: 'nero'
    },
    {
      id: 'targhetta', forma: 'targhetta', titolo: 'La targhetta a bandiera', lezione: 'Lezione 3 — CAD e stampa, la targhetta',
      testo: 'Il primo oggetto: una targhetta che sporge dal muro accanto alla porta dell’aula. Una sola curva morbida (raggio 10 mm) crea la flangia da avvitare. Due pittogrammi neri stampati a parte e innestati con perni.',
      aggancio: 'D — viti nei fori rinforzati',
      trama: { tipo: 'griglia', passo: 6, larghezza: 1.2, angolo: 0, bordo: 2.4 }, strati: 8, colore: 'bianco', coloreRilievo: 'nero'
    },
    {
      id: 'tessera', forma: 'tessera', titolo: 'Il pittogramma', lezione: 'Lezione 4 — Pittogrammi e icone del sistema',
      testo: 'Ogni pittogramma è disegnato su una griglia 10 × 10 con un solo spessore di linea. Sulla carta prima, poi in CAD: lo stesso segno diventa un pezzo nero sottile, stampato a parte, che si innesta sulla tessera con piccoli perni.',
      aggancio: '—',
      trama: { tipo: 'rombi', passo: 6, larghezza: 1.2, angolo: 0, bordo: 2.4 }, strati: 6, colore: 'giallo', coloreRilievo: 'nero'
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
