import {S} from '../core/state.js';
import {LOOKS} from '../data/config.js';
import {iconLook} from './icons.js';

// ---- Stile del gioco, scelto dal giocatore nelle Impostazioni: Cartone, Oro o Neon (S.look) ----
// Cambia subito, senza ricaricare: <html data-look> accende i colori dello stile (in fondo a style.css) e ui/icons.js ridisegna le icone.
// Le immagini arrivano un attimo dopo, e finché non sono pronte restano quelle di prima (mai caselle o sfondo vuoti): --mon è il foglio dei
// mostri (circa 550 KB), data-sc lo scenario dietro al gioco e nell'arena (circa 120 KB; i percorsi, uno per mondo, sono in index.html).
// Si scaricano solo quelle dello stile e del mondo in uso. Se la rete non va si riprova da soli: gli intervalli si allungano e, dopo l'ultimo,
// si ricomincia alla scelta o all'avvio successivo.
const H=document.documentElement,P={};let cur='';
const url=f=>new URL(f+'.webp',document.baseURI).href;
// ok = l'immagine è arrivata; first = il primo tentativo è finito, bene o male (la schermata di caricamento non aspetta i successivi)
function carica(f){if(P[f])return P[f];let k=0,tried;const o=P[f]={first:new Promise(r=>tried=r)};
 o.ok=new Promise(ok=>{const go=()=>{const im=o.im=new Image();im.onload=()=>(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(()=>{ok();tried()});
  im.onerror=()=>{tried();if(++k<8)setTimeout(go,Math.min(30e3,1500*2**k));else delete P[f]};im.src=url(f)};go()});return o}
function applyLook(){const n=LOOKS[S.look]||LOOKS[0];if(n!==cur){cur=n;H.dataset.look=n;iconLook(n)}
 const m=carica('mon/'+n),s=carica('scene'+(S.wd>1?Math.min(3,S.wd):'')+(n===LOOKS[0]?'':'-'+n));
 m.ok.then(()=>{if(cur===n)H.style.setProperty('--mon','url("'+url('mon/'+n)+'")')});
 s.ok.then(()=>{if(cur===n)H.dataset.sc=n});s.first.then(()=>{if(!H.dataset.sc)H.dataset.sc=cur}); // all'avvio non c'è niente da tenere: ci prova anche il foglio di stile
 return Promise.all([m.first,s.first])}
export {applyLook};
