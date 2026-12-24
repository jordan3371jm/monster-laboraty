import {aSync,actx,sfx} from '../audio.js';
import {$} from '../core/dom.js';
import {R,S,setS} from '../core/state.js';
import {fmt} from '../core/util.js';
import {E} from '../data/config.js';
import {tr} from '../data/text.js';
import {give,rBase,offAutoInt,AE_COST,LAB_UP,DISC_UP,offRate,AM_COST,amInt,amMax,essMult,pgN,PK,PKR,UP,eggInt,inc,pgain,pkrCost,prestigeState,spCost} from '../game/economy.js';
import {save} from '../save.js';
import {inter} from './ads.js';
import {drawB,renderSq,startFight} from './battle.js';
import {UB,ub,critC,critD,regen,winStage} from '../game/combat.js';
import {colNew,renderCol} from './collection.js';
import {hold,onTab,pickTab,setT,tabs,toast,txt} from './common.js';
import {draw,hint} from './lab.js';
import {dailyInfo,misNew,prog,renderDaily,renderMis} from './missions.js';
import {renderSet} from './settings.js';
import {renderStats} from './stats.js';
import {renderTree} from './tree.js';
import {renderTr} from './trophies.js';
import {tutNext} from './tutorial.js';
import {renderGoal} from './goal.js';
import {drawTimers,openIntro} from './timers.js';
import {track} from '../analytics.js';
import {metaLang,metaUi} from './meta.js';
import * as Mt from '../game/meta.js';
import * as Ul from '../game/unlocks.js';
import {adOk,banner,bannerGap} from '../platform.js';
import {shopName,shopOn,shopUi} from './shop.js';

// ---- Sblocchi a obiettivi (game/unlocks.js): all'inizio c'è solo il laboratorio, il resto si apre raggiungendo dei traguardi.
// Ogni sblocco ha una finestra «Nuova funzione!»; le schede ancora chiuse restano visibili con il lucchetto e dicono cosa serve.
const UIC={day:['tDaily','tMis'],col:['tCol'],tr:['tTr'],exp:['tExp'],por:['tPor'],pas:['tPas'],ads:['adr'],fm:['fmr'],bat:['stg'],pr:['pr']};
const NAVK={1:'bat',2:'ups'},UPI=['🧪','🏷️','😴','⏱️','➕','🐣','🆙','🌙'];
const rqTxt=r=>r.m?tr('rq_m').replace('{n}',r.m+' '+E[r.m-1]):r.s?tr('rq_s').replace('{n}',r.s):r.c?tr('rq_c').replace('{n}',fmt(r.c)):tr('rq_p');
const ulName=k=>k[0]==='u'&&k.length===2?tr(k):tr('ul_'+k);
function gate(){Ul.ulMigrate();const tut=S.tut>=3,ads=adOk(),on=k=>tut&&Ul.has(k)&&(k!=='ads'||ads); // senza video niente pulsanti dei Boost, e il loro sblocco non apre la finestra
 for(const u of Ul.ulCheck()){if(u.up!==undefined)toast(tr('ulNew').replace('{n}',tr('u'+u.up)),1);else if(u.k!=='ads'||ads)R.ulq.push(u.k)}
 if(R.ulq.length&&!R.ulT&&!$('ulp').classList.contains('on'))R.ulT=setTimeout(openUl,900); // dopo la scheda del mostro nuovo
 for(const k in UIC)for(const id of UIC[k])$(id).style.display=on(k)?'':'none';
 const shop=tut&&Ul.has('ups')&&shopOn();$('tShop').style.display=shop?'':'none'; // negozio dopo lo sblocco dei Potenziamenti, se dentro c'è qualcosa
 {const [ic,t,n]=shopName();txt('shopT',ic+' '+t);const b=$('tShop'),k=ic+n;if(b._n!==k){b._n=k;b.firstElementChild.textContent=ic;b.querySelector('span').textContent=n}} // «🛒 Negozio», o «🎫 Gratis» se non c'è niente in vendita
 $('tools').style.display=shop||['day','col','tr','exp','por','pas'].some(on)?'':'none';
 $('tools').dataset.n=[...$('tools').children].filter(e=>e.style.display!=='none').length; // tante icone: il CSS le stringe perché le etichette ci stiano
$('nav').style.display=tut?'':'none';
 for(const i in NAVK)$('n'+i).classList.toggle('lk',!on(NAVK[i]));
 UP.forEach((u,i)=>{$('u'+i).style.display=Ul.upOpen(i)&&(!u.am||S.am)&&(!u.ae||S.ae)&&(!u.off||S.am||S.ae)?'':'none'});$('amB').style.display=S.am?'none':'';
 $('aeB').style.display=!S.ae&&Ul.upOpen(UP.findIndex(u=>u.ae))?'':'none'; // Incubatrice automatica: prima si sblocca con le Essenze
 const nl=Ul.UPL.findIndex((r,i)=>r&&!Ul.upOpen(i));$('uLk').style.display=nl<0?'none':'';
 if(nl>=0)setT('uLk','<i>🔒</i><span><b>'+tr('u'+nl)+'</b><small>'+rqTxt(Ul.UPL[nl])+'</small></span>');
 const ivc=Mt.ch().iv,inv=on('inv')&&(Mt.ivOn()||(ivc.pts>0&&!ivc.cl&&Mt.ivEnded()));$('bInv').style.display=inv?'':'none';$('bTow').style.display=on('tow')?'':'none';
 const tri=on('bat')&&S.wd>=2;$('bTri').style.display=tri?'':'none'; // Prove dei Campioni: dal Mondo 2
 $('mrow').style.display=$('bTow').style.display==='none'&&!inv&&!tri?'none':'';
 $('bTri').classList.toggle('n',tri&&Mt.triPow((Mt.ch().tri.best||0)+1)>=Mt.triNeed((Mt.ch().tri.best||0)+1));
 Mt.twCheck();const c=Mt.ch();$('tPor').classList.toggle('n',Mt.freeLeft()<=0||c.t>=1);$('tPas').classList.toggle('n',Mt.psCan());
 $('bTow').classList.toggle('n',c.tw.tries>0&&!c.tw.run);$('bInv').classList.toggle('n',Mt.ivEnded()&&ivc.pts>0&&!ivc.cl)}
