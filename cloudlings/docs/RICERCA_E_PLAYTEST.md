# Cloudlings v2: ricerca, scelte e playtest

## 1. Cosa dice la ricerca

| Fonte | Cosa fa | Cosa abbiamo preso |
|---|---|---|
| Grow a Garden (Roblox) | Meteo uguale per tutti i server, che cambia spesso; i meteo rari danno le mutazioni migliori | **Meteo del cielo condiviso**, cambia ogni 2 ore (fascia UTC); 3 meteo speciali (Ora d'oro, Aurora, Arcobaleno) con mutazioni x2–x4; previsioni dei prossimi 4 meteo con l'ora locale |
| Neko Atsume | Gli ospiti arrivano a gioco chiuso; i giocatori controllano "più volte al giorno per mesi"; nessuna punizione | **Visitatori**: un Cloudling selvatico ogni 40–65 min (max 3 sull'isola, restano 6 ore), attirati dalle piante che coltivi e dal meteo. Chi se ne va senza saluto lascia comunque un regalo |
| Appuntamenti / timer (GameAnalytics, GameRefinery, mobilefreetoplay) | Timer brevi fanno tornare più volte al giorno; ricompense multiple al giorno | **Mongolfiera regalo ogni 4 ore**, piante da 30 s a 2 h, Nido da 10 min a 6 h |
| Guida Playgama "Loading and first session" | Vittorie facili all'inizio, motivo per tornare, analytics sugli abbandoni | Primi voli più facili, "Previsioni di domani" a fine sessione, eventi `analytics.send` |
| Guida Playgama "Ads best practices" | Rewarded al momento positivo, raddoppio del regalo di login, 3–5 rewarded a sessione | 6 posizioni rewarded: raddoppio gocce, continua (1 per volo), Nido, raddoppio mongolfiera, raddoppio regalo del giorno, regalo del visitatore x3 |
| Game feel / juice (Alto's Odyssey, Tiny Wings) | Feedback abbondante, flusso | Combo con moltiplicatore, "per un pelo!", gocce d'oro, scintille, scia, linee di velocità, FOV allo scatto, stelle animate |

Fonti: [Grow a Garden weather (deltiasgaming)](https://deltiasgaming.com/?p=203882), [Grow a Garden mutations](https://deltiasgaming.com/grow-a-garden-roblox-complete-mutations-guide), [Neko Atsume, paper Univ. Leeds](https://eprints.whiterose.ac.uk/id/document/1238777), [The Feline Grace of Neko Atsume](https://ludusnovus.net/2015/07/30/the-feline-grace-of-neko-atsume), [GameAnalytics: appointment mechanics](https://www.gameanalytics.com/blog/appointment-mechanics-how-to-keep-your-players-in-game), [GameAnalytics: idle retention](https://www.gameanalytics.com/blog/how-to-keep-players-engaged-and-coming-back-to-your-idle-game), [mobilefreetoplay: session design](https://mobilefreetoplay.com/?p=258), [Game feel survey (arXiv)](https://arxiv.org/pdf/2011.09201), guide Playgama "Loading and first session" e "Monetization best practices".

## 2. Ritmi di ritorno nel gioco

**Più volte al giorno**: meteo ogni 2 h (e previsioni), visitatori ogni ~1 h, mongolfiera ogni 4 h, piante pronte, Nido che si schiude, toast "nuovo meteo" e "visitatore arrivato" mentre giochi.

**Ogni giorno**: regalo a 7 giorni (raddoppiabile con video; un giorno saltato non azzera la serie), 3 missioni + forziere quando le completi tutte, sfida del giorno con lo stesso cielo per tutti e 3 medaglie, mercato con 3 offerte nuove, Cloudlings in stagione, "Previsioni di domani".

**Lungo periodo**: 17 trofei (anche nel Bridge), album con 4 mutazioni per specie, 8 decorazioni, aiuole e potenziamenti sbloccati dal livello, record per bioma.

## 3. Playtest fatti

### Volo, senza browser (`tools/sim/flight-sim.ts`)
Il codice vero del volo con un bot a 3 livelli (principiante, medio, esperto), 30–40 voli per combinazione.

| Problema trovato | Prima | Dopo |
|---|---|---|
| Troppi Cloudlings per volo | 105–200 | 13–26 |
| Nessuna differenza di abilità | atterra il 90–100% di tutti | principiante 57–83%, medio 97–100%, esperto 100% |
| Fiato senza tensione (gli anelli ridavano più di quanto si consuma) | | anelli ogni 9 file, consumo 2,6/s |
| Combo che moltiplicava la valuta (700–1400 gocce a volo) | | la combo moltiplica solo il punteggio; 260–530 gocce a volo |
| Stelle | | medio: soprattutto 2 stelle, 3 stelle con combo lunghe |

### Più giorni, senza browser (`tools/sim/days-sim.ts`)
Giocatori simulati che rientrano 1, 3 o 6 volte al giorno, con le regole vere (meteo, visitatori, mongolfiera, missioni, mercato).

| | Prima | Dopo |
|---|---|---|
| Livello al giorno 1 (3 sessioni) | 6, tutto comprato | 3 |
| Gocce al giorno 14 | 1.175.000 | circa 125.000, con spese continue (mercato, Nido) |
| Inventario al giorno 14 | 2.484 Cloudlings | circa 190 (i doppioni si liberano per gocce) |
| Potenziamenti al massimo | giorno 1 | legati al livello, circa giorno 9 |

Più rientri danno più progressi: con 6 sessioni al giorno si arriva al livello 9 in una settimana, con 1 sessione al livello 5. In ogni rientro simulato c'era qualcosa da raccogliere (regali lasciati, visitatori, mongolfiera, piante, uova).

### Nel browser (Chromium, Playwright)
- **Desktop, nuovo giocatore**: volo tutorial, piazzare, raccogliere, secondo volo col Sunny, fusione, previsioni di domani, visitatore, mongolfiera, meteo, negozio, album, sfida del giorno. Nessun errore in console, tutti i 21 file audio caricati.
- **Telefono (tocco), in italiano**: stesso percorso, poi ritorno dopo 6 ore su un giorno nuovo, con riepilogo, regalo del giorno e uovo.
- **Finestra quadrata 1:1 e telefono in orizzontale**: isola, volo, pausa, risultati.

Bug trovati e corretti:
- secondo volo troppo difficile per un principiante (si restava senza fiato prima del Sunny promesso);
- punteggio e stelle mostrati già al volo tutorial;
- l'isola ruotava sotto il dito mentre trascinavi un Cloudling;
- in orizzontale il suggerimento diventava un cerchio scuro che copriva lo schermo;
- particelle quadrate;
- segnaposto ripetuto nelle frasi del meteo;
- plurali sbagliati ("1 piante").

## 4. Cosa non ho potuto verificare
- Fps reali su un telefono economico (il browser di prova usa una GPU software).
- Comportamento dentro Playgama e CrazyGames: va provato nel QA Tool.
- La classifica: su Playgama funziona solo attivando le classifiche SaaS dal pannello sviluppatore (serve il token nel file di config). Senza token il gioco la nasconde.
- Le notifiche push del Bridge esistono solo su MSN, quindi non le ho usate.
