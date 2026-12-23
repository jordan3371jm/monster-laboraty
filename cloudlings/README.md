# Cloudlings: Sky Shepherd

Gioco web 3D (Three.js 0.187.0 + Vite + TypeScript) per Playgama e CrazyGames. La versione 2 aggiunge le meccaniche di ritorno, l'audio e il bilanciamento basato sui playtest: vedi `docs/RICERCA_E_PLAYTEST.md`.

## Comandi

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

La build è in `dist/`; `cloudlings-build.zip` è la stessa cartella pronta per il caricamento. Aggiungi `?debug` all'indirizzo per avere `window.__game` nella console.

Playtest senza browser:

```bash
npx tsx tools/sim/flight-sim.ts 40
```

```bash
npx tsx tools/sim/days-sim.ts 14 3 2 casual
```

## Dove mettere mano

- `data/species.json`, `data/plants.json`, `data/decor.json`: specie, biomi, piante, decorazioni.
- `src/meta/weather.ts`: meteo condiviso ogni 2 ore (pesi e effetti).
- `src/meta/visitors.ts`: visitatori (frequenza, specie attirate).
- `src/meta/progress.ts`: mongolfiera, sfida del giorno, mercato, trofei.
- `src/meta/daily.ts`: missioni e regalo a 7 giorni.
- `src/platform/bridge.ts`: unico file che parla con il Playgama Bridge.
- `data/i18n/*.json`: 8 lingue. Gli script `tools/i18n_add*.py` controllano che ogni lingua abbia ogni testo.

## Audio

19 effetti e 2 musiche CC0 da OpenGameArt (Kenney, TinyWorlds, Brandon75689 e altri), normalizzati e convertiti in ogg + mp3. Crediti e link in `public/audio/CREDITS.txt`.

## Classifica

Il codice invia il record di volo alla classifica `best_flight` del Bridge. Su Playgama serve attivare le classifiche SaaS nel pannello sviluppatore e aggiungere il token in `public/playgama-bridge-config.json` (blocco `saas`). Dove la classifica non c'è, il gioco la nasconde.

## Versione 2.1: sei cieli

| Cielo | Livello | Particolarità | Evento speciale |
|---|---|---|---|
| Prati Soffici | 1 | farfalle, uccelli dispettosi | sciame di farfalle |
| Picchi Gelati | 3 | guglie di ghiaccio da sorvolare | valanga |
| Laguna Tempesta | 6 | corsie di fulmini (avviso, poi colpo) | corsa dei fulmini |
| Deserto d'Oro | 8 | correnti calde, gocce-miraggio | tempesta di sabbia |
| Notte Aurora | 10 | notte con aurora, stelle cadenti, costellazioni | pioggia di meteore |
| Arcipelago Arcobaleno | 12 | tutti gli ostacoli, porte arcobaleno (gocce x2) | scia arcobaleno |

I cieli si configurano in `data/species.json` (blocco `biomes`: ostacoli pesati, evento, scenario, nebbia, notte). Le forme 3D nuove sono in `src/flight/biomeKit.ts`. Due elementi nuovi (Calura, Stelle) e 48 specie in tutto.

Playtest di un cielo:

```bash
npx tsx tools/sim/flight-sim.ts 30 8 desert
```

## Materiale per i portali (`marketing/`)

- `cloudlings_trailer.mp4`: 40 s, 1280x720, montaggio dei 6 cieli e dell'isola.
- `cloudlings_gameplay.mp4`: 70 s, una sessione continua (isola, visitatore, raccolto, volo nei Picchi, risultati).
- `cover_*.png`: copertine fatte con Krea (Flux 2 Klein) partendo da schermate del gioco, titolo aggiunto sopra.

I video sono registrati dal gioco vero, fotogramma per fotogramma; l'audio è ricostruito con la musica e gli effetti del gioco, a tempo con gli eventi.

## Versione 2.2: modalità di gioco

Si scelgono nel menu "Scegli un cielo", sopra l'elenco dei cieli; ogni modalità si gioca in tutti i cieli sbloccati e tiene il suo record per cielo.