// Finestra «Nuova funzione sbloccata!»: una alla volta, «Andiamo!» porta subito alla funzione
const UGO={ups:()=>{R.tabGo=0;openUps()},pr:()=>{R.tabGo=2;openUps()},bat:()=>show(1),fm:()=>show(1),tow:()=>show(1),inv:()=>show(1),
 day:()=>$('tDaily').click(),col:()=>$('tCol').click(),tr:()=>$('tTr').click(),por:()=>$('tPor').click(),pas:()=>$('tPas').click(),
 exp:()=>{if(!S.introSeen){S.introSeen=1;openIntro()}else $('tExp').click()}};
// Questa finestra e quella dell'offerta si aprono da sole mentre si gioca: per 600 ms ignorano i tocchi, che erano per il gioco sotto
// (chi toccava in fretta le chiudeva senza averle viste)
const ulShow=h=>{setT('ulpB',h);R.ulAt=Date.now();$('ulp').classList.add('on');sfx('new')};
$('ulp').addEventListener('click',e=>{if(Date.now()-R.ulAt<600)e.stopImmediatePropagation()},true);
// ogni sblocco dà anche un premio: 10 minuti di guadagni e 1 biglietto (consegnati subito)
function openUl(){R.ulT=0;const k=R.ulq.shift();if(!k)return;const u=Ul.UL.find(x=>x.k===k),c=rBase()*2;give(c,0);Mt.addT(1);
 ulShow('<div class="ulc"><small>'+tr('ulT')+'</small><i>'+u.ic+'</i><b>'+ulName(k)+'</b><p>'+tr('uld_'+k)+'</p><div class="ulr">🎁 '+tr('ulRew')+': 🪙 +'+fmt(c)+' · 🎫 +1</div><button class="b g" data-a="go" data-k="'+k+'">'+tr('ulGo')+'</button></div>');
 track('unlock_'+k)}
$('ulp').onclick=e=>{const b=e.target.closest('[data-a=go]');if(!b&&e.target.id!=='ulp')return;$('ulp').classList.remove('on');
 if(b&&UGO[b.dataset.k])UGO[b.dataset.k]();if(R.ulq.length)R.ulT=setTimeout(openUl,500)};
const xf=v=>v<100?v.toFixed(2):fmt(v);
// Valore attuale accanto alla descrizione dei potenziamenti (così si vede quanto danno)
const upNow=(k,l)=>k==='l'?' · ×'+(1+LAB_UP*l).toFixed(2):k==='d'?' · -'+Math.round((1-Math.pow(1-DISC_UP,l))*100)+'%':k==='o'?' · '+Math.round(offRate()*100)+'% '+tr('offl'):k==='f'&&S.ae?' · '+eggInt().toFixed(1)+'s':k==='n'?' · '+Math.round(offAutoInt()/6)/10+' '+tr('min'):'';

