import {$} from '../core/dom.js';
import {R} from '../core/state.js';

function fx(el,c){el.classList.remove(c);void el.offsetWidth;el.classList.add(c)}
let tt0;function toast(m,hi){const n=Date.now();if(!hi&&n<R.tkT)return;if(hi)R.tkT=n+2600; // i messaggi importanti (trofei, nuovi mostri) non vengono coperti
 const t=$('toast');t.textContent=m;t.style.opacity=1;clearTimeout(tt0);tt0=setTimeout(()=>t.style.opacity=0,2400)}
// Toglie subito un messaggio non più vero (quello che comincia con p), anche se importante: il posto torna libero per gli altri
function untoast(p){const t=$('toast');if(!t.textContent.startsWith(p))return;clearTimeout(tt0);t.style.opacity=0;R.tkT=0}
function setT(id,h){const e=$(id);if(e._h!==h){e._h=h;e.innerHTML=h}}
// Come setT ma per testo semplice: si scrive solo se è cambiato (i contatori venivano riscritti quattro volte al secondo anche uguali)
function txt(id,t){const e=$(id);if(e._t!==t){e._t=t;e.textContent=t}}
// Tenere premuto un pulsante lo ripete (potenziamenti, albero, uova): parte dopo HOLD_T ms, poi ogni HOLD_R ms finché non si lascia.
// Il pulsante si ricerca a ogni passo (id oppure data-a/data-k) perché intanto il pannello può essersi ridisegnato.
const HOLD_T=420,HOLD_R=110;let hd=null,hdEnd=0;
function holdStop(){if(!hd)return;clearTimeout(hd.t);if(hd.n)hdEnd=Date.now();hd=null}
function hold(id,sel,fn){const box=$(id);
 box.addEventListener('pointerdown',e=>{const b=e.target.closest(sel);if(!b||b.disabled||e.button>0)return;holdStop();
  const q=b.id?'#'+b.id:['data-a','data-k'].filter(k=>b.hasAttribute(k)).map(k=>'['+k+'="'+b.getAttribute(k)+'"]').join('');
  const h=hd={n:0,go:0,t:0,x:e.clientX,y:e.clientY},step=()=>{if(hd!==h)return;const x=box.matches(q)?box:box.querySelector(q);if(!x||x.disabled)return holdStop();
   h.go=1;x.click();h.go=0;if(!h.n++&&fn)fn();if(hd===h)h.t=setTimeout(step,HOLD_R)};
  h.t=setTimeout(step,HOLD_T)})}
for(const e of ['pointerup','pointercancel','blur'])addEventListener(e,holdStop);
addEventListener('pointermove',e=>{if(hd&&Math.hypot(e.clientX-hd.x,e.clientY-hd.y)>40)holdStop()},{passive:true});
// il clic che il browser manda quando si lascia il dito non deve comprare un livello in più
document.addEventListener('click',e=>{if(hdEnd&&!(hd&&hd.go)){const l=Date.now()-hdEnd<350;hdEnd=0;if(l){e.stopPropagation();e.preventDefault()}}},true);
// Particelle emoji che schizzano da un elemento (rispetta «riduci animazioni»)
function burst(el,sym,n,at){if(!el||(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
 for(let i=0;i<n;i++){const p=document.createElement('span'),a=Math.random()*6.283,d=26+Math.random()*34;p.className='pt';p.textContent=sym[i%sym.length];if(at){p.style.left=at.x+'px';p.style.top=at.y+'px'}
  p.style.setProperty('--x',Math.cos(a)*d+'px');p.style.setProperty('--y',Math.sin(a)*d+'px');p.style.setProperty('--r',(Math.random()*160-80)+'deg');el.appendChild(p);setTimeout(()=>p.remove(),750)}}
// Schede in cima a un pannello (Missioni, Timer, Portale, Collezione, Impostazioni): una sezione per volta, pallino rosso dove c'è qualcosa da fare
function tabs(id,labels,cur,dots){setT(id,labels.map((n,k)=>'<button class="b'+(k===cur?' on':'')+'" data-t="'+k+'">'+n+(dots&&dots[k]?'<i class="dot"></i>':'')+'</button>').join(''))}
const onTab=(id,fn)=>{$(id).onclick=e=>{const b=e.target.closest('[data-t]');if(b)fn(+b.dataset.t)}};
// Scheda da mostrare all'apertura: quella attuale se ha qualcosa da fare, altrimenti la prima che ne ha
const pickTab=(cur,dots)=>dots[cur]?cur:(k=>k<0?cur:k)(dots.findIndex(Boolean));
export {fx,toast,untoast,setT,txt,hold,holdStop,burst,tabs,onTab,pickTab};
