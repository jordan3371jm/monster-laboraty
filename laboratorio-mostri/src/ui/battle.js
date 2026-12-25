import {sfx} from '../audio.js';
import {$} from '../core/dom.js';
import {S} from '../core/state.js';
import {fmt,hueOf,ico} from '../core/util.js';
import {E} from '../data/config.js';
import {tr,trv} from '../data/text.js';
import {critC,critD,regen,faction,AUTO_T,EL,RETREAT,SK,SLAM_D,SLAM_T,SLAM_W,SQN,advM,eAtk,eEl,eEmo,eHp,elOf,isBoss,skOn,squad,stageReward,tAtk,tHp,trait,winStage} from '../game/combat.js';
import {earn} from '../game/economy.js';
import {save} from '../save.js';
import {burst,fx,setT,txt} from './common.js';
import {cName} from '../data/champs.js';
import {track} from '../analytics.js';
import {ui} from './hud.js';
import {prog} from './missions.js';
import {chest} from './rewards.js';
import {attack,coinFly} from './juice.js';
import {ci} from './meta.js';
import {levelDone,levelFail,levelStart} from '../platform.js';
import * as Ul from '../game/unlocks.js';
import {bossMul,bossStun,cdMul,goldMul,ivAdd,ivOn,leaders,psAdd,slamMul} from '../game/meta.js';

// dt = fino a quando il tocco dell'arena vale solo come schivata (non apre il pannello Squadra)
const F={eh:0,th:0,wait:0,st:0,dm:0,stun:0,sl:0,wn:false,dd:false,dt:0,nw:1,lose:0,cd:[0,0,0],rd:[0,0,0]};
['arena','en','team'].forEach(id=>$(id).addEventListener('animationend',e=>{if(['shake','enter','slam','hurt'].includes(e.animationName))e.currentTarget.classList.remove(e.animationName)}));
const en0=$('en');
const onB=()=>$('batV').classList.contains('on');
// Suoni del combattimento: muti finché un pannello copre l'arena (i colpi continuavano mentre si evocava al Portale)
const bs=n=>{if(!document.querySelector('.ov.on,#ups.on'))sfx(n)};
// Nome del nemico: quello della sua immagine («strega_caldera» → «Strega Caldera»), uguale in tutte le lingue come per i campioni
const eName=s=>{const x=eEmo(s);return typeof x==='string'&&x[0]==='@'?cName(x.slice(1)):''};
// Scritta grande nell'arena (vittoria, sconfitta, arriva il boss): sostituisce i messaggi che prima coprivano anche gli altri pannelli.
// Se si sta guardando un'altra schermata la battaglia va avanti in silenzio: cambia solo il numero del livello in alto.
// Alla fine dello scontro (w, l) spariscono anche i numeri dei danni: stanno nello stesso punto e rendevano illeggibile la scritta.
function say(h,c){if(!onB())return;const o=$('arena').querySelector('.say');if(o)o.remove();if(c==='w'||c==='l')$('arena').querySelectorAll('.dm:not(.sp)').forEach(e=>e.remove());const e=document.createElement('div');e.className='say '+c;e.innerHTML=h;$('arena').appendChild(e);setTimeout(()=>e.remove(),c==='a'?2500:1700)}
// Avviso del colpo del boss (.say.a): resta pieno al centro finché il colpo arriva o lo si schiva (lo toglie drawB, o subito chi tocca).
// Prima volava via come i numeri dei danni: si leggeva per un decimo di secondo, mentre per schivare ce ne sono SLAM_W
const noAv=()=>{const a=$('arena').querySelector('.say.a');if(a)a.remove()};
function startFight(){F.st=S.st;if(!S.fm&&S.st>=S.bs&&Ul.has('bat'))levelStart(S.st);F.eh=eHp(S.st);F.th=tHp();F.wait=0;F.dm=0;F.stun=0;F.sl=0;F.wn=false;F.dd=false;F.nw=1;
 if(isBoss(S.st))F.stun=bossStun(); // Leone Reale: il boss parte stordito
 $('en').classList.remove('die');fx($('en'),'enter');if(isBoss(S.st)){fx($('arena'),'shake');if(onB()){bs('boss');say('<small>👑 '+tr('boss')+'</small>'+eName(S.st),'k')}}}
