import {sfx,toggleAudio} from '../audio.js';
import {$} from '../core/dom.js';
import {R,S,def,setS} from '../core/state.js';
import {LANGN,LANGS,tr} from '../data/text.js';
import {save} from '../save.js';
import {startFight} from './battle.js';
import {onTab,setT,tabs,toast} from './common.js';
import {applyLang,show,ui} from './hud.js';
import {draw} from './lab.js';
import {dayCheck} from './missions.js';
import {openStats} from './stats.js';
import {tutDraw} from './tutorial.js';
import {initAnalytics,track} from '../analytics.js';
import {authorize,player,social,socials} from '../platform.js';
import {defCh} from '../game/meta.js';
import {LOOKS} from '../data/config.js';
import {iconURI} from './icons.js';
import {applyLook} from './look.js';

// Account (salvataggio nel cloud) e condivisione: solo i pulsanti che la piattaforma supporta davvero
const SOCI={share:'📤',addToHomeScreen:'📲',addToFavorites:'⭐',rate:'👍',inviteFriends:'👥',joinCommunity:'💬'};
function platHtml(){const p=player(),so=socials();let h='';
 if(p&&p.can)h+='<div class="dh">'+tr('setAcc')+'</div>'+(p.on?'<div class="rw"><span>👤 '+tr('logged').replace('{n}',p.name||'✓')+'</span><b>☁️</b></div>':'<button class="b g" data-a="login">👤 '+tr('login')+'</button>');
 if(so.length)h+='<div class="dh">'+tr('setSoc')+'</div><div class="lgs">'+so.map(f=>'<button class="b" data-a="soc" data-v="'+f+'">'+SOCI[f]+' '+tr('so_'+f)+'</button>').join('')+'</div>';
 return h}
// Stile del gioco: tre schede con l'uovo (public/mon/stili.webp) e qualche icona già disegnati in quello stile, così si vede prima di scegliere
const lookHtml=()=>'<div class="dh">'+tr('setLook')+'</div><div class="stys">'+LOOKS.map((l,k)=>'<button class="sty '+l+(S.look===k?' on':'')+'" data-a="look" data-v="'+k+'"><i style="--k:'+k+'"></i><span>'
 +['gift','orb','coin'].map(n=>'<u style="background-image:'+iconURI(n,l).replace(/"/g,'&quot;')+'"></u>').join('')+'</span><b>'+tr('lk'+k)+'</b></button>').join('')+'</div>';
// Due schede: Gioco (stile, lingua, audio, statistiche) e Account (cloud, social, dati)
let tab=0;
function renderSet(){const on=k=>S[k]?' g':'';
 tabs('setTabs',['🎮','👤'].map((ic,k)=>'<b>'+ic+'</b><small>'+tr(['tbGame','tbAcc'][k])+'</small>'),tab);
 if(tab)return setT('setB',(platHtml()||'')+'<div class="dh">'+tr('setData')+'</div>'
 +(R.rs?'<div class="dc">'+tr('rsAsk')+'</div><div class="row"><button class="b r" data-a="rsOk">'+tr('rsYes')+'</button><button class="b" data-a="rsNo">'+tr('rsNo')+'</button></div>':'<button class="b" data-a="rs">'+tr('rsBtn')+'</button>'));
 setT('setB',lookHtml()+'<div class="dh">'+tr('setLang')+'</div><div class="lgs">'+LANGS.map(l=>'<button class="b'+(R.lang===l?' g':'')+'" data-a="lang" data-v="'+l+'">'+LANGN[l]+'</button>').join('')+'</div>'
 +'<div class="dh">'+tr('setAud')+'</div><div class="row"><button class="b'+on('sfxOn')+'" data-a="au" data-v="sfxOn">'+(S.sfxOn?'🔊':'🔇')+' '+tr('setSfx')+'</button><button class="b'+on('musOn')+'" data-a="au" data-v="musOn">'+(S.musOn?'🎵':'🔇')+' '+tr('setMus')+'</button></div>'
 +'<button class="b" data-a="stat">'+tr('setStat')+'</button>')}
// Azzeramento: riparte da zero ma tiene lingua, audio e stile scelti; il tutorial ricomincia.
function resetSave(){const x=def(),ps=S.ch&&S.ch.ps;['lp','sfxOn','musOn','look','lookN','iap'].forEach(k=>x[k]=S[k]); // gli acquisti fatti con soldi veri restano…
 if(ps&&ps.prem){x.ch=defCh();Object.assign(x.ch.ps,{o:ps.o,s:ps.s,prem:1})} // …anche il Premium del Pass, per la sua stagione
 setS(x);clearTimeout(R.ulT);
 Object.assign(R,{sel:-1,trC:0,mallT:0,autoT:0,eggT:0,evK:null,offA:0,pO:0,pS:0,pB:0,pC:0,chR:null,rs:0,colSel:0,wbInter:'',ulq:[],ulT:0,oA:0,pE:0,pH:0,expCh:-1,chSel:-1,gearSl:-1,twRes:null,cmb:0,cmbT:0,adPend:0,adCd:0,adCl:0,bell:-1,prC:0});$('ev').style.display='none';$('wb').classList.remove('on');
 initAnalytics();dayCheck();startFight();tutDraw();draw();show(0);save(true);toast(tr('rsDone'))} // show(0): dalla Battaglia si torna al laboratorio (la Battaglia è di nuovo chiusa: senza menu si restava bloccati)
const closeSet=()=>{R.rs=0;$('set').classList.remove('on')};
onTab('setTabs',k=>{tab=k;R.rs=0;sfx('tap');renderSet()});
$('tSet').onclick=()=>{R.rs=0;tab=0;if(!S.lookN){S.lookN=1;save()}renderSet();$('set').classList.add('on');ui()};$('setClose').onclick=closeSet;
$('setB').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
 if(a==='lang'){R.lang=v;S.lp=v;applyLang();tutDraw();save()}
 else if(a==='look'){S.look=+v;applyLook();sfx('tap');save();track('look_'+LOOKS[S.look])}
 else if(a==='au')toggleAudio(v);
 else if(a==='stat'){closeSet();openStats();return}
 else if(a==='login'){authorize().then(()=>{save(true);toast('☁️ '+tr('loginOk'),1);track('login');renderSet()}).catch(()=>{});return}
 else if(a==='soc'){social(v,v==='share'?{text:tr('shareTxt')}:undefined).then(()=>track('social_'+v)).catch(()=>{});return}
 else if(a==='rs'){R.rs=1;sfx('tap')}
 else if(a==='rsNo')R.rs=0;
 else if(a==='rsOk'){closeSet();resetSave();return}
 renderSet();ui()};
export {renderSet};