| Modalità | Sblocco | Regole | Stelle |
|---|---|---|---|
| Classico | subito | volo fino all'isola, fiato, anelli | punteggio |
| Corsa | livello 2 | 60 s, niente fiato; anello +2 s, colpo −3 s | punteggio |
| Gregge smarrito | livello 4 | parti con 8 Cloudlings sperduti; temporali e uccelli li disperdono; niente Cloudlings selvatici | 3 stelle se li riporti tutti, 2 da 5 in su |
| Infinito | livello 5 | nessuna isola; fiato che cala sempre più in fretta, anelli più rari | 900 / 1700 / 2600 m |
| Tranquillo | subito | nessun ostacolo, niente fiato, metà gocce | nessuna |

Playtest di una modalità (ultimo argomento: classic, rush, flock, endless, zen):

```bash
npx tsx tools/sim/flight-sim.ts 20 8 meadows rush
```

## Versione 2.3: economia e controllo bug

Playtest di 30 giorni (`tools/sim/days-sim.ts`, con controllo del salvataggio dopo ogni sessione in `tools/sim/invariants.ts`):

| Profilo | Prima | Dopo |
|---|---|---|
| 3 sessioni al giorno | 293.000 gocce accumulate al giorno 30, 3 stelle quasi sempre | ~20.000 gocce, stelle medie 2,3–2,5 |
| 6 sessioni al giorno | 467.000 gocce accumulate | ~26.000 gocce, 4/4 leggendari al giorno 30 |
| principiante, 1 sessione | — | livello 8 al giorno 30, ancora cose da comprare |

Cambiamenti:
- le soglie delle stelle crescono del 3% per ogni potenziamento comprato (`starScale`), così 3 stelle restano un'impresa;
- bonus salvataggio nel Gregge smarrito: 8 gocce per Cloudling (prima 12);
- mercato: **Amuleto mutazione** ogni giorno (la prossima schiusa del Nido è mutata) e, dal livello 8, **Uovo leggendario** (30.000 gocce, +10.000 per ogni leggendario già trovato).

Test nel browser (scratchpad `monkey.cjs`): tocchi a caso, trascinamenti, voli in tutte le modalità, cambi di lingua e di dimensione, pausa, scheda nascosta e ricarica della pagina; cerca errori JavaScript, testi rotti ("undefined", "NaN", "{n}") e salvataggi persi.

### Telefoni e tablet (v2.3)

Provati con tocco vero (emulazione Chrome) su iPhone SE, iPhone 14, Pixel 7, Galaxy S8, iPad Mini, iPad Pro 11 e Galaxy Tab S4, in verticale, in orizzontale e ruotando il dispositivo: guida col dito, scatto, trascinamento dei Cloudlings sulle aiuole, tutti i pannelli, chiusura con la X.

Correzioni:
- telefoni in orizzontale (altezza sotto 420 px): pulsanti laterali in una griglia 2x2 compatta, barra in basso più bassa, isola spostata nello spazio libero (`Island.resize`, `setViewOffset`);
- trascinare un Cloudling di lato fuori dalla barra veniva preso dal browser come scorrimento e annullato: ora è il gioco a decidere (scorrimento orizzontale dentro la barra, trascinamento in tutti gli altri casi);
- su schermi da 320 px il pulsante delle impostazioni usciva dallo schermo con molte gocce e il regalo pronto: ora resta sempre visibile;
- le bolle di visitatori e mongolfiera restano dentro lo schermo e sotto la barra in alto;
- la pausa non si apre più sopra i risultati o durante l'atterraggio (prima il gioco poteva restare bloccato senza pulsanti).
- il suggerimento "Muovi il mouse / Trascina per guidare" del primo volo sparisce quando si apre un pannello (pausa, risultati) (v2.3.1).

## Versione 2.4: contenuti a lungo termine, classifiche, acquisti, banner