const mmss=s=>s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function ui(){const b=Date.now()<S.boost;
 setT('coins','🪙 '+fmt(S.c));
 setT('inc','+'+fmt(inc(),1)+tr('sec')+(b?' <b class="x2">⚡x2 '+mmss(Math.ceil((S.boost-Date.now())/1000))+'</b>':''));
 setT('ess',S.essT?'🔮 '+fmt(S.ess):'');$('ess').classList.toggle('n',PK.some(p=>S.pk[p.k]<p.max&&S.ess>=p.cost[S.pk[p.k]])||PKR.some(p=>(S.pk[p.k]||0)<p.max&&S.ess>=pkrCost(S.pk[p.k]||0)));document.body.dataset.w=Math.min(3,S.wd); // colori dello scenario: laboratorio, spazio, vulcano

 const sc=spCost();setT('spawn',tr('spawn')+(S.pk.s?' '+E[S.pk.s]:'')+' 🪙 '+fmt(sc));$('spawn').disabled=S.c<sc;
 // Unione automatica: si sblocca per sempre con AM_COST Essenze (poi velocità e livello si potenziano con le monete)
 // Incubatrice automatica: si sblocca per sempre con AE_COST Essenze, poi i livelli (-0,5s ciascuno) si comprano con le monete
 if(!S.ae){setT('aeB',`<i>🐣</i><span><b>${tr('aeT')}</b><small>${tr('aeD')}</small></span><strong>🔮 ${AE_COST}</strong>`);$('aeB').disabled=S.ess<AE_COST}
 if(!S.am){setT('amB',`<i>🔄</i><span><b>${tr('amT')}</b><small>${tr('amD')}</small></span><strong>🔮 ${AM_COST}</strong>`);$('amB').disabled=S.ess<AM_COST}
 // Boost con un video: nella prima riga che cosa danno, nella seconda per quanto (o quanto vale); «Unione automatica» in corso mostra il tempo che resta
 {const l=Math.ceil((S.amAd-Date.now())/1000),m5='5 '+tr('min'),vb=(i,d)=>setT('a'+i,'<b>'+tr('a'+i)+'</b><small>'+d+'</small>');vb(1,m5);vb(2,'+'+m5+' 🪙');vb(3,l>0?'⏳ '+mmss(l):m5);$('a3').style.display=S.am?'none':''}
 const ma=S.am,cdl=Math.ceil((R.mallT-Date.now())/1000);$('mall').style.display=ma?'block':'none';setT('mall',tr('mall')+(cdl>0?' '+cdl+'s':''));$('mall').disabled=cdl>0;
 UP.forEach((u,i)=>{const l=S.up[u.k],m=l>=u.max,c=u.cost(l);
 setT('u'+i,`<i>${UPI[i]}</i><span><b>${tr('u'+i)} <em>${tr('lvl')} ${l}</em></b><small>${tr('u'+i+'d')}${upNow(u.k,l)}${u.k==='a'?' · '+amInt()+'s':''}${u.k==='m'?' · ≤ '+tr('lvl')+' '+amMax():''}</small></span><strong>${m?tr('max'):'🪙 '+fmt(c)}</strong>`);$('u'+i).disabled=m||S.c<c;$('u'+i).classList.toggle('mx',m)});
 // suggerimento sull'acquisto a raffica, finché non si è comprato abbastanza da conoscerlo
 txt('upsH',UP.reduce((s,u)=>s+S.up[u.k],0)<60?tr('holdH'):'');
 const pg=pgain(),ask=pg>0&&Date.now()<R.prC;$('pr').classList.toggle('r',ask);
 setT('pr',ask?`<b>⚠️ ${tr('prAsk')}</b><br><small>${tr('prAskD')}</small>`:`<b>${tr('pr')}</b><br><small>${tr('prd')}</small><br>${pg>0?tr('get')+' 🔮 '+fmt(pg)+'<br><small>'+tr('prPrev').replace('{a}',xf(essMult(S.essT+pg))).replace('{b}',xf(essMult(S.essT)))+'</small>':tr('need')+' ('+fmt(S.run)+'/'+fmt(pgN())+')'}`);$('pr').disabled=pg<1;
 const di=dailyInfo();$('tDaily').classList.toggle('n',di.can);$('tMis').classList.toggle('n',misNew());
 $('tCol').classList.toggle('n',colNew());$('tSet').classList.toggle('n',!S.lookN&&S.tut>=3&&S.bs>=5); // c'è lo stile da scegliere: finché non si aprono le impostazioni una volta
 if($('daily').classList.contains('on'))renderDaily();if($('mis').classList.contains('on'))renderMis();if($('col').classList.contains('on'))renderCol();
 if($('trop').classList.contains('on'))renderTr();if($('ups').classList.contains('on')&&upTab===2)renderTree();if($('ups').classList.contains('on')&&upTab===1)renderUb();
 if($('set').classList.contains('on'))renderSet();if($('stat').classList.contains('on'))renderStats();
 if($('ups').classList.contains('on'))upsTabs();if($('sqp').classList.contains('on'))renderSq(); // la squadra segue le unioni fatte intanto
 setT('tMute',S.sfxOn||S.musOn?'🔊':'🔇');if($('labV').classList.contains('on'))hint();
 drawTimers();drawB();renderGoal();gate();metaUi();shopUi();
 banner(!!document.querySelector('#ups.on,.ov.on:not(#ulp):not(#pull):not(#wb):not(#intro)'));$('app').classList.toggle('bnm',bannerGap())}
