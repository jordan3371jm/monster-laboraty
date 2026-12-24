import {R} from './core/state.js';
import {CH} from './data/champs.js';
import {W} from './data/config.js';

// ---- Caricamento iniziale delle immagini dei mostri (public/m) ----
// Partono tutte appena il Bridge è pronto, ma la schermata #boot aspetta solo quelle che servono appena si entra: nemici e boss del mondo
// raggiunto e i capisquadra. I ritratti degli altri campioni (Portale) finiscono di caricarsi mentre si gioca.
// Tetto di sicurezza: con una rete lentissima dopo maxMs il gioco parte comunque.
const url=n=>'m/'+n+'.webp';
const worldImgs=w=>{const s=new Set();if(w)[...Object.values(w.en).flat(),...w.bm,...w.tw].forEach(x=>{if(typeof x==='string'&&x[0]==='@')s.add(x.slice(1))});return s};
const scene=w=>'scene'+(w>1?w:'')+'.webp'; // scenario dietro al gioco e nell'arena, uno per mondo (index.html, --scene): si carica solo quello del mondo raggiunto
function imageList(){const s=new Set();
 W.forEach(w=>worldImgs(w).forEach(n=>s.add(n))); // prima i nemici (servono subito), poi i campioni
 CH.forEach(c=>(c.f||[]).forEach(n=>s.add(n)));
 return [...s].map(url)}
let on=0;const keep=[],P={}; // riferimenti alle immagini (restano decodificate in memoria) e promessa di ciascuna
function preload(){
 if(/jsdom/i.test(navigator.userAgent))return; // test automatici: niente rete
 on=1;imageList().forEach(get)}
function get(u){const im=new Image();keep.push(im);im.decoding='async';
 P[u]=new Promise(ok=>{im.onload=()=>(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(ok);im.onerror=ok});im.src=u}
// Aspetta le immagini indispensabili: names = nomi delle forme (es. dei capisquadra), wd = mondo raggiunto, mon = promessa del foglio dei mostri (ui/look.js)
function preWait(onP,wd,names,mon,maxMs=25000){const set=worldImgs(W[Math.min(W.length,wd||1)-1]);(names||[]).forEach(n=>set.add(n));
 if(on){get(scene(wd));P.mon=mon}const L=['mon',scene(wd),...[...set].map(url)].filter(u=>P[u]);let done=0;onP(0,L.length);
 return new Promise(res=>{if(!L.length)return res();const t=setTimeout(res,maxMs);
  L.forEach(u=>P[u].then(()=>{done++;onP(done,L.length);if(done>=L.length){clearTimeout(t);res()}}))})}
// Schermata di caricamento (#boot in index.html): compare solo quando il Bridge è pronto (o non c'è), nella lingua della piattaforma
const BT={en:['MONSTER','LABORATORY','Loading monsters…'],it:['LABORATORIO','DI MOSTRI','Caricamento dei mostri…'],es:['LABORATORIO','DE MONSTRUOS','Cargando monstruos…'],fr:['LABORATOIRE','DE MONSTRES','Chargement des monstres…'],zh:['怪物','实验室','正在加载怪物……'],ru:['ЛАБОРАТОРИЯ','МОНСТРОВ','Загрузка монстров…']};
function bootShow(){document.documentElement.lang=R.lang;const b=document.getElementById('boot'),t=BT[R.lang]||BT.en;if(!b||window.__dead)return;
 b.classList.add('on');document.getElementById('bootT').innerHTML=t[0]+'<small>'+t[1]+'</small>';bootProgress(0,1)}
// Barra e percentuale; l'avanzamento va anche al Bridge, che lo mostra nella schermata della piattaforma
function bootProgress(d,n){const p=n?Math.round(d/n*100):100,b=document.getElementById('bootBar'),t=document.getElementById('bootPct');
 if(b)b.style.width=p+'%';if(t)t.textContent=(BT[R.lang]||BT.en)[2]+' '+p+'%';
 if(R.inited)try{window.bridge.setGameLoadingProgress(p)}catch(e){}}
export {preload,preWait,bootShow,bootProgress,imageList};
