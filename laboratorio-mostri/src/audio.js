import {R,S} from './core/state.js';
import {save} from './save.js';

// ---- Audio (WebAudio) ----
// Effetti: file CC0 di Kenney (public/sfx, licenza in LICENSE-kenney.txt), caricati alla prima interazione. Se un file non si carica
// si usa il suono generato qui sotto. La vibrazione segue l'interruttore degli effetti.
// Musica: un brano vero (public/music, CC0 di Loyalty Freak Music, licenza accanto), mai generato dal codice: Playgama non lo accetta (3.3.2).
const AU={c:null,m:null,sg:null,mu:null,nb:null,plat:true,ad:false,ms:null,ml:0,mv:0};
const audible=()=>!!(S.sfxOn||S.musOn)&&AU.plat&&!AU.ad&&!R.PZ&&!document.hidden;
function actx(){if(AU.c)return AU.c;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
 try{const c=AU.c=new C();AU.m=c.createGain();AU.sg=c.createGain();AU.mu=c.createGain();AU.sg.gain.value=.6;AU.mu.gain.value=0;
  AU.sg.connect(AU.m);AU.mu.connect(AU.m);AU.m.connect(c.destination);
  const b=c.createBuffer(1,c.sampleRate*.3|0,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.nb=b;
  loadSfx(c);AU.ml=Date.now()+1000;setTimeout(music,1050);return c}catch(e){AU.c=null;return null}}
// Il file contiene il giro (len secondi, 96 battute esatte) con prima la sua fine e dopo il suo inizio: così, quando ricomincia, non si sentono buchi
// anche se il decodificatore mp3 aggiunge qualche millisecondo. from = l'inizio vero del brano. vol: circa 9 dB sotto gli effetti.
const MUS={file:'music/lab.mp3',loop:.1,len:184.32,from:.2,vol:.26};
// Si scarica una volta sola, un secondo dopo il primo tocco (prima gli effetti, che servono subito) e solo se la musica è accesa. AU.ml = da quando si può
// provare: se il file non arriva si resta in silenzio e si riprova dopo un minuto. Spegnendo la musica si abbassa il volume, il brano resta pronto.
function music(){const c=AU.c;if(!c)return;const v=AU.ms&&S.musOn?MUS.vol:0;if(v!==AU.mv){AU.mv=v;AU.mu.gain.setTargetAtTime(v,c.currentTime,.15)}
 if(AU.ms||!S.musOn||!audible()||Date.now()<AU.ml)return;AU.ml=Infinity;
 fetch(MUS.file).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>new Promise((res,rej)=>c.decodeAudioData(a,res,rej))).then(b=>{const s=c.createBufferSource();
  s.buffer=b;s.loop=true;s.loopStart=MUS.loop;s.loopEnd=MUS.loop+MUS.len;s.connect(AU.mu);s.start(0,MUS.from);AU.ms=s;music()}).catch(()=>{AU.ml=Date.now()+6e4})}
const SFX={tap:.45,move:.6,spawn:.7,merge:.8,mall:.7,new:.7,hit:.5,ab:.6,win:.6,lose:.6,boss:.55,slam:.7,claim:.65,err:.5},BUF={};
function loadSfx(c){for(const n in SFX)fetch('sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(a=>a&&new Promise((res,rej)=>c.decodeAudioData(a,res,rej))).then(b=>{if(b)BUF[n]=b}).catch(()=>{})}
function play(n,rate=1){const c=AU.c,b=BUF[n];if(!c||!b)return false;try{const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=SFX[n];s.connect(g);g.connect(AU.sg);s.start()}catch(e){return false}return true}
// vibrazione leggera sui telefoni (unione, mostro nuovo, colpo del boss)
// solo dopo il primo tocco del giocatore (prima il browser la blocca e scrive un errore in console, es. per i premi al ritorno)
const buzz=p=>{try{const ua=navigator.userActivation;if(S.sfxOn&&!document.hidden&&navigator.vibrate&&(!ua||ua.hasBeenActive))navigator.vibrate(p)}catch(e){}};
function aSync(){const c=AU.c;if(!c)return;
 try{audible()?c.resume&&c.resume():c.suspend&&c.suspend()}catch(e){}music()}
function tone(f,d,ty,v,f2,t0){const c=AU.c;if(!c||!audible())return;const t=c.currentTime+(t0||0),o=c.createOscillator(),g=c.createGain();
 o.type=ty||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v||.3,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(g);g.connect(AU.sg);o.start(t);o.stop(t+d+.05)}
function noise(d,v,fc,t0){const c=AU.c;if(!c||!audible())return;const t=c.currentTime+(t0||0),s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
 s.buffer=AU.nb;f.type='lowpass';f.frequency.value=fc||1500;g.gain.setValueAtTime(v||.2,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 s.connect(f);f.connect(g);g.connect(AU.sg);s.start(t);s.stop(t+d+.02)}
function sfx(n,x){if(n==='merge')buzz(12);else if(n==='new')buzz([20,40,30]);else if(n==='slam')buzz(60);
 if(!audible()||!AU.c||!S.sfxOn)return;x=x||1;
 if(play(n,n==='merge'?1+Math.min(x,20)*.035:1))return; // il mostro più alto suona più acuto
 if(n==='tap')tone(520,.07,'triangle',.25);
 else if(n==='move')tone(330,.09,'triangle',.25,440);
 else if(n==='spawn'){tone(300,.18,'sine',.35,760);noise(.06,.12,2500)}
 else if(n==='merge'){const f=196*Math.pow(2,Math.min(x,14)*2/12);tone(f,.16,'triangle',.35);tone(f*1.5,.22,'sine',.3,0,.07);if(x>=7)tone(f*2,.3,'sine',.2,0,.14)}
 else if(n==='mall'){for(let k=0;k<Math.min(x,6);k++)tone(300+k*80,.12,'triangle',.28,0,k*.06)}
 else if(n==='new'){tone(660,.12,'sine',.3);tone(880,.12,'sine',.3,0,.09);tone(1320,.28,'sine',.3,0,.18)}
 else if(n==='hit'){noise(.07,.18,900);tone(140,.08,'square',.1,70)}
 else if(n==='ab'){tone(220,.4,'sawtooth',.2,880);noise(.25,.2,1800)}
 else if(n==='win'){[523,659,784,1047].forEach((f,k)=>tone(f,.18,'triangle',.3,0,k*.09))}
 else if(n==='lose'){tone(330,.35,'sawtooth',.18,110)}
 else if(n==='boss'){tone(70,.7,'sawtooth',.3,40);noise(.5,.25,300)}
 else if(n==='slam'){tone(90,.25,'square',.22,45);noise(.18,.3,400)}
 else if(n==='claim'){tone(988,.1,'square',.16);tone(1319,.3,'square',.16,0,.09)}
 else if(n==='err')tone(160,.12,'square',.14)}
function toggleAudio(k){S[k]=S[k]?0:1;actx();aSync();if(k==='sfxOn'&&S.sfxOn)sfx('tap');save()}
export {AU,actx,aSync,sfx,toggleAudio};