function hitFx(d,sp,crit){if(!onB())return;const e=document.createElement('div');e.className='dm'+(crit?' crit':sp?' sp':'');e.textContent=sp?sp:'-'+fmt(d);e.style.left=(35+Math.random()*30)+'%';e.style.top='32%';if(sp&&!crit){const u=[...$('arena').querySelectorAll('.dm.sp')].map(x=>+x.style.getPropertyValue('--n'));let r=0;while(u.includes(r))r++;e.style.setProperty('--n',r)}$('arena').appendChild(e);setTimeout(()=>e.remove(),950);const n=$('en');n.classList.remove('hit');void n.offsetWidth;n.classList.add('hit')}
function cast(i,pw){const a=tAtk(),h=tHp();prog('ability',1);S.ach.ab++;F.cd[i]=SK[i].cd*(1-.08*S.pk.a)*cdMul();F.rd[i]=0;
 if(i===0){const d=a*5*pw;F.eh-=d;hitFx(d,'🔥 '+tr('sk0')+' -'+fmt(d))}
 else if(i===1){const c=h*.35*pw;F.th=Math.min(h,F.th+c);hitFx(0,'💧 '+tr('sk1')+' +'+fmt(c))}
 else{F.stun=Math.max(F.stun,3.5*pw);hitFx(0,'🌿 '+tr('sk2')+' 💫')}
 if(onB()){fx($('arena'),'shake');bs('ab')}}
function fight(dt){
 if(F.wait>0){F.wait-=dt;if(F.wait<=0)startFight();return}
 if(F.st!==S.st)startFight();
 const a=tAtk(),h=tHp();if(a<=0)return;
 if(F.th>h)F.th=h;
 const s=S.st,tt=trait(s),mx=eHp(s),m=tt==='armor'?.7:1;
 const cr=Math.random()<critC(),d=a*dt*m*(tt==='boss'?bossMul():1)*(cr?critD():1);F.eh-=d;F.dm+=d;if(cr)F.cr=1; // colpo critico (potenziamenti 🎯 e 💥)
 if(regen()>0)F.th=Math.min(h,F.th+h*regen()*dt);
 if(F.stun>0)F.stun-=dt;
 else{F.th-=eAtk(s)*(tt==='boss'&&F.eh<mx*.5?1.3:1)*dt;if(tt==='heal')F.eh=Math.min(mx,F.eh+mx*.025*dt)}
 // Colpo a terra del boss: avviso SLAM_W secondi prima; chi tocca l'arena lo schiva (e stordisce il boss 2s), altrimenti la squadra perde SLAM_D della vita
 if(tt==='boss'){F.sl+=dt;
  if(!F.wn&&F.sl>=SLAM_T-SLAM_W){F.wn=true;F.dd=false;if(onB()){say('⚠️ '+tr('slamW'),'a');bs('boss')}}
  if(F.sl>=SLAM_T){F.sl=0;F.wn=false;fx($('en'),'slam');fx($('arena'),'shake');
   if(F.dd){F.stun=Math.max(F.stun,2);if(onB()){hitFx(0,'💨 '+tr('dodge'));bs('claim')}}
   else{if(F.stun<=0)F.th-=h*SLAM_D*slamMul();if(onB())bs('slam')}
   F.dd=false}}
 for(let i=0;i<3;i++){if(!skOn(i)){F.rd[i]=0;continue}
  if(F.cd[i]>0)F.cd[i]-=dt;
  else if(i===1&&F.th>h*.8)F.rd[i]=0; // la cura automatica parte solo se la squadra è ferita
  else if((F.rd[i]+=dt)>=AUTO_T)cast(i,.6)}
 if(F.dm>=a*.9){hitFx(F.dm,F.cr?'💥 '+fmt(F.dm):0,F.cr);if(onB()){bs('hit');attack()}F.dm=0;F.cr=0}
 if(F.eh<=0){const rw=Math.floor(stageReward(s)*goldMul()*(ivOn()?2:1));earn(rw);ivAdd(s,isBoss(s));psAdd(1,'w');if(isBoss(s)&&s>=S.bs&&!S.fm)psAdd(15); // invasione: monete x2 e punti; PE del pass
 S.ach.wn++;prog('win',1);if(onB()){say(trv('win')+'<b>🪙 +'+fmt(rw)+'</b>','w');bs('win');burst($('arena'),isBoss(s)?['🪙','✨','⭐']:['✨'],isBoss(s)?16:5);$('en').classList.add('die');coinFly($('en'),isBoss(s)?10:4)}if(S.ach.wn===1)track('first_win');if([5,10,20,30,40].includes(s))track('stage_'+s);prog('winEl',1,eEl(s));const first=s>=S.bs&&!S.fm;if(first)levelDone(s);F.lose=0;if(!S.fm){S.st++;if(S.st>S.bs)S.bs=S.st}fx($('stg'),'bump');save();F.wait=1;if(isBoss(s)&&first)chest()}
 else if(F.th<=0){if(s>=S.bs&&!S.fm)levelFail(s);F.wait=2.5;let t=trv('lose');
  // dopo RETREAT sconfitte di fila si torna al livello più alto che la squadra può vincere (non solo a quello prima: dopo l'Evocazione
  // oscura o con mostri più deboli si perdeva per decine di livelli di seguito), poi si risale da soli
  if(++F.lose>=RETREAT&&s>1){F.lose=0;S.st=winStage(s-1);t=tr('retreat').replace('{n}',S.st)}
  if(onB()){say(t,'l');bs('lose');fx($('team'),'hurt')}}}
