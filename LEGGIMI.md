# PIEGA — segnaletica della biblioteca

Dal pittogramma disegnato dagli studenti al pezzo da stampare in 3D **a solo riempimento** (trama) e da piegare, per il laboratorio di wayfinding della 3a L CAT, IT “Lorenzo Mossa”, Oristano.

## Come è fatto il sito

| Pagina | A cosa serve |
|---|---|
| `pittogrammi/index.html` | gli studenti disegnano i segni sulla griglia (salvataggio su Supabase, tabella `pittogrammi_segni`). In alto il collegamento a PIEGA; il pulsante **STAMPA E PIEGA** apre PIEGA con il proprio segno |
| `pittogrammi/docente.html` | la pagina del docente |
| `index.html` (PIEGA) | 1 pezzo piatto (forma) · 2 trama e stampa · 3 pieghe · 4 esporta. In alto: **← Disegna i pittogrammi** e **Guida** |

### I pittogrammi di PIEGA
- **I 23 scelti dalla classe** sono in `js/scelti.js` e compaiono sempre nei menu «Pittogramma». Il file si rigenera dagli SVG (griglia 12 × 12, linea 0,4) con `node tools/importa-scelti.js "<cartella degli SVG>"`. I nomi degli autori non vengono pubblicati.
- **Un segno proprio**: la pagina di disegno salva i segni nel browser (`localStorage`, chiave `segni-della-scuola`); PIEGA li legge all’avvio (`js/forme.js`, `daSegno`) e li aggiunge in fondo al menu come «Mio: …». Con `index.html?segno=<id>` (pulsante STAMPA E PIEGA) parte da quel segno. Si vedono solo i segni salvati su quel computer.
- Sulla tessera il segno ha la misura vera (segno 60 mm → tessera 76 mm) e la linea resta in proporzione al disegno.

### Forme
Tessera piatta · tessera a clip sul bordo · targhetta a bandiera da porta · segnale a bandiera · molletta / appendiporta · fascia per colonna · piastra con una piega.

## Come si apre
- Online: https://frmurgia.github.io/wayfinding-mossa/pittogrammi/
- In locale, da terminale nella cartella: `python3 -m http.server 8765` e poi `http://localhost:8765/pittogrammi/`.

### Pieghe
- **✎ Piega** (tasto P): trascina sulla vista dall’alto, da un bordo all’altro del pezzo. Maiusc = 0°/45°/90°.
- **⌖ Base** (tasto B): la parte che resta ferma.
- **Angolo**: + verso l’alto, − verso il piatto (i rilievi restano all’esterno).
- **Raggio**: raggio interno della curva. Raggio grande = curva ampia (colonne, onde).
- **Fase**: le pieghe con la stessa fase si chiudono insieme → ordine di montaggio.
- Ogni colore nella vista dall’alto è una parte rigida; la fascia grigia è la zona che si curva.

### Esporta
- **STL da stampare** — il pezzo piatto con la trama.
- **STL piegato** — per controllare ingombri o fare render.
- **Immagine PNG** — per le slide.
- **Cartamodello SVG** — contorno e pieghe in scala 1:1, da stampare su carta e provare a piegare.
- **Salva / Apri progetto** — file `.piega.json` (contiene anche i segni usati).

## Cartella `esempi/`
STL piatti (da stampare), STL piegati e cartamodelli SVG delle forme. Elenco con pesi e ingombri in `esempi/ELENCO.md`. In `esempi/prova/` la tessera di prova per la stampante.
Per rigenerarli dopo una modifica alle forme: `node tools/esporta-esempi.js`.

## Struttura del codice
| File | Contenuto |
|---|---|
| `js/trama.js` | generatore delle trame (griglia, rombi, triangoli, nido d’ape, onde), bordo, zone cerniera, parti piene, fori, rilievi, estrusione |
| `js/piega.js` | motore di piegatura: regioni, albero delle pieghe, curvatura con raggio reale, fasi |
| `js/forme.js` | forme parametriche, lettura dei segni degli studenti, preimpostazioni delle forme |
| `js/scelti.js` | i 23 pittogrammi scelti dalla classe (generato) |
| `js/app.js` | interfaccia (three.js r147) |
| `js/contenuti.js` | testo della Guida |
| `js/stl.js` | scrittura STL |

La funzione `svolgi()` (angoli arrotondati) è la stessa in `pittogrammi/index.html` e in `js/forme.js`: se cambia in una, va cambiata nell’altra.

## Note e limiti
- La simulazione è geometrica: la lunghezza della trama si conserva lungo la curva, ma non calcola il ritorno elastico né le collisioni tra parti.
- Il peso indicato è stimato per il PLA (1,24 g/cm³).
