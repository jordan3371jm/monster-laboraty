# Laboratorio di Mostri

Gioco idle/merge per Playgama (Playgama Bridge v2).

## Struttura
- `index.html` – pagina e script del Playgama Bridge
- `src/main.js` – avvio (Bridge, lingua, pausa) e collegamento dei moduli
- `src/data/` – `config.js` (costanti, mondi `W`, mostri `E`), `text.js` (testi it/en e varianti dei messaggi), `lore.js` (nome e storia di ogni mostro) e `i18n/` (spagnolo, francese e cinese: testi, varianti, storie e nomi dei campioni)
- `src/core/` – `state.js` (stato `S` e variabili di runtime `R`), `util.js` (formato numeri), `dom.js`
- `src/game/` – logica **senza interfaccia**: `economy.js` (guadagni, costi, potenziamenti, Essenze, unioni), `combat.js` (statistiche, nemici, elementi, abilità), `timers.js` (motivi per tornare) e `meta.js` (progressione permanente: campioni, equipaggiamento, Torre, Pass, Invasione, album). `economy` e `combat` sono i file che usa la simulazione
- `src/data/champs.js` – i 18 Campioni del Portale, probabilità, equipaggiamento e album
- `src/ui/` – schermate: `lab`, `battle`, `hud` (barra, potenziamenti, Evocazione oscura), `missions`, `collection`, `trophies`, `tree`, `rewards` (bentornato e forzieri), `events`, `ads`, `tutorial`, `settings`, `stats`, `common`, `meta` (Portale, Torre, Pass, Invasione, Album), `juice` (solo grafica: sfondo animato, unione dei mostri, proiettili della squadra, monete che volano al contatore), `look`, `icons` e `monsters` (stile del gioco: vedi «Tre stili» in fondo)
- `src/audio.js`, `src/save.js`, `src/loop.js` – suoni, salvataggio, ciclo di gioco
- `scripts/sim-economy.mjs` – simulazione dell'economia (vedi «Test dell'economia»)
- `src/style.css` – stile (le sezioni più recenti sono in fondo: «Grafica 4.0» contiene scenario, arena, griglia e schermi piccoli)
- `src/data/icons.js` – le 117 icone del gioco, disegnate nel codice; `src/assets/ring.svg` – cerchio runico dell'arena, incluso nel bundle
- `public/mon/` – i 39 mostri del laboratorio, un foglio per stile, e l'anteprima degli stili; si disegnano con `scripts/mostri/`
- `public/scene.webp`, `scene2.webp`, `scene3.webp` – scenario del laboratorio, uno per mondo (~78 KB l'uno, si scarica solo quello del mondo raggiunto); `public/f/` – caratteri Fredoka e Nunito (cirillico), 50 KB, licenza OFL inclusa. Sono dichiarati in `index.html` (i caratteri in uno `<style>` a parte, spento finché il Bridge non è pronto: prima del Bridge non si deve scaricare niente), così i percorsi restano relativi alla pagina
- `public/playgama-bridge-config.json` – posizioni delle pubblicità: `prestige` e `world` (interstitial: solo alla Evocazione oscura e alla chiusura del messaggio «Nuovo mondo», mai durante la partita); `boost`, `bonus`, `daily`, `offline`, `chest`, `speed`, `pull` (evocazione del Portale), `pass` (Premium del pass) (rewarded). Finisce nella radice di `dist`
- `dist/` – build pronta da caricare

## Comandi
- `npm install` – installa Vite (una volta sola)
- `npm run dev` – prova il gioco in locale
- `npm run build` – ricrea la cartella `dist`

## Test dell'economia
- `npm run sim` – simula 48 ore di un giocatore ottimale (unisce e compra ogni secondo, combatte, fa l'Evocazione oscura) e stampa dopo quante ore raggiunge ogni traguardo. Usa `fightTime` di `src/game/combat.js`, la stessa formula del combattimento offline, e la ricalcola ogni secondo
- `npm test` – confronta quei tempi con `scripts/economy-baseline.json` (tolleranza ±20%) e poi lancia `scripts/rules.mjs` (soft cap delle Essenze, tasso offline, elementi, celle, combattimento offline)
- `npm run smoke` – ricompila e prova l'interfaccia in jsdom (impostazioni, reset, missioni, interstitial…)
- `npm run sim:update` – dopo un cambio voluto, salva i nuovi tempi come baseline
La simulazione usa le stesse formule del gioco, ma è un modello semplificato (abilità attive, forzieri, offline e pubblicità non contano): serve a confrontare prima e dopo, non a prevedere i giocatori veri.

## Caricamento su Playgama
Comprimi il **contenuto** di `dist` in uno zip, con `index.html` nella radice dello zip. Caricare non pubblica nulla: i giocatori vedono la versione nuova solo dopo la pubblicazione.

Prima di ogni caricamento si ricontrollano i requisiti (wiki.playgama.com, «Game Requirements»): cambiano e valgono anche per gli aggiornamenti. Al 24 dicembre 2026 non ne resta aperto nessuno di quelli controllabili dal codice (l'ultimo, 4.3.2, erano le emoji usate come icone: ora sono tutte disegnate).

## Funzioni
- **Schede**: i pannelli con più sezioni mostrano una sezione per volta, con schede in alto e un pallino rosso dove c'è qualcosa da fare (`tabs()` in `ui/common.js`): Missioni (Giornaliere / Settimanali / Mensili), Timer (Spedizioni / Nidi / Ordini / Evento), Portale (Evoca / Campioni / Equipaggiamento), Collezione (Mostri / Album), Potenziamenti (Laboratorio / Essenze, la seconda solo dopo le prime Essenze o lo sblocco dell'Evocazione oscura), Impostazioni (Gioco / Account). All'apertura si va sulla scheda che ha qualcosa da riscuotere.
- **Bonus giornaliero** (🎁): premio che cresce su una serie di 7 giorni (il 7° dà anche 🔮) e calendario della serie, «▶ Raddoppia» con pubblicità rewarded (`daily`). Il giorno cambia a mezzanotte locale.
- **Impostazioni** (⚙️): stile del gioco (Cartone, Oro, Neon), lingua (English, Italiano, Español, Français, Русский, 中文; scelta salvata), effetti e musica accesi/spenti separatamente, accesso alle statistiche e «Azzera il salvataggio» con conferma (restano stile, lingua e audio, il tutorial riparte). Effetti e musica sono file mp3: partono dopo il primo tocco e si spengono quando la piattaforma lo disattiva, durante le pubblicità e con la scheda in background.
- **Statistiche** (da ⚙️): tempo giocato, unioni, uova, livelli vinti, mostro più alto, monete, Essenze, forzieri, eventi, abilità, serie, trofei.
- **Collezione**: toccando un mostro scoperto si vede nome e una breve storia (`src/data/lore.js`).
- **Missioni** (📋, schermata propria con 3 schede; logica in `src/game/missions.js`): **5 giornaliere** (sempre una di unioni + 4 a caso), **5 settimanali** (da lunedì) e **5 mensili** (mese del calendario), scelte tra i sistemi già sbloccati (unioni, unioni a mano, mostri dorati, uova, potenziamenti, eventi, livelli, abilità, forzieri, ordini, spedizioni, Portale, Evocazione oscura). Settimanali e mensili contengono sempre missioni di costanza («gioca in 5/20 giorni diversi», «completa 15/70 missioni giornaliere», «completa 10 settimanali», «riscuoti 20 bonus giornalieri») che non si finiscono in poche ore; se il periodo è già iniziato le quantità si scalano sui giorni rimasti. Quando ne basta una sola il testo è al singolare (testi `m1_*`). Premi: giornaliere 🪙 + 🎫1, settimanali 🪙×6 + 🔮1 + 🎫2, mensili 🪙×30 + 🔮4 + 🎫6; 📺 x2 con video (`mission`). I messaggi di vittoria, sconfitta, laboratorio pieno ecc. hanno più varianti (`VAR` in `text.js`).
- **Unione automatica**: vedi «Unione automatica con le Essenze» più sotto.
- **Battaglia**: nemici Veloci, Corazzati, Rigeneranti e boss con ingresso e furia sotto il 50%. Il **colpo a terra** del boss (ogni 5s) viene annunciato 1,6s prima: toccando l'arena lo si schiva e il boss resta stordito 2s, altrimenti la squadra perde il 10% della vita (nessun danno se il boss è stordito). Dopo 3 sconfitte di fila si torna al livello più alto che si può vincere (`winStage()` in `combat.js`; il messaggio dice quale) e si risale da soli; ◀ ▶ e **🔁 Farm** permettono di scegliere a mano un livello già raggiunto (il record resta in `S.bs`, `S.st` è il livello in corso; i forzieri dei boss si prendono solo alla prima vittoria).
- **Battaglia offline**: mentre si è via la squadra continua a vincere livelli a metà velocità (con 3s di attesa tra l'uno e l'altro, senza forzieri); il risultato compare nella finestra «bentornato».
- **Squadra ed elementi**: in battaglia combattono fino a 4 mostri del laboratorio (di default i più forti, con +30% di formazione); toccando la squadra si scelgono a mano. Ogni mostro ha un elemento proprio (tabella `ELM` in `combat.js`; i livelli 4, 5 e 6 coprono 🔥, 💧, 🌿) e ogni nemico ne ha uno: 🔥 batte 🌿, 🌿 batte 💧, 💧 batte 🔥 (+50% contro, -30% se svantaggiato).
- **Abilità attive**: 🔥 Fiammata (danno 5x l'attacco), 💧 Onda curativa (+35% vita), 🌿 Spore stordenti (3,5s). Si sbloccano con un mostro di quell'elemento di livello 4+ in squadra. Si lanciano toccando (100%); se non le tocchi partono da sole dopo 6s al 60% (la cura solo se la squadra è ferita). «Abilità rapide» riduce le ricariche.
- **Forzieri dei boss**: ogni boss sconfitto dà un forziere comune/raro/epico (monete, 🔮, boost x2). «Bottino dei boss» alza la rarità. «▶ Raddoppia il premio» usa la pubblicità `chest`.
- **Collezione** (📖): 26 mostri in 2 mondi, premio per ogni riga completata.
- **Tutorial**: 2 passaggi guidati (evoca, unisci), con salto. La Battaglia arriva dopo, come primo grande sblocco.

- **Trofei** (🏆): 30 obiettivi (unioni, uova, livelli, monete, mostri scoperti, eventi, evocazioni, serie giornaliera). Ognuno dà +1% guadagni permanente, anche dopo l'Evocazione oscura.
- **Albero delle Essenze** (🔮, toccando l'icona in alto o da «Potenziamenti»): le Essenze si spendono in 5 perk permanenti (uova antiche: uova di livello più alto ma 2x di costo per livello, abilità rapide, sonno lungo, avidità, bottino dei boss). Ogni Essenza ottenuta resta +10% guadagni (e attacco) anche se spesa, fino a 50: oltre cresce a potenza 0,6 (`essBonus` in `economy.js`), così i numeri non esplodono. La vita della squadra sale con la radice dello stesso bonus.
- **Eventi casuali**: ogni 45-105s compare un 👻 (30s di guadagni) o un 💎 (x2 per 30s) da toccare entro 9s.
- **Natale** (1 dicembre – 6 gennaio, `xmas()` in `core/util.js`): neve sullo sfondo di ogni mondo e, tra gli eventi casuali, un 🎁 nel 30% dei casi (60s di guadagni e, con il Portale sbloccato, 🎫 +1).
- **Laboratorio ampliato**: 20 celle iniziali, fino a 28 con il nuovo potenziamento (si azzera con l'Evocazione oscura).
- **Bentornato**: dopo più di 30s di assenza compare la finestra con i guadagni offline (già accreditati); «▶ Raddoppia» aggiunge altrettanto con pubblicità rewarded (`offline`).
- **Mondi**: unendo due mostri 13 si sblocca il Mondo 2 (13 mostri nuovi, nemici nuovi, sfondo diverso, premio 🔮+3). I mondi sono dati in `W` in `src/data/config.js`: per aggiungerne uno si estendono `W`, `MAXT`, `NR` e le stringhe `wNn`.
- **Pausa piattaforma**: con `PAUSE_STATE_CHANGED` di Playgama Bridge il gioco e l'audio si fermano e il tempo in pausa non conta come offline.

## Novità (punto 1 del piano di retention)
- **Rami infiniti dell'albero delle Essenze** (`PKR`, `pkrCost` in `economy.js`): 5 potenziamenti ripetibili a costo crescente (`3·1,22^livello`): ⚗️ Alchimia (+4% guadagni/liv.), 🗡️ Furia (+2% attacco), 🛡️ Armatura (+2% vita), 🥚 Mercato nero (−2% costo uova), 👻 Richiamo spettrale (−2% attesa tra gli eventi). Pulsante «Max» per comprare tutto il possibile. Prima le Essenze non avevano più uso dopo i primi prestigi (l'albero costava 243 in tutto).
- **Scudo serie** (`S.dl.sh`): se si salta esattamente un giorno la serie giornaliera continua e lo scudo si consuma; si ricarica riscuotendo il 7° giorno.
- **Barra «prossimo obiettivo»** (`ui/goal.js`): sotto i pulsanti, propone cosa fare adesso (premi da riscuotere → Essenze da spendere → prima Evocazione oscura → mostro da scoprire → boss). Toccandola si apre la schermata giusta. Nascosta durante il tutorial.
- **Analytics** (`src/analytics.js`): nel salvataggio (`S.an`) restano ID casuale, sessioni, giorni giocati e dopo quanti secondi è successo la prima volta ogni evento (prima unione, prima battaglia, primo prestigio…); le sessioni e i giorni si vedono in ⚙️ → Statistiche. Per raccogliere i dati di tutti i giocatori imposta `ANALYTICS_URL` in `src/data/config.js` (POST JSON anonimo con `sendBeacon`); vuoto = nessun invio. Se lo attivi, controlla le regole sulla privacy della piattaforma.
- **Juice**: particelle sulle unioni (più numerose per i mostri alti) e sulle vittorie (boss: pioggia di monete), scheda di festeggiamento per ogni mostro nuovo dal livello 3 (non blocca i tocchi), tutto disattivato con «riduci animazioni».

I salvataggi esistenti restano compatibili (stessa chiave `ml_save_v1`): i campi nuovi vengono aggiunti con valori di default, le Essenze già possedute diventano spendibili e restano valide per il +10%, e chi ha già giocato salta il tutorial.

## Lingue
Inglese (predefinito), italiano, spagnolo, francese, russo e cinese semplificato. All'avvio si usa la lingua che dà il Playgama Bridge se è una di queste, altrimenti l'**inglese**: il gioco non guarda mai quella del browser (regola 3.4.2). Se il Bridge arriva tardi si parte in inglese e poi si passa alla sua lingua; la scelta nelle impostazioni ha la precedenza. Ogni testo mancante in una lingua ricade sull'inglese (`tr()` in `text.js`). Anche la schermata d'errore iniziale (`index.html`) è nelle 6 lingue.
- Per aggiungere una lingua: un file in `src/data/i18n/` con `tx` (testi), `vr` (varianti dei messaggi), `lore` (26 mostri) e `ch` (18 campioni), poi registrarlo in `text.js` (`MORE`, `LANGS`, `LANGN`) e `lore.js`.
- `npm test` → `check-text.mjs` controlla tutte le lingue: chiavi uguali all'inglese, stessi segnaposto (`{n}`, `{e}`…), varianti, storie e nomi completi, ed elenca le frasi rimaste identiche all'inglese.

## Bilanciamento e nuove meccaniche (ottobre 2026)
Giocando e simulando, dopo ~3 ore (giocatore ottimale) la progressione si fermava: il prezzo delle uova cresce del 7% a uovo e ogni livello richiede il doppio delle uova, quindi in una partita non si andava oltre il mostro 15. Il Mondo 2 (mostri 14-26) era quasi irraggiungibile e dopo il livello 40 non si avanzava più per giorni.
- **Incubatrice automatica** (potenziamento `f`, 8 livelli, `eggInt` in `economy.js`): un uovo gratis ogni 30s → 5s in una cella libera. Le uova gratis non alzano il prezzo di quelle comprate e non contano per missioni e statistiche. Riempie il laboratorio anche quando le uova costano molto e toglie il muro della progressione.
- **Uova antiche** nell'albero: 12 livelli invece di 6 (costi 128…4096 🔮), uova fino al livello 13. Con le Essenze dei prestigi avanzati serve per arrivare in fondo al Mondo 2.
- **Combo**: unioni fatte a mano a meno di 2,5s l'una dall'altra danno monete crescenti (½ secondo di guadagni × combo, fino a x10).
- **Fusione perfetta**: 6% di probabilità che un'unione fatta a mano salti un livello (non durante il tutorial). Il mostro intermedio viene segnato come scoperto.
- **Forzieri dei boss**: la finestra si apre solo se si sta guardando la battaglia; nel laboratorio basta un messaggio (il premio è già accreditato). Prima a ogni boss un popup interrompeva le unioni.
- Simulazione (48h): mostro 20 a ~3,2h, livello 50 a ~3,4h, alla fine livello ~65 e mostro 24 (prima: livello 40 a 23,7h, mostro 15 come tetto).

### Correzioni
- **Guadagni offline col boost**: il guadagno offline usava il reddito con il boost x2 per tutte le ore di assenza, anche se al boost restavano pochi secondi. Ora usa `incBase()` (senza boost); lo stesso vale per la battaglia offline.
- **Premi «N minuti di guadagni» col boost**: forzieri, missioni, collezione, fantasmi 👻, bonus pubblicitario e costo dei nidi raddoppiavano se il boost era attivo al momento della riscossione. Ora `rBase()` usa `incBase()`.

## Progressione permanente (`src/game/meta.js`, `src/ui/meta.js`)
Tutto in `S.ch` (in `KEEP`: resta dopo l'Evocazione oscura). Il laboratorio resta il motore; i nuovi sistemi si collegano con dei ganci (`setCK` in `combat.js`, `setHook` in `economy.js`), così da soli valgono ×1 e la simulazione non cambia.
- **Portale dei Campioni** (🌀): 39 campioni disegnati (immagini in `public/m/`, copiate in `dist/m/`): 9 comuni, 12 rari, 10 epici, 5 leggendari e 3 **speciali** fuori dal Portale (Dullaghan dall'Invasione, Conte Mezzanotte dal Pass, Ombriel al primo arrivo al piano 20 della Torre). Molti hanno una **famiglia evolutiva**: con 3 forme cambiano nome e immagine a ★3 e ★5, con 2 forme a ★4 (scritta «Evoluzione!»; nella scheda si vede la catena). I nomi sono nomi propri, uguali in tutte le lingue. L'ordine di `CH` in `src/data/champs.js` non va cambiato (il salvataggio usa l'indice). Probabilità 60/28/10/2%, **un raro garantito ogni 10** evocazioni e **un leggendario entro 50** (prima quelli che non hai). Doppioni = stelle (★1 → ★5, l'abilità raddoppia): da ★n a ★n+1 servono 3n copie (30 in tutto). Oltre ★5 si ricevono monete (e 1-2 🎫 per epici e leggendari: il rimborso medio resta sotto 1 biglietto per evocazione, altrimenti con tutto a ★5 le evocazioni diventerebbero infinite). 1 evocazione costa 1 🎫; **una gratis ogni 8 ore** e **2 al giorno con video** (`pull`).
- **Capi squadra**: fino a 2. Danno attacco alla squadra (5/10/18/30% per rarità) e la loro abilità (attacco a un elemento, attacco, vita, guadagni, monete dei livelli, spedizioni, ricariche, fusione perfetta, incubatrice, boss stordito, colpo a terra ridotto, danno ai boss, tutto insieme). Finché il giocatore non sceglie a mano, a capo vanno i più rari.
- **Biglietti 🎫**: forzieri dei boss (1/2/3), missioni (giornaliere 1, settimanali 2, mensili 6), bonus giornaliero (1, il 7° giorno 2), ogni mostro nuovo dal livello 5, Torre (ogni 3 piani, +2 ai boss), Pass, Invasione, album completi.
- **Equipaggiamento** (🎒): ⚔️ attacco, 🛡️ vita, 📿 guadagni, 4 rarità. Dai forzieri, dalla Torre (ogni 3 piani) e dal Pass. 3 slot per campione, conta solo sui capi; i pezzi nuovi si montano da soli negli slot vuoti dei capi, «Equipaggia i migliori», «Smonta» dà monete. Inventario massimo 24 (oltre si smonta il peggiore).
- **Bonus elemento** (come le fazioni): 3 mostri dello stesso elemento in squadra +20% attacco, 4 → +40%.
- **Torre giornaliera** (🗼, in Battaglia): 3 tentativi al giorno, piani dal 60% del record in su (+2 livelli a piano, boss ogni 5). Dopo ogni vittoria si sceglie 1 potenziamento su 3 per la scalata. Premi (monete, 🎫, equipaggiamento, figurine) solo la prima volta che un piano viene superato nella giornata.
- **Potenziamenti a monete**: Laboratorio +5% guadagni a livello (500 livelli, costo 50×1,3^l), Sconto uova -2% a livello (40 livelli), Sonno profondo +2% guadagni offline a livello (25 livelli): danno poco per livello ma costano poco, così le monete servono per tutta la partita. La descrizione mostra il valore attuale. **Incubatrice automatica**: si sblocca per sempre con 5 Essenze (`S.ae`, come l'Unione automatica), poi un uovo ogni 30 s e ogni livello (50, costo 5.000×1,42^l) toglie 0,5 s fino a 5 s; i vecchi salvataggi la tengono sbloccata con il livello che dà lo stesso intervallo.
- **Potenziamenti in 3 schede**: Laboratorio (monete), **Battaglia** (monete: Attacco +10%, Vita +10%, Bottino +10% monete dei livelli, Critico +1% (base 5%), Danno critico +10% (base ×1,5), Rigenerazione 0,2% vita/s; `UB` in `combat.js`, si azzerano con l'Evocazione oscura) ed **Essenze** (l'albero delle Essenze, prima finestra a parte, e l'Evocazione oscura). In battaglia si vedono i colpi critici e quanti livelli mancano al boss.
- **A gioco chiuso** unione e incubatrice automatiche fanno un'azione ogni 5 minuti (`offAutoInt`, potenziamento «Laboratorio notturno» fino a 2 minuti); il bentornato dice quante unioni e uova. Un video toglie **20 minuti** a spedizioni e nidi (5 ai timer della festa).
- **Notifiche** (`notify()` in `platform.js`, id `exp_ready` / `egg_ready` nel config): a una spedizione o un uovo che parte si programma la notifica di fine. La documentazione del Bridge dice che oggi le mostra **solo MSN** (non il sito né l'app di Playgama, dove `isSupported` è false): lì restano campanella e pallini nel gioco. Aperto da una notifica (`platform.payload`) il gioco va alle Avventure.
- **Livelli dei campioni** (1-100, `game/meta.js`): le stelle sbloccano il limite (★1 → 20, ★2 → 40 … ★5 → 100). L'esperienza non viene da battaglie o monete ma da **Tomi 📘** (100 XP: spedizioni 1/2/4, piani della Torre, Prove dei Campioni, Pass, missioni settimanali 5 e mensili 20, evento, doppioni a ★5, collezioni) e dalla **Palestra** (2 posti, 30 XP/ora anche a gioco chiuso); il campione che accompagna una spedizione prende 60 XP/ora. I più rari chiedono più esperienza (×1 … ×3) ma ogni livello vale di più (al 100: comune ×2,98, leggendario ×4,46 sulla forza da caposquadra e sulla potenza; le abilità crescono di un quarto).
- **Prove dei Campioni** (dal Mondo 2, pulsante 🏟️ in Battaglia): combattono solo i campioni (fino a 3); potenza = rarità × stelle × livello × equipaggiamento × collezioni, con il vantaggio degli elementi. Premi alla prima vittoria di ogni prova (Tomi, ogni 5 biglietti ed equipaggiamento, ogni 10 Essenze).
- **Collezioni dei campioni** (scheda 🦸 della Collezione): 7 gruppi (per elemento, per rarità, speciali) con premio a metà e al completo; ogni collezione completa dà +3% di potenza a tutti i campioni. La scheda Campioni del Portale ha Tomi e Palestra in alto, filtri per elemento, ordine per rarità / livello / potenza e il livello su ogni carta.
- **Pass stagionale** (🎟️): 28 giorni dal primo accesso del giocatore, 30 livelli da 230 PE. PE da unioni e vittorie (massimo 60 al giorno ciascuna), boss nuovi (15), missioni (25, settimanali 80, mensili 200), bonus giornaliero (30), piani della Torre (15). Gratis: biglietti, monete, figurine, equipaggiamento, Essenze ogni 10 livelli e al 30 il campione Conte Mezzanotte. Premium (👑, più ricco: biglietti, monete, Essenze, equipaggiamento raro): si compra per la stagione con il prodotto `pass_premium` (4,99 $) oppure ogni premio 👑 già raggiunto si ottiene guardando **5 video** accanto al premio (`pass`, avanzamento salvato in `ps.av`). La scheda dice solo le strade che ci sono davvero: senza video o senza acquisti manca la frase relativa, senza nessuno dei due manca tutta la colonna 👑.
- **Nemici e boss disegnati**: in `W` (`config.js`) ogni nemico è `'@nome'` (immagine `m/nome.webp`, vedi `ico()` in `core/util.js`). Mondo 1: 12 nemici (normali, veloci, corazzati, rigeneranti) e 4 boss; Mondo 2: 4 boss; Torre: boss propri (`tw`).
- **Invasione dei boss** (⚔️, sabato e domenica, solo dopo lo sblocco al livello 30): nemici +25% vita, monete x2, punti per ogni livello vinto (`ceil(livello/5)`, boss ×5). Classifica locale con 9 rivali che salgono durante il fine settimana in proporzione al livello che avevi all'inizio. A fine evento: 1° 30 🎫 + Dullaghan, 2°-3° 20 🎫 + Dullaghan, 4°-6° 10 🎫, gli altri 4 🎫 (se non riscosso, si riscuote da solo all'invasione successiva).
- **Spedizioni con campione**: si può mandare un campione libero (premio ×1,15…×1,8 secondo rarità e stelle, più la sua abilità «spedizione»); mentre è via non guida la squadra.
- **Album di figurine** (dentro 📖 Collezione): 2 album da 9 (Laboratorio +5% guadagni, Spazio +5% attacco), l'ultima carta è rara. 3 doppioni si scambiano con una carta mancante; album completo = 25 🎫 e il bonus.
- **Varianti dorate**: ogni uovo ha il 3% di uscire dorato e ogni unione a mano il 4% (×3 guadagni). Unendo due dorati il risultato resta dorato (`S.gv`, parallelo a `S.g`).
- **Prima Evocazione oscura**: la prima Essenza arriva a 35.000 monete (`PG1`) invece di 200.000; dalle successive la soglia torna `PG`. Nella simulazione la prima arriva a ~16 minuti. Il pulsante mostra l'anteprima: «Ripartirai con guadagni ×A (ora ×B)».
- **Sistemi sbloccati a tappe**: sostituiti dagli «Sblocchi a obiettivi» (vedi sotto).
- Bilanciamento: `npm run sim:meta` simula 28 giorni di un giocatore occasionale e di uno attivo (biglietti, campioni, stelle, Pass, Torre). Con i valori attuali dopo 28 giorni l'attivo ha ~17/18 campioni a ★4 di media (leggendari ancora da far crescere) e chiude il Pass verso il giorno 20; l'occasionale ha ~★3,4 di media e chiude il Pass a fine stagione. La prima versione regalava troppo (quasi tutto a ★5 in due settimane) e aveva il bug delle evocazioni infinite.
- Test: `scripts/meta.mjs` (in `npm test`): garanzie del Portale su 500 evocazioni, stelle, capi, bonus elemento, equipaggiamento, Torre, Pass, Invasione con data simulata, album, varianti dorate, salvataggi rovinati.

## Avvio robusto (correzioni «pagina bianca»)
- **Doppio clic**: aprire l'`index.html` della radice (sorgente) reindirizza a `dist/index.html`. Il blocco `<!--DEV-ONLY-->` viene tolto dal build da `vite.config.js`, quindi non finisce nello zip per Playgama.
- **Schermata di caricamento** (`#boot`) e **schermata d'errore** (`window.__fatal`, in `index.html`): la pagina non resta mai bianca. Il pulsante principale è «Riprova»; «Azzera il salvataggio» chiede un secondo tocco, vale anche per il salvataggio sulla piattaforma e lascia una copia in `ml_save_v1_old`. Con il Bridge copia e azzeramento passano solo da `bridge.storage`, e finché c'è l'errore non si salva (`__dead`): prima la pagina che si chiudeva riscriveva il salvataggio appena azzerato e la copia non c'era.
- **Prima il Bridge, poi il gioco** (ordine obbligatorio per Playgama): lo script del Bridge è il primo della pagina, senza `async`. Finché `initialize()` non ha finito si vede solo lo sfondo scuro; poi `bootShow()` mostra la schermata di caricamento, partono le immagini e l'avanzamento va al Bridge (`setGameLoadingProgress`), fino a 100 prima di `game_ready`. Il gioco non resta mai bloccato: `main.js` aspetta il Bridge al massimo 5s (niente attesa se non si è caricato) e `initialize()` al massimo 6s.
- **Salvataggio**: `sanitize()` in `save.js` corregge tipi sbagliati, `null` e valori fuori limite; `save()` non scrive finché `load()` non ha letto il salvataggio (`R.loaded`), così lo stato vuoto non sovrascrive quello vero durante l'avvio. Con il Bridge serve anche che la piattaforma abbia risposto (`R.rd`): se `storage.get` è lento (oltre 5s) o dà errore il gioco parte lo stesso, ma `lateLoad()` continua a leggere e finché non ci riesce non si scrive nulla; appena arriva il salvataggio vero, se è più avanti della partita in corso, si riparte da quello. Negozio e acquisti da ripristinare aspettano (`settle()` in `main.js`).
- **Tutorial**: il banner `#tut` è nel flusso della pagina e non copre più pulsanti e griglia.

## Avventure (`src/game/timers.js`, `src/ui/timers.js`)
Tutto è calcolato da `Date.now()`, senza server: i timer proseguono a gioco chiuso. Pannello 🧭 (pallino rosso = c'è qualcosa da riscuotere; la barra «prossimo obiettivo» lo segnala).
- **Spedizioni** (1h / 4h / 8h, una alla volta): premio = guadagno/s (senza boost) × durata (in secondi) × forza squadra × moltiplicatore, con tetto al 40% del guadagno pieno del periodo. Le Essenze sono una quota di `pgain()`, non un numero fisso.
- **Nidi d'uovo** (🍒 10m, 🥚 1h, ✨ 4h, 🌟 8h): un uovo per tipo, nidi che si aprono schiudendo uova (1 → 3). Le uova **non si schiudono da sole**: restano pronte finché non le riscuoti. Il premio è fisso sul costo pagato (non cresce se nel frattempo sale il reddito).
- **Pubblicità con premio**: «▶ -1 ora» sulle spedizioni e «▶ -5 min» sui nidi e sui timer della festa (`adThen('speed')`; senza pubblicità il timer non scende).
- **Ordini di unione**: 2 aperti, 5 minuti, «almeno X» o «esattamente X». Si completano con un'unione fatta dopo la loro nascita (tocco, «Unisci tutto», unione automatica) e il livello è sempre creabile con i mostri presenti. Un posto libero (riscosso o scaduto) riceve un nuovo ordine dopo 5 minuti; premio massimo ~1 minuto di guadagno (in caso peggiore gli ordini valgono ~40% del reddito). Il prestigio azzera quelli aperti.
- **Evento settimanale** («Festa del Fuoco / dell'Acqua / della Natura»): schermata con la festa e il conto alla rovescia, il bonus dell'elemento con la sua barra (+20% guadagni se metà del laboratorio è di quell'elemento), «come guadagnare 💠» (👻💎 catturati +2, 1 ogni 10 unioni dell'elemento in festa, missioni riscosse +5 giornaliere / +25 settimanali), 6 **traguardi** per i 💠 guadagnati nella settimana (30/100/200/350/550/800: biglietti, monete, Essenze, x2, uovo) da riscuotere con un tocco, negozio con 6 oggetti, uovo in regalo a chi ha partecipato la settimana prima.
- **Spedizione e uovo della festa** (schede Spedizioni e Nidi delle Avventure): timer a parte che danno 💠 per l'evento. Spedizione 45 min / 3 h / 7 h → 4 / 12 / 24 💠 (le corte rendono un po' di più all'ora), uovo 2 h (costa monete) → 8 💠. Una alla volta ciascuno; un video toglie 5 minuti (non un'ora). Durate sempre tra 30 minuti e 8 ore.
- **Serie lunga**: 7 / 14 / 28 giorni, premi consegnati da soli col bonus giornaliero (28 = Drago del Tempo +2% permanente). Il Drago NON è in `S.disc` (resta fuori da statistiche e trofei).
- `sanitize()` vive in `src/sanitize.js` (puro, testabile in Node). Test: `npm test` (economia, regole, `scripts/timers.mjs`, `check-text`) e `npm run smoke`.

## Controlli automatici
- `npm test`: economia, regole (incl. `fmt`), logica dei timer (`scripts/timers.mjs`), coerenza testi it/en (`check-text.mjs`).
- `npm run smoke`: flussi dell'interfaccia in jsdom (oltre 350 controlli, incl. sblocchi, unione automatica, video, banner, apertura e chiusura di ogni pannello, salvataggio solo con bridge.storage, piattaforma lenta o in errore e Bridge simulato).
- `npm run fuzz [passi] [semi] [primo-seme]`: clic casuali su tutta l'interfaccia, salti di tempo di ore e salvataggi di partenza diversi; controlla errori JS, testi anomali (`NaN`, `undefined`) e valori impossibili nel salvataggio.

## Sblocchi a obiettivi e grafica 3.0 (`src/game/unlocks.js`)
Prima il gioco mostrava quasi tutto dall'inizio e non sembrava di fare progressi. Come nei merge/idle più giocati (AdVenture Capitalist, Egg, Inc., AFK Arena, Merge Dragons, Travel Town…) ora si parte con il **solo laboratorio** e ogni sistema si apre raggiungendo un traguardo:

| Sblocco | Requisito |
|---|---|
| ⚙️ Potenziamenti | mostro di livello 3 |
| ⚡ Boost con video | mostro di livello 4 (solo dove la piattaforma ha i video) |
| 🎁 Bonus giornaliero e 📋 missioni | mostro di livello 5 |
| 📖 Collezione | mostro di livello 7 |
| 🧭 Spedizioni, nidi, ordini, evento | mostro di livello 7 |
| 🔮 Evocazione oscura | 25.000 monete nella partita |
| ⚔️ Battaglia | prima Evocazione oscura (prima la battaglia è ferma, anche offline) |
| 🌀 Portale dei Campioni | prima Evocazione oscura |
| 🏆 Trofei | livello di battaglia 8 |
| 🔁 Scelta del livello / farm | livello 12 |
| 🎟️ Pass | livello 20 |
| 🗼 Torre | livello 25 |
| 🔥 Invasione dei boss | livello 30 |

Senza battaglia la prima Evocazione oscura arriva comunque presto: nella simulazione (giocatore ottimale) a ~6 minuti invece di ~4.

Anche i potenziamenti arrivano man mano: Sonno profondo (mostro 5), Laboratorio ampliato (7), Incubatrice (livello 10); Velocità e Livello di unione dopo aver sbloccato l'Unione automatica; il pannello mostra il prossimo con il suo requisito.
- Ogni sblocco apre la finestra **«Nuova funzione sbloccata!»** con icona, descrizione e «Andiamo!» che porta subito lì (una alla volta). Questa finestra e «Offerta speciale!» si aprono da sole mentre si gioca, quindi per 0,6 secondi ignorano i tocchi, che erano per il gioco sotto (`ulShow()` in `ui/hud.js`).
- La **barra obiettivo**, quando non c'è nulla da riscuotere, mostra il prossimo sblocco con la barra di avanzamento (🔒 Battaglia · Fai la tua prima Evocazione oscura, con l'avanzamento verso la prima Evocazione).
- Le schede chiuse (Battaglia, Potenziamenti) restano visibili con il lucchetto: toccandole si legge cosa serve.
- Lo sbloccato resta in `S.ul` (anche dopo l'Evocazione oscura). I salvataggi precedenti (senza il segno `v2`) con un'Evocazione oscura o oltre il livello 15 trovano tutto aperto; gli altri ottengono subito ciò che hanno già raggiunto.
- Per cambiare ordine o requisiti basta modificare `UL` e `UPL` in `unlocks.js` (+ i testi `ul_*`, `uld_*`).

**Grafica 3.0** (in fondo a `style.css`): HUD con monete a sinistra e Essenze/impostazioni a destra; icone in alto con etichetta corta, che compaiono solo quando sbloccate; barra di navigazione con icona sopra ed etichetta sotto; vasche con meno bagliori; potenziamenti come schede «icona · nome e descrizione · prezzo»; nei pannelli il titolo e «Chiudi» restano sempre visibili; in battaglia si vedono solo le abilità sbloccate (niente più riga di lucchetti).

### Cellulare, tablet e PC (in fondo a `style.css`)
- **Cellulare in verticale**: colonna unica (la base).
- **Tablet in verticale** (≥600px di larghezza): colonna fino a 720px, testi, icone e pulsanti più grandi.
- **Orizzontale** (PC, tablet e cellulari girati, almeno 480px e più largo che alto): barra laterale a sinistra con monete, icone, obiettivo e navigazione; a destra il laboratorio o la battaglia. I pannelli diventano finestre centrate con lo sfondo scurito (un clic fuori le chiude).
- **Cellulare girato** (altezza ≤520px): tre colonne, barra laterale compatta (solo icone), vasche o arena a tutta altezza, azioni a destra.
- **Vasche**: `fitGrid()` in `ui/lab.js` prova da 3 a 10 colonne e sceglie quelle con le vasche più grandi per lo spazio che c'è (variabili `--gc`, `--gr`, `--cw`, `--ch`, `--cs` su `#grid`), quindi anche con «Laboratorio ampliato» i mostri non vengono tagliati.
- **Schermi bassi**: prima di rimpicciolire l'arena si tolgono i testi secondari (suggerimento, statistiche, etichette).

## Unione automatica con le Essenze (`AM_COST`, `amInt`, `amMax` in `economy.js`)
- Nei Potenziamenti la scheda **🔄 Unione automatica** costa **🔮 5** e si sblocca **per sempre** (`S.am`, resta anche dopo l'Evocazione oscura). Quando hai 5 Essenze la barra obiettivo lo suggerisce.
- Da quel momento, ogni **15 secondi** si uniscono **due** mostri uguali qualsiasi: la coppia di livello più basso presente nel laboratorio (bastano 2 uova; con 10 uova di livello 1 → dopo 15s 8 uova + 1 mostro di livello 2).
- Dopo lo sblocco compaiono 2 potenziamenti a monete (si azzerano con l'Evocazione oscura come gli altri):
  - **⏱️ Velocità di unione**: −0,5s per livello, da 15s a **5s** (20 livelli, costo `250·1,5^liv`: 250, 375, 562… ~830K all'ultimo).
  - **🆙 Livello di unione**: all'inizio si uniscono solo le uova (livello 1, o il livello delle uova con «Uova antiche»); ogni livello alza di 1 il massimo (livello 5 del potenziamento → si uniscono fino ai mostri di livello 6), fino a 25. Costo `400·2,8^liv` (400, 1,1K, 3,1K… ~120K al 5°, ~29M al 10°): cresce come il valore dei mostri.
- «Unisci tutto» (stesso sblocco) unisce subito tutte le coppie fino allo stesso livello massimo, con una ricarica che scende con la Velocità.

## Playgama Bridge (`src/platform.js`, `src/ui/shop.js`, `public/playgama-bridge-config.json`)
Controllato sulla documentazione ufficiale (wiki.playgama.com: requisiti, checklist del gioco, API v2, guida alla monetizzazione) e sul codice sorgente dell'SDK (github.com/Playgama/bridge). Ogni chiamata è protetta: senza Bridge (in locale) non succede nulla.
- **Avvio**: `initialize()` (max 6s), lingua della piattaforma, avanzamento del caricamento, `game_ready` quando il gioco è pronto (vedi «Avvio robusto»).
- **Messaggi**: `gameplay_started` / `gameplay_stopped` (pagina nascosta, pausa della piattaforma, pubblicità aperta); `level_started` / `level_completed` / `level_failed` sul livello di battaglia record (`world` = mondo); `player_got_achievement` per ogni trofeo.
- **Pubblicità**: rewarded con placement (`boost`, `bonus`, `merge5`, `daily`, `offline`, `chest`, `speed`, `pull`, `pass`); interstitial ogni **50 unioni** (a mano, «Unisci tutto» o automatiche, `merge`, contatore `S.mga`): il gioco non ha pause naturali, quindi (come consiglia la guida di Playgama) aspetta 1,5s senza tocchi e poi mostra «📺 Pubblicità tra 3…2…1». Se intanto si tocca, si tiene premuto, si cambia scheda o il telefono si blocca, il conto si annulla e ricomincia alla pausa successiva; dove l'interstitial non può arrivare (`interOk()`) non parte nemmeno il conto. Poi all'Evocazione oscura e al cambio mondo. Almeno **120s** tra due interstitial (`minimumDelayBetweenInterstitial`, la guida consiglia 120–240s). Durante ogni pubblicità a schermo intero il gioco è **in pausa** e muto. I pulsanti dei video hanno l'icona 📺; nella fila del laboratorio due righe, che cosa danno («Guadagni ×2», «Monete subito», «Unione automatica») e, accanto all'etichetta «AD», per quanto. Dove la piattaforma non ha i video (`isRewardedSupported` falso, `adOk()`) quei pulsanti e i testi che ne parlano non ci sono.
- **Video in laboratorio** (fila sotto «Evoca uovo»): ▶ **x2 per 5 minuti** (si accumula fino a 15), ▶ **+5 minuti di guadagni**, ▶ **Unione 5 minuti** (`S.amAd`): una coppia di mostri qualsiasi ogni 10 secondi per 5 minuti; quest'ultimo pulsante sparisce quando si sblocca l'Unione automatica.
- **Banner** (advanced banners, `advancedBanners` nel file di configurazione), mai sopra la griglia: in orizzontale (PC/tablet, alto almeno 640px) nell'angolo in basso a sinistra, sotto la barra laterale vuota (24%×20%); in verticale solo quando è aperto un pannello, in fondo (100%×10%). Quello spazio è riservato da subito in ogni pannello (`#app.bnm`, `bannerGap()`), prima che il banner arrivi e anche se non arriva: «Chiudi» non si sposta sotto il dito e non viene mai coperto. Niente banner durante il tutorial e con «Niente pubblicità»; durante video e interstitial li nasconde l'SDK.
- **Salvataggio** (anche nell'app di Playgama): come richiede la wiki («never use `localStorage` directly») si salva e si carica **solo con `bridge.storage`**, una chiave sola (`ml_save_v1`) in una chiamata. L'SDK sceglie da solo il cloud o la memoria locale (con la stessa chiave, quindi i vecchi salvataggi vengono letti) e, quando il cloud riesce, cancella la copia locale: per questo il gioco non deve più scriverla lui. `localStorage` diretto solo se il Bridge non c'è proprio (offline). Sulla piattaforma si salva al massimo ogni 10s e subito quando la pagina viene nascosta, chiusa (`pagehide`, `freeze`, `beforeunload`) o messa in pausa.
  Il Bridge si carica dal CDN con uno script normale (come nella documentazione). Se `initialize()` è lento, `lateBridge()` lo collega comunque, manda `game_ready` e, se il salvataggio della piattaforma ha più tempo di gioco, riparte da quello.
- **Muto rapido** 🔊/🔇 in alto accanto alle impostazioni (la wiki chiede un pulsante per togliere l'audio). Il titolo della pagina è nella lingua del gioco (Monster Laboratory / Laboratorio di Mostri…), uguale al nome nella scheda.
- **Regole della piattaforma**: la pagina non scorre e non si zooma (`position:fixed`, `overscroll-behavior:none`, `touch-action:manipulation`, niente Ctrl+rotella né pizzico), nessuna barra di scorrimento visibile (i pannelli scorrono comunque col dito/rotella), niente menu del tasto destro, spazio e frecce non fanno scorrere la pagina, audio spento in background e durante le pubblicità, nessun link esterno.
- **Account**: in ⚙️ «Accedi per salvare nel cloud» se la piattaforma lo supporta (`player.authorize()`), poi il nome del giocatore.
- **Condivisione**: in ⚙️ solo i pulsanti supportati (condividi, schermata home, preferiti, valuta, invita, community).
- **Negozio 🛒** (icona dopo lo sblocco dei Potenziamenti; in cima «1 biglietto gratis» con video, 3 al giorno, placement `shop`; sotto solo i prodotti già comprati o con un prezzo vero: senza pagamenti, o se un prodotto non è stato creato nel pannello, non si vede. Dove non c'è niente in vendita non è un negozio, come vuole Playgama: l'icona e il pannello si chiamano «🎫 Gratis» (`shopName()`); senza nemmeno i video l'icona non c'è, `shopOn()`): Pacchetto iniziale (🎫 30 + 🔮 30 + 4 ore di guadagni, una volta), 10 / 60 / 150 biglietti, 10 / 60 / 150 Essenze, 12 e 24 ore di guadagni (consumabili), Guadagni ×2 (permanente, ripristinato a ogni avvio con `getPurchases`). **Ordine di un acquisto** (`buy()` e `settleBuy()` in `platform.js`): consegna → salvataggio arrivato alla piattaforma (`saveSure()`: `set()` dell'SDK mette solo in coda, `flush()` spedisce) → `consumePurchase`. Se la pagina si chiude nel mezzo l'acquisto resta in sospeso e all'avvio dopo si riprende da lì. Un acquisto appena pagato si consegna sempre; quelli in sospeso solo se i loro codici (`purchaseToken`, `externalId`, `orderId`) non sono già in `S.iap.got`, così nulla viene dato due volte. Gli acquisti restano anche dopo «Azzera il salvataggio».
  ⚠️ Nel file di configurazione ci sono solo gli id (come vuole la wiki). Nel pannello sviluppatore di Playgama, alla pubblicazione, va spuntato «il gioco ha acquisti» (se è spento, Playgama pubblica il gioco senza prodotti) e vanno creati i prodotti con **gli stessi id** (`starter_pack`, `tickets_10`, `tickets_60`, `tickets_150`, `ess_10`, `ess_60`, `ess_150`, `coins_12h`, `coins_24h`, `income_x2`, `pass_premium`), prezzo in USD e tipo (permanenti `starter_pack` e `income_x2`, gli altri consumabili: `pass_premium` 4,99 $ vale per la stagione del Pass in corso e si ricompra a ogni stagione). Il negozio mostra solo i prodotti che hanno un prezzo.
- **Classifica** `best_stage` e **obiettivi** (33 trofei, id `mg0`…`ch2`) nel file di configurazione: usati sulle piattaforme che li hanno (su Playgama le classifiche non ci sono, la chiamata viene saltata).
- **Analytics**: gli eventi del gioco (`track`) vanno anche a `bridge.analytics.send`.
- **Bordi dello schermo** (notch): gestiti in CSS con `env(safe-area-inset-*)`.

## Scheda per Playgama (`store/`)
- `cover-1x1.png` (800×800), `cover-9x16.png` (1080×1920), `cover-16x9.png` (1920×1080): copertine nelle misure per Playgama con l'illustrazione del laboratorio generata con l'AI di Figma (Gemini) e ingrandita ×4 con Real-ESRGAN (sfondi ad alta risoluzione in `ai/sfondo-*.jpg`, fino a 5504 px) e sopra logo, fascia «MERGE · EVOLVE · BATTLE», riquadro dell'unione con le caselle vere del gioco (due fantasmi che diventano un teschio, livelli 10 e 11, mostrato nei tre stili) e pulsante «PLAY NOW». In `natale/` le stesse in edizione natalizia, da usare mentre dura l'evento (1 dicembre – 6 gennaio).
- `hd/cover-*.png`: le stesse copertine ad altissima risoluzione (16:9 3840×2160, 1:1 4096×4096, 9:16 2160×3840) per store, social e pubblicità.
- `node scripts/copertine.mjs [cartella] [parametri]` fotografa le sei copertine (normali e di Natale) al doppio e le rimpicciolisce; richiede Playwright con Chromium. La pagina che le compone è `cover.html` (`?f=h|q|v` = 16:9, 1:1, 9:16; `&xmas=1` e `&bg=` per Natale; `&m=` = livello dei due mostri che si uniscono; `&st=0` = il mostro nuovo intero, invece che diviso nei tre stili del gioco). Le caselle sono `casella.html`, che usa `src/style.css` e i fogli di `public/mon`: se cambia la grafica del gioco basta rifare le foto. Font in `fonts/` (Lilita One, Fredoka — Google Fonts, licenza OFL).
- `alt/`: le copertine alternative disegnate interamente col codice (`alt/cover.html`, stessi parametri), con i mostri e i campioni del gioco.

## Schermata di caricamento
- **Caricamento** (`#boot` in `index.html`, `src/preload.js`): sopra l'illustrazione del laboratorio (`public/boot-v.webp` sul telefono, `boot-h.webp` sugli schermi larghi, ~175 KB l'una) il nome del gioco nella lingua della piattaforma e una barra «Caricamento dei mostri… 45%». Appena il Bridge è pronto, mentre il salvataggio si carica, si scaricano e decodificano tutte le 99 immagini dei mostri (`public/m`, ~2,4 MB, elenco preso da `CH` e `W`); solo alla fine la schermata sfuma e parte `game_ready` (la wiki vuole `game_ready` quando il gioco è davvero giocabile). Tetto di 25s con una rete lentissima. Con l'SDK la sua schermata (logo di Playgama, riempito dal nostro avanzamento) sta sopra a questa e sparisce dopo `game_ready`: la nostra si vede solo quando l'SDK non c'è o arriva tardi.

## Novità: trascinamento, mostri disegnati, Mondo 3, russo, suoni, premi
- **Trascinare per unire** (`ui/lab.js`): si prende un mostro e lo si lascia su uno uguale (unione), su una cella vuota (spostamento) o su uno diverso (scambio). La cella sotto il dito si illumina (verde = unione). Il tocco su due celle funziona ancora.
- **Mostri del laboratorio disegnati**: rifatti nella 1.6.0, vedi «Tre stili» in fondo.
- **Mondo 3 · Fucina del Vulcano** (`MAXT=39`, `NR=12`): 13 mostri nuovi con storie in 6 lingue, nemici e boss disegnati, sfondo e arena a tema, finestra «Nuovo mondo», 4 righe di collezione con premi, trofeo per i mostri 33 e 39. I salvataggi esistenti si allungano da soli.
- **Russo** (`data/i18n/ru.js`): tutti i testi, i messaggi e le 39 storie (serve per Yandex/Playhop). Le lingue sono 6.
- **Evoluzione animata**: nella scheda del mostro nuovo quello di prima si illumina, lampo, e appare il nuovo con i raggi dietro.
- **Suoni**: effetti CC0 di Kenney (`public/sfx`, licenza inclusa, 116 KB in MP3); se un file non si carica si usa il suono generato. **Musica**: vedi in fondo. L'unione suona più acuta per i mostri più alti. **Vibrazione** leggera sul telefono (unione, mostro nuovo, colpo del boss), legata all'interruttore degli effetti.
- **Premio a ogni sblocco**: 10 minuti di guadagni e 🎫 1, mostrati nella finestra «Nuova funzione».
- **Offerta a tempo**: dopo la prima Evocazione oscura compare una volta «Offerta speciale!» e da quel momento (`S.iap.of`) il Pacchetto iniziale si compra per 72 ore, col conto alla rovescia nel negozio. Solo dove il prodotto è davvero in vendita: finché non lo è l'offerta aspetta. Se è aperta un'altra finestra viene dopo.
- `#app{overflow:clip}`: il browser non può più «spostare» il gioco portando in vista un elemento.

## Grafica 4.0, comodità e correzioni (dicembre 2026)
**Grafica**
- **Scenario illustrato** dietro a tutto il gioco e nell'arena (finestra con la luna, scaffali, vasche), con un colore per ogni mondo; pannelli di vetro scuro, pulsanti più tridimensionali e lo stesso carattere delle copertine (Fredoka; Nunito per il russo).
- **Battaglia rifatta**: nemico grande su una pedana runica del colore del suo elemento, vita con il numero sulla barra, passi verso il prossimo boss (● ● ● ● 👑), squadra a gettoni con la freccia ▲ di chi è in vantaggio, scritte di vittoria e sconfitta e annuncio del boss dentro l'arena (`say()`), raggi rossi dietro ai boss, abilità del colore del loro elemento con i secondi che mancano.
- **Portale** con un vortice e tre leggendari del giorno, in sagoma finché non li si ha; **Torre, Invasione e Pass** si aprono con il campione esclusivo che si vince lì (`hero()` in `ui/meta.js`).
- **Più leggera**: aloni e bagliori cambiano solo l'opacità invece di ridisegnare le ombre, le rotazioni lente vanno a scatti di 1/20 di secondo. Sul telefono il lavoro del processore è minore di prima nonostante gli effetti in più.

**Comodità**
- Tenere premuto «Evoca uovo» o un potenziamento a monete ripete l'azione (`hold()` in `ui/common.js`).
- Scegliendo un mostro si illuminano quelli uguali; dopo 9 secondi senza fare nulla due mostri uguali saltellano.
- Sul PC: un clic sullo sfondo scuro chiude la finestra (prima premeva i pulsanti che stavano dietro), barra spaziatrice e Invio premono il pulsante scelto. Il tasto Esc non è usato: Playgama lo riserva all'uscita dallo schermo intero (1.5.2).
- L'Evocazione oscura chiede un secondo tocco; le finestre dell'avvio si aprono una per volta; i messaggi stanno in alto e non coprono più «Evoca uovo».

**Correzioni** (quelle di logica hanno ognuna una prova in `scripts/`; l'impaginazione è stata controllata in Chromium, perché jsdom non la calcola)
- Con la memoria della piattaforma lenta o in errore si ripartiva da zero e si cancellavano i progressi veri (vedi «Avvio robusto»).
- Azzerare dalla Battaglia lasciava il gioco senza menu e cancellava il Premium del Pass.
- Dopo l'Evocazione oscura la squadra perdeva per minuti contro il livello record.
- L'unione automatica usava il mostro che si stava trascinando; la squadra scelta a mano perdeva i posti dei mostri uniti.
- Fusione perfetta contata male per ordini ed evento; insegna dell'evento comprabile più volte; Invasione attiva prima dello sblocco.
- Il nido mostrava un premio e ne dava un altro; Essenze e tempi senza formato; testi come «Apri 1 forzieri».
- Moneta gigante nella finestra «Nuova funzione sbloccata» e nel Negozio, invisibile nella barra obiettivo; la descrizione dello sblocco diceva 3 missioni invece di 5.
- La scheda «Nuovo mostro», i globi della squadra e i lampi dell'unione automatica passavano sopra i pannelli aperti; i colpi della battaglia si sentivano anche dal Portale.
- Telefoni bassi o girati: nemico tagliato, arena schiacciata, mostri tagliati nelle vasche, ⚙️ fuori dallo schermo.

**Dopo il controllo QA di Playgama** (1.5.1; ogni punto ha la sua prova in `scripts/smoke.mjs`)
- Sul telefono in verticale il banner copriva per un attimo «Chiudi»: lo spazio ora è riservato da subito.
- Pulsanti e testi dei video nascosti dove i video non ci sono (laboratorio, missioni, Avventure, Portale, Pass, Negozio, bentornato).
- I tre pulsanti dei video dicono che cosa danno e per quanto; «offline» e «min» tradotti in tutte le lingue.
- La pubblicità a schermo intero non parte più se si riprende a giocare durante il conto alla rovescia.
- «Nuova funzione!» e «Offerta speciale!» non si chiudono più con un tocco dato un istante prima.
- Negozio senza prodotti con il prezzo «—».

**Dopo il secondo controllo QA** (1.5.2; ogni punto ha la sua prova in `scripts/smoke.mjs`)
- «Colpo in arrivo! Tocca per schivare» resta al centro dell'arena finché il colpo arriva o lo si schiva (`.say.a`): prima svaniva in un decimo di secondo. Per la stessa causa sparivano subito anche danni, abilità e «Schivato!»: ora restano pieni per mezzo secondo e poi sfumano, e le abilità lanciate insieme hanno una riga ciascuna.
- I messaggi sugli ordini, la campanella e l'annuncio della festa arrivano solo dopo lo sblocco delle Avventure: prima un giocatore nuovo leggeva «Ordine completato: riscuoti!» alla terza unione, senza un posto dove farlo.
- «1 giorno», non «1 giorni», nella serie giornaliera e alla fine della stagione (`trn()` in `data/text.js`: chiave `k1` per il singolare).

**Acquisti con soldi veri** (1.5.3; provati con i pagamenti simulati del QA Tool e in `scripts/smoke.mjs`)
- Un secondo acquisto con lo stesso `orderId` veniva pagato e consumato ma non consegnato: succede nel simulatore di Playgama, che ripete sempre lo stesso.
- L'acquisto si consumava prima che il salvataggio fosse arrivato: chiudendo la pagina in quel momento si poteva perdere un oggetto già pagato.
- Più acquisti in sospeso si consumano uno alla volta (l'SDK unisce le richieste contemporanee).
- L'offerta del Pacchetto iniziale consumava le sue 72 ore anche con gli acquisti spenti, senza che nessuno la vedesse: ora comincia quando compare, e chi ha giocato alle versioni senza acquisti la riceve.
- Senza pagamenti l'icona non si chiama più «Negozio» ma «🎫 Gratis».

**Dopo il terzo controllo QA** (1.5.4; ogni punto ha la sua prova in `scripts/smoke.mjs`)
- Un video e un pagamento non si aprono mai insieme: toccando un prodotto mentre un video stava comparendo si apriva anche la finestra di pagamento. Ora `buy()` non parte con un video richiesto (`R.pend`) o una pubblicità a schermo (`AU.ad`), e nei 10 secondi in cui si apre un pagamento (`R.buy`) non partono video. Intanto i pulsanti del negozio e «Sblocca tutto» del Pass sono spenti; il negozio aperto si aggiorna da solo (`shopUi()`).
- In pausa della piattaforma e durante le pubblicità a schermo intero si ferma tutto, anche ciò che è solo decorativo (mostri che «respirano», bagliori, sfondo): prima erano fermi solo monete, battaglia e suoni. Classe `.pz` su `<html>`, messa da `syncPlay()`.

**Musica vera** (requisito Playgama 3.3.2: niente musica generata dal codice)
- Il brano è «This is a cute song to do other thing…» di Loyalty Freak Music, **CC0** (uso commerciale libero, nessuna citazione obbligatoria): `public/music/lab.mp3`, licenza e fonte nel file accanto. Prima il codice ripeteva 16 note ogni 5 secondi.
- 3 minuti (96 battute a 125 bpm) in mono a 80 kbps, 1,8 MB; occupa circa 35 MB di memoria una volta aperto. Si scarica una volta sola, un secondo dopo il primo tocco e solo se la musica è accesa: non pesa sull'avvio.
- Gira senza stacchi: nel file ci sono anche la fine prima dell'inizio e l'inizio dopo la fine, e il giro (`MUS` in `audio.js`) cade in mezzo, così i millisecondi aggiunti dai decodificatori mp3 non si sentono. **Per cambiare brano** va rifatto il file allo stesso modo e aggiornato `MUS`.
- Volume circa 9 dB sotto gli effetti. Se il file non si carica resta il silenzio e si riprova dopo un minuto: nessuna nota finta.

## Tre stili: Cartone, Oro, Neon (1.6.0)
Il giocatore sceglie l'aspetto del gioco in ⚙️ Impostazioni (un pallino lo segnala finché non le apre una volta). Cambia tutto subito, senza ricaricare: icone, mostri, caselle, effetto delle unioni, scenario, battaglia e colori dell'interfaccia. La scelta (`S.look`: 0, 1, 2, nomi in `LOOKS` di `config.js`) si salva e resta dopo l'Evocazione oscura e dopo l'azzeramento. I ritratti di campioni, nemici e boss sono gli stessi in ogni stile (vedi «Ritratti con un corpo pieno» qui sotto).
- **Come funziona**: `ui/look.js` mette `<html data-look="…">` e scarica le immagini dello stile (foglio dei mostri e scenario): finché non sono arrivate restano quelle di prima. I colori comuni sono variabili (`:root` in «Grafica 4.0» di `style.css`, con i valori di Cartone); in fondo al foglio di stile Oro e Neon le cambiano e ridisegnano caselle e unioni. Le caselle usano solo due colori di stato, `--bd` (bordo) e `--gl` (alone): rarità, dorato, scelto e unibile cambiano quelli.
- **Icone** (`data/icons.js`, `ui/icons.js`): 117, scritte a mano nel codice, al posto di **tutte** le emoji (requisito Playgama 4.3.2; prima cambiavano da un telefono all'altro). Una forma sola per icona, su una tavola 64×64, e tre modi di dipingerla; nell'Oro le risorse, gli elementi, i cuori e le rarità tengono il loro colore, a smalto, perché lì il colore ha un significato. Nei testi e nelle traduzioni si continua a scrivere l'emoji: un osservatore la sostituisce con `<x-ico class="ic i-nome">` appena entra nella pagina (il carattere resta dentro, nascosto). Ogni icona si disegna solo quando compare la prima volta. Per aggiungerne una: disegno in `I`, emoji in `EMO`; `npm test` avvisa se ne manca qualcuna.
- **Mostri** (`public/mon`, `ui/monsters.js`): i 39 mostri e l'uovo ridisegnati a mano nel codice (`scripts/mostri/disegni.mjs`, nessuna immagine generata), ognuno secondo la sua storia, con volume, riflessi e ombre. Luce e ombre sono filtri SVG che girano quando si preparano le immagini (`node scripts/mostri/foglio.mjs`, richiede Playwright), non sul telefono. Si scarica solo il foglio dello stile in uso (520-630 KB); cambiando stile restano i mostri di prima finché il nuovo non è arrivato, e se la rete manca si riprova da soli.
- **Scenari** (`public/scene*-oro.webp`, `scene*-neon.webp`, 110-120 KB l'uno): lo stesso laboratorio dietro al gioco e nell'arena, rielaborato da `scripts/scenari.mjs` partendo dai tre del Cartone. Oro: muri, tubi e telai del finestrone diventano metallo, i liquidi restano color gemma e il cielo è viola, zaffiro o rubino secondo il mondo. Neon: stanza buia con i contorni accesi. Si scarica solo quello dello stile e del mondo in uso (`data-sc` in `index.html`).
- **Battaglia**: cornice, pedana, barre della vita, gettoni della squadra, abilità, numeri dei danni e annunci seguono lo stile. I colori che contano restano: quello dell'elemento del nemico (`--ec`) e il rosso dei boss. Nel Neon c'è un'ombra morbida dietro al nemico, perché risalti sulle linee accese.
- **Unioni** (`mergeFly` e `mergeFx` in `ui/juice.js`): i due mostri si tuffano uno nell'altro, lampo e scoppio, e quello nuovo salta fuori più grande della casella. Quattro gradini di forza: 0 per l'unione automatica e «Unisci tutto», 1-3 per quelle a mano secondo la rarità del mostro nuovo (`forza()` in `ui/lab.js`: la sua posizione nel mondo, un gradino in più se è dorato). Dal 2 i due mostri girano in un vortice, sale una colonna di luce e le caselle vicine vengono spinte via; al 3 raggi larghi quanto un telefono e lo schermo trema. Ogni stile ha il suo: scoppio da fumetto, stelle e nuvolette (Cartone), raggi e fontana di monete (Oro), cornici di luce e fulmini (Neon). È solo grafica (il gioco va avanti subito): si interrompe se la casella cambia, si riduce se si unisce a raffica, si ferma nelle pause e non c'è con «riduci animazioni». Su un telefono lento simulato (processore 6 volte più lento) le unioni a raffica restano fluide come nella 1.5.5 (46-49 fotogrammi al secondo) e a riposo ne restano 60.
- **Prove**: `scripts/icons.mjs` (in `npm test`) controlla che ogni emoji abbia il suo disegno nei tre stili; `smoke.mjs` apre 16 schermate con tutte le schede in 6 lingue e verifica che non resti nessuna emoji.

### Ritratti con un corpo pieno
59 dei 99 ritratti in `public/m` erano semitrasparenti: il vecchio ritaglio da uno sfondo nero aveva trasformato in vuoto tutto ciò che era scuro (corpi, pupille, bocche), e davanti al finestrone dell'arena alcuni nemici quasi non si vedevano. `scripts/corpi.py` (Python con numpy e Pillow) mette dietro allo stesso disegno una sagoma piena, tolti i pixel accesi che il ritaglio aveva lasciato sui bordi; fiamme, fumo e vuoti veri (tra le zampe, tra le ragnatele) restano. I casi particolari sono in `ECCEZIONI`. I ritratti già pieni non si toccano, quindi lo si può rilanciare quando se ne aggiungono di nuovi; `python3 scripts/corpi.py --controlla` (dentro `npm test`, saltato se manca Python) elenca quelli ancora semitrasparenti. La cartella è passata da 3,3 a 2,4 MB.