- **Evento della settimana** (`src/meta/events.ts`, `data/events.json`): 8 eventi a rotazione, uno a settimana (da lunedì, UTC). Un cielo cambia colore e 3 Cloudlings a tempo (con accessorio: fiore, lanterna, paraorecchie, zucca, conchiglia, fiocco, sciarpa, foglia) volano in tutti i cieli, di più nel cielo speciale. Trovarli tutti e tre in settimana: gocce + uovo raro. Si apre da "Scegli un cielo" e dal Rapporto del cielo. I 24 Cloudlings degli eventi non contano nei 48 della Cloudpedia: hanno una sezione loro nell'album.
- **Collezione delle forme**: 48 specie x 5 forme (normale + 4 mutazioni) = 240; ogni 15 forme un premio, ogni quarto premio un uovo raro.
- **Isola oltre il livello 15**: faro (16), gazebo (18), casa sull'albero (20), osservatorio (22); dal 16 ogni livello fa crescere le piante del 2% in più (fino a +20%).
- **Gregge smarrito** più facile nei primi 5 voli (meno uccelli e temporali, un colpo fa perdere un solo Cloudling). **Tranquillo** ha un obiettivo: 8 Cloudlings = 2 stelle, 15 = 3 stelle.
- **Classifiche** (Bridge SaaS, già create su Playgama): `best_flight` (Classico), `rush_score`, `flock_score`, `endless_distance` (metri). Schede per modalità nel Rapporto del cielo. Token pubblico in `public/playgama-bridge-config.json`.
- **Condividi**: cartolina 1080x1080 del Cloudling nuovo o del record (`src/ui/share.ts`). Usa la condivisione del Bridge dove c'è, il menu del telefono dove i link esterni sono permessi, altrimenti salva l'immagine.
- **Grafica Risparmio** nelle impostazioni: meno nuvole, niente antialiasing, 1 pixel per pixel.
- **Stile** nel Laboratorio (solo dove `payments` è supportato): 3 alianti e 2 temi dell'isola, acquisti permanenti tramite Bridge, ripristinati a ogni avvio. Solo estetica.
- **Banner avanzati**: solo su schermi orizzontali larghi (oltre 1100 px), nella striscia libera a destra dell'isola; nascosti in volo e durante il tutorial (`advertisement.advancedBanners` nel config).
- Corretto: la regola CSS dell'immagine trascinata (`.ghost`) colpiva anche i pulsanti "ghost" ("Atterra ora", "Termina volo", "Libera", "Condividi"), che non si potevano toccare. Ora l'immagine usa `.drag-ghost`.

## Versione 2.5: interfaccia e immagini

- Pannelli con intestazione colorata e icona per tipo (`HEAD_ICON` in `src/game.ts`, colori `.card.<tipo>` in `src/style.css`), righe con ombra leggera, titoli di sezione con punto colorato.
- Pulsanti laterali con colore proprio, barra in basso con etichetta "I tuoi Cloudlings · N", pulsante Vola con riflesso animato, schermata di caricamento con titolo e barra.
- `marketing/screenshots/`: 6 immagini 1920x1080 per la pagina del gioco (isola, volo, evento, collezione, modalità, stormo), fatte dal gioco vero con una didascalia in alto.

## Versione 2.6: isole, Classifica, schede della Cloudpedia

- **Più isole** (`src/meta/isles.ts`, grafica in `src/island/isleArt.ts`): Isola Prato (casa, decorazioni), Isola Brina (livello 4, 1.500 gocce), Oasi delle Dune (7, 4.000), Atollo della Marea (10, 9.000), Isola delle Stelle (13, 16.000). Ognuna ha aiuole proprie (si parte da 4), un aspetto tutto suo (cielo, mare di nuvole, casa, piante, sotto dell'isola, cascata, isolotti) e fa crescere del 50% più in fretta le piante di due elementi. Le piante crescono su tutte le isole, anche quelle che non stai guardando. Si cambia isola con le frecce in alto o dal pannello Isole (tocco sul nome). Salvataggio: `isle` (isola in vista) e `isles` (aiuole di ogni isola); i salvataggi vecchi diventano Isola Prato.
- **Isola Prato rifatta**: contorno morbido, bordo d'erba, strati di terra, radici e rocce sotto, cascata, cottage con camino e finestre tonde, alberi più ricchi, fiori, cespugli, sentiero di pietre, farfalle, isolotti volanti.
- **Classifica** spostata dal Bollettino a un pulsante suo: i tuoi record per modalità e, dove la piattaforma la offre, la classifica mondiale.
- **Cloudpedia**: tocca un Cloudling scoperto per aprire la sua scheda: storia, carattere, cosa ama, curiosità, dove vive, come trovarlo, pianta, altezza e peso, forme trovate (si può guardare ogni forma) e quanti ne hai. Frecce per passare al prossimo. Testi in `data/lore/*.json`, in tutte le 8 lingue (it, en, es, pt, fr, de, tr, ru); una lingua senza file userebbe l'inglese.
- **Inglese come lingua principale** (`src/main.ts`): al primo avvio il gioco parte in inglese, qualunque sia la lingua del browser o della piattaforma; il giocatore può sceglierne un'altra nelle Impostazioni e la scelta resta salvata. *(Dalla 2.12.0: parte nella lingua della piattaforma, vedi sotto.)*
- **Il gioco non si ferma**: se apri un'altra finestra o scheda (o c'è una pubblicità), al ritorno piante, nido e timer recuperano il tempo passato; le aiuole crescono anche durante i voli.

