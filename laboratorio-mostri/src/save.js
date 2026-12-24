import {sleep} from './core/dom.js';
import {R,S,def,setS} from './core/state.js';
import {K,MAXT,N,NR,WS} from './data/config.js';
import {timersTick} from './game/timers.js';
import {obj,num0,sanitize} from './sanitize.js';
import {dayCheck} from './ui/missions.js';
import {ulMigrate} from './game/unlocks.js';

// Con Playgama Bridge si salva SOLO con bridge.storage (regola della piattaforma): l'SDK sceglie da solo cloud o memoria locale
// e, quando il cloud riesce, cancella la copia locale con la stessa chiave. localStorage diretto solo se il Bridge non c'è (offline).
const brSt=()=>R.inited&&window.bridge&&window.bridge.storage&&typeof window.bridge.storage.set==='function'?window.bridge.storage:null;
function save(force){if(!R.loaded)return; // prima di load() S è lo stato vuoto: non deve sovrascrivere il salvataggio vero
 if(window.__dead&&!window.__ready)return; // avvio fallito (schermata d'errore): lo stato in memoria non è affidabile
 const st=brSt();if(st&&!R.rd)return; // piattaforma non ancora letta (lenta o in errore): scrivere ora cancellerebbe i progressi veri
 if(st&&!force&&Date.now()-R.lastB<10000)return; // sulla piattaforma ogni 10s (e subito quando serve)
 S.ls=Date.now();const j=JSON.stringify(S);
 if(st){R.lastB=S.ls;let p;try{p=Promise.resolve(st.set(K,j))}catch(e){p=Promise.reject(e)}p.catch(()=>{});return p}
 try{localStorage.setItem(K,j)}catch(e){}}
// Per gli acquisti: salva e aspetta che il salvataggio sia arrivato. set() dell'SDK lo mette solo in coda (lo spedisce fino a 5s dopo), flush() lo spedisce
// subito. Restituisce false se non arriva entro 8s
async function saveSure(){const st=brSt(),p=save(true);if(!st)return true;if(!p)return false; // piattaforma non ancora letta: non si è salvato niente
 try{await lim(p,8000);if(typeof st.flush==='function')await lim(Promise.resolve(st.flush()),8000);return true}catch(e){return false}}
const parse=r=>{try{return typeof r==='string'?JSON.parse(r):r||null}catch(e){return null}},
 lim=(p,ms)=>Promise.race([p,sleep(ms).then(()=>{throw 0})]); // errore se non risponde entro ms
// La piattaforma non ha risposto in tempo: il gioco è già partito, ma si riprova a leggere finché non ci riesce e intanto save() non scrive.
// Prima, dopo 5 secondi di attesa, si partiva da zero e il salvataggio automatico cancellava i progressi veri.
// Restituisce il salvataggio della piattaforma se è più avanti della partita in corso, altrimenti null.
async function lateLoad(){const st=brSt();
 for(let n=0;st&&!R.rd;n++){
  try{const v=parse(await lim(Promise.resolve(st.get(K)),20000));R.rd=1;
   return v&&Array.isArray(v.g)&&((v.pt||0)>(S.pt||0)||(!R.had&&(+(v.lt||v.run)||0)>S.lt))?v:null}catch(e){}
  await sleep(4000);
  // la chiave dà sempre errore ma la memoria funziona: non c'è nessun salvataggio da proteggere
  if(n>3)try{await lim(Promise.resolve(st.set(K+'_t','1')),5000);await lim(Promise.resolve(st.get(K+'_t')),5000);R.rd=1}catch(e){}}
 return null}
async function load(got){const c=[],st=brSt();
 if(got)c.push(got);
 else if(st){try{c.push(parse(await lim(Promise.resolve(st.get(K)),5000)));R.rd=1}catch(e){}} // l'SDK legge anche i vecchi salvataggi locali (stessa chiave)
 else{try{const r=localStorage.getItem(K);if(r)c.push(JSON.parse(r))}catch(e){}}
 const v=c.filter(x=>x&&Array.isArray(x.g)&&x.g.length>=1&&x.g.length<=N).sort((a,b)=>(b.ls||0)-(a.ls||0))[0];
 R.had=v?1:0;
 if(v){const d=def();setS({...d,...v,up:{...d.up,...obj(v.up)},dl:{...d.dl,...obj(v.dl)}});
  // vecchia Incubatrice automatica (comprata con le monete, 8 livelli ×0,78): resta sbloccata, con il livello che dà lo stesso intervallo
  if(v.ae===undefined&&S.up.f>0){const f=Math.floor(Number(S.up.f)||0),old=30*Math.pow(.78,Math.max(0,f-1));S.ae=1;S.up.f=Math.max(0,Math.min(50,Math.round((30-old)/.5)))}
  sanitize(d);
  if(v.sfxOn===undefined){S.sfxOn=S.musOn=v.snd===0?0:1}delete S.snd; // il vecchio interruttore unico diventa effetti + musica
  while(S.g.length<N)S.g.push(0); // i vecchi salvataggi avevano meno celle
  if(v.bs===undefined)S.bs=Math.max(1,v.st||1);S.bs=Math.max(S.bs,S.st||1);S.st=Math.max(1,Math.min(S.st,S.bs));
  if(v.tut===undefined&&(v.sp>0||v.run>0||v.st>1))S.tut=3;
  // migrazione dai salvataggi precedenti (13 mostri, Essenze non spendibili)
  if(v.essT===undefined)S.essT=S.ess||0;
  if(v.lt===undefined)S.lt=Math.max(S.run||0,S.c||0);
  S.tr={...d.tr,...obj(v.tr)};S.pk={...d.pk,...obj(v.pk)};S.ach={...d.ach,...obj(v.ach)};S.an={...d.an,...obj(v.an)};if(!Array.isArray(S.an.d))S.an.d=[];if(!S.an.f||typeof S.an.f!=='object')S.an.f={};
  if(!Array.isArray(S.disc))S.disc=d.disc;S.disc=S.disc.map(x=>x?1:0);while(S.disc.length<MAXT)S.disc.push(0);S.disc.length=MAXT; // solo i 26 mostri: il Drago del Tempo vive in S.dl.mon
  if(!Array.isArray(S.col))S.col=d.col;S.col=S.col.map(x=>x?1:0);while(S.col.length<NR)S.col.push(0);S.col.length=NR;
  for(let w=1;w<3;w++)if(Math.max(0,...S.g)>WS*w||S.disc[WS*w])S.wd=Math.max(S.wd,w+1); // mondo raggiunto (anche dai vecchi salvataggi)
  R.trC=Object.keys(S.tr).length;
  const mx=Math.max(0,...S.g);for(let t=1;t<=mx;t++)S.disc[t-1]=1;sanitize(d);
  // Spedizioni e uova hanno un orario di fine: a gioco chiuso restano pronte da riscuotere. Il campione dell'evento scorre dall'ultimo salvataggio (col tetto offline); gli ordini scaduti si chiudono.
  R.lastO=Math.min(num0(S.ls),Date.now());ulMigrate();dayCheck();timersTick()}
  else{R.lastO=Date.now();dayCheck();timersTick()}}
export {save,saveSure,load,lateLoad,sanitize};
