import {MAXT} from '../data/config.js';

// ---- Ritratti dei mostri del laboratorio: un foglio 8×5 per stile (public/mon, disegnato con scripts/mostri), un mostro per casella ----
// <em class="mon m{t}"> (lo crea ui/icons.js al posto del carattere di ogni mostro) mostra la casella t; il foglio è in --mon e lo sceglie ui/look.js.
const COL=8,ROW=5;
function initMonsters(){let css='';for(let t=1;t<=MAXT;t++){const x=(t-1)%COL,y=Math.floor((t-1)/COL);css+='.mon.m'+t+'{background-position:'+(x/(COL-1)*100).toFixed(4)+'% '+y/(ROW-1)*100+'%}'}
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st)}
export {initMonsters};