## Versione 2.7: Diario del Cielo, Cloudlings delle isole

- **Diario del Cielo** (`src/meta/journal.ts`, pulsante laterale): una stagione personale di 8 capitoli, uno nuovo ogni settimana. Ogni capitolo ha 5 imprese (voli, catture, raccolti, visitatori, missioni, fusioni, raccolti sulle isole, 3 stelle, Cloudlings delle isole, evento della settimana, gocce d'oro, medaglie d'oro). Ogni impresa dà gocce e un timbro; a 10, 20, 30 e 40 timbri: uovo raro, amuleto mutazione, gocce + uovo raro e infine un Cloudling che si trova solo qui (Quillby nel volume 1, Compassa nel volume 2; i volumi dopo danno nuove forme). Le imprese contano dal giorno in cui il capitolo si apre; i capitoli aperti restano aperti. Il giorno dopo il 40° timbro parte un nuovo volume con obiettivi più grandi del 50%. Salvataggio: `journal`; i salvataggi vecchi iniziano il volume 1 il giorno dell'aggiornamento.
- **Cloudlings delle isole** (`data/isles-species.json`): 16 nuove specie, 4 per ogni isola dopo l'Isola Prato (2 non comuni, 1 rara, 1 epica, ognuna con il suo accessorio: berretto, cappello di paglia, stella marina, falce di luna). Si trovano solo raccogliendo le piante su quell'isola: 5% di probabilità con le piante favorite dall'isola, 1,5% con le altre; dopo 150 raccolti su un'isola senza una specie nuova, il raccolto successivo ne porta una sicura (`isleDry` nel salvataggio). Nella Cloudpedia hanno una sezione per isola; nel pannello Isole si vede quanti ne hai trovati.
- Storie dei 18 nuovi Cloudlings in tutte le 8 lingue.
- **Il gioco non si ferma più** quando apri un'altra pagina, scheda o finestra: un timer in un worker (non rallentato dal browser come quelli della pagina) fa andare avanti il volo, l'isola e il nido anche mentre la pagina è nascosta. Solo una pubblicità ferma il gioco. *(Dalla 2.12.0 il volo si ferma con la pausa della piattaforma o con la pagina nascosta; isola e nido continuano.)*
- Simulazione (`npx tsx tools/sim/days-sim.ts 60 3 2 casual`): il volume 1 del Diario si completa verso il giorno 50-55, i Cloudlings delle isole tra il giorno 40 e 55.

### 2.7.1 (playtest)

- Corsa contro il tempo: alla fine del tempo le gocce valgono x1,5 come un atterraggio (prima rendeva circa il 45% in meno al minuto del volo classico, ora circa il 15% in meno).
- Cloudlings delle isole: garanzia dopo 150 raccolti (vedi sopra); prima l'ultima specie poteva mancare per oltre 2 mesi.
- Pulsanti laterali su telefono: le parole lunghe si rimpiccioliscono invece di spezzarsi a metà; in tedesco Himmels-bericht e Himmels-tagebuch vanno a capo nel punto giusto.

## Versione 2.8: Cloudlings del tempo e Guardiani dei cieli

La collezione principale della Cloudpedia passa da 48 a 66 Cloudlings (`data/sky-species.json`, storie in tutte le 8 lingue in `data/lore`).

