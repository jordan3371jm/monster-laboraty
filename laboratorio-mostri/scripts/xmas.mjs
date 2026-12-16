// Test dell'evento di Natale (game/xmas.js): periodo, calendario, ❄️, traguardi, negozio, nuova stagione, salvataggio. Data simulata.
import {S,setS,def} from '../src/core/state.js';
import {xmas} from '../src/core/util.js';
import * as X from '../src/game/xmas.js';
import * as T from '../src/game/timers.js';
import {sanitize} from '../src/sanitize.js';

let fails=0;const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)fails++};
const real=Date.now;let at=0;Date.now=()=>at;const setDay=(y,m,d,h=12)=>{at=new Date(y,m,d,h).getTime()};
const fresh=()=>{setS({...def(),tut:3});T.evCheck();X.xmCheck()};
const roundtrip=()=>{const j=JSON.parse(JSON.stringify(S));setS({...def(),...j});sanitize(def())};

// --- Periodo: 1 dicembre – 10 gennaio
setDay(2026,10,30);ok(!xmas(),'30 novembre: niente Natale');
setDay(2026,11,1,0);ok(xmas(),'1 dicembre: inizia');
setDay(2027,0,10,23);ok(xmas(),'10 gennaio sera: ancora attivo');
setDay(2027,0,11,0);ok(!xmas(),'11 gennaio: finito');
setDay(2027,0,10,22);ok(X.xmLeft()===2*3600e3,'conto alla rovescia fino alla mezzanotte del 10 gennaio');

// --- Calendario
setDay(2026,11,16);fresh();
ok(X.xmDayIdx()===15,'16 dicembre = giorno 15');
ok(X.xmDate(24).getDate()===25&&X.xmDate(24).getMonth()===11,'giorno 24 = 25 dicembre');
ok(X.xmDate(40).getDate()===10&&X.xmDate(40).getMonth()===0,'giorno 40 = 10 gennaio');
ok(X.xmReady(),'regalo di oggi da aprire: pallino');
ok(T.bells().some(b=>b.a==='xm'),'la campanella segnala il Natale');
const c0=S.c,r=X.xmCalClaim();ok(r&&S.c>c0&&S.xm.p===10,'apre il regalo: monete e 10 ❄️');
ok(X.xmCalClaim()===null,'una volta sola al giorno');
setDay(2026,11,25);const t0=S.ch?S.ch.t:0,r25=X.xmCalClaim();ok(r25&&r25.t===5&&r25.e===3&&r25.x===40,'25 dicembre: regalo speciale (🎫5, 🔮3, ❄️40)');
ok(S.boost>Date.now(),'Natale: x2 attivo');
setDay(2027,0,10);ok(X.xmCal(40).sp&&X.xmCalClaim(),'ultimo giorno apribile');

// --- ❄️ dal gioco
setDay(2026,11,20);fresh();
T.onProg('event',1);ok(S.xm.p===1,'evento 👻💎 catturato: +1 ❄️');
T.onProg('dmis',1);T.onProg('wmis',1);ok(S.xm.p===1+3+15,'missioni: +3 e +15');
for(let i=0;i<X.XM_MRG;i++)T.onMerge(2);ok(S.xm.p===20,'+1 ❄️ ogni '+X.XM_MRG+' unioni');

// --- Traguardi e negozio
S.xm.p=S.xm.tot=2000;
ok(X.XMM.every((_,i)=>X.xmMileOk(i)),'2000 ❄️: tutti i traguardi pronti');
X.XMM.forEach((_,i)=>X.xmMile(i));ok(S.dl.xs===1&&!X.xmMileOk(7),'ultimo traguardo: Stella di Natale');
const s1=T.stMul();S.dl.xs=0;const s0=T.stMul();S.dl.xs=1;ok(Math.abs(s1/s0-1.03)<1e-9,'Stella: +3% guadagni permanenti');
S.dl.xs=9;ok(Math.abs(T.stMul()/s0-1.15)<1e-9,'al massimo 5 Stelle (+15%)');S.dl.xs=1;
ok(X.xmBuy(0)&&!X.xmBuy(0)&&S.xm.p===2000-X.XSH[0].c,'negozio: compra una volta');
S.xm.p=10;ok(!X.xmCan(1),'❄️ insufficienti: non si compra');

// --- Salvataggio, prestigio e stagioni
const before=JSON.stringify(S.xm);roundtrip();ok(JSON.stringify(S.xm)===before&&S.dl.xs===1,'ricarica: evento e Stella intatti');
S.xm.cal=[99,-1,'x',3,3];S.xm.p='abc';sanitize(def());ok(S.xm.cal.join()==='3'&&S.xm.p===0,'salvataggio rovinato ripulito');
setDay(2027,0,11);ok(!X.xmReady()&&!X.xmCan(0)&&X.xmCalClaim()===null,'dopo il 10 gennaio niente premi');
T.onProg('event',1);ok(S.xm.p===0,'dopo la fine i ❄️ non salgono');
setDay(2027,11,2);X.xmCheck();ok(S.xm.y===2027&&S.xm.p===0&&S.xm.cal.length===0&&S.dl.xs===1,'nuova stagione: si riparte, la Stella resta');

Date.now=real;
console.log(fails?'xmas: '+fails+' ERRORI':'xmas: OK');process.exit(fails?1:0)
