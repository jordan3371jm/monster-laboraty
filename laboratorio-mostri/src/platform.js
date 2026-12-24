import {AU} from './audio.js';
import {R,S} from './core/state.js';
import {give,incBase} from './game/economy.js';
import {addT,ch,psBuy,psCheck} from './game/meta.js';
const passOn=()=>{psCheck();return!!ch().ps.prem};

// ---- Playgama Bridge: tutte le chiamate alla piattaforma passano da qui ----
// Senza Bridge (in locale, o se non si è inizializzato) ogni funzione non fa nulla e restituisce un valore neutro.
const B=()=>R.inited&&window.bridge?window.bridge:null;
const safe=(f,d)=>{try{const b=B();return b?f(b):d}catch(e){return d}};
const later=p=>{try{Promise.resolve(p).catch(()=>{})}catch(e){}};
const msg=(m,o)=>safe(b=>later(b.platform.sendMessage(m,o)));

// gameplay_started / gameplay_stopped: si gioca quando la pagina è visibile, non in pausa e senza pubblicità aperte
// In pausa o con una pubblicità a schermo si ferma anche ciò che è solo decorativo: classe .pz (style.css) e sfondo (juice.js)
let play=null;
function syncPlay(){const stop=!!(R.PZ||AU.ad),on=!!(window.__ready&&!stop&&!document.hidden);document.documentElement.classList.toggle('pz',stop);if(on===play)return;play=on;msg(on?'gameplay_started':'gameplay_stopped')}

// Livelli di battaglia: solo il livello record (il farm e le ripetizioni dopo una sconfitta non mandano messaggi doppi)
const lv={s:0,f:0};
function levelStart(s){if(lv.s===s)return;lv.s=s;lv.f=0;msg('level_started',{level:s,world:S.wd})}
function levelDone(s){msg('level_completed',{level:s,world:S.wd});lbScore()}
function levelFail(s){if(lv.f===s)return;lv.f=s;msg('level_failed',{level:s,world:S.wd})}

// Trofei → obiettivi della piattaforma (dove esistono) e messaggio player_got_achievement
function achieve(id){msg('player_got_achievement',{achievement:id});safe(b=>{const a=b.achievements;if(a&&a.isSupported!==false&&a.unlock)later(a.unlock(id))})}

// Classifica «best_stage» (livello record), solo sulle piattaforme che ne hanno una
let lbLast=0;
function lbScore(){safe(b=>{const l=b.leaderboards;if(!l||!l.type||l.type==='not_available'||S.bs<=lbLast)return;lbLast=S.bs;later(l.setScore('best_stage',S.bs))})}

// Analytics della piattaforma (oltre a quelle salvate nel gioco, vedi analytics.js)
function aSend(ev,d){safe(b=>{if(b.analytics&&typeof b.analytics.send==='function')b.analytics.send(ev,d&&typeof d==='object'?d:{})})}

// ---- Video con premio: dove la piattaforma dice di non averli (isRewardedSupported falso) i pulsanti 📺 e i testi che ne parlano non si vedono.
// Senza Bridge (in locale, o finché non arriva) restano: chi li tocca riceve l'avviso «nessuna pubblicità».
const adOk=()=>safe(b=>b.advertisement.isRewardedSupported!==false,true);
// Interstitial: senza Bridge, dove la piattaforma non li ha o con «Niente pubblicità» non parte nemmeno il conto alla rovescia
const interOk=()=>!S.iap.na&&safe(b=>b.advertisement.isInterstitialSupported!==false,false);

// ---- Banner (advanced banners, posizioni in playgama-bridge-config.json) ----
// Solo dove non coprono il gioco: in orizzontale (PC, tablet) nell'angolo in basso a sinistra, sotto la barra laterale che lì è vuota;
// in verticale solo dentro i pannelli (Potenziamenti, Missioni…), in fondo, nello spazio che il CSS tiene libero (#app.bnm, vedi bannerGap).
// Niente banner durante il tutorial né per chi ha comprato «Niente pubblicità». Durante video e interstitial li nasconde l'SDK.
let bnr=null;
function banner(menu){const want=S.tut<3||S.iap.na?'':menu?'menu':'main';if(want===bnr)return;bnr=want;
 safe(b=>{const a=b.advertisement;if(!a||!a.isAdvancedBannersSupported)return;
  if(want)a.showAdvancedBanners(want);else a.hideAdvancedBanners()})}