// Testo «🎁 Missioni» → icona sopra ed etichetta sotto (pulsanti in alto e barra di navigazione)
const lbl=(id,t)=>{$(id).querySelector('span').textContent=String(t).replace(/^\S+\s/,'')};
function applyLang(){document.documentElement.lang=R.lang;document.title=tr('gameT');lbl('n0',tr('n0'));lbl('n1',tr('n1'));lbl('n2',tr('n2'));
 lbl('tPor',tr('lb_por'));$('shopClose').textContent=tr('close');lbl('tPas',tr('lb_pas'));lbl('tExp',tr('lb_exp'));$('upsT').textContent=tr('ups');$('closeUps').textContent=tr('close');
 $('sqT').textContent=tr('sqT');$('sqClose').textContent=tr('close');lbl('tTr',tr('trb'));$('trT').textContent=tr('trT');$('trClose').textContent=tr('close');
 lbl('tDaily',tr('dly'));lbl('tMis',tr('lb_mis'));$('misT').textContent='📋 '+tr('misT');$('misClose').textContent=tr('close');lbl('tCol',tr('lb_col'));$('dT').textContent=tr('dT');$('cT').textContent=tr('colT');$('dClose').textContent=tr('close');$('cClose').textContent=tr('close');
 $('tmT').textContent=tr('introT');$('tmClose').textContent=tr('close');$('tExp').title=tr('expT');
 $('tMute').setAttribute('aria-label',tr('setAud'));$('tSet').setAttribute('aria-label',tr('setT').replace(/^\S+\s/,''));
 $('setT').textContent=tr('setT');$('setClose').textContent=tr('close');$('statT').textContent=tr('statT');$('statClose').textContent=tr('close');metaLang()}
UP.forEach((u,i)=>$('u'+i).onclick=()=>{const l=S.up[u.k],c=u.cost(l);if(l>=u.max||S.c<c)return;S.c-=c;S.up[u.k]++;prog('upg',1);sfx('claim');if(u.k==='c')draw();save();ui()});
$('aeB').onclick=()=>{if(S.ae||S.ess<AE_COST)return;S.ess-=AE_COST;S.ae=1;R.eggT=0;sfx('new');toast('🐣 '+tr('aeOn'),1);track('autoegg');save(true);ui()};
$('amB').onclick=()=>{if(S.am||S.ess<AM_COST)return;S.ess-=AM_COST;S.am=1;R.autoT=0;sfx('new');toast('🔄 '+tr('amOn'),1);track('automerge');save(true);ui()};
// Azzera quasi tutto: il primo tocco chiede conferma per 5 secondi, il secondo la fa. Si riparte dal livello più alto che la squadra di
// uova appena ricevuta può vincere (prima si restava al livello record e si perdeva a ripetizione per minuti)
$('pr').onclick=()=>{const p=pgain();if(p<1)return;if(Date.now()>=R.prC){R.prC=Date.now()+5000;sfx('err');ui();return}
 R.prC=0;setS(prestigeState(S,p));S.st=Math.min(S.st,winStage());prog('pr',1);track('prestige',{n:S.ach.pr,p});R.sel=-1;R.pB=0;R.pC=0;startFight();save(true);draw();ui();toast('🔮 +'+fmt(p));sfx('win');$('ups').classList.remove('on');inter('prestige')};
