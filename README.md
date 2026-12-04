# PIEGA — segnaletica della biblioteca

**Apri il sito → https://frmurgia.github.io/wayfinding-mossa/pittogrammi/**

Laboratorio di wayfinding della 3a L CAT, IT “Lorenzo Mossa”, Oristano.
La classe disegna i pittogrammi della biblioteca e della scuola e li trasforma in pezzi stampati in 3D **solo come trama** (leggeri, mai pieni), da curvare in acqua calda.

## Cosa si fa nel sito

- **Pittogrammi** (`pittogrammi/`) — ogni coppia disegna i suoi segni sulla griglia; il lavoro si salva e la classe vede i segni di tutti.
- **STAMPA E PIEGA** — dal proprio segno si passa a PIEGA (la pagina principale): il segno è già su una tessera, alla sua misura.
- **PIEGA** — scegli la forma (tessera, clip sul bordo, targhetta da porta, segnale a bandiera, appendiporta, fascia per colonna), guardi il pezzo piegarsi in 3D ed esporti l’STL.
- **Guida** — stampa, piegatura con acqua calda, regole di progetto.

## Come stampare

### 1. Scegli il file

In `esempi/` (o esportando dal sito) ogni pezzo ha due versioni:

| File | Cosa fa lo slicer | Quando usarlo |
|---|---|---|
| `*_pieno-per-slicer.stl` / `*_tessera-piena-per-slicer.stl` | **la trama la genera lo slicer** (metodo 2) | **consigliato** per tessere, cestino, appendiporta: linee continue, quasi nessuna ritrazione |
| `*_da-stampare.stl` / `*_tessera.stl` | la trama è già nel modello (metodo 1) | per i **pallini** e quando ganci e linguette devono essere pieni |

Non scalare i file nello slicer: genera la misura giusta nel sito (le tessere esistono già a 60 e 100 mm).

### 2. Impostazioni — metodo 2 (riempimento dello slicer)

| Impostazione | Valore |
|---|---|
| Materiale | PLA |
| Altezza strato | 0,2 mm (8 strati = 1,6 mm) |
| Strati solidi sopra / sotto | **0 / 0** |
| Perimetri | 2 |
| Riempimento | **Griglia**, 12–20% (passo 6 mm ≈ 15%) — per i rombi: griglia a 45° (Cura: direzioni `[30,150]`) |
| Larghezza linea riempimento | 0,6 mm |
| Ganci e linguette | modificatore con riempimento 100% |

Il sito, in “4 · Esporta”, calcola la percentuale giusta per il passo della trama che hai scelto.

### 3. Impostazioni — metodo 1 (trama già modellata)

| Impostazione | Valore |
|---|---|
| Perimetri | 2, **larghezza perimetri 0,6 mm** (= linea 1,2 ÷ 2: niente riempimenti a pezzetti tra i due perimetri) |
| Spostamenti | **evita di attraversare i perimetri** / combing “dentro il riempimento” |
| Ritrazione | solo quando esci dal pezzo · spostamento minimo 2–3 mm · diretto 0,6–0,8 mm, bowden 3–5 mm |
| Z-hop | **spento** (almeno sul primo strato) |
| Cura | numero massimo di ritrazioni 10 in 5 mm |

### Problemi visti sulle prime stampe

| Cosa si vede | Cosa fare |
|---|---|
| Fili sottili dentro le celle | spostamenti dentro il pezzo, ritrazione 0,8 mm (diretto) / 4 mm (bowden), 195–200 °C, spostamenti ≥ 150 mm/s, filamento asciutto |
| Puntini o “x” agli incroci | cucitura posteriore/allineata, wipe attivo, coasting (Cura), pressure/linear advance calibrato — oppure metodo 2 |
| Trattini lungo linee e bordo | larghezza perimetri = linea ÷ 2 (0,6 mm per linee da 1,2) |
| Anelli attorno al pittogramma | già corretto nei file: riscaricali |

### Profili pronti per la Prusa MK3S

Nella cartella [`slicer/`](slicer/) ci sono due configurazioni da importare (PrusaSlicer → File → Importa → Importa configurazione):
`PIEGA_MK3S_metodo2_riempimento-slicer.ini` (consigliato) e `PIEGA_MK3S_metodo1_trama-modellata.ini`. In [slicer/LEGGIMI.md](slicer/LEGGIMI.md) l’elenco delle modifiche.

