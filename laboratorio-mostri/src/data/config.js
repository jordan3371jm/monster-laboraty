const K='ml_save_v1',N=28,BN=20,WS=13,MAXT=39,NR=12, // WS = mostri per mondo, MAXT = mostri totali (3 mondi), NR = righe della collezione (4 per mondo)
// Mostri del laboratorio (E): ognuno è un carattere privato (U+E001…) che ui/icons.js sostituisce con il suo ritratto (public/mon) ovunque compaia nella pagina.
// LOOKS: gli stili del gioco tra cui si sceglie nelle impostazioni (ui/look.js); il nome è anche quello del foglio dei mostri.
// Nemici e boss: un'emoji oppure '@nome' = immagine public/m/nome.webp (vedi ico() in core/util.js). tw = boss della Torre.
W=[{en:{n:['@pagliaiostro','@lapidino','@becchino_eterno'],fast:['@tessitelo','@braciodemonio','@vedovamantis'],armor:['@sepolcrodo','@gelartiglio','@aracnoscuro'],heal:['@zuccheterna','@lanternferno','@elixirbecco']},
 bm:['@samhainrex','@pestilenzio','@sovranozucca','@infernax'],tw:['@cimiteronte','@strega_caldera','@scarnatore','@samhainrex']},
{en:{n:['@pescescuro','@gocciascura','@maremora'],fast:['@piranhondra','@fulminartico','@criopinguo'],armor:['@branciossa','@criofante','@pinguombroso'],heal:['@fantesmina','@velanima','@velospettrale']},
 bm:['@abissorrore','@ectoplasmax','@umbrapredator','@ombrafunebre'],tw:['@abissorrore','@ombrafunebre','@ectoplasmax','@umbrapredator']},
{en:{n:['@tizzonetto','@cerofiamma','@scintillio'],fast:['@calabronero','@vespirla','@zeccarina'],armor:['@golemvite','@bulonetto','@gargoyleme'],heal:['@rospofango','@fungospetto','@amaniterror']},
 bm:['@diavolaccio','@diablotto','@voltempesta','@chimeracco'],tw:['@diavolaccio','@chimeracco','@diablotto','@voltempesta']}],
E=Array.from({length:MAXT},(_,i)=>String.fromCharCode(0xE001+i)),LOOKS=['cartone','oro','neon'],EXCL_EMO='🐲'; // EXCL_EMO: il mostro esclusivo della serie di 28 giorni (fuori dai mostri normali)
// Analytics anonime opzionali: metti qui l'indirizzo di un tuo endpoint (POST JSON). Vuoto = nessun invio, i dati restano solo nel salvataggio.
const ANALYTICS_URL='';
export {K,N,BN,WS,MAXT,NR,W,E,LOOKS,EXCL_EMO,ANALYTICS_URL};