function drawB(){const s=S.st,b=isBoss(s),tt=trait(s);setT('stg',(ivOn()?'🔥 ':'⚔️ ')+'<span>'+tr('stage')+' </span>'+s+(S.bs>s?' · 🏁'+S.bs:'')); // <span>: la parola «Livello» si nasconde sugli schermi stretti
 if(!onB())return;
 en0.classList.toggle('warn',F.wn&&b);if(!F.wn||F.dd||!b)noAv();
 setT('fmB',S.fm?tr('fmOn'):tr('fmOff'));$('fmB').classList.toggle('g',!!S.fm);$('stPrev').disabled=s<=1;$('stNext').disabled=s>=S.bs;
 setT('en','<i>'+ico(eEmo(s))+'</i>');const en=$('en');en.classList.toggle('big',b);
 en.classList.toggle('enraged',b&&F.eh<eHp(s)*.5);['fast','armor','heal'].forEach(c=>en.classList.toggle(c,tt===c));
 $('arena').classList.toggle('bossA',b);$('arena').dataset.el=eEl(s);
 // in alto: elemento e nome del nemico, passi verso il prossimo boss (4 livelli + 👑); sotto la barra della vita, caratteristica e stordimento
 const p=(s-1)%5;setT('tag','<i>'+EL[eEl(s)]+'</i><b>'+eName(s)+'</b><span class="bps" title="'+(b?tr('boss'):tr('toBoss').replace('{n}',4-p))+'">'+[0,1,2,3].map(k=>'<i class="'+(k<p?'on':k===p?'cu':'')+'"></i>').join('')+'<em'+(b?' class="cu"':'')+'>👑</em></span>');
 setT('trt',(b?'<span class="k">👑 '+tr('boss')+'</span>'+(F.eh<eHp(s)*.5?'<span class="r">'+tr('enr')+'</span>':''):tt!=='n'?'<span>'+tr('t_'+tt)+'</span>':'')+(F.stun>0?'<span class="s">💫</span>':''));
 txt('enm',fmt(Math.max(F.eh,0))+' / '+fmt(eHp(s)));
 const ew=Math.max(0,F.eh/eHp(s)*100)+'%',eb=$('eh');if(F.nw)eb.classList.add('nt');$('ehb').style.width=ew;eb.style.setProperty('--g',ew); // --g: barra «fantasma» che segue in ritardo
 if(F.nw){F.nw=0;void eb.offsetWidth;eb.classList.remove('nt')} // nemico nuovo: la barra è subito piena (prima si riempiva piano mentre il numero era già al massimo)
 const h=tHp(),tw=h?Math.max(0,Math.min(1,F.th/h))*100+'%':'0%';$('thb').style.width=tw;$('th').style.setProperty('--g',tw);$('th').classList.toggle('low',h>0&&F.th<h*.3);txt('thn',h?'❤️ '+fmt(Math.max(F.th,0))+' / '+fmt(h):'');
 // abilità: si vedono solo quelle sbloccate (niente riga di lucchetti all'inizio)
 let any=0;for(let i=0;i<3;i++){const on=skOn(i),k=$('sk'+i),rdy=on&&F.cd[i]<=0&&F.wait<=0;if(on)any=1;
  k.style.display=on?'':'none';k.classList.toggle('lock',!on);k.classList.toggle('rdy',rdy);k.firstChild.style.width=on?(F.cd[i]>0?(1-F.cd[i]/(SK[i].cd*(1-.08*S.pk.a)*cdMul()))*100:100)+'%':'0%';
  setT('skl'+i,on?(F.cd[i]>0?'<u>'+Math.ceil(F.cd[i])+'s</u>':'')+'<em>'+SK[i].ic+'</em><span>'+tr('sk'+i)+'</span>':'🔒 '+EL[i])}
 $('sks').style.display=any?'':'none';setT('skh',any&&S.ach.ab<25?tr('skHint'):''); // il suggerimento serve solo le prime volte
 setT('team',(leaders().length?'<span class="ldr">'+leaders().map(i=>ci(i)).join('')+'<sup>👑</sup></span>':'')+(squad().map(t=>{const m=advM(elOf(t),eEl(s));return'<span class="m'+(m>1?' up':m<1?' dn':'')+'" style="--h:'+hueOf(t)+'">'+E[t-1]+'<sup>'+EL[elOf(t)]+'</sup></span>'}).join('')||'<span class="nt0">'+tr('noteam')+'</span>')+'<small class="ed">✏️ '+(S.sq.length?tr('sqMan'):tr('sqAutoL'))+'</small>');
 txt('ts','⚔️ '+tr('atk')+' '+fmt(tAtk(),1)+'/s  ·  🎯 '+Math.round(critC()*100)+'% ×'+critD().toFixed(1)+(regen()>0?'  ·  💚 '+(regen()*100).toFixed(1)+'%/s':'')+'  ·  +'+Math.round(3*(S.bs-1))+'% '+tr('stb')+(faction()>1?'  ·  🔰 '+tr('facB')+' +'+Math.round((faction()-1)*100)+'%':''))}
