# PIEGA — segnaletica della biblioteca

Dal pittogramma disegnato dagli studenti al pezzo da stampare in 3D **a solo riempimento** (trama) e da piegare, per il laboratorio di wayfinding della 3a L CAT, IT “Lorenzo Mossa”, Oristano.

## Come è fatto il sito

| Pagina | A cosa serve |
|---|---|
| `pittogrammi/index.html` | gli studenti disegnano i segni sulla griglia (salvataggio su Supabase, tabella `pittogrammi_segni`). In alto il collegamento a PIEGA |
| `pittogrammi/docente.html` | la pagina del docente |
| `index.html` (PIEGA) | 1 pezzo piatto (forma) · 2 trama e stampa · 3 pieghe · 4 esporta. In alto: **← Disegna i pittogrammi**, **Esempi** (i render dei cartelli della biblioteca, in `esempi-biblioteca/`) e **Guida** |

### I pittogrammi di PIEGA
- Nei menu «Pittogramma» ci sono **solo i 23 scelti dalla classe**, in `js/scelti.js`. Il file si rigenera dagli SVG (griglia 12 × 12, linea 0,4) con `node tools/importa-scelti.js "<cartella degli SVG>"`. I nomi degli autori non vengono pubblicati.
- Sulla tessera il segno ha la misura vera (segno 60 mm → tessera 76 mm) e la linea resta in proporzione al disegno.
- Le due pagine hanno lo stesso stile (`css/stile.css` riprende colori e carattere di `pittogrammi/index.html`) e un collegamento l’una all’altra.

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
- **STL solo base / STL solo segno** — con il segno in rilievo: base e segno in due file, nella stessa posizione (per stampare a due colori).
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
| `js/forme.js` | forme parametriche, preimpostazioni delle forme |
| `js/scelti.js` | i 23 pittogrammi scelti dalla classe (generato) |
| `js/app.js` | interfaccia (three.js r147) |
| `js/contenuti.js` | testo della Guida |
| `js/stl.js` | scrittura STL |


## Note e limiti
- La simulazione è geometrica: la lunghezza della trama si conserva lungo la curva, ma non calcola il ritorno elastico né le collisioni tra parti.
- Il peso indicato è stimato per il PLA (1,24 g/cm³).


## Ultima lezione: la proposta del gruppo (dicembre 2026)

- `index.html` — **Componi le lastre**: le lastre da 600 mm (3 blu/bianco sempre, le bianche si aggiungono solo se servono), i moduli da 75 mm da trascinare, ruotare (R), invertire di colore (C), duplicare (D), eliminare. Classe, nome del gruppo e studenti; «Consegna al docente» salva in rete nella stessa tabella dei pittogrammi, nella classe `<codice>-lastre`.
- `docente.html` (= `index.html#docente`) — l'elenco delle consegne: classe, gruppo, studenti; un clic apre la proposta.
- `piega.html` — PIEGA ridotta a due forme: il pezzo da scaffale e la tessera. Il pezzo da scaffale è un supporto a trama (griglia) con faccia piana 75 × 75, piega a 90° e aletta: sulla faccia ha 4 fori Ø 3,4 a croce, negli stessi punti dei fori delle basi quadrate 75 × 75 × 4 (a 8 mm dai lati, a metà altezza), e la base si avvita con 2 viti M3. In «Sulla faccia» si può ancora scegliere il pittogramma a incastro nel pezzo. Si apre anche da `piega.html#scaffale=c13`.
- Codice: `js/componi.js`.
