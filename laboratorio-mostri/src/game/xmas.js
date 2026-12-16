import {R,S} from '../core/state.js';
import {xmas,xmSeason,xmEnd} from '../core/util.js';
import {earn,give,rBase} from './economy.js';
import {addT,addTm} from './meta.js';

// ---- 🎄 EVENTO DI NATALE (1 dicembre – 10 gennaio, ora locale) ----
// Valuta propria ❄️ (fiocchi di neve) che si guadagna giocando, calendario dell'Avvento con un regalo al giorno,
// traguardi sui ❄️ guadagnati (l'ultimo dà la Stella di Natale: +3% guadagni per sempre) e negozio a premi.
// Tutto vive in S.xm e si azzera all'inizio di ogni stagione; la Stella resta in S.dl.xs (una per stagione, al massimo 5).
const XM_DAY=86400e3,XM_MAXS=5;
const xmOn=()=>xmas();
const xmDef=()=>({y:-1,p:0,tot:0,cl:[],sp:[],cal:[],mc:0});
// Giorno dell'evento: 0 = 1 dicembre … 40 = 10 gennaio (mezzanotti locali, arrotondato per il cambio dell'ora)
const xmStart=y=>new Date(y,11,1).getTime();
const xmDayIdx=(d=new Date(Date.now()))=>{const m=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();return Math.round((m-xmStart(xmSeason(d)))/XM_DAY)};
const XM_DAYS=41;
const xmDate=i=>new Date(new Date(xmStart(xmSeason())).setDate(1+i));                // data del giorno i della stagione in corso
const xmLeft=()=>Math.max(0,xmEnd()-Date.now());

// Come si guadagnano i ❄️: ogni evento a schermo catturato (👻💎) +1, ogni 🎁 +5 in tutto, 1 ogni XM_MRG unioni,
// missioni giornaliere +3 e settimanali +15, e il regalo del calendario.
const XM_EV=1,XM_GIFT=5,XM_MRG=15,XM_DM=3,XM_WM=15;
function xmCheck(){if(!S.xm||typeof S.xm!=='object')S.xm=xmDef();if(!xmOn())return;const y=xmSeason();
 if(S.xm.y!==y){S.xm={...xmDef(),y};R.xmNew=1}}            // nuova stagione: si riparte da zero (i ❄️ dell'anno scorso non valgono)
function xmAdd(n){if(!xmOn()||!(n>0))return;xmCheck();S.xm.p+=n;S.xm.tot+=n}
function xmMerge(){if(!xmOn())return;xmCheck();S.xm.mc=(S.xm.mc||0)+1;if(S.xm.mc>=XM_MRG){S.xm.mc-=XM_MRG;xmAdd(1)}}
function xmProg(t,n){if(t==='event')xmAdd(n*XM_EV);else if(t==='dmis')xmAdd(n*XM_DM);else if(t==='wmis')xmAdd(n*XM_WM)}

// ---- Calendario dell'Avvento: un regalo al giorno, solo quello di oggi (i giorni persi non si recuperano) ----
// co: monete in «premi base» (rBase = 5 minuti di guadagni), t biglietti 🎫, e Essenze 🔮, tm Tomi 📘, boost minuti di x2, x ❄️
const XM_SPECIAL={'11-24':{ic:'🕯️',co:3,t:3,e:2,x:20},'11-25':{ic:'🎅',co:6,t:5,e:3,boost:60,x:40},'11-31':{ic:'🎆',co:3,boost:60,x:20},
 '0-1':{ic:'🥂',co:4,t:3,e:2,x:30},'0-6':{ic:'🧹',co:3,t:3,e:2,tm:5,x:25},'0-10':{ic:'⭐',co:5,t:5,e:3,x:0}};
function xmCal(i){const d=xmDate(i),s=XM_SPECIAL[d.getMonth()+'-'+d.getDate()];if(s)return{...s,sp:1};
 return i%7===6?{ic:'🎁',co:2,t:2,x:15}:{ic:'🎁',co:1,x:10}}                                    // ogni settimana un pacco più grande
const xmCalOk=()=>xmOn()&&!(S.xm.cal||[]).includes(xmDayIdx());
// Premio dato: ritorna ciò che si è ottenuto (monete già calcolate) per il messaggio
function grantX(r){const out={c:r.co?Math.floor(rBase()*r.co):0,t:r.t||0,e:r.e||0,tm:r.tm||0,boost:r.boost||0,x:r.x||0,star:0};
 if(out.c)earn(out.c);if(out.e)give(0,out.e);addT(out.t);addTm(out.tm);
 if(out.boost)S.boost=Math.max(Date.now(),S.boost)+out.boost*60e3;
 if(out.x)xmAdd(out.x);
 if(r.star){S.dl.xs=Math.min(XM_MAXS,(S.dl.xs||0)+1);out.star=1}
 return out}
function xmCalClaim(){xmCheck();if(!xmCalOk())return null;const i=xmDayIdx();S.xm.cal=[...S.xm.cal,i];return{...grantX(xmCal(i)),i}}

// ---- Traguardi: premi per i ❄️ GUADAGNATI nella stagione (anche se poi spesi). L'ultimo dà la Stella di Natale ----
const XMM=[{p:40,t:2},{p:120,co:4,tm:5},{p:250,e:2,t:3},{p:450,boost:60,t:3},{p:700,co:12,e:3,tm:10},{p:1000,t:8,e:4},{p:1300,co:25,t:10,e:5},{p:1600,star:1,t:15,e:8}];
const xmMileOk=i=>!!XMM[i]&&xmOn()&&S.xm.tot>=XMM[i].p&&!(S.xm.cl||[]).includes(i);
function xmMile(i){if(!xmMileOk(i))return null;S.xm.cl=[...S.xm.cl,i];return grantX(XMM[i])}

// ---- Negozio di Natale: ogni oggetto si compra una volta per stagione ----
const XSH=[{ic:'🪙',c:60,co:3,k:'xs_co'},{ic:'⚡',c:100,boost:60,k:'xs_bo'},{ic:'📘',c:120,tm:10,k:'xs_tm'},{ic:'🔮',c:150,e:3,k:'xs_es'},
 {ic:'🎫',c:180,t:5,k:'xs_tk'},{ic:'🦌',c:300,co:15,t:5,e:3,k:'xs_big'}]; // in fondo: l'indice è salvato
const xmBought=i=>(S.xm.sp||[]).includes(i);
const xmCan=i=>!!XSH[i]&&xmOn()&&!xmBought(i)&&S.xm.p>=XSH[i].c;
function xmBuy(i){if(!xmCan(i))return null;S.xm.p-=XSH[i].c;S.xm.sp=[...S.xm.sp,i];return grantX(XSH[i])}

// Qualcosa da fare nella scheda 🎄 (pallino, campanella e barra obiettivo)
const xmReady=()=>xmOn()&&S.tut>=3&&(xmCalOk()||XMM.some((_,i)=>xmMileOk(i))||XSH.some((_,i)=>xmCan(i)));
// Bonus permanente: +3% guadagni per ogni Stella di Natale
const xmStar=()=>1+.03*Math.min(XM_MAXS,S.dl.xs||0);

export {XM_DAYS,XM_EV,XM_GIFT,XM_MRG,XM_DM,XM_WM,XMM,XSH,xmOn,xmDef,xmCheck,xmAdd,xmMerge,xmProg,xmDayIdx,xmDate,xmLeft,xmCal,xmCalOk,xmCalClaim,
 xmMileOk,xmMile,xmBought,xmCan,xmBuy,xmReady,xmStar};