- **12 Cloudlings del tempo**, uno per ogni meteo (4 non comuni, 4 rari, 4 epici per i meteo speciali). Dal livello 3 dell'isola volano solo mentre c'è il loro meteo (fasce di 2 ore uguali per tutti): il pannello Meteo mostra quale Cloudling porta ogni meteo delle previsioni.
- **6 Guardiani dei cieli** leggendari, uno per cielo, con una corona del colore del loro cielo. Dal livello 6, la prima volta che in un volo arrivi a una combo di 60 c'è il 15% di probabilità che il Guardiano di quel cielo scenda davanti a te (non in modalità calma né nella sfida del giorno).
- Le forme (specie x mutazione) e le ricompense ogni 15 forme contano anche i nuovi Cloudlings. Due nuovi trofei: tutti i Cloudlings del tempo, tutti i Guardiani. Il mercato non li vende.
- Simulazione (`npx tsx tools/sim/days-sim.ts 70 3 2 casual`, 6 giocatori): i 12 Cloudlings del tempo si completano tra il giorno 22 e il 70, i 6 Guardiani tra il 21 e il 46.
- **Banner avanzati** (`public/playgama-bridge-config.json`): ogni schermo ha ora un layout non vuoto, così Bridge non registra più "FAILED" quando lo schermo era solo troppo piccolo (restano i fallimenti veri, per mancanza di annunci). Sull'isola: colonna a destra in orizzontale (anche su desktop piccoli e telefoni), striscia in alto sotto il nome dell'isola in verticale (le notifiche scendono sotto la striscia con `body.ads-on`). In pausa: stessa colonna, o striscia in basso in verticale. Mai durante il volo.
- **2.8.1, banner piccoli a fine partita e sulla seconda possibilità** (piazzamenti `results` e `revive`, solo dopo il tutorial): su PC e telefono/tablet in orizzontale una colonna piccola a destra (la scheda si sposta a sinistra), in verticale una striscia sottile in basso (la scheda sale). Se il giocatore guarda il video per continuare il banner si nasconde subito; tornando sull'isola riprende il banner dell'isola.
- **2.8.2, una sola classifica:** per ora resta solo la classifica Classico (`best_flight`), sia nel pannello Classifica (record personale e classifica mondiale) sia nei punteggi inviati. Tolte le classifiche Rush, Stormo perduto, Cielo infinito e la riga della sfida del giorno. Sulla console le classifiche `rush_score`, `flock_score` e `endless_distance` restano (non si possono cancellare) ma il gioco non le usa più; per riattivarle basta rimetterle in `LB_OF` (`src/game.ts`) e nel config.

## Versione 2.9: cielo nuovo e 12 nuove ambientazioni di volo

- **Cielo** (`src/gfx/world.ts`): sole con alone (luna di notte), nuvole alte che scorrono, stelle che brillano quando il cielo è scuro, banda luminosa all'orizzonte. I colori dei cieli tinti non diventano più grigi (`mixVivid`): il Deserto ha l'orizzonte caldo, l'Arcipelago rosa. In modalità risparmio le nuvole alte e la nebulosa non vengono calcolate.
- **Ambientazioni** (`src/flight/scenes.ts`): ogni cielo ha il suo aspetto classico più 2 luoghi nuovi, 18 in tutto. Ogni volo ne sceglie uno (mai lo stesso due volte di fila nello stesso cielo); cambiano solo l'aspetto, non Cloudlings, ostacoli e punteggi.
  - Prati Soffici: Colline dei Mulini (semi di soffione), Giardino dei Ciliegi (petali)
  - Vette Gelate: Ghiacciaio di Cristallo (neve), Rifugio di Montagna (tramonto, neve)
  - Laguna Tempesta: Faro della Tempesta (pioggia), Abissi del Cielo (meduse, coralli, bolle)
  - Deserto d'Oro: Canyon Rosso (mesa e archi), Piramidi di Sabbia (piramidi, obelischi)
  - Notte Aurora: Giardino della Luna (luna gigante, funghi luminosi, lucciole), Nebulosa Stellare (pianeti, nebulosa colorata)
  - Arcipelago Arcobaleno: Isole di Zucchero (bastoncini, lecca-lecca, cupcake, coriandoli), Festa delle Mongolfiere (mongolfiere, aquiloni)
  - Ognuno ha colori di cielo e nuvole, 2-3 oggetti di scenario (più fitti e alcuni grandi in lontananza; più vicini al centro sugli schermi verticali) e particelle nell'aria.
- A inizio volo (e dopo un portale) compare il nome del luogo, con "Nuovo luogo!" la prima volta. Il pannello dei cieli mostra "Luoghi scoperti x/18" e i luoghi di ogni cielo (`save.scenes`; per i salvataggi vecchi i cieli già volati contano come visti). Evento di telemetria `scene_seen`.
- Un salvataggio danneggiato con Cloudlings sconosciuti nei campi o nell'inventario non blocca più l'avvio: quelle voci vengono scartate.
- Testi in 8 lingue: `tools/i18n_add10.py`.

## 2.9.1: banner e primo giardino