function renderSq(){const sq=squad(),cnt={};S.g.filter(Boolean).forEach(t=>cnt[t]=(cnt[t]||0)+1);sq.forEach(t=>cnt[t]--);
 const chip=(t,a,x,sm)=>'<button class="sqc f" data-a="'+a+'" '+x+' style="--h:'+hueOf(t)+'"><i>'+E[t-1]+'</i><small>'+sm+'</small></button>';
 let h='<div class="cs">'+tr('sqD')+'</div><div class="sqs">'+Array.from({length:SQN},(_,i)=>sq[i]?chip(sq[i],'rm','data-i="'+i+'"',EL[elOf(sq[i])]):'<div class="sqc"></div>').join('')+'</div>'
 +'<div class="dh">'+tr('sqAv')+'</div><div class="sqs av">'+Object.keys(cnt).map(Number).filter(t=>cnt[t]>0).sort((a,b)=>b-a).map(t=>chip(t,'add','data-t="'+t+'"',EL[elOf(t)]+' ×'+cnt[t])).join('')+'</div>'
 +'<button class="b'+(S.sq.length?'':' g')+'" data-a="auto">'+tr('sqAuto')+'</button>';
 setT('sqB',h)}
$('team').onclick=()=>{if(F.wn||Date.now()<F.dt)return;renderSq();$('sqp').classList.add('on')}; // durante l'avviso del boss il tocco è una schivata
$('sqClose').onclick=()=>$('sqp').classList.remove('on');
$('sqB').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,sq=squad();
 if(a==='auto')S.sq=[];
 else if(a==='rm'){sq.splice(+b.dataset.i,1);S.sq=sq}
 else if(a==='add'&&sq.length<SQN)S.sq=[...sq,+b.dataset.t];
 sfx('tap');save();renderSq();ui()};
$('arena').addEventListener('pointerdown',()=>{if(F.wn){F.dt=Date.now()+700;if(!F.dd){F.dd=true;noAv();if(onB())sfx('tap')}}});
const goStage=d=>{S.st=Math.max(1,Math.min(S.bs,S.st+d));if(d<0)S.fm=1;F.lose=0;sfx('tap');save();drawB()};
$('stPrev').onclick=()=>goStage(-1);$('stNext').onclick=()=>goStage(1);
$('fmB').onclick=()=>{S.fm=S.fm?0:1;sfx('tap');save();drawB()};
for(let i=0;i<3;i++)$('sk'+i).onclick=()=>{if(!skOn(i)||F.cd[i]>0||F.wait>0)return;cast(i,1);drawB()};
export {F,onB,startFight,fight,drawB,renderSq};