### PrusaSlicer passo passo (stampanti Prusa)

Modalità **Esperto** (in alto a destra). Salva come preset “PIEGA trama” per non perderle.

| Scheda → sezione | Impostazione | Metodo 2 (pieno + riempimento) | Metodo 1 (trama modellata) |
|---|---|---|---|
| Stampa → Strati e perimetri | Perimetri (Perimeters) | 2 | 2 |
| | Strati solidi superiori / inferiori (Solid layers) | **0 / 0** | come da profilo |
| | Posizione giunzione (Seam position) | Posteriore (Rear) | Posteriore (Rear) |
| | Evita di attraversare i perimetri (Avoid crossing perimeters) | ✓ | ✓ |
| Stampa → Riempimento | Densità (Fill density) | 15% (passo 6 mm) | — |
| | Trama (Fill pattern) | Griglia (Grid) | — |
| | Angolo riempimento (Fill angle) | 45° per i rombi, 0° per la griglia | — |
| | Ritrai solo quando si attraversano i perimetri (Only retract when crossing perimeters) | ✓ | ✓ |
| Stampa → Velocità | Spostamento (Travel) | ≥ 150 mm/s | ≥ 150 mm/s |
| | Primo strato (First layer speed) | 20 mm/s | 20 mm/s |
| Stampa → Avanzate | Larghezza estrusione perimetri e perimetri esterni | 0,45 | **0,6** |
| | Larghezza estrusione riempimento (Infill) | **0,6** | — |
| | Generatore perimetri (Perimeter generator) | Arachne | Classico (Classic) con 0,6 |
| Filamento → Temperatura | Estrusore: primo strato / altri strati | 210 / 200 °C | 210 / 200 °C |
| Filamento → Override (Filament overrides) | se c’è una ritrazione impostata qui, vince su quella della stampante | controlla | controlla |
| Stampante → Estrusore 1 → Retrazione | Lunghezza (Length) | 0,8 mm (MK3S) / 0,7 (MK4) | idem |
| | Solleva Z (Lift Z) | 0 | 0 |
| | Spostamento minimo dopo la retrazione (Minimum travel after retraction) | 2 mm | 2 mm |
| | Pulisci durante la retrazione (Wipe while retracting) | ✓ | ✓ |

Ganci e linguette pieni (metodo 2): tasto destro sul pezzo → Aggiungi modificatore → Box, posizionalo sul gancio, poi aggiungi “Densità riempimento” = 100%.

### 4. Primo strato (vale per entrambi)

Altezza 0,2–0,25 mm · larghezza linea 120% · velocità 15–20 mm/s · +5 °C · ventola spenta · piatto pulito con alcool.
Niente brim dentro le celle; se gli angoli si alzano, brim solo esterno da 3 mm.

### 5. Pittogrammi

- **In rilievo sul pezzo** (scelta di partenza): un pezzo solo. Nello slicer metti un **cambio colore** all’altezza dove comincia il segno.
- **Stampati a parte**: `*_pittogramma.stl` si stampa così com’è, faccia a vista sul piatto, perni verso l’alto; poi si innesta a pressione nei fori. Va bene solo per i segni fatti di un pezzo unico: se il segno ha parti staccate escono tanti pezzetti.

### 6. Piegare

PLA in acqua a 70–80 °C (non bollente) per 10–20 s, solo sulla zona da curvare. Si appoggia su una **dima con il raggio giusto** (tubo, barattolo, la lastra stessa per la clip), si piega 3–5° oltre e si raffredda in acqua fredda.
L’acqua calda la gestisce il docente; pinze o guanti per immergere i pezzi.

## Per chi modifica il progetto

- PIEGA si apre anche con doppio clic su `index.html`, senza internet. I segni però si leggono dal browser: conviene aprire tutto dal sito o da un server locale.
- `node tools/esporta-esempi.js` rigenera gli STL e i cartamodelli in `esempi/` (senza pittogramma: i segni stanno nel browser degli studenti).
- Dettagli sul codice e sulle schede in [LEGGIMI.md](LEGGIMI.md).
