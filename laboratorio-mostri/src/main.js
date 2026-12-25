import {AU,aSync,actx} from './audio.js';
import {$,sleep} from './core/dom.js';
import {K} from './data/config.js';
import {R,S} from './core/state.js';
import {tick} from './loop.js';
import {lateLoad,load,save} from './save.js';
import {startFight} from './ui/battle.js';
import {applyLang,ui} from './ui/hud.js';
import {draw} from './ui/lab.js';
import {dailyInfo,dayCheck,openDaily} from './ui/missions.js';
import {drawTimers,openIntro,openTm} from './ui/timers.js';
import {ordersExpire} from './game/timers.js';
import {tutDraw} from './ui/tutorial.js';
import {initAnalytics} from './analytics.js';
import {LANGS,pickLang} from './data/text.js';
import {has,ulMigrate} from './game/unlocks.js';
import {launchPayload,lbScore,syncPlay} from './platform.js';
import {initShop} from './ui/shop.js';

import './style.css';
import {initIcons} from './ui/icons.js';
import {applyLook} from './ui/look.js';
import {initMonsters} from './ui/monsters.js';
import {bootProgress,bootShow,preWait,preload} from './preload.js';
import {ch as chState,form} from './game/meta.js';

initMonsters();initIcons();

// Salvataggio periodico e sincronizzazione audio
setInterval(()=>save(),5000);
addEventListener('visibilitychange',()=>{if(document.hidden){ordersExpire();save(true)}else drawTimers();aSync();syncPlay()});
addEventListener('pointerdown',()=>{R.lastTap=R.press=Date.now();actx();aSync()});
// R.press = da quando il dito è giù (0 = nessuno). Niente pointercancel: arriva quando si comincia a scorrere una lista, con il dito ancora giù
for(const e of ['pointerup','touchend','touchcancel'])addEventListener(e,()=>{R.lastTap=Date.now();R.press=0});
// Regole delle piattaforme: niente menu del tasto destro, niente zoom (pizzico, Ctrl+rotella) e i tasti non fanno scorrere la pagina
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false});
for(const e of ['gesturestart','gesturechange'])addEventListener(e,ev=>ev.preventDefault());
// (la barra spaziatrice su un pulsante selezionato con Tab invece lo deve premere)
addEventListener('keydown',e=>{const el=e.target;if(e.key===' '&&el.closest&&el.closest('button'))return;
 if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End'].includes(e.key)&&!/INPUT|TEXTAREA/.test(el.tagName))e.preventDefault()});
// PC: un clic sullo sfondo scuro intorno alla finestra chiude quella più in alto. Niente tasto Esc: Playgama lo vieta (1.5.2), serve al browser
// per uscire dallo schermo intero. Si preme il suo stesso pulsante di chiusura, così valgono le stesse regole (premio del bentornato riscosso, evocazione rivelata, sblocco successivo in coda…)
const TOPW=[['ulp','#ulp'],['pull','#pull [data-a=ok]'],['wb','#wb [data-a=wc]'],['intro','#introOk']];
function closeTop(){for(const[id,q]of TOPW)if($(id).classList.contains('on')){const b=document.querySelector(q);if(b)b.click();return}
 const o=[...document.querySelectorAll('.ov.on,#ups.on')].pop(),b=o&&o.querySelector(':scope>button.b:last-child');if(b)b.click()}
$('app').addEventListener('click',e=>{if(e.target===e.currentTarget)closeTop()});
// L'app (o il browser del telefono) può chiudere la pagina senza visibilitychange: salvo anche qui
for(const e of ['pagehide','freeze','beforeunload'])addEventListener(e,()=>save(true));

// Prima il Bridge, poi il gioco: lo aspetto al massimo 5s (subito se il caricamento fallisce, es. offline) e initialize() al massimo 6s.
// Se arriva più tardi (rete lenta, app di Playgama) non lo perdo: lateBridge() lo collega appena c'è e recupera il salvataggio della piattaforma.
const waitBridge=ms=>new Promise(res=>{if(window.bridge)return res(true);if(window.__bridgeFail||!document.querySelector('script[src*="playgama"]'))return res(false);const t0=Date.now(),iv=setInterval(()=>{if(window.bridge||window.__bridgeFail||Date.now()-t0>ms){clearInterval(iv);res(!!window.bridge)}},50)});
let initP=null;
function hookBridge(){R.inited=true;
 const ev=(k,f)=>{try{return window.bridge.EVENT_NAME[k]||f}catch(e){return f}};
 try{window.bridge.advertisement.on('rewarded_state_changed',s=>{
  if(s==='opened'){AU.ad=true;aSync()}else if(s==='closed'||s==='failed'){AU.ad=false;aSync()}syncPlay();
  if(!R.pend)return;if(s==='rewarded'||s==='failed'||s==='closed')R.pend(s)})}catch(e){}
 try{window.bridge.advertisement.on(ev('INTERSTITIAL_STATE_CHANGED','interstitial_state_changed'),s=>{AU.ad=s==='opened';aSync();syncPlay()})}catch(e){}
 try{const a=window.bridge.advertisement;if(a.interstitialState==='opened'||a.rewardedState==='opened')AU.ad=true}catch(e){} // un annuncio già aperto all'avvio: muto e in pausa
 try{AU.plat=window.bridge.platform.isAudioEnabled!==false;window.bridge.platform.on(ev('AUDIO_STATE_CHANGED','audio_state_changed'),v=>{AU.plat=!!v;aSync()})}catch(e){}
 // pausa della piattaforma: gioco e audio fermi, il tempo in pausa non conta
 try{window.bridge.platform.on(ev('PAUSE_STATE_CHANGED','pause_state_changed'),p=>{R.PZ=!!p;if(R.PZ)save(true);else{R.lastT=Date.now();R.lastO=Date.now()}aSync();syncPlay()})}catch(e){}}
// Dopo game_ready: gameplay_started, classifica del livello record, acquisti da ripristinare e catalogo del negozio
function ready(){try{if(R.inited)window.bridge.platform.sendMessage('game_ready')}catch(e){}syncPlay();
 // classifica e negozio solo a salvataggio letto: gli acquisti da ripristinare devono finire nei progressi veri
 settle().then(()=>{lbScore();initShop();if(/^(exp|egg)_ready$/.test(launchPayload())&&has('exp'))setTimeout(openTm,1500)})} // aperto da una notifica «spedizione/uovo pronto»: si va alle Avventure
// Salvataggio della piattaforma non ancora letto (memoria lenta, o Bridge arrivato tardi): appena arriva, se è più avanti della partita in corso si riparte da quello
async function settle(){if(!R.inited||R.rd)return;const v=await lateLoad();if(v){await load(v);R.lastT=Date.now();if(LANGS.includes(S.lp))R.lang=S.lp;redraw()}save(true)}
const redraw=()=>{applyLook();ulMigrate();dayCheck();startFight();applyLang();tutDraw();aSync();draw();drawTimers();ui()};
// Finestre dell'avvio (introduzione, bonus del giorno): una per volta. Se ce n'è già una aperta o in arrivo (bentornato, sblocchi, offerta)
// si aspetta che venga chiusa, al massimo per un minuto: prima si aprivano una sopra l'altra.
const whenFree=(f,ms,n=85)=>setTimeout(()=>{if(document.querySelector('.ov.on,#ups.on')||R.ulT||R.ulq.length){if(n)whenFree(f,700,n-1)}else f()},ms);
async function boot(){
 try{if(await waitBridge(5000)){initP=Promise.resolve(window.bridge.initialize());
  await Promise.race([initP,sleep(6000).then(()=>{throw 0})]);hookBridge();R.lang=pickLang(window.bridge.platform.language)}}catch(e){}
 bootShow();preload(); // solo ora si vede e si carica qualcosa del gioco. Senza Bridge la lingua resta l'inglese: mai quella del browser (3.4.2)
 try{await load();R.loaded=true;R.lastT=Math.min(S.ls,Date.now());initAnalytics();
  if(LANGS.includes(S.lp))R.lang=S.lp; // lingua scelta nelle impostazioni
  redraw();setInterval(tick,250);
  if(S.tut>=3&&!S.introSeen&&has('exp'))whenFree(()=>{if(!S.introSeen){S.introSeen=1;openIntro()}},900); // una sola volta: spiega i timer da riscuotere
 }catch(e){console.error(e);if(window.__fatal)window.__fatal(e);return} // mai pagina bianca: messaggio con pulsante di reset
 await preWait(bootProgress,S.wd,chState().ld.map(form),applyLook()); // schermata di caricamento: nemici del mondo raggiunto, capisquadra e mostri nello stile scelto (al massimo 25s)
 window.__ready=1;const bt=document.getElementById('boot');if(bt){bootProgress(1,1);bt.classList.add('out');setTimeout(()=>bt.remove(),500)}
 if(S.tut>=3&&has('day')&&dailyInfo().can)whenFree(()=>{if(!R.dlgShown&&dailyInfo().can){R.dlgShown=true;openDaily()}},1200);
 if(R.inited)ready();else{syncPlay();initShop();lateBridge()}}
// Bridge arrivato tardi: lo collego; settle() recupera i progressi della piattaforma (es. l'app ha cancellato i dati del browser) e poi si salva lì
async function lateBridge(){const t0=Date.now();
 while(!window.bridge&&!window.__bridgeFail&&Date.now()-t0<60000)await sleep(1000);
 if(!window.bridge||R.inited)return;
 try{await (initP||window.bridge.initialize())}catch(e){return}
 hookBridge();bootProgress(1,1);
 if(!LANGS.includes(S.lp)){R.lang=pickLang(window.bridge.platform.language);applyLang();tutDraw()} // finora il gioco era in inglese
 ready()}
boot().catch(e=>{console.error(e);if(window.__fatal)window.__fatal(e)});