// Potenziamenti in tre schede: Laboratorio (monete, unione e incubatrice automatiche), Battaglia (monete: attacco, vita, bottino,
// critici, rigenerazione) ed Essenze (albero delle Essenze ed Evocazione oscura). Battaglia ed Essenze compaiono quando servono.
// upTab = id della scheda (0, 1, 2); la barra mostra solo quelle disponibili. Il CSS nasconde il resto con #ups[data-t].
let upTab=0;
const upAvail=()=>[0,...(Ul.has('bat')?[1]:[]),...(S.essT>0||Ul.has('pr')?[2]:[])];
const ubCan=()=>Ul.has('bat')&&UB.some(u=>ub(u.k)<u.max&&S.c>=u.cost(ub(u.k)));
const upDots=()=>[UP.some(u=>S.up[u.k]<u.max&&S.c>=u.cost(S.up[u.k])&&$('u'+UP.indexOf(u)).style.display!=='none')||(!S.am&&S.ess>=AM_COST)||(!S.ae&&S.ess>=AE_COST&&$('aeB').style.display!=='none'),
 ubCan(),pgain()>=1||PK.some(p=>S.pk[p.k]<p.max&&S.ess>=p.cost[S.pk[p.k]])||PKR.some(p=>(S.pk[p.k]||0)<p.max&&S.ess>=pkrCost(S.pk[p.k]||0))];
function upsTabs(){const av=upAvail();if(!av.includes(upTab))upTab=0;$('upsTabs').style.display=av.length>1?'':'none';$('ups').dataset.t=upTab;
 const d=upDots();if(av.length>1)tabs('upsTabs',av.map(k=>'<b>'+['🧪','⚔️','🔮'][k]+'</b><small>'+tr(['tbLab','tbBat','tbEss'][k])+'</small>'),av.indexOf(upTab),av.map(k=>d[k]));
 if(upTab===1)renderUb();if(upTab===2)renderTree()}
function openUps(){const av=upAvail();if(R.tabGo!==undefined){upTab=av.includes(R.tabGo)?R.tabGo:0;R.tabGo=undefined}else{const d=upDots();upTab=av[pickTab(Math.max(0,av.indexOf(upTab)),av.map(k=>d[k]))]}upsTabs();$('ups').classList.add('on')}
onTab('upsTabs',k=>{upTab=upAvail()[k]??0;sfx('tap');upsTabs()});
// Scheda Battaglia: valore attuale accanto a ogni potenziamento
const ubNow=k=>{const l=ub(k);return k==='a'||k==='h'||k==='g'?'+'+10*l+'%':k==='c'?Math.round(critC()*100)+'%':k==='d'?'×'+critD().toFixed(1):(regen()*100).toFixed(1)+'%/s'};
function renderUb(){setT('upsBat',UB.map(u=>{const l=ub(u.k),m=l>=u.max,c=u.cost(l);return '<button class="b'+(m?' mx':'')+'" data-k="'+u.k+'"'+(m||S.c<c?' disabled':'')+'><i>'+u.ic+'</i><span><b>'+tr('ub_'+u.k)+' <em>'+tr('lvl')+' '+l+'</em></b><small>'+tr('ub_'+u.k+'d')+' · '+ubNow(u.k)+'</small></span><strong>'+(m?tr('max'):'🪙 '+fmt(c))+'</strong></button>'}).join(''))}
$('upsBat').onclick=e=>{const b=e.target.closest('[data-k]');if(!b||b.disabled)return;const u=UB.find(x=>x.k===b.dataset.k);if(!u)return;const l=ub(u.k),c=u.cost(l);if(l>=u.max||S.c<c)return;
 S.c-=c;S.ub[u.k]=l+1;prog('upg',1);sfx('claim');track('ub_'+u.k);save();renderUb();ui()};
function show(v){['labV','batV'].forEach((id,i)=>{$(id).classList.toggle('on',i===v);$('n'+i).classList.toggle('on',i===v)});if(v===1){tutNext(3);track('first_battle')}ui()}
// Scheda ancora chiusa: dice cosa serve per aprirla
const navGo=(i,f)=>()=>{const k=NAVK[i];if(k&&!Ul.has(k)){sfx('err');toast('🔒 '+ulName(k)+' · '+rqTxt(Ul.UL.find(u=>u.k===k)),1);return}f()};
// Muto rapido (richiesto dalle piattaforme): spegne o riaccende insieme effetti e musica
$('tMute').onclick=()=>{const on=!(S.sfxOn||S.musOn);S.sfxOn=S.musOn=on?1:0;actx();aSync();save();ui()};
$('n0').onclick=()=>show(0);$('n1').onclick=navGo(1,()=>show(1));$('n2').onclick=navGo(2,openUps);
$('closeUps').onclick=()=>$('ups').classList.remove('on');
hold('ups','.b[id^=u]');hold('upsBat','[data-k]'); // tenere premuto un potenziamento compra più livelli di fila
export {ui,applyLang,show,rqTxt,ulName,ulShow};