// In verticale il fondo dei pannelli resta sempre libero per il banner, che arrivi subito, tardi o mai: «Chiudi» non ci finisce sotto e non si
// sposta. Prima lo spazio si apriva dopo la comparsa del banner, e mai se il gioco andava in pausa per un tocco finito sulla pubblicità.
const bannerGap=()=>S.tut>=3&&!S.iap.na&&innerHeight>innerWidth&&!!safe(b=>b.advertisement.isAdvancedBannersSupported,false);

// ---- Acquisti nel gioco ----
// Gli id devono esistere anche nel pannello sviluppatore di Playgama e in playgama-bridge-config.json («payments»).
// perm = acquisto permanente (si ripristina a ogni avvio con getPurchases); gli altri si consumano dopo la consegna.
const PROD={
 starter_pack:{ic:'🎁',t:30,e:30,h:4,perm:'st'},
 tickets_10:{ic:'🎫',t:10},tickets_60:{ic:'🎫',t:60},tickets_150:{ic:'🎫',t:150},
 ess_10:{ic:'🔮',e:10},ess_60:{ic:'🔮',e:60},ess_150:{ic:'🔮',e:150},
 coins_12h:{ic:'🪙',h:12},coins_24h:{ic:'💰',h:24},income_x2:{ic:'📈',perm:'x2'},
 pass_premium:{ic:'🎟️',pass:1}}; // pass: Premium del Pass stagionale per la stagione in corso (si ricompra a ogni stagione)
// (S.iap.na, il vecchio «Niente pubblicità», non è più in vendita ma resta valido per chi lo avesse)
const payOn=()=>safe(b=>!!(b.payments&&b.payments.isSupported),false);
async function catalog(){if(!payOn())return[];try{const c=await B().payments.getCatalog();return(Array.isArray(c)?c:[]).filter(p=>p&&PROD[p.id]&&p.price!=null&&!/undefined|NaN/.test(String(p.price)))}catch(e){return[]}} // solo i prodotti con un prezzo vero (creati nel pannello)
const owned=id=>{const p=PROD[id];return!!(p&&(p.perm&&S.iap[p.perm]||p.pass&&passOn()))};
// Codici di un acquisto, dal più preciso: l'orderId da solo non basta (il simulatore di Playgama restituisce sempre lo stesso) e la piattaforma
// può ridarne altri quando rilegge gli acquisti, quindi si ricordano tutti (quelli lunghissimi accorciati: finiscono nel salvataggio)
const codes=p=>[p.purchaseToken,p.externalId,p.orderId].filter(Boolean).map(k=>{k=String(k);return k.length>80?k.slice(0,40)+k.slice(-40):k});
// Consegna. I permanenti una volta sola (flag in S.iap). I consumabili sempre, se sono appena stati pagati (fresh); quelli rimasti in sospeso,
// riletti all'avvio, solo se non risultano già consegnati (S.iap.got)
function grant(id,pur,fresh){const p=PROD[id];if(!p)return null;
 if(p.perm){if(S.iap[p.perm])return null;S.iap[p.perm]=1}
 else{const k=codes(pur||{}),g=S.iap.got;if(!fresh&&k.length&&g.includes(k[0]))return null;for(const x of k)if(!g.includes(x))g.push(x);while(g.length>60)g.shift()}
 const c=p.h?Math.max(incBase()*3600*p.h,1000*p.h):0;give(c,p.e||0);addT(p.t||0);if(p.pass)psBuy();return{...p,c}}
