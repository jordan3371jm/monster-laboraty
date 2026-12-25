import {E,MAXT} from '../data/config.js';
import {EMO,iconSVG} from '../data/icons.js';

// ---- Disegni al posto dei caratteri: ogni emoji dei testi diventa un'icona (data/icons.js) e ogni mostro del laboratorio (caratteri privati
// U+E001…, vedi config.js) il suo ritratto (ui/monsters.js). Un solo punto per tutto il gioco: qualunque testo entri nella pagina (contatori,
// pulsanti, messaggi, particelle) viene trasformato, così testi e traduzioni restano semplici. Le icone non dipendono dal telefono: sono uguali ovunque.
// L'icona è un elemento con un nome suo (<x-ico>) e non un <i>: molte schede ingrandiscono o spostano i loro <i>, e la moneta nei testi diventava
// gigante (premio degli sblocchi, Negozio) o spariva (barra obiettivo). Dentro resta il carattere, nascosto: il testo dell'elemento non cambia.
const RX=new RegExp('(['+E[0]+'-'+E[MAXT-1]+'])|('+Object.keys(EMO).join('|')+')\\uFE0F?','g');
const monOf=ch=>{const t=ch.charCodeAt(0)-0xE000;return t>=1&&t<=MAXT?t:0};
function icon(m,e,x){const c=document.createElement(m?'em':'x-ico');if(m){c.className='mon m'+monOf(m);c.setAttribute('role','img');return c}
 const n=EMO[e],h=document.createElement('s');c.className='ic i-'+n;c.setAttribute('aria-hidden','true');h.hidden=true;h.textContent=x;c.appendChild(h);use(n);return c}
function fixText(t){const s=t.nodeValue,p=t.parentNode;if(!s||!p)return;RX.lastIndex=0;if(!RX.test(s)||/^(SCRIPT|STYLE|TITLE)$/.test(p.nodeName)||(p.parentNode&&p.parentNode.nodeName==='X-ICO'))return;
 const f=document.createDocumentFragment();let i=0;const txt=x=>{if(x)f.appendChild(document.createTextNode(x))};
 s.replace(RX,(x,m,e,o)=>{txt(s.slice(i,o));f.appendChild(icon(m,e,x));i=o+x.length});txt(s.slice(i));p.replaceChild(f,t)}
function fixEl(el){if(!el||el.nodeType!==1||el.nodeName==='X-ICO')return;RX.lastIndex=0;if(!RX.test(el.textContent))return;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),l=[];while(w.nextNode())l.push(w.currentNode);l.forEach(fixText)}

// Un'immagine (SVG in data URI) per icona, nello stile scelto (ui/look.js): si disegna solo quando l'icona compare la prima volta.
// Lucchetto e scintille servono anche ai ::after del foglio di stile, che le prendono da --ic-lock e --ic-spark.
let look='';const used=new Set(['lock','spark']),tag=document.createElement('style');
const iconURI=(n,st)=>'url("data:image/svg+xml,'+encodeURIComponent(iconSVG(n,st||look))+'")',rule=n=>'.i-'+n+'{background-image:'+iconURI(n)+'}';
function use(n){if(used.has(n))return;used.add(n);if(look)tag.sheet.insertRule(rule(n),tag.sheet.cssRules.length)}
function iconLook(st){look=st;tag.textContent=':root{--ic-lock:'+iconURI('lock')+';--ic-spark:'+iconURI('spark')+'}\n'+[...used].map(rule).join('\n')}
// Icona già pronta come HTML, per le scintille: niente passaggio dall'osservatore (se ne creano tante insieme) e niente carattere nascosto
const icoHTML=e=>{const n=EMO[e];use(n);return'<x-ico class="ic i-'+n+'" aria-hidden="true"></x-ico>'};
function initIcons(){document.head.appendChild(tag);fixEl(document.body);
 new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')fixText(m.target);else m.addedNodes.forEach(n=>n.nodeType===3?fixText(n):fixEl(n))}})
  .observe(document.body,{subtree:true,childList:true,characterData:true})}
export {initIcons,iconLook,iconURI,icoHTML};
