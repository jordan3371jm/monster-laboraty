import {S} from '../core/state.js';
import {LOOKS} from '../data/config.js';
import {iconLook} from './icons.js';

// ---- Stile del gioco, scelto dal giocatore nelle Impostazioni: Cartone, Oro o Neon (S.look) ----
// Cambia subito, senza ricaricare: <html data-look> accende i colori dello stile (in fondo a style.css), ui/icons.js ridisegna le icone e --mon
// passa al foglio dei mostri di quello stile. Si scarica solo il foglio dello stile in uso (circa 550 KB); finché non è arrivato restano i mostri di
// prima. Se la rete non va si riprova da soli: gli intervalli si allungano e, dopo l'ultimo, si ricomincia alla scelta o all'avvio successivo.
const H=document.documentElement,P={};let cur='';
const url=n=>new URL('mon/'+n+'.webp',document.baseURI).href;
function sheet(n){if(P[n])return P[n];let k=0,tried;const o=P[n]={first:new Promise(r=>tried=r)};
 o.ok=new Promise(ok=>{const go=()=>{const im=o.im=new Image();im.onload=()=>(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(()=>{ok();tried()});
  im.onerror=()=>{tried();if(++k<8)setTimeout(go,Math.min(30e3,1500*2**k));else delete P[n]};im.src=url(n)};go()});return o}
// Applica lo stile salvato. Il valore è una promessa: il foglio dei mostri è arrivato, o il primo tentativo è fallito (la usa la schermata di caricamento)
function applyLook(){const n=LOOKS[S.look]||LOOKS[0];if(n!==cur){cur=n;H.dataset.look=n;iconLook(n)}else if(P[n])return P[n].first;
 const o=sheet(n);o.ok.then(()=>{if(cur===n)H.style.setProperty('--mon','url("'+url(n)+'")')});return o.first}
export {applyLook};