- Dall'8 dicembre nessun nuovo giocatore aveva piantato dopo il primo volo (telemetria: 26 tutorial iniziati, 18 primi voli finiti, 0 Cloudlings piantati): continuavano a volare, il tutorial restava a metà e i banner, legati al tutorial completo, non partivano mai.
- Banner (`adsReady()` in `src/game.ts`): dopo il tutorial **oppure** dal 3° volo in poi.
- Primo giardino: finché il tutorial è all'inizio, un semplice tocco su un Cloudling del vassoio lo pianta nella prima aiuola libera (prima bisognava trascinarlo); suggerimento aggiornato in 8 lingue.
- Chi non pianta mai sblocca comunque il gioco completo dopo 4 voli (evento `tutorial_step` con `step: 5`).

## 2.10.0: cieli Difficile ed Estremo

Il volo Classico si può fare in tre difficoltà, scelte nel pannello "Scegli un cielo" e ricordate sul dispositivo (`DIFFS` in `src/flight/flight.ts`):

| | Sblocco | Punti | Gocce | Cloudlings rari | Mutazioni | Cosa cambia |
|---|---|---|---|---|---|---|
| Normale | sempre | ×1 | ×1 | ×1 | ×1 | come prima |
| Difficile | livello 2 | ×1.6 | ×1.6 | ×2.2 | ×1.8 | più ostacoli, spesso due di fila, colpi più forti, più veloce |
| Estremo | livello 4 | ×2.6 | ×2.4 | ×3.5 | ×2.8 | ostacoli ovunque, ancora più veloce, ogni colpo fa perdere un Cloudling |

- Ostacoli nuovi nei cieli difficili: **muri di nuvole tempesta** con un solo varco (e gocce nel varco) e **palle di spine** che salgono e scendono sfalsate.
- Più gocce d'oro (7% e 10%), il Cloudling raro del giorno compare anche tra le nuvole normali, il Guardiano scende più spesso.
- Le stelle si misurano sul punteggio moltiplicato, quindi restano un traguardo.
- Simulazione (`npx tsx tools/sim/flight-sim.ts 40 12 meadows classic <0|1|2>`), atterraggi senza seconda possibilità: Normale 60/98/100% (principiante/medio/esperto), Difficile 4/55/70%, Estremo 0/8/15%.
- Telemetria: `diff` in `mode_started` e `flight_end`.

## 2.10.1: primi passi, menu più semplice, uovo raro