// Ordine obbligato: consegna → salvataggio arrivato alla piattaforma (sure = saveSure) → consumo, uno alla volta. Se la pagina si chiude nel mezzo
// l'acquisto resta in sospeso e all'avvio dopo si riprende da lì. Prima si consumava subito: chiudendo in quel momento si perdeva un oggetto già pagato
const maxT=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
async function settle1(list,sure){try{if(!await sure())return}catch(e){return}
 for(const p of list)if(!PROD[p.id].perm)try{await maxT(Promise.resolve(B().payments.consumePurchase(p.id)),8000)}catch(e){}}
let turn=Promise.resolve();const settleBuy=(list,sure)=>turn=turn.then(()=>settle1(list,sure)); // in fila, anche quelli dell'avvio con un acquisto nuovo: l'SDK unisce i consumi contemporanei
// Restituisce ciò che ha consegnato; .done si risolve quando l'acquisto è salvato e consumato (fino ad allora non se ne fa un altro)
// Mai insieme a un video: né mentre si carica (R.pend) né con una pubblicità a schermo (AU.ad); e un pagamento per volta (R.buy = inizio):
// l'SDK a un secondo darebbe la risposta del primo
async function buy(id,sure){if(!payOn()||!PROD[id]||owned(id)||R.pend||AU.ad||R.buy)return null;
 let pur;R.buy=Date.now();try{pur={...await B().payments.purchase(id),id}}finally{R.buy=0}const g=grant(id,pur,1);return g&&{...g,done:settleBuy([pur],sure)}}
// All'avvio: ripristina i permanenti e consegna i consumabili rimasti in sospeso (pagati ma non consumati)
async function restore(sure){if(!payOn())return[];let list=[];try{list=await B().payments.getPurchases()}catch(e){return[]}
 const out=[],mine=(Array.isArray(list)?list:[]).filter(p=>p&&PROD[p.id]);for(const p of mine){const g=grant(p.id,p);if(g)out.push(g)}
 if(out.length||mine.some(p=>!PROD[p.id].perm))settleBuy(mine,sure);return out}

// ---- Notifiche (Bridge «notifications»): la piattaforma le mostra quando il giocatore è uscito dal gioco ----
// Oggi le supporta solo MSN (su Playgama e quasi ovunque isSupported è false): senza supporto non succede nulla e restano
// la campanella e il pallino dentro il gioco. Gli id sono mappati nel config (notifications: exp_ready, egg_ready).
// Annullare non è supportato da nessuna piattaforma: si programmano solo notifiche sicure (fine di un timer appena partito).
const notifOn=()=>safe(b=>!!(b.notifications&&b.notifications.isSupported),false);
function notify(id,title,description,delaySec){if(!notifOn())return;safe(b=>later(b.notifications.schedule({id,title:String(title).slice(0,60),description:String(description).slice(0,200),delaySeconds:Math.max(60,Math.min(604800,Math.round(delaySec))),payload:id})))}
// Il gioco è stato aperto da una notifica? (platform.payload) → id della notifica o ''
const launchPayload=()=>safe(b=>String(b.platform&&b.platform.payload||''),'');

// ---- Account e social ----
const player=()=>safe(b=>{const p=b.player;return p?{can:!!p.isAuthorizationSupported,on:!!p.isAuthorized,name:p.name||''}:null},null);
const authorize=()=>safe(b=>Promise.resolve(b.player.authorize()),null)||Promise.reject();
const SOC=[['share','isShareSupported'],['addToHomeScreen','isAddToHomeScreenSupported'],['addToFavorites','isAddToFavoritesSupported'],['rate','isRateSupported'],['inviteFriends','isInviteFriendsSupported'],['joinCommunity','isJoinCommunitySupported']];
const socials=()=>safe(b=>b.social?SOC.filter(([f,k])=>b.social[k]&&typeof b.social[f]==='function').map(([f])=>f):[],[]);
const social=(f,o)=>safe(b=>Promise.resolve(b.social[f](o)),null)||Promise.reject();

export {notify,notifOn,launchPayload,adOk,interOk,banner,bannerGap,msg,syncPlay,levelStart,levelDone,levelFail,achieve,lbScore,aSend,PROD,payOn,catalog,owned,buy,restore,grant,player,authorize,socials,social};