- **Primi passi** (`src/meta/starter.ts`, pulsante con la bandierina sull'isola): 5 obiettivi che si aprono nei primi 3 giorni:
  - giorno 1: vola 3 volte, raccogli 3 volte;
  - giorno 2: cattura 30 Cloudlings, prendi 3 stelle;
  - giorno 3: atterra in un cielo Difficile o Estremo.

  I premi sono gocce e due uova rare; il pulsante sparisce quando sono tutti ritirati. Telemetria: `starter_goal`.
- **Menu dei voli**: in alto solo Classico (con Normale/Difficile/Estremo) e la Sfida del giorno; Corsa, Gregge smarrito, Infinito e Tranquillo sono dietro "Altre modalità" (nei dati 1–3 giocatori su 77 le usavano).
- **Uovo raro**: dopo un atterraggio Difficile o Estremo, una pubblicità con premio (`rare_egg`) regala un uovo raro.
- Nuovo contatore `stats.hard` (atterraggi Difficile/Estremo).
- Corretto il blocco del premio giornaliero aperto due volte (`dayIndex` di null).

## 2.11.0: Natale

- **Tema natalizio** (dal 1° dicembre al 6 gennaio, `src/core/theme.ts`), si spegne in Impostazioni → "Tema natalizio" e il gioco torna subito com'era (`settings.xmas`, telemetria `xmas_look`):
  - cappellino da Babbo Natale su tutti i Cloudlings senza un accessorio proprio e sul pilota dell'aliante;
  - sull'Isola Prato: albero con palline e lucine che brillano, regali, pupazzo di neve e neve che cade col cielo sereno;
  - in volo: isolotti con albero, pupazzo di neve, regali e bastoncini di zucchero tra gli scenari, neve dove la scena non ha già le sue particelle;
  - interfaccia: pannelli rossi con una ghirlanda di lucine, pulsante Vola a bastoncino di zucchero, neve sui pulsanti.
- **Evento Natale nel Cielo** (14 dicembre - 6 gennaio, sostituisce l'evento settimanale, per tutti anche col tema spento): tre Cloudlings nuovi con agrifoglio e campanellino (Jinglepuff non comune, Tinseltwirl raro, Starnoel epico), cielo speciale Vette Gelate, premio per averli presi tutti, e un **regalo di Natale ogni giorno** (gocce; il 24 e il 25 dicembre anche un uovo raro). Telemetria `xmas_gift`.
- Storie dei tre Cloudlings e testi in 8 lingue.

## 2.12.0: correzioni, grafica e SDK nuovo

- **Bug corretti**
  - Computer 720p e telefoni in orizzontale: il pulsante Classifica finiva sotto la barra dei Cloudlings. Ora i pulsanti laterali si adattano all'altezza dello schermo: una colonna, oppure due o tre più piccole (`Game.fitSide`).
  - Telefoni piccoli in verticale (alti 640 px o meno): i pulsanti laterali diventavano una griglia enorme sopra l'isola. Ora restano in una riga sopra la barra, e tutti e 7 entrano anche a 360 px.
  - Le bolle dei visitatori e del pallone non coprono più la barra in alto e il selettore delle isole, e non si sovrappongono tra loro.
  - Visitatore e pallone: se guardi la pubblicità e poi chiudi la scheda con la X (o toccando fuori), il premio triplo/doppio viene dato comunque.
  - Visitatore: se un altro visitatore se ne andava mentre la scheda era aperta, veniva tolto quello sbagliato.
  - Il numero del livello si aggiorna sempre dopo un passaggio di livello.
  - Tablet riconosciuti come computer (iPad): ora valgono i comandi touch, compreso il suggerimento "trascina per sterzare" del primo volo.
  - Se il browser non può avviare la grafica 3D, appare un messaggio con il pulsante Riprova invece di una barra di caricamento infinita.
- **Grafica**
  - Piante pronte da raccogliere: una grande goccia lucida con alone sopra il Cloudling e un anello luminoso intorno all'aiuola (prima era un cristallino quasi invisibile). Raccogliendo, le gocce saltano fuori dall'aiuola e il Cloudling fa un saltello.
  - Volo sui telefoni in verticale: telecamera più vicina e più alta, l'aliante è circa il doppio più grande e sta più in basso, con più cielo davanti. Il suggerimento del primo volo è in alto nel cielo.
  - Icona della fiamma (cielo Estremo) ridisegnata: prima sembrava una goccia; nel riepilogo del volo ora è rossa.
  - Tema natalizio: albero con le luci e regali anche sull'isola di atterraggio a fine volo.
- **Playgama**
  - SDK Bridge aggiornato da 2.4.1 a 2.5.3: Playgama ora raccoglie gli errori dei giocatori (dalla 2.4.4), supporta le aree sicure dei telefoni e non resta bloccato se il suo script non si carica.
  - Avanzamento del caricamento comunicato alla schermata di Playgama (`setGameLoadingProgress`, passo obbligatorio dell'ordine di avvio).
  - Versione del gioco inviata con ogni evento e ogni errore (`bridge.gameVersion`, `src/core/version.ts`) e scritta in fondo alle Impostazioni.
- Testi nuovi in 8 lingue: `tools/i18n_add14.py`.
- **Controllo sui requisiti di Playgama** (prima del QA):
  - 3.2.1: la difficoltà scelta (Normale, Difficile, Estremo) era salvata in `localStorage`; ora è nel salvataggio del Bridge (`save.flightDiff`).
  - 1.5.4: sul computer niente pulsante touch del dash in volo; nell'angolo resta solo l'indicazione "⚡ Spazio" con la ricarica (il dash si fa con Spazio o con un clic). Sui telefoni e tablet il pulsante resta.
  - 2.2.1: il pulsante pubblicitario dell'uovo raro dice che parte un video ("Guarda un video: ricevi un uovo raro").
  - 1.6.7: sui telefoni stretti in verticale i 7 pulsanti laterali sono su due righe, con scritte leggibili (prima scendevano fino a 6 px).
  - 1.6.4 e 1.6.8: nelle finestre quadrate e strette il suggerimento non copre più la barra in alto (va sopra la barra dei Cloudlings), le bolle dei visitatori non finiscono sotto i pulsanti laterali e i pulsanti non coprono il selettore delle isole.
  - Testi: `tools/i18n_add15.py`.
- **Dopo il controllo QA di Playgama** (strumento QA in modalità agente, 22 dicembre):
  - **Pausa** (scelta del 22 dicembre, sostituisce "il gioco non si ferma mai" della 2.6): quando la piattaforma manda la pausa o la pagina è nascosta, il volo si ferma con il menu di pausa aperto e riparte con Riprendi; isola, nido e piante continuano in tempo reale e recuperano il tempo al ritorno. Un gioco che parte già in pausa mostra comunque il primo fotogramma.
  - **Lingua** (scelta del 22 dicembre, sostituisce "parte sempre in inglese" del 7 dicembre): al primo avvio il gioco usa la lingua della piattaforma (`platform.language`) se è una delle 8; altrimenti l'inglese, che resta la lingua di riserva. La lingua scelta nelle Impostazioni vale sempre.
  - **Banner avanzati**: la piattaforma li disegna fuori dal gioco, dove dice `playgama-bridge-config.json`. Il gioco calcola lo stesso rettangolo con la stessa scelta dell'SDK (`platform.bannerRect`: tipo di dispositivo, orientamento mai su finestra quadrata, limiti di larghezza) e lascia spazio a schede (`--ad-pt/pr/pb/pl` sul livello delle finestre) e bolle. Il banner dell'isola si nasconde mentre è aperta una finestra e torna alla chiusura. Prima, nelle finestre quadrate e in verticale, il banner copriva la X di Impostazioni e Pausa, un pulsante del Laboratorio e la bolla del pallone. In verticale il banner dell'isola scende al 16,5% (prima 15%) per non toccare il selettore delle isole.
  - Musica: un giocatore che tornava partiva sull'isola senza musica (la musica chiesta prima dell'arrivo dell'elenco dei file andava persa); ora parte appena l'elenco è caricato.
  - Interruttori di Impostazioni e Pausa: vanno a capo invece di schiacciare 5 scritte in una riga.
  - Pulsanti laterali in verticale: più distanti dall'etichetta della barra dei Cloudlings; le etichette si adattano anche quando l'isola compare dopo il primo volo ("Leaderboard" era tagliato in una partita nuova).
- **Dopo il secondo controllo QA** (archivio r2, 22 dicembre):
  - **Banner sopra i pezzi del volo**: con la scheda di pausa, seconda possibilità o risultati aperta, il banner in basso (verticale) copriva il pulsante dello scatto e quello a destra (orizzontale) il contatore della combo. Ora i pezzi del volo che il banner coprirebbe (scatto, combo, barre, contatori, ingranaggio) si nascondono finché il banner c'è (`Game.hudClearOfAd`, misurato a ogni `applyAdSpace`); tornano con Riprendi, con la seconda possibilità e sull'isola.
  - **Scheda dei risultati**: divisa in due gruppi (numeri; Cloudlings raccolti e pulsanti). Sugli schermi orizzontali alti fino a 760 px i due gruppi stanno affiancati, così "Back to the island" si vede senza scorrere (prima a 844×390 bisognava scorrere la scheda). Quando la scheda è comunque più alta dello schermo (atterraggio difficile con record su un telefono piccolo) "Back to the island" resta in fondo alla scheda e le offerte scorrono sotto.
- **Terzo controllo QA** (archivio r3, 23 dicembre): giro completo dello strumento QA di Playgama in modalità agente, 74 controlli su 74 superati, nessun problema. Il 22 dicembre il controllo automatico della build di Playgama non si concludeva per nessun archivio (NOT_CHECKED, ANALYSIS_FAILED), nemmeno per una build che alle 13:04 era passata: problema di Playgama, segnalato. Il 23 dicembre lo stesso zip della r3, ricaricato, è PASSED (Bridge 2.5.3).
- **2.12.1, grafica 3D non disponibile** (23 dicembre): in linea 5 avvii sono falliti perché il browser aveva disattivato WebGL (GL_VENDOR = Disabled). Il gioco non può disegnare senza, ma ora riprova con una richiesta più leggera, spiega come riattivare la grafica (`noGraphics`) e, se la scheda video si blocca durante la partita, salva, mette in pausa e dopo 3 secondi propone di ricaricare (`graphicsLost`, `Game.watchGraphics`); se la grafica torna da sola il messaggio sparisce. Misurato: 24 viaggi tra 5 isole e 8 voli senza accumulo di memoria grafica rilevante.
