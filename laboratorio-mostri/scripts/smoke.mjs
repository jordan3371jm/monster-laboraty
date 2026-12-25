// Test di fumo dell'interfaccia (jsdom, orologio virtuale): richiede prima `npm run build`.
// Prova impostazioni, lingua, statistiche, reset, schede mostri, missioni e i punti in cui parte l'interstitial.
import {JSDOM} from 'jsdom';import fs from 'fs';import {fileURLToPath} from 'node:url';
const P=fileURLToPath(new URL('..',import.meta.url)).replace(/\/$/,'');
const js=(()=>{const d=P+'/dist/assets/';return fs.readFileSync(d+fs.readdirSync(d).find(f=>f.endsWith('.js')),'utf8')})();
const html=fs.readFileSync(P+'/index.html','utf8').replace(/<script[\s\S]*?<\/script>/g,'');
let fails=0;const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)fails++};
async function boot(save,{bridge=false,lang='it',bx=null,nav=''}={}){
 let clock=1.8e12,seed=7;const timers=[];let id=1;const calls=[];
 const dom=new JSDOM(html,{runScripts:'outside-only',pretendToBeVisual:true,url:'https://x.test/'});const w=dom.window;
 const D=w.Date;w.Date=class extends D{constructor(...a){a.length?super(...a):super(clock)}static now(){return clock}};
 w.Math.random=()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296};
 w.setInterval=(f,ms)=>{timers.push({id,f,ms,t:clock+ms,rep:1});return id++};w.setTimeout=(f,ms)=>{timers.push({id,f,ms,t:clock+(ms||0),rep:0});return id++};
 w.clearTimeout=w.clearInterval=i=>{const k=timers.findIndex(x=>x.id===i);if(k>=0)timers.splice(k,1)};
 const errs=[];w.addEventListener('error',e=>errs.push(String(e.message)));
 if(bridge)w.bridge={initialize:async()=>{},platform:{language:lang,on(){},sendMessage(){},isAudioEnabled:true},advertisement:{on(){},showInterstitial:p=>{calls.push(p);return Promise.resolve()},showRewarded:()=>Promise.resolve()},storage:{get:async k=>w.localStorage.getItem(k),set:async(k,v)=>{w.localStorage.setItem(k,v)}},EVENT_NAME:{}}; // Storage simulato: come l'SDK senza cloud (memoria locale, stessa chiave)
 if(bridge&&bx){const b=w.bridge;b.platform.sendMessage=(m,o)=>{calls.push('msg:'+m+(o&&o.level?':'+o.level:'')+(o&&o.achievement?':'+o.achievement:''));return Promise.resolve()};Object.assign(b,bx(calls,w))}
 if(save)w.localStorage.setItem('ml_save_v1',JSON.stringify({ls:clock-1000,...save}));
 if(nav)Object.defineProperty(w.navigator,'language',{value:nav,configurable:true});
 w.eval(js);const flush=()=>new Promise(r=>setImmediate(r));
 const adv=async ms=>{const end=clock+ms;for(;;){let n=null;for(const t of timers)if(t.t<=end&&(!n||t.t<n.t))n=t;if(!n)break;clock=Math.max(clock,n.t);if(n.rep)n.t+=n.ms;else timers.splice(timers.indexOf(n),1);try{n.f()}catch(e){errs.push('T:'+e.stack)}await flush()}clock=end};
 await flush();await flush();await adv(500);
 const $=i=>w.document.getElementById(i);const click=el=>{if(!el)throw new Error('no el');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
 // con il Bridge si salva sulla piattaforma al massimo ogni 10s: per leggere lo stato attuale si forza un salvataggio (come alla chiusura della pagina)
 const S=()=>{w.dispatchEvent(new w.Event('pagehide'));return JSON.parse(w.localStorage.getItem('ml_save_v1'))};
 const prestige=()=>{click($('pr'));click($('pr'))}; // il primo tocco chiede conferma
 const down=el=>el.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true})),up=el=>el.dispatchEvent(new w.MouseEvent('pointerup',{bubbles:true}));
 return {prestige,down,up,jump:ms=>{clock+=ms;timers.forEach(x=>x.t+=ms)},w,$,click,adv,errs,calls,S,flush,q:(s)=>w.document.querySelector(s),qa:s=>[...w.document.querySelectorAll(s)]};
}
const CH0F=13;const base={c:5e5,g:[3,3,4,2,2,1,0,5,0,6,1,1,0,0,2,4,0,0,0,0],sp:30,up:{l:3,d:2,o:1,a:2},ess:4,run:3e6,boost:0,st:8,disc:[1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],tut:3,dl:{d:-1,m:[],last:-1,st:2,dbl:1,lr:null},essT:4,lt:2e7,wd:1,pk:{s:1,a:1,o:0,g:1,b:1},ach:{mg:60,sp:120,ev:3,pr:1,wn:3,ch:2},sq:[]};

// --- musica: un brano vero (public/music), mai generato dal codice (requisito Playgama 3.3.2). AudioContext e rete finti: si guarda che cosa suona davvero
{const suona=async(save,{manca=()=>false}={})=>{const M={req:[],osc:0,src:[],ctx:null,ev:{}};const t=await boot({...base,introSeen:1,...save},{bridge:true,bx:(calls,w)=>{
   const gain=()=>({gain:{value:1,setValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v}},connect(d){this.verso=d}});
   w.AudioContext=class{constructor(){this.state='suspended';this.sampleRate=48000;this.destination={};this.t0=w.Date.now();M.ctx=this}get currentTime(){return(w.Date.now()-this.t0)/1000}createGain(){return gain()}
    createOscillator(){M.osc++;return{frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}}}createBiquadFilter(){return{frequency:{},connect(){}}}createBuffer(){return{getChannelData:()=>new Float32Array(9)}}
    createBufferSource(){const x={playbackRate:{value:1},connect(d){this.verso=d},start(...q){this.partita=q},stop(){this.ferma=1}};M.src.push(x);return x}decodeAudioData(b,ok,no){b.guasto?no(Error('guasto')):ok({nome:b.nome,duration:184.92})}resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}};
   w.fetch=u=>{M.req.push(String(u));return Promise.resolve({ok:!manca(String(u),M),arrayBuffer:async()=>({nome:String(u)})})};return{platform:{language:'it',on:(e,cb)=>{M.ev[e]=cb},sendMessage:()=>Promise.resolve(),isAudioEnabled:true}}}});
   M.t=t;M.tocco=async(ms=300)=>{t.w.dispatchEvent(new t.w.Event('pointerdown'));await t.adv(ms)};M.mus=()=>M.src.filter(x=>x.buffer&&/^music\//.test(x.buffer.nome));M.scarica=()=>M.req.filter(u=>/^music\//.test(u)).length;M.vol=()=>M.mus().length?M.mus()[0].verso.gain.value:0;
   M.tasto=k=>{if(!t.$('set').classList.contains('on'))t.click(t.$('tSet'));t.click(t.qa('#setTabs .b')[0]);t.click(t.q('[data-a=au][data-v='+k+']'))};return M};
 const m=await suona({});await m.t.adv(2500);const prima=m.req.length;await m.tocco(3500);const x=m.mus()[0]||{};
 ok(prima===0&&m.scarica()===1&&m.mus().length===1&&!!x.partita&&m.vol()>.1&&m.vol()<.5,'musica: dopo il primo tocco parte un brano da file, una volta sola ('+[prima,m.scarica(),m.mus().length,m.vol()]+')');
 ok(m.req.findIndex(u=>/^music\//.test(u))>=14,'…scaricato dopo gli effetti, che servono subito');
 ok(x.loop===true&&Math.abs(x.loopEnd-x.loopStart-184.32)<1e-6&&x.loopStart>=.05&&x.loopEnd<=184.92-.05,'…gira senza fine per 96 battute esatte, con margine per i decodificatori ('+[x.loopStart,x.loopEnd]+')');
 m.osc=0;for(let k=0;k<6;k++)await m.tocco(4000);ok(m.osc===0&&m.scarica()===1&&m.mus().length===1,'…e il codice non genera più nessuna nota ('+m.osc+')');
 m.tasto('musOn');await m.t.adv(400);const spenta=m.vol(),ctx1=m.ctx.state;m.tasto('musOn');await m.t.adv(400);ok(spenta===0&&ctx1==='running'&&m.vol()>.1&&m.scarica()===1&&m.mus().length===1,'musica spenta e riaccesa: gli effetti restano, nessun secondo scaricamento né due brani insieme ('+[spenta,ctx1,m.vol()]+')');
 const st=[];for(const [e,v] of [['pause_state_changed',true],['pause_state_changed',false],['audio_state_changed',false],['audio_state_changed',true]]){m.ev[e](v);await m.t.adv(100);st.push(m.ctx.state)}ok(st.join()==='suspended,running,suspended,running','musica ferma in pausa e quando la piattaforma toglie l\'audio, poi riprende ('+st+')');
 const z=await suona({musOn:0,sfxOn:1});await z.tocco(4000);const no=z.scarica();z.tasto('musOn');await z.t.adv(3000);ok(no===0&&z.scarica()===1&&z.vol()>.1,'musica spenta dalle impostazioni: il file non si scarica finché non la si accende ('+[no,z.scarica()]+')');
 let c=0;const g=await suona({},{manca:u=>/^music\//.test(u)&&++c<2});await g.tocco(3000);for(let k=0;k<8;k++)await g.tocco(1000);const una=g.scarica();g.osc=0;await g.t.adv(62000);await g.tocco(2000);ok(una===1&&g.scarica()===2&&g.mus().length===1&&g.osc===0,'brano che non si carica: silenzio, niente note finte, e si riprova dopo un minuto, non a ogni tocco ('+[una,g.scarica(),g.mus().length,g.osc]+')');
 ok([m,z,g].every(q=>q.t.errs.length===0),'musica: nessun errore JS '+[m,z,g].flatMap(q=>q.t.errs).slice(0,2));
 // il file c'è davvero, è un mp3 lungo quanto dice il codice, e ha la sua licenza accanto
 const f=fs.existsSync(P+'/public/music/lab.mp3')?fs.readFileSync(P+'/public/music/lab.mp3'):Buffer.alloc(0);let i=f.toString('latin1',0,3)==='ID3'?10+((f[6]&127)<<21|(f[7]&127)<<14|(f[8]&127)<<7|f[9]&127):0;const kb=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320][f[i+2]>>4],sec=(f.length-i)*8/(kb*1000);
 ok(f[i]===255&&(f[i+1]&0xe6)===0xe2&&Math.abs(sec-184.92)<.6&&/CC0/.test(fs.readFileSync(P+'/public/music/LICENSE-loyalty-freak-music.txt','utf8')),'musica: mp3 vero ('+kb+' kbps, '+sec.toFixed(1)+' s) con la licenza CC0 accanto')}

// --- impostazioni, lingua, audio, statistiche, reset
{const t=await boot({...base,snd:0});
 ok(t.S().sfxOn===0&&t.S().musOn===0&&t.S().snd===undefined,'vecchio salvataggio snd:0 → effetti e musica spenti');
 t.click(t.$('tSet'));ok(t.$('set').classList.contains('on'),'impostazioni si aprono');
 t.click(t.q('[data-a=lang][data-v=it]'));await t.adv(300);const itN=t.$('n1').textContent;
 t.click(t.q('[data-a=lang][data-v=en]'));await t.adv(300);ok(t.$('n1').textContent!==itN&&/Battle/.test(t.$('n1').textContent),'cambio lingua applicato subito ('+itN+' → '+t.$('n1').textContent+')');
 ok(t.S().lp==='en','lingua salvata nella preferenza');
 t.click(t.q('[data-a=au][data-v=musOn]'));ok(t.S().musOn===1&&t.S().sfxOn===0,'musica si accende da sola');
 t.click(t.q('[data-a=stat]'));ok(t.$('stat').classList.contains('on')&&!t.$('set').classList.contains('on'),'statistiche aperte dalle impostazioni');
 ok(t.qa('#statB .rw').length===18,'18 righe di statistiche: '+t.qa('#statB .rw').map(r=>r.textContent).slice(0,3).join(' | '));
 t.click(t.$('statClose'));
 // reset con conferma
 t.click(t.$('tSet'));const c0=t.S().c;ok(!t.q('[data-a=rs]')&&!!t.q('[data-a=lang]'),'impostazioni: scheda Gioco con lingua, senza il reset');t.click(t.qa('#setTabs .b')[1]);t.click(t.q('[data-a=rs]'));ok(!!t.q('[data-a=rsOk]'),'il reset chiede conferma');
 t.click(t.q('[data-a=rsNo]'));ok(!t.q('[data-a=rsOk]')&&t.S().c===c0,'«Annulla» non cancella nulla');
 t.click(t.q('[data-a=rs]'));t.click(t.q('[data-a=rsOk]'));await t.adv(300);
 const s=t.S();ok(s.c<100&&s.st===1&&s.tut===0&&s.lp==='en'&&s.musOn===1,'reset: progressi azzerati, tutorial da capo, lingua e audio mantenuti (monete '+Math.floor(s.c)+', livello '+s.st+')');
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}

// --- collezione con storie, missioni e missione settimanale
{const t=await boot({...base},{});
 t.click(t.$('tCol'));const cell=t.q('.cm[data-a=mon]');ok(!!cell,'i mostri scoperti sono toccabili');t.click(cell);
 const card=t.q('#colB .mi');ok(!!card&&card.textContent.length>40,'scheda del mostro: '+(card&&card.textContent.slice(0,70)));
 t.click(t.q('.cm[data-a=mon][data-t="2"]'));ok(/Microbo|Germ/.test(t.q('#colB .mi').textContent),'cambio scheda sul mostro 2');
 t.click(t.qa('#colTabs .b')[1]);ok(t.qa('#colB .css').length===7&&!t.q('#colB .cm[data-a=mon]'),'collezione: scheda Campioni con 7 collezioni');t.click(t.qa('#colTabs .b')[2]);ok(!t.q('#colB .cm')&&!!t.q('#colB .ag'),'collezione: scheda Album separata dai mostri');t.click(t.qa('#colTabs .b')[0]);
 t.click(t.$('cClose'));
 t.click(t.$('n2'));ok(t.$('upsTabs').style.display!=='none'&&t.$('ups').dataset.t==='0'&&t.w.getComputedStyle(t.$('pr')).display==='none','potenziamenti: scheda Laboratorio, l\'Evocazione oscura è nell\'altra scheda');
 t.click(t.qa('#upsTabs .b')[1]);ok(t.$('ups').dataset.t==='1'&&t.qa('#upsBat .b').length===6&&t.w.getComputedStyle(t.$('upsBat')).display!=='none'&&t.w.getComputedStyle(t.$('u0')).display==='none','potenziamenti: scheda Battaglia con 6 potenziamenti');
 t.click(t.qa('#upsTabs .b')[2]);ok(t.$('ups').dataset.t==='2'&&t.w.getComputedStyle(t.$('pr')).display!=='none'&&t.qa('#tBody [data-a=pr]').length===6&&t.w.getComputedStyle(t.$('u0')).display==='none','potenziamenti: scheda Essenze con l\'Evocazione oscura');t.click(t.$('closeUps'));
 t.click(t.$('tPor'));ok(!!t.q('#porB [data-a=x1]')&&!t.q('#porB .chg'),'portale: scheda Evoca');t.click(t.qa('#porTabs .b')[1]);ok(!!t.q('#porB .chg')&&!t.q('#porB [data-a=x1]'),'portale: scheda Campioni');t.click(t.qa('#porTabs .b')[2]);ok(!t.q('#porB .chg')&&/🎒|gear|equip/i.test(t.$('porB').textContent+t.$('porTabs').textContent),'portale: scheda Equipaggiamento');t.click(t.$('porClose'));
 const s=t.S();ok(s.dl.m.length===5&&s.dl.m[0].t==='merge'&&s.dl.wl.length===5&&s.dl.ml.length===5,'5 missioni giornaliere, 5 settimanali, 5 mensili: '+s.dl.m.map(m=>m.t).join(',')+' / '+s.dl.wl.map(m=>m.t+m.n).join(',')+' / '+s.dl.ml.map(m=>m.t+m.n).join(','));
 ok(s.dl.wl.some(m=>m.t==='days'&&m.p===1)&&s.dl.ml.some(m=>m.t==='days'&&m.p===1),'settimanali e mensili: «gioca in N giorni» conta già oggi');
 ok(s.dl.ml.some(m=>m.t==='dmis'&&m.n>=10)&&s.dl.wl.find(m=>m.t==='days').n>1,'le lunghe non si finiscono in un giorno');
 t.click(t.$('tDaily'));ok(!t.q('#dBody [data-a=cm]')&&!/Unisci \d|Merge \d/.test(t.$('dBody').textContent),'il pannello Bonus non contiene più le missioni');t.click(t.$('dClose'));
 t.click(t.$('tMis'));ok(t.$('mis').classList.contains('on')&&t.qa('#misB .ms').length===5&&t.qa('#misTabs .b').length===3,'schermata Missioni con 3 schede e 5 missioni');
 t.click(t.qa('#misTabs .b')[2]);ok(/giorni diversi|different days/.test(t.$('misB').textContent)&&/⏳/.test(t.$('misB').textContent),'scheda Mensili con conto alla rovescia');
 t.click(t.$('misClose'));
 // le missioni cambiano nei giorni: tutti i tipi sono generabili e il testo esiste
 t.click(t.$('dClose'));
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}

// --- interstitial: ogni 50 unioni (a mano o automatiche), al prestigio e al cambio mondo
{const t=await boot({...base,g:[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],run:9e9},{bridge:true});
 const cells=t.qa('#grid .c');
 for(let r=0;r<2;r++){for(let i=0;i<20;i+=2){t.click(cells[i]);t.click(cells[i+1])}
  // rimetti tutti a livello 1 tramite nuovi mostri non possibile: ripeti unioni di livello 2
 }
 for(let r=0;r<80&&t.S().ach.mg-60<55;r++){t.click(t.$('spawn'));for(let i=0;i<20;i++)for(let j=i+1;j<20;j++){t.click(cells[i]);t.click(cells[j])}}
 ok(!t.calls.includes('merge'),'l\'interstitial non parte mentre si sta toccando');await t.adv(2000);ok(/📺/.test(t.$('toast').textContent)&&!t.calls.includes('merge'),'prima della pubblicità il conto alla rovescia: '+t.$('toast').textContent);await t.adv(4000);
 const merges=t.S().ach.mg-60;ok(merges>=50&&t.calls.filter(c=>c==='merge').length===1,'dopo '+merges+' unioni un interstitial «merge» ('+t.calls+')');
 t.prestige();ok(t.calls[t.calls.length-1]==='prestige','Evocazione oscura → interstitial «prestige» ('+t.calls+')');}
{const t=await boot({...base,g:[13,13,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],disc:Array(26).fill(0).map((_,i)=>i<13?1:0)},{bridge:true});
 const cells=t.qa('#grid .c');t.click(cells[0]);t.click(cells[1]);await t.adv(300);
 ok(t.$('wb').classList.contains('on')&&t.calls.length===0,'nuovo mondo: finestra aperta, ancora nessun interstitial');
 t.click(t.q('#wb [data-a=wc]'));ok(t.calls.join()==='world','alla chiusura del cambio mondo → interstitial «world» ('+t.calls+')');
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}
// --- conto alla rovescia dell'interstitial: chi riprende a toccare lo annulla, la pubblicità aspetta una pausa vera (prima partiva comunque, sotto il dito)
{const t=await boot({...base,mga:49,g:[1,1,...Array(18).fill(0)]},{bridge:true});const n=()=>t.calls.filter(c=>c==='merge').length,av=()=>/📺/.test(t.$('toast').textContent)&&t.$('toast').style.opacity!=='0',tap=el=>{t.down(el);t.up(el)};
 const c=t.qa('#grid .c');tap(c[0]);t.click(c[0]);t.click(c[1]);await t.adv(3000);ok(av()&&!n(),'50 unioni e una pausa: conto alla rovescia ('+t.$('toast').textContent+')');
 tap(c[5]);await t.adv(250);ok(!av(),'un tocco durante il conto alla rovescia lo toglie subito dallo schermo');await t.adv(1000);
 for(let i=0;i<20;i++){tap(c[5]);await t.adv(1000)}ok(!n(),'finché si continua a toccare la pubblicità non parte');
 await t.adv(2000);ok(av()&&!n(),'alla pausa dopo il conto alla rovescia riparte da capo');await t.adv(3500);ok(n()===1,'…e se non si tocca più la pubblicità arriva, una volta sola ('+t.calls+')');
 await t.adv(20000);ok(n()===1&&t.errs.length===0,'…senza ripetersi '+t.errs.slice(0,2));}
{ // tenere premuto (acquisto a raffica, trascinamento lungo) vale come toccare; un rilascio che non arriva mai non blocca la pubblicità per sempre
 const t=await boot({...base,mga:49,g:[1,1,...Array(18).fill(0)]},{bridge:true}),n=()=>t.calls.filter(c=>c==='merge').length,c=t.qa('#grid .c');t.click(c[0]);t.click(c[1]);t.down(c[5]);await t.adv(8000);ok(!n(),'dito fermo sullo schermo per 8 secondi: la pubblicità non parte');
 t.up(c[5]);await t.adv(4000);ok(!n(),'…e nemmeno appena si lascia');await t.adv(1500);ok(n()===1,'…ma dopo la pausa e il conto alla rovescia sì');
 const t2=await boot({...base,mga:49,g:[1,1,...Array(18).fill(0)]},{bridge:true}),c2=t2.qa('#grid .c');t2.click(c2[0]);t2.click(c2[1]);t2.down(c2[5]);await t2.adv(40000);ok(t2.calls.filter(c=>c==='merge').length===1,'rilascio perso (es. fuori dalla finestra): dopo un po\' la pubblicità torna possibile')}
{ // scorrere una lista: il browser annulla il puntatore (pointercancel) ma il dito è ancora giù finché non arriva touchend
 const t=await boot({...base,mga:49,g:[1,1,...Array(18).fill(0)]},{bridge:true}),n=()=>t.calls.filter(c=>c==='merge').length,c=t.qa('#grid .c'),ev=e=>c[5].dispatchEvent(new t.w.Event(e,{bubbles:true}));t.click(c[0]);t.click(c[1]);t.down(c[5]);ev('pointercancel');await t.adv(8000);ok(!n(),'dito che scorre una lista per 8 secondi: la pubblicità non parte');
 ev('touchend');await t.adv(5500);ok(n()===1,'…e arriva dopo che il dito si è alzato')}
{ // se intanto si cambia scheda la pubblicità non parte alle spalle di chi gioca; dove non può arrivare nessuna pubblicità non c'è nemmeno il conto alla rovescia
 const sv={...base,mga:49,g:[1,1,...Array(18).fill(0)]},go=async(o,x={})=>{const t=await boot({...sv,...x},o),c=t.qa('#grid .c');t.click(c[0]);t.click(c[1]);await t.adv(2500);return t},av=t=>/📺/.test(t.$('toast').textContent);
 const t=await go({bridge:true});const h=v=>Object.defineProperty(t.w.document,'hidden',{value:v,configurable:true});ok(av(t),'conto alla rovescia partito');h(true);await t.adv(9000);ok(!t.calls.includes('merge'),'scheda nascosta durante il conto alla rovescia: la pubblicità non parte');
 h(false);await t.adv(6000);ok(t.calls.filter(c=>c==='merge').length===1,'…e arriva quando si torna');
 // telefono bloccato (i timer si fermano) o gioco messo in pausa dalla piattaforma: al ritorno il conto è scaduto, ma nessuno l'ha visto
 const nm=t=>t.calls.filter(c=>c==='merge').length,b=await go({bridge:true});ok(av(b),'conto alla rovescia partito (telefono che si blocca)');b.jump(20e3);await b.adv(500);ok(!nm(b),'telefono sbloccato: la pubblicità non parte di colpo');await b.adv(6000);ok(nm(b)===1,'…ma con un nuovo conto alla rovescia');
 let pz=null;const q=await go({bridge:true,bx:(c,w)=>({platform:{...w.bridge.platform,on:(e,f)=>{if(/pause/i.test(e))pz=f}}})});ok(av(q)&&!!pz,'conto alla rovescia partito (pausa della piattaforma)');pz(true);await q.adv(9000);pz(false);await q.adv(500);ok(!nm(q),'fine della pausa della piattaforma: la pubblicità non parte di colpo');await q.adv(6000);ok(nm(q)===1,'…ma con un nuovo conto alla rovescia');
 for(const [nome,o,x] of [['senza interstitial',{bridge:true,bx:c=>({advertisement:{isInterstitialSupported:false,on(){},showInterstitial:p=>{c.push(p);return Promise.resolve()},showRewarded:()=>Promise.resolve()}})}],['con «Niente pubblicità»',{bridge:true},{iap:{x2:0,na:1,st:0,got:[]}}],['senza Bridge',{}]]){
  const t=await go(o,x);const v=av(t);await t.adv(6000);ok(!v&&!av(t)&&!t.calls.includes('merge'),nome+': niente conto alla rovescia per una pubblicità che non arriva')}}
// --- messaggi con varianti
{const t=await boot({...base,g:Array(20).fill(1).map((_,i)=>i%2?2:3)},{});
 const seen=new Set();for(let i=0;i<30;i++){t.click(t.$('spawn'));await t.adv(2600);seen.add(t.$('toast').textContent)}
 ok(seen.size>=2,'messaggio «laboratorio pieno» con varianti: '+[...seen].slice(0,3).join(' / '));}

// --- migrazione e celle del laboratorio
{const t=await boot({...base,g:[1,1,...Array(18).fill(0)],sq:[]},{});await t.adv(5200);
 ok(t.S().bs===8,'vecchio salvataggio: lo stadio raggiunto diventa «migliore» ('+t.S().bs+')');
 const vis=()=>t.qa('#grid .c').filter(c=>c.style.display!=='none').length;
 ok(t.qa('#grid .c').length===28&&vis()===20,'28 celle create, 20 visibili ('+vis()+')');
 t.click(t.$('u4'));ok(t.S().up.c===1&&vis()===21,'«Laboratorio ampliato»: +1 cella ('+vis()+')');
 t.prestige();await t.adv(300);ok(t.S().bs>=8&&t.S().up.c===0&&vis()===20,'dopo l\'Evocazione oscura: livello migliore tenuto, celle di nuovo 20');
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}

// --- farm, ritirata e avanzamento
const z=n=>Array(n).fill(0);
{const t=await boot({...base,g:[8,8,8,8,...z(16)],st:5,bs:9,fm:1,essT:0,ess:0,pk:{s:0,a:0,o:0,g:0,b:0}},{});t.click(t.$('n1'));await t.adv(500);
 ok(/·\s*🏁9/.test(t.$('stg').textContent),'il livello migliore è mostrato accanto a quello attuale: '+t.$('stg').textContent);
 t.click(t.$('fmB'));ok(t.S().fm===0,'«Farm» si spegne');t.click(t.$('fmB'));ok(t.S().fm===1,'e si riaccende');
 t.click(t.$('stPrev'));ok(t.S().st===4&&t.S().fm===1,'◀ torna al livello 4 e attiva il farm');
 t.click(t.$('stNext'));ok(t.S().st===5,'▶ risale al livello 5');
 t.S().bs;ok(t.$('stNext').disabled===false,'▶ attivo finché c\'è un livello più alto già raggiunto');}
{const t=await boot({...base,g:[8,8,8,8,...z(16)],st:3,bs:3,fm:1,essT:0,ess:0,pk:{s:0,a:0,o:0,g:0,b:0}},{});t.click(t.$('n1'));const w0=t.S().ach.wn;await t.adv(12000);
 ok(t.S().st===3&&t.S().bs===3&&t.S().ach.wn>w0,'con il farm acceso si vince sempre lo stesso livello ('+(t.S().ach.wn-w0)+' vittorie, livello '+t.S().st+')');}
{const t=await boot({...base,g:[8,8,8,8,...z(16)],st:3,bs:3,fm:0,essT:0,ess:0,pk:{s:0,a:0,o:0,g:0,b:0}},{});t.click(t.$('n1'));await t.adv(12000);
 ok(t.S().st>3&&t.S().bs===t.S().st,'senza farm si avanza e il livello migliore sale ('+t.S().st+')');}
{const t=await boot({...base,g:[1,1,...z(18)],st:12,bs:12,fm:0,essT:0,ess:0,pk:{s:0,a:0,o:0,g:0,b:0},sq:[]},{});t.click(t.$('n1'));await t.adv(45000);
 ok(t.S().st<12&&t.S().bs===12,'sconfitte di fila → ritirata di un livello, record intatto (livello '+t.S().st+', record '+t.S().bs+')');
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}

// --- colpo a terra del boss: avviso e schivata
{const t=await boot({...base,g:[13,13,13,13,...z(16)],st:20,bs:20,fm:1,essT:0,ess:0,up:{l:0,d:0,o:0,a:0},pk:{s:0,a:0,o:0,g:0,b:0},sq:[]},{});t.click(t.$('n1'));
 let warned=false,dodged=false;
 for(let i=0;i<40;i++){await t.adv(250);if(t.$('en').classList.contains('warn')){warned=true;t.$('arena').dispatchEvent(new t.w.Event('pointerdown',{bubbles:true}))}
  if(/Dodged|Schivato/.test(t.$('arena').textContent))dodged=true}
 ok(warned,'il boss avvisa prima del colpo a terra');ok(dodged,'toccare l\'arena durante l\'avviso schiva il colpo');
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}

// --- l'avviso del colpo del boss si legge per tutto il tempo in cui si può schivare (prima svaniva in un decimo di secondo, come i numeri dei danni)
{const sv={...base,g:[13,13,13,13,...z(16)],st:20,bs:20,fm:1,essT:0,ess:0,up:{l:0,d:0,o:0,a:0},pk:{s:0,a:0,o:0,g:0,b:0},sq:[]},av=t=>t.q('#arena .say.a'),carica=t=>t.$('en').classList.contains('warn');
 const attendi=async t=>{t.click(t.$('n1'));for(let i=0;i<400&&!carica(t);i++)await t.adv(50);return carica(t)};
 const t=await boot(sv,{});const c=await attendi(t);ok(c&&/Colpo in arrivo! Tocca per schivare|Slam incoming! Tap to dodge/.test((av(t)||{}).textContent||''),'avviso del boss: scritta grande al centro, non tra i numeri dei danni');
 let ms=0;while(carica(t)&&av(t)&&ms<3000){await t.adv(50);ms+=50}ok(ms>=1400,'…resta finché arriva il colpo ('+ms+' ms)');await t.adv(300);ok(!av(t),'…e poi se ne va');
 const t2=await boot(sv,{});await attendi(t2);await t2.adv(300);const c2=!!av(t2);t2.down(t2.$('arena'));ok(c2&&!av(t2),'chi tocca vede sparire subito l\'avviso: la schivata è registrata');
 let d=false;for(let i=0;i<10&&!d;i++){await t2.adv(250);d=/Schivato|Dodged/.test(t2.$('arena').textContent)}ok(d,'…e quando il colpo arriva legge «Schivato!»');
 const t3=await boot(sv,{});await attendi(t3);t3.click(t3.$('stPrev'));await t3.adv(600);ok(!av(t3),'cambiando livello durante l\'avviso, la scritta non resta sul nemico nuovo');ok(t.errs.length+t2.errs.length+t3.errs.length===0,'avviso del boss: nessun errore JS '+[t,t2,t3].flatMap(x=>x.errs).slice(0,2));
 // ora che restano visibili, due abilità lanciate insieme non devono scriversi una sull'altra: ognuna ha la sua riga
 const t4=await boot({...sv,g:[1,0,0,5,6,4,0,8,...z(12)],st:15,bs:15,fm:0},{});t4.click(t4.$('n1'));let insieme=0,righe=new Set();for(let i=0;i<900&&insieme<2;i++){await t4.adv(50);const e=t4.qa('#arena .dm.sp');if(e.length>=2){insieme=e.length;righe=new Set(e.map(x=>x.style.getPropertyValue('--n')))}}
 ok(insieme>=2&&righe.size===insieme&&!righe.has(''),'abilità lanciate insieme: una riga ciascuna ('+insieme+' scritte, righe «'+[...righe].join(' ')+'»)');
 // la riga occupata può non essere la prima (quella sopra è già sparita): la scritta nuova prende una riga libera, non quella occupata
 {const t5=await boot({...sv,g:[1,0,0,5,6,4,0,8,...z(12)],st:15,bs:15,fm:0},{});t5.click(t5.$('n1'));const finta=t5.w.document.createElement('div');finta.className='dm sp';finta.id='finta';finta.style.setProperty('--n',1);t5.$('arena').appendChild(finta);
  let n=null;for(let i=0;i<900&&n===null;i++){await t5.adv(50);const e=t5.q('#arena .dm.sp:not(#finta)');if(e)n=e.style.getPropertyValue('--n')}ok(n!==null&&n!=='1','una scritta nuova non copre quella rimasta nella seconda riga (riga '+n+')')}
 // i testi che volano via (danni, abilità, «Schivato!»): la curva dell'animazione portava subito l'opacità a zero
 const css=fs.readFileSync(P+'/src/style.css','utf8'),k=[...css.matchAll(/@keyframes rise\{((?:[^{}]*\{[^{}]*\})*)\}/g)].pop()[1],pieno=Math.max(0,...[...k.matchAll(/(\d+)%\{[^{}]*opacity:1\b/g)].map(m=>+m[1])),dur=+[...css.matchAll(/\.dm\{[^{}]*animation:rise ([\d.]+)s/g)].pop()[1];
 ok(pieno/100*dur>=.5,'danni e abilità restano ben visibili per almeno mezzo secondo ('+(pieno/100*dur).toFixed(2)+' s)')}

// --- bentornato con la battaglia che avanza da sola
{const clock0=1.8e12;const t=await boot({...base,g:[10,10,10,10,...z(16)],st:5,bs:5,fm:0,essT:0,ess:0,ls:clock0-7200e3},{});await t.adv(1500);
 ok(t.$('wb').classList.contains('on')&&/Stages won while away|Livelli vinti/.test(t.$('wbB').textContent),'la finestra «bentornato» mostra i livelli vinti mentre eri via: '+t.$('wbB').textContent.replace(/\s+/g,' ').slice(0,90));
 ok(t.S().bs>5,'il livello migliore è salito offline ('+t.S().bs+')');
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}
// --- punto 1: scudo serie, barra obiettivo, rami infiniti, festeggiamento, analytics
const dn=Math.floor((1.8e12-new Date().getTimezoneOffset()*60000)/864e5);
const dl0=o=>({d:-1,m:[],last:-1,st:0,dbl:1,lr:null,wk:-1,w:null,...o});

// --- «1 giorno», non «1 giorni»: serie del bonus giornaliero e giorni alla fine della stagione, in ogni lingua (in francese anche lo zero è singolare)
for(const [l,uno,tanti,zero,fine] of [['it','1 giorno','3 giorni','0 giorni','1 giorno alla fine della stagione'],['en','1 day','3 days','0 days','1 day until the season ends'],['es','1 día','3 días','0 días','1 día para el final de la temporada'],['fr','1 jour','3 jours','0 jour','1 jour avant la fin de la saison'],['ru','1 дн.','3 дн.','0 дн.','1 дн. до конца сезона'],['zh','1 天','3 天','0 天','1 天后赛季结束']]){
 const serie=async st=>{const t=await boot({...base,lp:l,introSeen:1,dl:dl0({d:dn,last:dn,st})},{});await t.adv(300);t.click(t.$('tDaily'));return t.$('dBody').querySelector('.dc').textContent.replace(/^.*[:：]\s*/,'').trim()};
 const s1=await serie(1),s3=await serie(3),s0=await serie(0);const t=await boot({...base,lp:l,introSeen:1,dl:dl0({d:dn,last:dn,st:1}),ul:['v2','ups','day','pas'],ch:{ps:{o:dn-27,s:0,xp:0,cl:[],cp:[],prem:0,dd:-1,dm:0,dw:0}}},{});await t.adv(300);t.click(t.$('tPas'));const p=t.$('pasB').querySelector('.cs').textContent;
 ok(s1===uno&&s3===tanti&&s0===zero&&p.includes(fine),l+': «'+s1+'», «'+s3+'», «'+s0+'», «'+p.replace(/^.*· /,'').slice(0,40)+'»')}
// --- prima dello sblocco delle Avventure nessun messaggio parla di ordini o feste: il giocatore nuovo leggeva «Ordine completato: riscuoti!» alla terza unione, senza un posto dove farlo
{const t=await boot({tut:3,c:1e7,g:[1,1,1,1,...z(16)],ls:1.8e12-1000},{}),msg=[],leggi=()=>{const x=t.$('toast');if(x.style.opacity!=='0'&&x.textContent&&msg[msg.length-1]!==x.textContent)msg.push(x.textContent)},aperte=()=>t.$('tExp').style.display!=='none',ord=()=>msg.filter(m=>/ordin|committent|riscuot|order|collect|🔔|📜|🎪/i.test(m));
 let un=0;for(let i=0;i<1500&&!aperte();i++){for(const id of ['ulp','ups','daily','mis','col','trop','intro'])t.$(id).classList.remove('on');
  const by={};let fatto=0;for(const e of t.qa('#grid .c')){const k=e.dataset.t;if(!k)continue;if(by[k]){t.click(by[k]);t.click(e);fatto=1;un++;break}by[k]=e}if(!fatto)t.click(t.$('spawn'));if(!aperte()){await t.adv(260);if(!aperte())leggi()}}
 ok(aperte()&&un>20&&t.S().ord.list.some(o=>o.d),'partita nuova fino alle Avventure: '+un+' unioni, con un ordine già completato');ok(!ord().length,'…e prima dello sblocco nessun messaggio su ordini o feste ('+ord().slice(0,2).join(' / ')+')');
 msg.length=0;for(let i=0;i<20;i++){await t.adv(250);leggi()}ok(msg.some(m=>/^🔔/.test(m))&&t.$('tExp').classList.contains('n'),'appena si aprono, la campanella avvisa che c\'è un ordine da riscuotere ('+msg.slice(0,3).join(' / ')+')');ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));
 // stessa cosa per «Nuova festa»: chi non ha le Avventure non ha la scheda Evento
 const ev=async ul=>{const m=[],spia=(c,w)=>{new w.MutationObserver(rs=>rs.forEach(r=>r.addedNodes.forEach(n=>m.push(n.textContent)))).observe(w.document.getElementById('toast'),{childList:true});return{}}; // registra ogni messaggio fin dall'avvio
  const t=await boot({...base,ul,introSeen:1,dl:dl0({last:dn}),ev:{wk:Math.floor((dn+3)/7)-1,el:0,p:0,tot:0,b:0,ok:0,x:0,m:null,got:0,cl:[],sp:{}}},{bridge:true,bx:spia});await t.adv(4000);return m.filter(x=>/^🎪/.test(x))};
 const senza=await ev(['v2','ups']),con=await ev(['v2','ups','col','exp']);ok(!senza.length&&con.length===1,'la festa nuova si annuncia solo a chi ha già le Avventure («'+senza+'» / «'+con+'»)')}

{const wk=Math.floor((dn+3)/7),d=new Date(1.8e12),mo=d.getFullYear()*12+d.getMonth(),M=(t,n,p)=>({t,n,p,c:0});
 const t=await boot({...base,dl:dl0({last:dn,d:dn,m:[M('merge',30,30),M('spawn',20,3)],wk,wl:[M('dmis',15,14),M('days',5,1)],mo,ml:[M('wmis',10,0),M('days',20,1)]})},{});
 t.click(t.$('tMis'));ok(t.qa('#misB [data-a=c]').length===1,'missione giornaliera completata: si può riscuotere');
 const c0=t.S().c;t.click(t.q('#misB [data-a=c]'));const s1=t.S();
 ok(s1.dl.m[0].c===1&&s1.c>c0&&s1.dl.wl[0].p===15,'riscossa: monete date e la settimanale «completa missioni giornaliere» avanza');
 t.click(t.qa('#misTabs .b')[1]);t.click(t.q('#misB [data-a=c]'));const s2=t.S();
 ok(s2.dl.wl[0].c===1&&s2.dl.ml[0].p===1&&s2.ess>s1.ess,'settimanale riscossa: 🔮 e la mensile avanza');}
{const t=await boot({...base,dl:dl0({last:dn-2,st:5,sh:1})},{});
 t.click(t.$('tDaily'));ok(/Hai saltato|You missed/.test(t.$('dBody').textContent),'serie a rischio con scudo: la schermata avvisa che lo scudo la salva');
 t.click(t.q('#dBody [data-a=cd]'));ok(t.S().dl.st===6&&t.S().dl.sh===0,'saltato un giorno con lo scudo: la serie continua (6) e lo scudo si consuma');
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({...base,dl:dl0({last:dn-2,st:5,sh:0})},{});
 t.click(t.$('tDaily'));t.click(t.q('#dBody [data-a=cd]'));ok(t.S().dl.st===1,'saltato un giorno senza scudo: la serie riparte da 1');}
{const t=await boot({...base,dl:dl0({last:dn-1,st:6,sh:0})},{});
 t.click(t.$('tDaily'));t.click(t.q('#dBody [data-a=cd]'));ok(t.S().dl.st===7&&t.S().dl.sh===1,'7° giorno di serie riscosso: lo scudo si ricarica');}
{const t=await boot({...base},{});
 ok(t.S().dl.sh===1&&t.S().pk.x===0&&t.S().an&&t.S().an.id.length>5,'vecchio salvataggio: scudo pronto, nuovi livelli a 0, ID analytics creato');
 ok(t.$('goal').classList.contains('on')&&/daily|giornaliero/i.test(t.$('goalT').textContent),'barra obiettivo: con il bonus pronto lo propone ('+t.$('goalT').textContent+')');
 t.click(t.$('goal'));ok(t.$('daily').classList.contains('on'),'toccando l\'obiettivo si apre la schermata giusta');}
{const q={...base,ess:0,col:Array(12).fill(1),dl:dl0({last:dn})};
 {const t=await boot({...q,ach:{...base.ach,pr:0}},{});
  ok(/Dark summoning|Evocazione oscura/.test(t.$('goalT').textContent),'senza premi da riscuotere e mai evocato: l\'obiettivo è la prima Evocazione oscura ('+t.$('goalT').textContent+')');}
 {const t=await boot(q,{});
  ok(/Discover|Scopri/.test(t.$('goalT').textContent)&&/level 7|livello 7/.test(t.$('goalT').textContent),'già evocato: l\'obiettivo è scoprire il prossimo mostro ('+t.$('goalT').textContent+')');}
 {const t=await boot({...q,disc:Array(39).fill(1)},{});
  ok(/boss/i.test(t.$('goalT').textContent),'tutti i mostri scoperti: l\'obiettivo è il boss ('+t.$('goalT').textContent+')');}}
{const t=await boot({...base,tut:1},{});
 ok(!t.$('goal').classList.contains('on'),'durante il tutorial la barra obiettivo è nascosta');}
{const t=await boot({...base,ess:500,essT:500,dl:dl0({last:dn})},{});
 t.click(t.$('ess'));ok(t.$('ups').classList.contains('on')&&t.$('ups').dataset.t==='2'&&t.qa('#tBody [data-a=pr]').length===6,'albero (scheda Essenze dei Potenziamenti): 6 rami infiniti visibili');
 t.click(t.q('[data-a=pr][data-k=x]'));ok(t.S().pk.x===1&&t.S().ess===497,'un livello di Alchimia costa 3 🔮');
 t.click(t.q('[data-a=prm][data-k=t]'));const l=t.S().pk.t,cost=n=>Math.ceil(3*Math.pow(1.22,n));let sp=0;for(let i=0;i<l;i++)sp+=cost(i);
 ok(l>8&&t.S().ess===497-sp&&t.S().ess<cost(l),'«Max» compra finché bastano le Essenze: Furia livello '+l+', restano '+t.S().ess);
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({...base,g:[8,8,...z(18)],disc:Array(26).fill(0).map((_,i)=>i<8?1:0),dl:dl0({last:dn})},{});
 const cells=t.qa('#grid .c');t.click(cells[0]);t.click(cells[1]);
 ok(t.qa('.mfx i').length>0&&!t.q('#grid .mfx'),'unione: scintille fuori dalla griglia (non cancellate dal ridisegno)');
 ok(t.$('cele').classList.contains('on')&&!!t.q('#cele .ci .evs .old')&&!!t.q('#cele .ci .evs .nw'),'mostro nuovo: scheda con l\'evoluzione (mostro di prima → mostro nuovo)');await t.adv(800);ok(t.qa('#cele .pt').length>0,'dopo il lampo dell\'evoluzione: particelle');
 const an=t.S().an;ok(an.f.first_merge>0&&an.ss===1&&an.d.length===1,'analytics: prima unione registrata (a '+an.f.first_merge+'s), 1 sessione, 1 giorno');
 await t.adv(2200);ok(!t.$('cele').classList.contains('on'),'la scheda sparisce da sola');
 t.prestige();await t.adv(300);ok(t.S().an.id===an.id&&t.S().an.f.prestige>0,'analytics: ID e cronologia restano dopo l\'Evocazione oscura');
 ok(t.errs.length===0,'nessun errore JS '+t.errs.slice(0,2));}

// --- motivi per tornare (interfaccia): spedizioni, uova, ordini, evento, serie lunga
const dn2=Math.floor((1.8e12-new Date().getTimezoneOffset()*60000)/864e5);
{const t=await boot({...base,introSeen:1,dl:{d:-1,m:[],last:dn2,st:2,dbl:1,lr:null}},{});
 t.click(t.$('tExp'));await t.adv(300);ok(t.$('tm').classList.contains('on')&&t.qa('#tmB [data-a=xs]').length===3,'timer: il pannello si apre con 3 spedizioni (1h/4h/8h)');
 ok(!/undefined|NaN/.test(t.$('tmB').textContent),'timer: nessun testo mancante nel pannello');
 t.click(t.q('#tmB [data-a=xs][data-q="0"]'));await t.adv(300);ok(t.S().exp.run.length===1,'spedizione: parte');
 {t.click(t.$('tExp'));await t.adv(300);const btn=t.q('#tmB [data-a=xp]'),txt=t.q('#tmB .tt').textContent;await t.adv(3000);
  ok(t.q('#tmB [data-a=xp]')===btn,'timer: i pulsanti NON vengono ridisegnati a ogni secondo (un tocco non si perde)');ok(t.q('#tmB .tt').textContent!==txt,'timer: il conto alla rovescia scorre comunque');t.click(t.$('tmClose'))}
 const et=t.S().exp.run[0].et;t.click(t.$('tmClose'));await t.adv(6000);ok(t.S().exp.run[0].et===et,'la spedizione tiene il suo orario (nessun azzeramento)');
 t.jump(3700e3);await t.adv(800);ok(t.$('tExp').classList.contains('n'),'spedizione pronta: pallino rosso sul pulsante');
 const c0=t.S().c;t.click(t.$('tExp'));t.click(t.q('#tmB [data-a=xc]'));await t.adv(300);ok(t.S().exp.run.length===0&&t.S().c>c0,'riscossione della spedizione');
 t.click(t.qa('#tmTabs .b')[1]);ok(!t.q('#tmB [data-a=xs]')&&!!t.q('#tmB [data-a=nb]'),'timer: la scheda Nidi mostra solo i nidi');t.click(t.q('#tmB [data-a=nb][data-k="1"]'));await t.adv(300);ok(t.S().inc.r.length===1,'uovo incubato nel nido');
 t.click(t.q('#tmB [data-a=np]'));await t.adv(300);ok(t.S().inc.r.length===1,'senza pubblicità disponibile il timer non scende');
 t.jump(3700e3);await t.adv(800);t.click(t.q('#tmB [data-a=nc]'));await t.adv(300);ok(t.S().inc.r.length===0&&t.S().inc.h===1,'uovo riscosso dopo 1h');
 ok(t.errs.length===0,'timer: nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({...base,introSeen:1,dl:{d:-1,m:[],last:dn2,st:2,dbl:1,lr:null}},{});await t.adv(1500);
 ok(t.S().ord&&t.S().ord.list.length===2&&t.S().ord.list.every(o=>!o.d&&!o.c&&o.et>0&&o.ic),'ordini: due richieste aperte, non già soddisfatte');
 t.click(t.$('tExp'));t.click(t.qa('#tmTabs .b')[2]);ok(/📜/.test(t.$('tmB').textContent)||t.qa('#tmB .ms').length>=2,'ordini: visibili nel pannello');
 t.click(t.$('tmClose'));t.click(t.$('mall'));await t.adv(300);t.click(t.$('tExp'));await t.adv(300);
 ok(t.errs.length===0,'ordini: «Unisci tutto» non genera errori');}
{const t=await boot({...base,introSeen:1,dl:{d:-1,m:[],last:dn2,st:2,dbl:1,lr:null},ev:{wk:Math.floor((dn2+3)/7),el:0,p:500,tot:120,b:0,ok:1,x:0,m:null,got:0,cl:[],sp:{}}},{});
 t.click(t.$('tExp'));await t.adv(300);t.click(t.qa('#tmTabs .b')[3]);const n0=t.qa('#grid .c.f').length;
 ok(!!t.q('#tmB .evh')&&t.qa('#tmB .evst').length===4&&t.qa('#tmB .evmi').length===6&&t.qa('#tmB .evsi').length===7&&!/NaN|undefined/.test(t.$('tmB').textContent),'evento: festa, 4 modi per guadagnare 💠, 6 traguardi e negozio');
 ok(t.qa('#tmB [data-a=em]').length===2&&/Avventure|Adventures/.test(t.$('tmT').textContent),'evento: 2 traguardi pronti con 120 💠 guadagnati; il pannello si chiama Avventure');
 {const tk=t.S().ch?t.S().ch.t:0;t.click(t.q('#tmB [data-a=em]'));await t.adv(300);ok(t.S().ev.cl.includes(0)&&t.S().ch.t===tk+2&&t.qa('#tmB [data-a=em]').length===1,'evento: traguardo riscosso (🎫 +2)')}
 t.click(t.q('#tmB [data-a=eb][data-i="5"]'));await t.adv(300);ok(t.qa('#grid .c.f').length===n0+1,'evento: il campione è UN mostro in più (non riempie il laboratorio)');
 const b0=t.S().boost;t.click(t.q('#tmB [data-a=eb][data-i="0"]'));await t.adv(300);ok(t.S().boost-1.8e12<2*3600e3,'evento: ⚡ dà 60 minuti, non 1000 ore');
 ok(t.errs.length===0,'evento: nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({...base,introSeen:0,tut:3,dl:{d:-1,m:[],last:dn2-1,st:6,dbl:1,lr:null,sh:0}},{});await t.adv(1200);
 ok(t.$('intro').classList.contains('on'),'introduzione ai timer mostrata una volta');
 t.click(t.q('#introOk'));ok(!t.$('intro').classList.contains('on'),'«Ho capito!» la chiude');
 t.click(t.$('tDaily'));t.click(t.q('#dBody [data-a=cd]'));await t.adv(1200);ok(t.S().dl.cl.includes(7),'serie 7: il traguardo arriva da solo');
 ok(!/undefined/.test(t.$('dBody').textContent),'calendario serie senza testi mancanti');}
{const t=await boot({...base,introSeen:1,dl:{d:-1,m:[],last:-1,st:0,dbl:1,lr:null},exp:{run:[{q:1,st:1.8e12-1000,et:1.8e12+5e6,v:1000}]}},{});await t.adv(6000);
 ok(t.S().exp.run[0].et===1.8e12+5e6,'ricaricando un salvataggio con spedizione in corso l\'orario resta quello salvato');}

// --- Evocazione oscura con timer in corso: spedizioni e uova restano, gli ordini aperti si rinnovano, il resto della partita si azzera
{const t=await boot({...base,introSeen:1,dl:{d:-1,m:[],last:dn2,st:2,dbl:1,lr:null},exp:{run:[{q:1,st:1.8e12-1000,et:1.8e12+9e6,v:500}]},inc:{r:[{k:1,t:1,st:1.8e12-1000,b:100}],h:2,nes:1,k:[0,1,2,3]},ord:{list:[],n:7,best:6,tier:3,miss:0,hot:0}},{});
 await t.adv(1500);const oldOrd=t.S().ord.list.map(o=>o.et).join();
 t.click(t.$('n2'));t.prestige();await t.adv(6000);const S2=t.S();
 ok(S2.exp.run.length===1&&S2.exp.run[0].et===1.8e12+9e6,'prestigio: la spedizione in corso resta con il suo orario');
 ok(S2.inc.r.length===1&&S2.inc.h===2,'prestigio: il nido e le schiuse restano');
 ok(S2.ord.n===7&&S2.ord.tier===3&&S2.ord.list.map(o=>o.et).join()!==oldOrd,'prestigio: grado e conteggio ordini restano, quelli aperti si rinnovano');
 ok(S2.ach.pr===(base.ach.pr||0)+1&&t.errs.length===0,'prestigio con timer: eseguito senza errori');}

// --- sblocchi a obiettivi: un giocatore nuovo parte con il solo laboratorio, le funzioni si aprono con i traguardi
{const t=await boot({g:[3,3,...z(18)],tut:3,disc:[1,1,1,...z(23)],ul:['v2','ups'],introSeen:0},{});await t.adv(1200);
 ok(t.$('n1').classList.contains('lk')&&!t.$('n2').classList.contains('lk'),'giocatore nuovo: Battaglia chiusa (lucchetto), Potenziamenti aperti');
 ok(t.qa('#tools .tb').filter(b=>b.style.display!=='none').map(b=>b.id).join()==='tShop'&&t.$('adr').style.display==='none'&&!t.$('intro').classList.contains('on'),'all\'inizio in alto solo il negozio, niente boost, niente introduzione ai timer');
 ok(t.$('goal').classList.contains('ul')&&/level 4|livello 4/.test(t.$('goalT').textContent),'la barra obiettivo indica il prossimo sblocco ('+t.$('goalT').textContent+')');
 ok(t.$('u2').style.display==='none'&&t.$('uLk').style.display!=='none','potenziamenti: quelli chiusi non si vedono, il prossimo mostra il requisito');
 const st0=t.S().st;await t.adv(3000);ok(t.S().st===st0,'prima dello sblocco la battaglia è ferma');
 t.click(t.$('n1'));ok(!t.$('batV').classList.contains('on')&&/Dark summoning|Evocazione oscura/.test(t.$('toast').textContent),'toccare Battaglia chiusa non la apre e dice cosa serve ('+t.$('toast').textContent+')');
 const cells=t.qa('#grid .c');t.click(cells[0]);t.click(cells[1]);await t.adv(1500);
 ok(t.S().ul.includes('ads')&&!t.S().ul.includes('bat')&&t.$('ulp').classList.contains('on')&&t.$('adr').style.display!=='none','mostro di livello 4 → boost con video sbloccati con la finestra «Nuova funzione»');
 await t.adv(600);t.click(t.q('#ulp [data-a=go]'));ok(!t.$('ulp').classList.contains('on'),'«Andiamo!» chiude la finestra');
 t.click(t.$('n2'));t.prestige();ok(t.S().ach.pr===0,'senza abbastanza monete niente Evocazione oscura');
 ok(t.errs.length===0,'sblocchi: nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({g:[5,5,...z(18)],tut:3,disc:[1,1,1,1,1,1,1,0,...z(18)],ul:['v2','ups','ads','day','col','exp','pr','u2','u3','u4'],run:9e5,introSeen:1},{});await t.adv(600);
 ok(t.$('n1').classList.contains('lk'),'prima dell\'Evocazione oscura la Battaglia è chiusa');
 t.click(t.$('n2'));t.prestige();await t.adv(1500);
 ok(t.S().ach.pr===1&&t.S().ul.includes('bat')&&t.S().ul.includes('por')&&t.$('ulp').classList.contains('on'),'prima Evocazione oscura → Battaglia (e Portale) sbloccati');
 t.click(t.q('#ulp [data-a=go]'));ok(t.$('batV').classList.contains('on'),'«Andiamo!» apre la Battaglia');
 ok(t.errs.length===0,'sblocchi dopo l\'Evocazione: nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({...base,ul:['col']},{});await t.adv(600);
 ok(['ups','bat','day','col','exp','por','tow','u5'].every(k=>t.S().ul.includes(k))&&!t.$('ulp').classList.contains('on'),'salvataggio di prima con Evocazione oscura: tutto resta aperto, senza finestre');}

// --- video «Unione 5 minuti» (prima dell'unione automatica) e boost x2 di 5 minuti
{const rw={};const adv=calls=>({advertisement:{on:(e,cb)=>{if(e==='rewarded_state_changed')rw.cb=cb},showInterstitial:p=>{calls.push(p);return Promise.resolve()},showRewarded:p=>{calls.push('rw:'+p);Promise.resolve().then(()=>{rw.cb('opened');rw.cb('rewarded');rw.cb('closed')})}}});
 const t=await boot({...base,pk:{s:0,a:0,o:0,g:0,b:0},g:[1,1,4,4,6,6,...z(14)],introSeen:1,dl:dl0({last:dn})},{bridge:true,bx:adv});await t.adv(600);
 ok(t.$('a3').style.display!=='none','senza unione automatica c\'è il pulsante «Unione 5 min»');
 t.click(t.$('a3'));await t.adv(300);ok(t.S().amAd>1.8e12+290e3,'video guardato: unione dei mostri attiva per 5 minuti');
 await t.adv(10300);const g=t.S().g;ok(g.filter(x=>x===2).length===1&&g.filter(x=>x===4).length===2,'dopo 10s si uniscono 2 mostri (la coppia più bassa)');
 await t.adv(20500);ok(t.S().g.filter(x=>x===7).length===1,'le coppie di livello alto si uniscono anche loro (fino al livello 7)');
 t.click(t.$('a1'));await t.adv(300);ok(t.calls.includes('rw:boost')&&t.S().boost-1.8e12>=290e3,'x2 per 5 minuti');
 ok(t.errs.length===0,'video: nessun errore JS '+t.errs.slice(0,2));}
// --- dove la piattaforma non ha i video con premio (isRewardedSupported falso) non si vedono né i loro pulsanti né i testi che ne parlano.
// Lo stesso giro si fa anche con i video: così si vede che i posti controllati sono quelli giusti
{const T=1.8e12,wk=Math.floor((dn+3)/7),d=new Date(T),mo=d.getFullYear()*12+d.getMonth(),M=(t,n,p)=>({t,n,p,c:0}),bx=sup=>()=>({advertisement:{isRewardedSupported:sup,on(){},showInterstitial:()=>Promise.resolve(),showRewarded:()=>Promise.resolve()}});
 const giro=async sup=>{const v={};
  const t=await boot({...base,g:[13,13,13,13,...z(16)],st:10,bs:10,pk:{s:0,a:0,o:0,g:0,b:0},introSeen:1,dl:dl0({last:dn,d:dn,dbl:0,lr:{c:1000,e:0},m:[M('merge',30,30),M('spawn',20,3)],wk,wl:[M('dmis',15,1)],mo,ml:[M('wmis',10,0)]}),exp:{run:[{q:1,st:T-1000,et:T+9e6,v:500}]},inc:{r:[{k:1,t:1,st:T-1000,b:100}],h:2,nes:1,k:[0,1,2,3]},
   ev:{wk,el:0,p:0,tot:0,b:0,ok:1,x:0,m:null,got:0,cl:[],sp:{},fx:{q:2,st:T-1000,et:T+2e7},fn:{st:T-1000,et:T+7e6}},ch:{ps:{o:dn,s:0,xp:500,cl:[],cp:[],prem:0,dd:-1,dm:0,dw:0}}},{bridge:true,bx:bx(sup)});await t.adv(300);
  const see=(k,id)=>{v[k]=(v[k]||0)+(t.$(id).textContent.match(/📺|video/gi)||[]).length};
  v.laboratorio=+(t.$('adr').style.display!=='none');
  for(const [k,btn,id,tabs,x] of [['missioni','tMis','misB',0,'misClose'],['bonus del giorno','tDaily','dBody',0,'dClose'],['spedizioni e nidi','tExp','tmB','tmTabs','tmClose'],['Portale','tPor','porB',0,'porClose'],['Pass','tPas','pasB',0,'pasClose'],['negozio','tShop','shopB',0,'shopClose']]){
   t.click(t.$(btn));if(tabs)for(const i of [0,1]){t.click(t.qa('#'+tabs+' .b')[i]);see(k+' '+i,id)}else see(k,id);t.click(t.$(x))}
  t.click(t.$('n1'));for(let i=0;i<40&&!t.$('wb').classList.contains('on');i++)await t.adv(500);see('forziere del boss','wbB');ok(!!t.q('#wbB [data-a=wc]'),'forziere del boss: la finestra si è aperta');t.click(t.q('#wbB [data-a=wc]'));
  t.jump(3600e3);await t.adv(600);see('bentornato','wbB');ok(!!t.q('#wbB .wbc'),'bentornato: la finestra si è aperta');ok(t.errs.length===0,'giro dei video ('+(sup?'con':'senza')+'): nessun errore JS '+t.errs.slice(0,2));return v};
 const si=await giro(true),no=await giro(false);
 ok(Object.values(si).every(Boolean),'dove i video ci sono, i loro pulsanti si vedono dappertutto '+JSON.stringify(si));
 for(const k in no)ok(!no[k],'senza video: niente pulsanti né testi sui video ('+k+')');}
{ // …e nemmeno lo sblocco «Boost», che offre solo quelli: niente finestra e niente promessa nella barra obiettivo
 const t=await boot({g:[3,3,...z(18)],tut:3,disc:[1,1,1,...z(23)],ul:['v2','ups'],introSeen:0},{bridge:true,bx:(_,w)=>{w.Math.random=()=>.5;return{advertisement:{isRewardedSupported:false,on(){},showInterstitial:()=>Promise.resolve(),showRewarded:()=>Promise.resolve()}}}});await t.adv(1200); // .5: niente fusione perfetta, il mostro è proprio di livello 4
 ok(t.$('goal').classList.contains('ul')&&/level 5|livello 5/.test(t.$('goalT').textContent),'senza video: la barra obiettivo indica lo sblocco dopo i Boost ('+t.$('goalT').textContent+')');
 const c=t.qa('#grid .c');t.click(c[0]);t.click(c[1]);await t.adv(2500);ok(t.S().g.includes(4)&&!t.$('ulp').classList.contains('on')&&t.$('adr').style.display==='none','senza video: a livello 4 niente finestra «Nuova funzione» per i Boost');}
// --- in ogni lingua i pulsanti dei video dicono che cosa danno (con le parole del resto del gioco) e per quanto; niente parole fisse nei Potenziamenti
for(const [l,x2,am,m5,off] of [['it','Guadagni ×2','Unione automatica','5 min','offline'],['en','Income ×2','Auto-merge','5 min','offline'],['es','Ganancias ×2','Fusión automática','5 min','sin conexión'],['fr','Gains ×2','Fusion auto','5 min','hors ligne'],['ru','Доход ×2','Автослияние','5 мин','офлайн'],['zh','收益 ×2','自动合成','5 分钟','离线']]){
 const t=await boot({...base,pk:{s:0,a:0,o:0,g:0,b:0},introSeen:1,lp:l,dl:dl0({last:dn})},{});await t.adv(600);const a=i=>t.$('a'+i).textContent;
 ok(a(1)===x2+m5&&a(3)===am+m5&&a(2).includes('+'+m5),l+': pulsanti dei video «'+a(1)+'» «'+a(2)+'» «'+a(3)+'»');
 const t2=await boot({...base,am:1,ae:1,up:{l:3,d:2,o:1,a:2,n:1},introSeen:1,lp:l,dl:dl0({last:dn})},{});await t2.adv(600);t2.click(t2.$('n2'));const u=k=>t2.$('u'+k).textContent;
 ok(u(2).includes('% '+off)&&u(7).includes(' '+m5.slice(2)),l+': «% '+off+'» e «'+m5.slice(2)+'» nei Potenziamenti');
 if(l==='zh')ok(!/[A-Za-z]{3,}/.test(['u0','u1','u2','u3','u4','u5','u6','u7'].map(i=>t2.$(i).textContent).join(' ')),'zh: nessuna parola in lettere latine nei Potenziamenti')}
{ // l'unione automatica comprata con un video: il pulsante mostra il tempo che resta
 const t=await boot({...base,pk:{s:0,a:0,o:0,g:0,b:0},amAd:1.8e12+200e3,introSeen:1,dl:dl0({last:dn})},{});await t.adv(600);ok(/^Unione automatica|^Auto-merge/.test(t.$('a3').textContent)&&/3:1\d$/.test(t.$('a3').textContent),'video «Unione automatica» in corso: tempo rimasto sul pulsante ('+t.$('a3').textContent+')')}
// --- Incubatrice automatica: si sblocca con 5 Essenze, poi -0,5s a livello; i vecchi salvataggi la tengono
{const t=await boot({...base,ess:6,essT:6,c:1e9,am:1,introSeen:1,dl:dl0({last:dn})},{});await t.adv(600);t.click(t.$('n2'));
 ok(t.$('aeB').style.display!=='none'&&t.$('u5').style.display==='none'&&/5/.test(t.$('aeB').textContent),'incubatrice: prima si sblocca con 🔮 5');
 t.click(t.$('aeB'));await t.adv(300);ok(t.S().ae===1&&t.S().ess===1&&t.$('u5').style.display!=='none'&&/30\.0s/.test(t.$('u5').textContent),'incubatrice sbloccata: un uovo ogni 30s');
 t.click(t.$('u5'));await t.adv(300);ok(t.S().up.f===1&&/29\.5s/.test(t.$('u5').textContent),'incubatrice liv. 1: 29,5s');
 ok(/×1\.15/.test(t.$('u0').textContent)&&/% offline/.test(t.$('u2').textContent),'le descrizioni mostrano quanto danno (Laboratorio ×1,15, Sonno profondo in %)');
 ok(t.errs.length===0,'incubatrice: nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({...base,up:{l:3,d:2,o:1,a:2,f:8},introSeen:1,dl:dl0({last:dn})},{});ok(t.S().ae===1&&t.S().up.f===49,'vecchio salvataggio con l\'incubatrice: resta sbloccata con lo stesso intervallo ('+t.S().up.f+')')}
// --- Spedizione e uovo della festa nelle Avventure
{const t=await boot({...base,c:1e9,introSeen:1,dl:dl0({last:dn})},{});await t.adv(600);t.click(t.$('tExp'));t.click(t.qa('#tmTabs .b')[0]);
 ok(t.qa('#tmB [data-a=fs]').length===3,'spedizioni: c\'è la spedizione della festa (3 durate)');t.click(t.q('#tmB [data-a=fs][data-q="0"]'));await t.adv(300);
 ok(t.S().ev.fx&&t.S().ev.fx.q===0&&!!t.q('#tmB [data-a=fp]'),'spedizione della festa partita, con il video «-5 min»');
 t.click(t.qa('#tmTabs .b')[1]);t.click(t.q('#tmB [data-a=nb2]'));await t.adv(300);ok(t.S().ev.fn&&!!t.q('#tmB [data-a=np2]'),'uovo della festa nel nido');
 t.jump(3*3600e3);await t.adv(800);t.click(t.q('#tmB [data-a=nc2]'));await t.adv(300);const p1=t.S().ev.p;t.click(t.qa('#tmTabs .b')[0]);t.click(t.q('#tmB [data-a=fc]'));await t.adv(300);
 ok(t.S().ev.fn===null&&t.S().ev.fx===null&&t.S().ev.p>p1&&p1>0,'riscossi: 💠 per l\'evento ('+t.S().ev.p+')');ok(t.errs.length===0,'festa: nessun errore JS '+t.errs.slice(0,2));}
// --- Unione e incubatrice automatiche a gioco chiuso: un'azione ogni 5 minuti
{const t=await boot({...base,am:1,ae:1,g:[1,1,1,1,2,2,...z(14)],ach:{...base.ach,mg:0},introSeen:1,dl:dl0({last:dn}),ls:1.8e12-3600e3},{});await t.adv(1500);
 const s=t.S();ok(s.ach.mg>=3&&s.g.filter(Boolean).length>6-3,'a gioco chiuso (1 ora): unioni ('+s.ach.mg+') e uova automatiche');ok(/🔄|🐣/.test(t.$('wbB').textContent),'bentornato: quante unioni e uova automatiche');}
// --- Potenziamenti della battaglia
{const t=await boot({...base,c:1e9,introSeen:1,dl:dl0({last:dn})},{});await t.adv(600);t.click(t.$('n2'));t.click(t.qa('#upsTabs .b')[1]);
 t.click(t.q('#upsBat [data-k=a]'));t.click(t.q('#upsBat [data-k=c]'));ok(t.S().ub.a===1&&t.S().ub.c===1&&/6%/.test(t.q('#upsBat [data-k=c]').textContent),'battaglia: attacco e critico comprati (critico 6%)');t.click(t.$('closeUps'));
 t.click(t.$('n1'));await t.adv(3000);ok(/🎯 6%/.test(t.$('ts').textContent)&&/👑/.test(t.$('tag').textContent),'battaglia: critico e livelli al boss mostrati');ok(t.errs.length===0,'battaglia: nessun errore JS '+t.errs.slice(0,2));}
// --- Campioni: livelli con i Tomi, Palestra, Prove dei Campioni (Mondo 2)
{const t=await boot({...base,wd:2,introSeen:1,dl:dl0({last:dn}),ch:{t:0,own:{0:1,9:2,21:1},tm:30,ld:[9]}},{});await t.adv(600);
 t.click(t.$('tPor'));t.click(t.qa('#porTabs .b')[1]);ok(t.qa('#porB .gys').length===2&&/30/.test(t.q('#porB .tmc').textContent)&&t.qa('#porB .chc .lvb').length>=3,'campioni: Tomi, 2 posti in Palestra, livello sulle carte');
 t.click(t.q('#porB .chg [data-a=sel][data-i="9"]'));ok(!!t.q('#porB [data-a=lv1]'),'scheda del campione con il livello');t.click(t.q('#porB [data-a=lv10]'));const s1=t.S();ok(s1.ch.tm===20&&s1.ch.lv[9]>1,'10 Tomi usati: livello '+s1.ch.lv[9]);
 t.click(t.q('#porB [data-a=gym]'));ok(t.S().ch.gym.s.includes(9),'campione messo in Palestra');
 t.click(t.q('#porB [data-a=cf][data-v="0"]'));ok(t.qa('#porB .chg .chc').length===CH0F,'filtro elemento 🔥');t.click(t.$('porClose'));
 ok(t.$('bTri').style.display!=='none','Mondo 2: compaiono le Prove dei Campioni');t.click(t.$('bTri'));ok(t.qa('#triB .trt .chc').length===3&&!!t.q('#triB [data-a=fight]'),'prove: squadra di 3 e pulsante per combattere');
 t.click(t.q('#triB [data-a=fight]'));await t.adv(300);ok(t.S().ch.tri.best>=1,'prova 1 superata');ok(t.errs.length===0,'campioni: nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({...base,wd:1,introSeen:1,dl:dl0({last:dn})},{});ok(t.$('bTri').style.display==='none','Mondo 1: niente Prove dei Campioni');}
// --- Pass Premium: si propone solo ciò che la piattaforma ha (acquisto, video, tutti e due o niente)
for(const [nome,vd,pay,col,re] of [['solo i video',true,false,3,/^(?!.*subito).*5 video/],['solo l\'acquisto',false,true,3,/^(?!.*video).*subito/],['video e acquisto',true,true,3,/subito.*5 video/],['né video né acquisti',false,false,2,/^$/]]){
 const t=await boot({...base,introSeen:1,dl:dl0({last:dn}),ch:{ps:{o:dn,s:0,xp:2*230+10,cl:[],cp:[],prem:0,dd:-1,dm:0,dw:0}}},{bridge:true,bx:()=>({advertisement:{isRewardedSupported:vd,on(){},showInterstitial:()=>Promise.resolve(),showRewarded:()=>Promise.resolve()},payments:{isSupported:pay,getCatalog:async()=>[{id:'pass_premium',price:'3 $'}],getPurchases:async()=>[]}})});
 await t.adv(600);t.click(t.$('tPas'));const b=t.q('#pasB .psp small'),tx=b?b.textContent:'';
 ok(re.test(tx)&&t.q('#pasB .psl').children.length===col&&t.q('#pasB .psh').children.length===col&&!!t.q('#pasB [data-a=buy]')===pay&&!!t.q('#pasB [data-a=pad]')===vd,'pass con '+nome+': '+(tx?'«'+tx+'»':'niente Premium, solo i premi gratis'))}
// --- Pass: premio 👑 con 5 video (senza acquisto)
{const rw={};const adv=calls=>({advertisement:{on:(e,cb)=>{if(e==='rewarded_state_changed')rw.cb=cb},showInterstitial:()=>Promise.resolve(),showRewarded:p=>{calls.push('rw:'+p);Promise.resolve().then(()=>{rw.cb('opened');rw.cb('rewarded');rw.cb('closed')})}}});
 const t=await boot({...base,introSeen:1,dl:dl0({last:dn}),ch:{ps:{o:dn,s:0,xp:2*230+10,cl:[],cp:[],prem:0,dd:-1,dm:0,dw:0}}},{bridge:true,bx:adv});await t.adv(600);
 t.click(t.$('tPas'));ok(t.qa('#pasB [data-a=pad]').length===2&&/0\/5/.test(t.q('#pasB [data-a=pad]').textContent)&&!t.q('#pasB [data-a=buy]'),'pass: 📺 0/5 accanto ai premi 👑 raggiunti (senza prezzo niente acquisto)');
 const t0=t.S().ch.t;for(let k=0;k<5;k++){t.click(t.q('#pasB [data-a=pad][data-l="1"]'));await t.adv(300)}
 ok(t.S().ch.ps.cp.includes(1)&&t.S().ch.t>t0&&t.calls.filter(c=>c==='rw:pass').length===5,'pass: dopo 5 video il premio 👑 del livello 1 è consegnato');
 ok(t.qa('#pasB [data-a=pad]').length===1,'pass: resta solo il video per il livello 2');
 ok(t.errs.length===0,'pass: nessun errore JS '+t.errs.slice(0,2));}

// --- Unione automatica: si sblocca per sempre con 5 Essenze, poi una coppia ogni 15s; velocità e livello si comprano con le monete
{const t=await boot({...base,c:1e6,ess:6,essT:10,pk:{s:0,a:0,o:0,g:0,b:0},up:{l:0,d:0,o:0,a:0,c:0,f:0,m:0},g:[1,1,1,1,1,1,1,1,1,1,2,2,...z(8)],introSeen:1,dl:{d:-1,m:[],last:dn2,st:2,dbl:1,lr:null}},{});await t.adv(600);
 const cnt=v=>t.S().g.filter(x=>x===v).length;
 ok(t.$('u3').style.display==='none'&&t.$('u6').style.display==='none'&&t.$('amB').style.display!=='none','prima dello sblocco: niente velocità né livello di unione, c\'è la scheda «Unione automatica · 🔮 5»');
 await t.adv(16000);ok(cnt(1)===10,'senza sblocco le uova non si uniscono da sole');
 t.click(t.$('amB'));ok(t.S().am===1&&t.S().ess===1,'sblocco con 5 Essenze ('+t.S().ess+' rimaste)');
 ok(t.$('u3').style.display!=='none'&&t.$('u6').style.display!=='none'&&t.$('amB').style.display==='none','dopo lo sblocco compaiono i 2 potenziamenti');
 await t.adv(15200);ok(cnt(1)===8&&cnt(2)===3,'dopo 15s si uniscono solo 2 uova di livello 1 (livello 1: '+cnt(1)+', livello 2: '+cnt(2)+')');
 await t.adv(15000*5);ok(cnt(1)===0&&cnt(3)===0,'livello di unione 0: i mostri di livello 2 non si uniscono (livello 2: '+cnt(2)+')');
 t.click(t.$('u6'));await t.adv(15200);ok(t.S().up.m===1&&cnt(3)===1,'«Livello di unione» 1: ora si uniscono anche i livello 2');
 const a0=t.S().up.a;t.click(t.$('u3'));ok(t.S().up.a===a0+1&&/14\.5s/.test(t.$('u3').textContent),'«Velocità di unione»: 15s → 14,5s');
 t.click(t.$('n2'));t.prestige();await t.adv(600);ok(t.S().am===1&&t.S().up.a===0,'dopo l\'Evocazione oscura l\'unione automatica resta, i potenziamenti a monete si azzerano');
 ok(t.errs.length===0,'unione automatica: nessun errore JS '+t.errs.slice(0,2));}

// --- Playgama Bridge (simulato): messaggi, acquisti, account e condivisione
{const mock=calls=>({payments:{isSupported:true,getCatalog:async()=>[{id:'tickets_10',price:'20 Gam'},{id:'income_x2',price:'250 Gam'},{id:'pass_premium',price:'300 Gam'},{id:'sconosciuto',price:'1'}],
  getPurchases:async()=>[{id:'income_x2',orderId:'o1'}],purchase:async id=>{calls.push('buy:'+id);return{id,orderId:'o-'+id}},consumePurchase:async id=>{calls.push('consume:'+id)}},
 player:{isAuthorizationSupported:true,isAuthorized:false,name:'',authorize:async()=>{calls.push('auth')}},
 social:{isShareSupported:true,share:async()=>{calls.push('share')},isRateSupported:false,rate:async()=>{}},
 leaderboards:{type:'in_game',setScore:async(id,v)=>{calls.push('lb:'+id+':'+v)}},achievements:{isSupported:true,unlock:async id=>{calls.push('ach:'+id)}},analytics:{send:ev=>calls.push('an:'+ev)}});
 const t=await boot({...base,g:[13,13,13,13,...z(16)],st:9,bs:9,fm:0,essT:0,ess:0,introSeen:1,dl:dl0({last:dn})},{bridge:true,bx:mock});await t.adv(1500);
 ok(t.calls.includes('msg:gameplay_started'),'Playgama: gameplay_started dopo il caricamento');
 ok(t.S().iap.x2===1&&t.calls.includes('lb:best_stage:9'),'Playgama: acquisto permanente «Guadagni ×2» ripristinato all\'avvio, classifica del livello record');
 ok(t.$('tShop').style.display!=='none','negozio: il pulsante 🛒 compare se ci sono i pagamenti');
 t.click(t.$('tShop'));ok(t.qa('#shopB [data-id]').map(b=>b.dataset.id).join()==='tickets_10,income_x2,pass_premium'&&t.qa('#shopB [data-id]:not([disabled])').length===2&&/20 Gam/.test(t.$('shopB').textContent)&&!/—/.test(t.$('shopB').textContent)&&t.q('#shopB [data-id=income_x2]').disabled,'negozio: solo i prodotti con un prezzo, «Guadagni ×2» già posseduto');
 const t0=JSON.parse(t.w.localStorage.getItem('ml_save_v1')).ch.t||0;t.click(t.q('#shopB [data-id=tickets_10]'));await t.adv(400);
 ok(t.calls.includes('buy:tickets_10')&&t.calls.includes('consume:tickets_10')&&t.S().ch.t===t0+10,'negozio: 10 biglietti consegnati e acquisto consumato');
 t.click(t.$('shopClose'));
 t.click(t.$('tPas'));ok(/300 Gam/.test(t.q('#pasB [data-a=buy]').textContent),'pass: «Sblocca tutto» col prezzo della piattaforma');t.click(t.q('#pasB [data-a=buy]'));await t.adv(400);
 ok(t.S().ch.ps.prem===1&&t.calls.includes('buy:pass_premium')&&t.calls.includes('consume:pass_premium')&&!t.q('#pasB [data-a=pad]'),'pass: Premium comprato, niente più video '+[t.S().ch.ps.prem,t.calls.includes('buy:pass_premium'),t.calls.includes('consume:pass_premium'),!!t.q('#pasB [data-a=pad]')]);t.click(t.$('pasClose'));
 t.click(t.$('n1'));await t.adv(8000);
 ok(t.calls.some(c=>/^msg:level_started:9/.test(c))&&t.calls.some(c=>/^msg:level_completed:9/.test(c)),'Playgama: level_started / level_completed sul livello record');
 ok(t.calls.some(c=>/^msg:player_got_achievement/.test(c))&&t.calls.some(c=>/^ach:/.test(c)),'Playgama: trofeo → player_got_achievement e obiettivo della piattaforma');
 ok(t.calls.some(c=>/^an:/.test(c)),'Playgama: eventi di analytics inviati alla piattaforma');
 t.w.document.dispatchEvent(new t.w.Event('visibilitychange'));
 t.click(t.$('tSet'));t.click(t.qa('#setTabs .b')[1]);ok(!!t.q('[data-a=login]')&&!!t.q('[data-a=soc][data-v=share]')&&!t.q('[data-a=soc][data-v=rate]'),'impostazioni: «Accedi» e solo i pulsanti social supportati');
 t.click(t.q('[data-a=login]'));t.click(t.q('[data-a=soc][data-v=share]'));await t.adv(300);ok(t.calls.includes('auth')&&t.calls.includes('share'),'accesso e condivisione chiamano il Bridge');
 ok(t.errs.length===0,'Playgama: nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({...base},{});const ic=t.$('tShop');ok(ic.style.display!=='none'&&/^🎫\s*(Gratis|Free)$/.test(ic.textContent.trim())&&!/🛒|Negozio|Shop/.test(ic.textContent+t.$('shopT').textContent),'senza pagamenti non c\'è un negozio ma l\'icona «🎫 Gratis» («'+ic.textContent.trim()+'», titolo «'+t.$('shopT').textContent+'»)');t.click(t.$('tShop'));
 ok(t.$('shop').classList.contains('on')&&!t.q('#shopB [data-id]')&&t.qa('#shopB .b').length===1&&!!t.q('#shopB [data-a=ad]')&&!/—/.test(t.$('shopB').textContent)&&t.qa('#shopB .dc').length===0,'senza pagamenti: resta solo il biglietto gratis con video, nessun prodotto che non si può comprare');}
{ // un negozio vuoto non si apre: senza video né prodotti l'icona 🛒 non c'è; con i soli prodotti sì, senza la parte gratis
 const go=async(cat,x={})=>{const t=await boot({...base,introSeen:1,dl:dl0({last:dn}),...x},{bridge:true,bx:()=>({advertisement:{isRewardedSupported:false,on(){},showInterstitial:()=>Promise.resolve(),showRewarded:()=>Promise.resolve()},payments:{isSupported:cat.length>0,getCatalog:async()=>cat,getPurchases:async()=>[]}})});await t.adv(900);return t};
 const t=await go([]);ok(t.$('tShop').style.display==='none'&&t.$('tDaily').style.display!=='none','senza video né prodotti in vendita: niente icona del negozio (le altre restano)');
 const t2=await go([{id:'ess_10',price:'1 $'}]);ok(t2.$('tShop').style.display!=='none'&&/🛒/.test(t2.$('tShop').textContent)&&/Negozio|Shop/.test(t2.$('shopT').textContent),'solo prodotti in vendita: il negozio c\'è, con il suo nome');t2.click(t2.$('tShop'));ok(t2.qa('#shopB .b').length===1&&!!t2.q('#shopB [data-id=ess_10]')&&!t2.q('#shopB [data-a=ad]'),'…senza il biglietto con video');
 ok(t2.qa('#shopB .dc').length===1,'…con la nota sui pagamenti sicuri');
 const t4=await go([{id:'starter_pack',price:'5 $'}],{iap:{x2:0,na:0,st:0,got:[],of:1}});ok(t4.$('tShop').style.display==='none','solo il Pacchetto iniziale, fuori dall\'offerta: non c\'è niente da mostrare');t4.w.bridge.advertisement.isRewardedSupported=true;await t4.adv(600);t4.click(t4.$('tShop'));ok(!!t4.q('#shopB [data-a=ad]')&&t4.qa('#shopB .dc').length===0,'…e con i soli video niente nota sui pagamenti');
 const t3=await go([],{iap:{x2:1,na:0,st:0,got:[]}});ok(t3.$('tShop').style.display==='none','senza pagamenti né video niente icona, anche per chi ha già comprato qualcosa');
 const t5=await go([{id:'ess_10',price:'1 $'}],{iap:{x2:1,na:0,st:0,got:[]}});t5.click(t5.$('tShop'));ok(!!t5.q('#shopB [data-id=income_x2][disabled]'),'…che lo ritrova nel negozio dove i pagamenti ci sono')}

// --- acquisti con soldi veri: niente di pagato va perso, niente arriva due volte. Piattaforma finta che resta la stessa tra un avvio e l'altro e si comporta
// come l'SDK: set() mette solo in coda (spedisce dopo 5s), flush() spedisce subito; un acquisto resta «in sospeso» finché non viene consumato
{const plat=o=>{const P={mem:{ml_save_v1:JSON.stringify({ls:1.8e12-1000,...base,introSeen:1,dl:dl0({last:dn}),...(o.save||{})})},coda:null,pend:o.pend||[],log:[],n:0},T=v=>(JSON.parse(v).ch||{}).t||0;
  P.t=()=>T(P.mem.ml_save_v1);P.bx=(c,w)=>{const arriva=()=>{if(!P.coda)return;P.mem[P.coda[0]]=P.coda[1];P.log.push('salvato '+T(P.coda[1]));P.coda=null};P.mai=!!o.flushMai;
   return{storage:o.diretto?{get:async k=>P.mem[k]??null,set:(k,v)=>new Promise((ok,no)=>w.setTimeout(()=>{if(o.diretto==='rotto')return no(Error('pieno'));P.mem[k]=v;P.log.push('salvato '+T(v));ok()},700))}:{get:async k=>P.mem[k]??null,set:async(k,v)=>{P.coda=[k,v];if(!P.mai)w.setTimeout(arriva,5000)},flush:()=>new Promise(ok=>{if(!P.mai)w.setTimeout(()=>{arriva();ok()},300)})},
    payments:{isSupported:true,getCatalog:async()=>[{id:'tickets_10',price:'0.99 $'},{id:'ess_10',price:'0.5 $'},{id:'income_x2',price:'19.99 $'}],getPurchases:async()=>P.pend.map(x=>({...x})),
     purchase:async id=>{const x={id,...o.codici(id,P.n++)};P.log.push('compra '+id);P.pend.push(x);return{...x}},
     consumePurchase:id=>new Promise((ok,no)=>{if(P.uso)P.log.push('SOVRAPPOSTI');P.uso=1;w.setTimeout(()=>{P.uso=0;const i=P.pend.findIndex(x=>x.id===id);P.log.push('consuma '+id);if(i<0)return no(Error('niente da consumare'));P.pend.splice(i,1);ok()},o.lento||50)})}}};return P};
 const avvia=async P=>{const t=await boot(null,{bridge:true,bx:P.bx});await t.adv(900);return t},compra=async(t,id,ms=1500)=>{if(!t.$('shop').classList.contains('on'))t.click(t.$('tShop'));t.click(t.q('#shopB [data-id='+id+']'));await t.adv(ms);return t.$('toast').textContent};
 const PG=(id,n)=>({orderId:'ordine-'+n,externalId:id+'_'+n}),SIM=(id,n)=>({orderId:'sempre-lo-stesso',externalId:id+'_'+n});
 {const P=plat({codici:SIM}),t=await avvia(P),t0=P.t()||0,m=[];for(let i=0;i<3;i++){t.$('toast').textContent='';m.push(await compra(t,'tickets_10'))}ok(P.t()===t0+30&&m.every(x=>/🛒/.test(x)),'tre acquisti uguali con lo stesso orderId (come nel simulatore di Playgama): tutti consegnati ('+t0+' → '+P.t()+', '+m[2]+')')}
 {const P=plat({codici:()=>({})}),t=await avvia(P),t0=P.t()||0;await compra(t,'tickets_10');await compra(t,'tickets_10');ok(P.t()===t0+20,'piattaforma che non dà nessun codice: acquisti consegnati lo stesso ('+t0+' → '+P.t()+')')}
 {const P=plat({codici:PG}),t=await avvia(P),t0=P.t()||0;P.log.length=0;await compra(t,'tickets_10');const s=P.log.indexOf('salvato '+(t0+10)),c=P.log.indexOf('consuma tickets_10');ok(s>=0&&c>s&&!P.pend.length,'prima il salvataggio arriva alla piattaforma, poi l\'acquisto si consuma ('+P.log.join(', ')+')');
  P.log.length=0;await compra(t,'income_x2');ok(!P.log.includes('consuma income_x2')&&JSON.parse(P.mem.ml_save_v1).iap?.x2===1,'il permanente si salva subito e non si consuma')}
 {const P=plat({codici:PG,flushMai:1}),t=await avvia(P);const g0=t.qa('#shopB [data-id]');await compra(t,'tickets_10',30000);ok(!P.log.some(x=>/consuma/.test(x))&&P.pend.length===1,'se il salvataggio non arriva l\'acquisto resta in sospeso, non si consuma');ok(t.qa('#shopB [data-id]:not([disabled])').length>=2,'…e il negozio torna comunque utilizzabile');
  // pagina chiusa senza che il salvataggio sia arrivato: all'avvio dopo l'acquisto in sospeso viene consegnato
  P.mai=false;const t0=P.t()||0;const Q=plat({codici:PG});Q.mem=P.mem;Q.pend=P.pend;const t2=await avvia(Q);await t2.adv(2500);ok(Q.t()===t0+10&&!Q.pend.length,'chiuso prima del salvataggio: consegnato al riavvio, una volta sola ('+t0+' → '+Q.t()+')')}
 {const P=plat({codici:PG}),t=await avvia(P),t0=P.t()||0;t.click(t.$('tShop'));t.click(t.q('#shopB [data-id=tickets_10]'));for(let i=0;i<40&&P.t()!==t0+10;i++)await t.adv(20);const pend=P.pend.length;const Q=plat({codici:PG});Q.mem=P.mem;Q.pend=P.pend.map(x=>({...x}));const t2=await avvia(Q);await t2.adv(2500);
  ok(pend===1&&Q.t()===t0+10&&!Q.pend.length,'chiuso tra il salvataggio e il consumo: al riavvio non si consegna due volte, si consuma e basta ('+t0+' → '+Q.t()+')')}
 {const P=plat({codici:PG,pend:[{id:'tickets_10',purchaseToken:'a'},{id:'tickets_10',purchaseToken:'b'},{id:'ess_10',orderId:'c'}]}),t0=P.t()||0,e0=JSON.parse(P.mem.ml_save_v1).ess;const t=await avvia(P);await t.adv(3000);const e1=JSON.parse(P.mem.ml_save_v1).ess;
  ok(P.t()===t0+20&&e1===e0+10&&!P.pend.length&&!P.log.includes('SOVRAPPOSTI')&&t.errs.length===0,'più acquisti in sospeso all\'avvio: consegnati tutti e consumati uno alla volta ('+P.log.filter(x=>/consuma|SOVR/.test(x)).join(', ')+') '+t.errs.slice(0,1))}
 {const P=plat({codici:PG,lento:1500,pend:[{id:'tickets_10',purchaseToken:'a'},{id:'tickets_10',purchaseToken:'b'}]}),t0=P.t()||0;const t=await avvia(P);await compra(t,'ess_10',9000);ok(P.t()===t0+20&&!P.pend.length&&!P.log.includes('SOVRAPPOSTI')&&P.log.includes('consuma ess_10'),'chi compra mentre si sistemano gli acquisti in sospeso: aspettano il loro turno ('+P.log.filter(x=>/consuma|SOVR|compra/.test(x)).join(', ')+')')}
 {const P=plat({codici:PG,diretto:1}),t=await avvia(P),t0=P.t()||0;await t.adv(1500);P.log.length=0;await compra(t,'tickets_10',2500);const s=P.log.indexOf('salvato '+(t0+10)),c=P.log.indexOf('consuma tickets_10');ok(s>=0&&c>s&&!P.pend.length,'piattaforma senza flush(): si aspetta che set() abbia finito, poi si consuma ('+P.log.join(', ')+')');
  const Q=plat({codici:PG,diretto:'rotto'}),t2=await avvia(Q);await compra(t2,'tickets_10',2500);ok(Q.pend.length===1&&!Q.log.some(x=>/consuma/.test(x))&&t2.errs.length===0,'…e se set() fallisce l\'acquisto resta in sospeso ('+Q.log.join(', ')+')')}
 {const lungo='x'.repeat(900),P=plat({codici:(id,n)=>({purchaseToken:lungo+n})}),t=await avvia(P),t0=P.t()||0;for(let i=0;i<4;i++)await compra(t,'tickets_10');const g=JSON.parse(P.mem.ml_save_v1).iap.got;ok(P.t()===t0+40&&new Set(g).size===4&&Math.max(...g.map(x=>x.length))<=80,'codici lunghissimi: si salvano accorciati ma restano distinti ('+g.map(x=>x.length).join(', ')+')');
  const Q=plat({codici:PG,pend:[{id:'tickets_10',purchaseToken:lungo+'1'},{id:'tickets_10',purchaseToken:lungo+'9'}]});Q.mem=P.mem;const q0=Q.t();const t2=await avvia(Q);await t2.adv(2500);ok(Q.t()===q0+10&&!Q.pend.length,'…e al riavvio si riconoscono: quello già consegnato no, quello nuovo sì ('+q0+' → '+Q.t()+')')}}

// --- un video e un pagamento non si aprono mai insieme (visto nel QA Tool: un tocco mentre il video compariva apriva anche la finestra di pagamento)
{const nuovo=async(x={})=>{const ev={},pag={};const t=await boot({...base,introSeen:1,dl:dl0({last:dn}),...x},{bridge:true,bx:calls=>({
   platform:{language:'it',on:(e,cb)=>{ev[e]=cb},sendMessage:m=>{calls.push('msg:'+m);return Promise.resolve()},isAudioEnabled:true},
   advertisement:{isRewardedSupported:true,on:(e,cb)=>{ev[e]=cb},showInterstitial:()=>Promise.resolve(),showRewarded:p=>{calls.push('video:'+p);return Promise.resolve()}},
   payments:{isSupported:true,getCatalog:async()=>['tickets_10','ess_10','pass_premium'].map(id=>({id,price:'1 $'})),getPurchases:async()=>[],purchase:id=>{calls.push('paga:'+id);return new Promise((ok,no)=>{pag.ok=()=>ok({id,orderId:'o'+calls.length});pag.no=()=>no(Error('chiuso'))})},consumePurchase:async()=>{}}})});await t.adv(1200);
   t.ev=ev;t.pag=pag;t.n=k=>t.calls.filter(c=>c.startsWith(k)).length;
   t.tocca=async s=>{const e=t.q(s);e.disabled=false;t.click(e);await t.adv(120)}; // anche se il pulsante risultasse ancora acceso
   t.spenti=s=>{const q=t.qa(s);return q.length>0&&q.every(b=>b.disabled)};return t};
 const t=await nuovo(),P10='#shopB [data-id=tickets_10]',AD='#shopB [data-a=ad]';t.click(t.$('tShop'));t.click(t.q(AD));await t.adv(100);const g=t.spenti('#shopB button');
 await t.tocca(P10);t.ev.rewarded_state_changed('opened');await t.tocca(P10);t.ev.rewarded_state_changed('rewarded');await t.tocca(P10);ok(t.n('video')===1&&t.n('paga')===0,'negozio: mentre un video si carica o è a schermo non parte nessun pagamento ('+t.n('paga')+')');ok(g,'…e intanto i pulsanti del negozio sono spenti');
 t.ev.rewarded_state_changed('closed');await t.adv(300);const c=t.qa('#shopB button').filter(b=>b.disabled).length;t.click(t.q(P10));await t.adv(200);ok(c===0&&t.n('paga')===1,'…finito il video si riaccendono e si compra ('+c+', '+t.n('paga')+')');
 await t.tocca(AD);ok(t.n('video')===1,'negozio: durante un pagamento non parte un video');t.pag.no();await t.adv(300);ok(t.qa('#shopB button').every(b=>!b.disabled),'…pagamento annullato: tutto di nuovo acceso');
 t.click(t.q(AD));await t.adv(100);t.ev.rewarded_state_changed('failed');await t.adv(300);ok(t.n('video')===2&&t.qa('#shopB button').every(b=>!b.disabled),'video che non si carica: i pulsanti si riaccendono');
 t.ev.interstitial_state_changed('opened');await t.tocca(P10);const k=t.n('paga');t.ev.interstitial_state_changed('closed');await t.adv(100);t.click(t.q(P10));await t.adv(100);ok(k===1&&t.n('paga')===2,'pubblicità a schermo intero: niente pagamento finché non si chiude');t.pag.no();await t.adv(200);
 // pausa della piattaforma o pubblicità a schermo: si ferma anche ciò che è solo decorativo (mostri che respirano, bagliori, sfondo). Misurato poi nel browser
 {const z=()=>t.w.document.documentElement.classList.contains('pz'),v=[z()];for(const [e,x] of [['pause',true],['pause',false],['interstitial','opened'],['interstitial','closed'],['rewarded','opened'],['rewarded','closed']]){t.ev[e+'_state_changed'](x);await t.adv(60);v.push(z())}
  const css=fs.readFileSync(P+'/src/style.css','utf8');ok(v.map(Number).join('')==='0101010'&&/\.pz \*,\.pz \*::before,\.pz \*::after\{animation-play-state:paused!important\}/.test(css),'in pausa e durante le pubblicità le animazioni si fermano, poi ripartono ('+v.map(Number).join('')+')')}
 // la piattaforma non risponde mai a un pagamento: i video non restano bloccati per tutta la partita (ma un secondo pagamento no: l'SDK darebbe la risposta del primo)
 {const v=await nuovo();v.click(v.$('tShop'));v.click(v.q(P10));await v.adv(200);v.click(v.$('shopClose'));v.click(v.$('a2'));await v.adv(200);const subito=v.n('video');await v.adv(11000);v.click(v.$('a2'));await v.adv(200);const dopo=v.n('video');v.ev.rewarded_state_changed('closed');await v.adv(200);v.click(v.$('tShop'));await v.tocca('#shopB [data-id=ess_10]');ok(subito===0&&dopo===1&&v.n('paga')===1,'pagamento rimasto senza risposta: i video ripartono dopo 10 secondi, un altro pagamento no ('+[subito,dopo,v.n('paga')]+')')}
 // video partito da un altro pulsante, negozio o pass aperti mentre si carica: alla fine si riaccendono da soli
 for(const [ic,sel,id,extra] of [['tShop','#shopB [data-id]','negozio',{}],['tPas','#pasB [data-a=buy]','pass',{}]]){const v=await nuovo(extra);v.click(v.$('a2'));await v.adv(80);v.click(v.$(ic));await v.adv(100);const g=v.spenti(sel);v.ev.rewarded_state_changed('opened');await v.adv(300);v.ev.rewarded_state_changed('rewarded');v.ev.rewarded_state_changed('closed');await v.adv(1200);ok(v.n('video')===1&&g&&v.qa(sel).length>0&&v.qa(sel).every(b=>!b.disabled),id+' aperto mentre si carica un video partito da un altro pulsante: spento, poi si riaccende da solo ('+[v.n('video'),g,v.qa(sel).map(b=>+b.disabled).join('')]+')')}
 const u=await nuovo({ch:{ps:{o:dn,s:0,xp:2*230+10,cl:[],cp:[],prem:0,dd:-1,dm:0,dw:0}}}),BUY='#pasB [data-a=buy]',PAD='#pasB [data-a=pad]';u.click(u.$('tPas'));const cose=[!!u.q(BUY),!!u.q(PAD)].join();u.click(u.q(PAD));await u.adv(100);const g2=u.q(BUY).disabled;await u.tocca(BUY);ok(cose==='true,true'&&g2&&u.n('video')===1&&u.n('paga')===0,'pass: durante un video «Sblocca tutto» è spento e non fa partire il pagamento ('+[cose,g2,u.n('video'),u.n('paga')]+')');
 u.ev.rewarded_state_changed('closed');await u.adv(300);u.click(u.q(BUY));await u.adv(100);await u.tocca(PAD);ok(u.n('paga')===1&&u.n('video')===1,'pass: durante il pagamento non parte un video ('+[u.n('paga'),u.n('video')]+')');u.pag.no();await u.adv(300);ok(!u.q(BUY).disabled&&t.errs.length+u.errs.length===0,'…poi torna tutto acceso, nessun errore JS '+t.errs.concat(u.errs).slice(0,2))}

// --- app di Playgama: Bridge che arriva tardi → si collega e recupera il salvataggio della piattaforma (più tempo di gioco)
{const t=await boot({...base,g:[1,1,...z(18)],c:50,pt:10,introSeen:1,dl:dl0({last:dn})},{});await t.adv(1500);
 const cloud={...base,c:12345,pt:5000,st:8,bs:8,introSeen:1,dl:dl0({last:dn}),ls:1.8e12-5000},got=[];
 t.w.bridge={initialize:async()=>{},platform:{language:'en',on(){},sendMessage:m=>{got.push(m);return Promise.resolve()},isAudioEnabled:true},advertisement:{on(){}},
  storage:{get:async()=>JSON.stringify(cloud),set:async(k,v)=>{got.push('set');t.w.localStorage.setItem(k,v)}}};
 await t.adv(4000);ok(Math.floor(t.S().c)>=12345&&t.S().pt>=5000,'Bridge in ritardo: salvataggio della piattaforma recuperato (monete '+Math.floor(t.S().c)+')');
 ok(got.includes('game_ready')&&got.includes('set'),'Bridge in ritardo: game_ready inviato e salvataggio scritto sulla piattaforma');
 ok(t.errs.length===0,'Bridge in ritardo: nessun errore JS '+t.errs.slice(0,2));}
// --- banner: in basso a sinistra in orizzontale, dentro i pannelli in verticale, mai con «Niente pubblicità»
{const bn=calls=>({advertisement:{isAdvancedBannersSupported:true,on(){},showAdvancedBanners:p=>calls.push('bn:'+p),hideAdvancedBanners:()=>calls.push('bn:hide'),showInterstitial:()=>Promise.resolve(),showRewarded:()=>Promise.resolve()}});
 const t=await boot({...base,introSeen:1,dl:dl0({last:dn})},{bridge:true,bx:bn});await t.adv(800);
 ok(t.calls.includes('bn:main'),'banner: posizione «main» durante il gioco');
 t.click(t.$('n2'));await t.adv(500);ok(t.calls[t.calls.length-1]==='bn:menu','banner: posizione «menu» con un pannello aperto');
 t.click(t.$('closeUps'));await t.adv(500);ok(t.calls[t.calls.length-1]==='bn:main','banner: di nuovo «main» alla chiusura');
 const t2=await boot({...base,introSeen:1,iap:{x2:0,na:1,st:0,got:[]},dl:dl0({last:dn})},{bridge:true,bx:bn});await t2.adv(800);
 ok(!t2.calls.some(c=>c==='bn:main'||c==='bn:menu'),'banner: nessuno con «Niente pubblicità»');}
// --- banner in verticale: lo spazio in fondo ai pannelli c'è da subito e non cambia più (prima arrivava dopo il banner, che intanto copriva «Chiudi»)
{const go=async(sv,sup,w0,h0)=>{let cb=()=>{};const bx=(calls,w)=>{w.innerWidth=w0;w.innerHeight=h0;return{advertisement:{isAdvancedBannersSupported:sup,on:(e,f)=>{if(e==='advanced_banners_state_changed')cb=f},showAdvancedBanners:p=>calls.push('bn:'+p),hideAdvancedBanners(){},showInterstitial:()=>Promise.resolve(),showRewarded:()=>Promise.resolve()}}};
  const t=await boot({...base,introSeen:1,dl:dl0({last:dn}),...sv},{bridge:true,bx});await t.adv(800);return{t,st:s=>cb(s),gap:id=>parseFloat(t.w.getComputedStyle(t.$(id)).borderBottomWidth)||0}};
 const {t,st,gap}=await go({},true,390,844);
 t.click(t.$('n2'));const g0=gap('ups');ok(g0>0,'banner in verticale: lo spazio c\'è già nell\'istante in cui si apre il pannello ('+g0+')');
 await t.adv(1000);st('shown');await t.adv(500);const g1=gap('ups');st('failed');await t.adv(500);ok(g0>0&&g1===g0&&gap('ups')===g0,'…e resta uguale quando il banner compare o non arriva: «Chiudi» non si sposta');
 t.click(t.$('closeUps'));t.click(t.$('tMis'));ok(g0>0&&gap('mis')===g0,'…in tutti i pannelli');
 for(const [nome,sv,sup,w0,h0] of [['dove i banner non ci sono',{},false,390,844],['con «Niente pubblicità»',{iap:{x2:0,na:1,st:0,got:[]}},true,390,844],['in orizzontale',{},true,1280,800]]){const o=await go(sv,sup,w0,h0);o.t.click(o.t.$('n2'));await o.t.adv(500);ok(o.gap('ups')===0,'banner: nessuno spazio perso '+nome)}
 ok(t.errs.length===0,'banner in verticale: nessun errore JS '+t.errs.slice(0,2));}

// --- regola Playgama: con il Bridge il salvataggio passa solo da bridge.storage (mai localStorage diretto)
{const mem={};const st=()=>({storage:{get:async k=>mem[k]||null,set:async(k,v)=>{mem[k]=v}}});
 const t=await boot(null,{bridge:true,bx:st});await t.adv(600);t.click(t.$('spawn'));await t.adv(11000);t.w.dispatchEvent(new t.w.Event('pagehide'));
 ok(t.w.localStorage.getItem('ml_save_v1')===null&&!!mem.ml_save_v1&&JSON.parse(mem.ml_save_v1).sp===1,'salvataggio solo tramite bridge.storage (nessuna scrittura diretta in localStorage)');
}
{const mem={ml_save_v1:JSON.stringify({...base,c:777777,ls:1.8e12-1000})};const st=()=>({storage:{get:async k=>mem[k]||null,set:async(k,v)=>{mem[k]=v}}});
 const t=await boot(null,{bridge:true,bx:st});await t.adv(600);ok(/7[78]\d\.\dK/.test(t.$('coins').textContent),'caricamento tramite bridge.storage ('+t.$('coins').textContent+')');}

// --- la moneta nei testi non prende gli stili delle icone (<i>) del contenitore
{const t=await boot({c:0,g:[3,3,...z(18)],tut:3,disc:[1,1,1,...z(36)],ul:['v2'],introSeen:1});await t.adv(400);const cells=t.qa('#grid .c');t.click(cells[0]);t.click(cells[1]);await t.adv(1500);
 const c=t.q('#ulpB .i-coin'),px=c&&parseFloat(t.w.getComputedStyle(c).fontSize);ok(!!c&&c.nodeName!=='I'&&!(px>30),'premio dello sblocco: moneta grande come il testo');
 t.w.document.querySelectorAll('.ov.on').forEach(e=>e.classList.remove('on'));const sp=t.q('#goal span');sp.innerHTML='Guadagna 🪙 35K';await t.flush();const g=t.q('#goal .i-coin');
 ok(!!g&&t.w.getComputedStyle(g).position!=='absolute','barra obiettivo: la moneta nel testo si vede');}
// --- ogni pannello si apre dal suo pulsante e il suo «Chiudi» lo chiude (un commento aveva inghiottito quello della Squadra)
{const t=await boot({...base,st:30,bs:30,wd:2,introSeen:1,ach:{...base.ach,wn:40},dl:dl0({last:dn}),ch:{t:5,own:{0:2,3:3},cp:{},ld:[0],pr:0,pl:0,n:1,free:1.8e12,adD:-1,adN:0}});await t.adv(800);
 for(const [id,btn,cl] of [['ups','n2','closeUps'],['daily','tDaily','dClose'],['mis','tMis','misClose'],['col','tCol','cClose'],['trop','tTr','trClose'],['tm','tExp','tmClose'],['por','tPor','porClose'],['pas','tPas','pasClose'],['shop','tShop','shopClose'],['set','tSet','setClose'],['tow','bTow','towClose'],['tri','bTri','triClose'],['inv','bInv','invClose'],['sqp','team','sqClose']]){
  t.w.document.querySelectorAll('.ov.on,#ups.on').forEach(e=>e.classList.remove('on'));t.click(t.$(btn));const a=t.$(id).classList.contains('on');t.click(t.$(cl));
  ok(a&&!t.$(id).classList.contains('on'),'pannello '+id+': si apre e «Chiudi» lo chiude'+(a?'':' (non si è aperto)'))}
 ok(t.qa('#porB .vtx i').length===3&&t.qa('#porB .vtx .q').length===3&&/Ombriel/.test(t.q('#towB .hro b').textContent)&&/Dullaghan/.test(t.q('#invB .hro b').textContent)&&/Mezzanotte/.test(t.q('#pasB .hro b').textContent),'vortice del Portale con tre leggendari in sagoma; Torre, Invasione e Pass mostrano il loro campione esclusivo');
 const z=c=>{const e=t.w.document.createElement('div');e.className=c;t.$('app').appendChild(e);const v=+t.w.getComputedStyle(e).zIndex;e.remove();return v};
 ok(['orb','mfx','lvup','fly','cfly'].every(c=>z(c)<+t.w.getComputedStyle(t.$('por')).zIndex),'globi e lampi degli effetti passano sotto i pannelli aperti');
 ok(t.errs.length===0,'pannelli: nessun errore JS '+t.errs.slice(0,2));}
{const t=await boot({...base,introSeen:1,up:{l:3,d:2,o:1,a:2,c:8},dl:dl0({last:dn})});await t.adv(600);t.click(t.$('n2'));
 ok(t.$('u4').classList.contains('mx')&&!t.$('u0').classList.contains('mx')&&t.$('upsH').textContent.length>10,'potenziamento al massimo evidenziato e suggerimento «tieni premuto» visibile');}
{const t=await boot({...base,introSeen:1,g:[1,1,...z(18)],st:30,bs:30,dl:dl0({last:dn})});t.click(t.$('n1'));const seen=[];
 for(let i=0;i<240&&!seen.length;i++){await t.adv(500);const s=t.q('.say.l');if(s&&/Troppo forte|Too strong/.test(s.textContent))seen.push(s.textContent,t.S().st)}
 ok(seen.length===2&&seen[0].endsWith(' '+seen[1])&&seen[1]<29,'dopo 3 sconfitte il messaggio dice a quale livello si torna davvero ('+seen.join(' → ')+')');}

// --- memoria della piattaforma lenta o in errore: mai ripartire da zero e scrivere sopra i progressi veri
{const old=JSON.stringify({...base,c:777777,pt:5000,ls:1.8e12-1000}),rich=m=>{const s=JSON.parse(m.ml_save_v1);return s.c>=777777&&s.st>=8&&s.pt>=5000};
 const slow=(mem,ms)=>(c,w)=>({storage:{get:k=>new Promise(r=>w.setTimeout(()=>r(mem[k]||null),ms)),set:async(k,v)=>{mem[k]=v}}});
 {const mem={ml_save_v1:old},t=await boot(null,{bridge:true,bx:slow(mem,9000)});await t.adv(5500);t.w.dispatchEvent(new t.w.Event('pagehide'));
  ok(mem.ml_save_v1===old,'piattaforma lenta: finché non risponde non si scrive nulla (prima il salvataggio vero veniva cancellato)');
  await t.adv(40000);ok(rich(mem)&&/\d\d\d\.\dK|M/.test(t.$('coins').textContent),'piattaforma lenta: quando risponde si riprende dai progressi veri ('+t.$('coins').textContent+')');ok(t.errs.length===0,'piattaforma lenta: nessun errore JS '+t.errs.slice(0,2));}
 {const mem={ml_save_v1:old};let n=0;const t=await boot(null,{bridge:true,bx:()=>({storage:{get:async k=>{if(k==='ml_save_v1'&&n++<2)throw new Error('rete');return mem[k]||null},set:async(k,v)=>{mem[k]=v}}})});
  await t.adv(40000);ok(rich(mem),'lettura in errore due volte: si riprova e i progressi restano');}
 {const mem={ml_save_v1:old},t=await boot(null,{});await t.adv(2000);t.w.bridge={initialize:async()=>{},platform:{language:'it',on(){},sendMessage:async()=>{},isAudioEnabled:true},advertisement:{on(){}},...slow(mem,9000)([],t.w)};
  await t.adv(60000);ok(rich(mem),'Bridge arrivato tardi e memoria lenta: i progressi della piattaforma restano');}
 {const mem={},t=await boot(null,{bridge:true,bx:()=>({storage:{get:async k=>{if(k==='ml_save_v1'&&!mem[k])throw new Error('chiave assente');return mem[k]||null},set:async(k,v)=>{mem[k]=v}}})});
  t.click(t.$('spawn'));await t.adv(90000);ok(!!mem.ml_save_v1&&JSON.parse(mem.ml_save_v1).sp>=1,'chiave assente che dà errore: dopo aver provato la memoria si salva normalmente');}}
// --- gioco che non parte: prima «Riprova», il reset chiede conferma e tiene una copia
{const src=fs.readFileSync(P+'/index.html','utf8').match(/<script>\s*\/\/ Schermata di caricamento[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g,'');
 const t=await boot({...base});await t.adv(2000);const w=t.w,b=w.document.createElement('div');b.id='boot';w.document.body.append(b);w.eval(src);w.__ready=0;w.__fatal(new Error('<img src=x> rotto'));
 const rs=t.$('bootRs'),sv=w.localStorage.getItem('ml_save_v1');ok(!!t.$('bootRt')&&!b.querySelector('img')&&/rotto/.test(b.textContent),'gioco non partito: c\'è «Riprova» e il messaggio è mostrato come testo');
 t.click(rs);ok(w.localStorage.getItem('ml_save_v1')===sv&&!!sv,'gioco non partito: un solo tocco non azzera il salvataggio');
 t.click(rs);await t.flush();ok(w.localStorage.getItem('ml_save_v1')===null&&w.localStorage.getItem('ml_save_v1_old')===sv,'gioco non partito: il secondo tocco azzera, ma resta una copia');}

{const mem={ml_save_v1:JSON.stringify({...base,ls:1.8e12-1000})},car=[],t=await boot(null,{bridge:true,lang:'fr',nav:'it-IT',bx:()=>({setGameLoadingProgress:v=>{car.push(v)},storage:{get:async k=>mem[k]||null,set:async(k,v)=>{mem[k]=v},delete:async k=>{delete mem[k]}}})});await t.adv(2000);
 const src=fs.readFileSync(P+'/index.html','utf8').match(/<script>\s*\/\/ Schermata di caricamento[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g,''),w=t.w,b=w.document.createElement('div');b.id='boot';w.document.body.append(b);w.eval(src);w.__ready=0;car.length=0;w.__fatal(new Error('rotto'));
 ok(car.join()==='100','gioco non partito: la piattaforma toglie la sua schermata di caricamento, che altrimenti coprirebbe «Riprova»');
 ok(/Réessayer/.test(t.$('bootRt').textContent),'gioco non partito: messaggio nella lingua della piattaforma, non del browser ('+t.$('bootRt').textContent+')');
 w.dispatchEvent(new w.Event('pagehide'));w.localStorage.setItem('ml_save_v1','copia locale dell\'SDK');const sv=mem.ml_save_v1,rs=t.$('bootRs');t.click(rs);t.click(rs);for(let i=0;i<9;i++)await t.flush();w.dispatchEvent(new w.Event('pagehide'));await t.flush();
 ok(mem.ml_save_v1===undefined&&mem.ml_save_v1_old===sv,'gioco non partito: sulla piattaforma il reset azzera davvero (la pagina che si chiude non riscrive il salvataggio) e lascia una copia');
 ok(w.localStorage.length===1&&w.localStorage.getItem('ml_save_v1')==='copia locale dell\'SDK','gioco non partito: con il Bridge localStorage non viene toccato');}
// --- avvio come chiede Playgama: prima il Bridge (finché non è pronto non si vede nulla del gioco), poi il caricamento comunicato fino a 100, poi game_ready
{const s=[...fs.readFileSync(P+'/dist/index.html','utf8').matchAll(/<script\b([^>]*)>/g)].map(m=>m[1]);
 ok(/bridge\.playgama\.com/.test(s[0])&&!/async|defer/.test(s[0]),'il Bridge è il primo script della pagina, caricato normalmente');}
{const t=await boot({...base},{bridge:true,nav:'en-US',bx:(calls,w)=>({initialize:()=>new Promise(r=>w.setTimeout(()=>{calls.push('pronto');r()},2000)),setGameLoadingProgress:v=>{calls.push('car:'+v)}})});
 const seen=()=>{const b=t.q('#boot .bt-in');return !!b&&t.w.getComputedStyle(b).display!=='none'};
 ok(t.calls.length===0&&!!t.q('#boot .bt-in')&&!seen(),'avvio: finché il Bridge non è pronto non si vede nulla del gioco');
 await t.adv(1700);ok(seen()&&/LABORATORIO.*MOSTRI/.test(t.$('bootT').textContent)&&/Caricamento/.test(t.$('bootPct').textContent),'avvio: poi compare la schermata di caricamento, nella lingua della piattaforma');
 await t.adv(3000);const c=t.calls,i=c.findIndex(x=>x.startsWith('car:'));
 ok(c[0]==='pronto'&&i>0&&c.indexOf('car:100')>0&&c.indexOf('car:100')<c.indexOf('msg:game_ready'),'avvio: avanzamento comunicato al Bridge fino a 100, poi game_ready ('+c.slice(0,4).join(' → ')+')');}
// --- lingua: solo dal Bridge (3.4.2), mai dal browser
{const t=await boot({...base,introSeen:1,dl:dl0({last:dn})},{nav:'it-IT'});await t.adv(600);ok(t.w.document.documentElement.lang==='en','lingua: senza la piattaforma si parte in inglese, mai in quella del browser');
 const car=[],late=(t,language)=>{t.w.bridge={initialize:async()=>{},setGameLoadingProgress:v=>car.push(v),platform:{language,on(){},sendMessage:async()=>{},isAudioEnabled:true},advertisement:{on(){}},storage:{get:async()=>null,set:async()=>{}}}};
 late(t,'it');await t.adv(4000);ok(t.w.document.documentElement.lang==='it'&&/Battaglia/.test(t.$('n1').textContent),'lingua: il Bridge arrivato tardi porta quella della piattaforma');
 ok(car.pop()===100,'avvio: anche al Bridge arrivato tardi si comunica che il caricamento è finito');
 const t2=await boot({...base,introSeen:1,lp:'fr',dl:dl0({last:dn})},{});await t2.adv(600);late(t2,'it');await t2.adv(4000);ok(t2.w.document.documentElement.lang==='fr','lingua: quella scelta nelle impostazioni resta');}

// --- premio a ogni sblocco e offerta a tempo del Pacchetto iniziale (72 ore dopo la prima Evocazione oscura)
{const t=await boot({g:[3,3,...z(18)],tut:3,disc:[1,1,1,...z(36)],ul:['v2','ups'],introSeen:0,c:0},{});await t.adv(600);
 const t0=(t.S().ch&&t.S().ch.t)||0,c0=t.S().c;const cells=t.qa('#grid .c');t.click(cells[0]);t.click(cells[1]);await t.adv(1500);
 ok(t.$('ulp').classList.contains('on')&&/🎫 \+1/.test(t.$('ulpB').textContent)&&t.S().ch.t>=t0+1&&t.S().c>c0,'sblocco: premio di monete e biglietto');}
{const pay=calls=>({payments:{isSupported:true,getCatalog:async()=>[{id:'starter_pack',price:'4.99 $'},{id:'tickets_10',price:'0.99 $'}],getPurchases:async()=>[],purchase:async id=>({id,orderId:'x'}),consumePurchase:async()=>{}}});
 const t=await boot({...base,introSeen:1,dl:dl0({last:dn})},{bridge:true,bx:pay});await t.adv(4000);
 ok(t.$('ulp').classList.contains('on')&&!!t.q('#ulpB [data-a=ofr]'),'dopo la prima Evocazione oscura: finestra «Offerta speciale!»');
 t.click(t.q('#ulpB [data-a=ofr]'));ok(t.$('shop').classList.contains('on')&&!!t.q('#shopB .ofr .oft'),'«Vedi l\'offerta» apre il negozio con il conto alla rovescia sul Pacchetto iniziale');
 t.jump(73*3600e3);await t.adv(600);t.click(t.$('shopClose'));t.click(t.$('tShop'));ok(!t.q('#shopB [data-id=starter_pack]'),'dopo 72 ore il Pacchetto iniziale non è più in vendita');}
{ // il Pacchetto iniziale è permanente ma dà anche dei premi: si consegna una volta, non si consuma e al riavvio non si ripete (fm:1: niente forzieri dei boss di mezzo)
 const log=[],mie=[],pay=()=>({payments:{isSupported:true,getCatalog:async()=>[{id:'starter_pack',price:'4.99 $'}],getPurchases:async()=>mie.map(x=>({...x})),purchase:async id=>{const x={id,purchaseToken:'t1'};mie.push(x);return{...x}},consumePurchase:async id=>{log.push(id)}}});
 const t=await boot({...base,fm:1,introSeen:1,dl:dl0({last:dn})},{bridge:true,bx:pay});await t.adv(6000);const a=t.S(),t0=(a.ch&&a.ch.t)||0;t.click(t.q('#ulpB [data-a=ofr]'));t.click(t.q('#shopB [data-id=starter_pack]'));await t.adv(1500);const s=t.S();
 ok(s.ch.t===t0+30&&s.ess===a.ess+30&&s.c>a.c&&s.iap.st===1&&!log.length&&t.q('#shopB [data-id=starter_pack]').disabled,'Pacchetto iniziale comprato: 🎫 +30, 🔮 +30, monete, «posseduto» ('+[t0,s.ch.t,a.ess,s.ess]+')');
 const r=await boot(JSON.parse(t.w.localStorage.getItem('ml_save_v1')),{bridge:true,bx:pay});await r.adv(6000);const u=r.S();r.click(r.$('tShop'));ok(u.ch.t===s.ch.t&&u.ess===s.ess&&!r.$('ulp').classList.contains('on')&&r.q('#shopB [data-id=starter_pack]').disabled&&!log.length&&t.errs.length+r.errs.length===0,'…al riavvio resta «posseduto», senza premi doppi né altre offerte')}
{ // le 72 ore partono quando la finestra si vede davvero, col pacchetto in vendita: prima cominciavano anche dove gli acquisti erano spenti e l'offerta si «bruciava»
 const pay=cat=>()=>({payments:{isSupported:cat.length>0,getCatalog:async()=>cat.map(id=>({id,price:'1 $'})),getPurchases:async()=>[],purchase:async id=>({id,orderId:'x'}),consumePurchase:async()=>{}}});
 const of=t=>t.$('ulp').classList.contains('on')&&!!t.q('#ulpB [data-a=ofr]'),gioca=async(save,cat,ms=6000)=>{const t=await boot(save,{bridge:true,bx:pay(cat)});await t.adv(ms);return t},letto=t=>JSON.parse(t.w.localStorage.getItem('ml_save_v1')),
  conto=t=>{t.click(t.q('#ulpB [data-a=ofr]')||t.$('tShop'));return(t.q('#shopB .ofr .oft')||{textContent:'manca'}).textContent};
 const s0={...base,introSeen:1,dl:dl0({last:dn})};
 for(const [n,cat] of [['pagamenti spenti',[]],['pacchetto non in vendita',['tickets_10']]]){const a=await gioca(s0,cat,14000);const prima=of(a),t=await gioca(letto(a),['starter_pack','tickets_10']);ok(!prima&&of(t)&&/2d 23h|3d 0h/.test(conto(t)),'offerta, prima '+n+' poi in vendita: compare adesso, con tutte le sue 72 ore')}
 const v=await gioca({...s0,iap:{x2:0,na:0,st:0,got:[],os:1.8e12-200*3600e3}},['starter_pack']);ok(of(v)&&/2d 23h|3d 0h/.test(conto(v)),'salvataggi di prima, con l\'offerta scaduta senza che il pacchetto fosse in vendita: la ricevono');
 const d=await gioca({...base,introSeen:1},['starter_pack']);const col=d.$('daily').classList.contains('on')&&!d.$('ulp').classList.contains('on');d.click(d.$('dClose'));await d.adv(3500);ok(col&&of(d),'offerta all\'avvio: aspetta che si chiuda il premio giornaliero ('+col+', '+of(d)+')');
 const r=await gioca({...letto(d),dl:dl0({last:dn})},['starter_pack'],9000);ok(!r.$('ulp').classList.contains('on')&&/⏳/.test(conto(r)),'…e la finestra si vede una volta sola, il conto alla rovescia continua');
 const c=await gioca({...s0,iap:{x2:0,na:0,st:1,got:[]}},['starter_pack']);ok(!of(c),'chi ha già il pacchetto non riceve l\'offerta');ok([v,d,r,c].every(t=>t.errs.length===0),'offerta: nessun errore JS')}

// --- salvataggi rovinati: l'avvio non deve rompersi (prima la pagina restava bianca per sempre)
for(const [nome,sv] of [['sq null',{sq:null}],['campi null',{c:null,up:null,pk:'x',tr:5,dl:{m:null,w:7}}],['celle sporche',{g:['a',null,99,-3,2,1]}],['numeri NaN',{st:'9',bs:null,essT:'много',tut:77}],['missioni sporche',{dl:{d:-1,m:[],last:-1,st:0,wk:Math.floor((dn+3)/7),wl:[{t:'merge',n:'x',p:null},{t:'win',n:-5,p:1e9}],mo:'?',ml:[{t:'days',n:NaN,p:'a'}]}}]]){
 const t=await boot(sv);
 ok(!!t.$('coins').textContent&&t.errs.length===0&&t.$('coins').textContent.indexOf('NaN')<0,'salvataggio rovinato ('+nome+'): il gioco parte');
 if(nome==='missioni sporche'){t.click(t.$('tMis'));t.click(t.qa('#misTabs .b')[1]);ok(!/NaN|undefined/.test(t.$('misB').textContent)&&t.S().dl.wl.every(m=>m.n>=1&&m.p>=0&&m.p<=m.n),'missioni sporche: ripulite, niente NaN nella schermata')}
}
// --- bug trovati giocando nel browser: ognuno ha la sua prova
{ // azzeramento dalla Battaglia: si torna al laboratorio (prima la schermata restava senza menu) e il Premium del Pass non si perde
 const t=await boot({...base,introSeen:1,dl:dl0({last:dn}),ch:{ps:{o:dn,s:0,xp:0,cl:[],cp:[],prem:1,dd:-1,dm:0,dw:0}}},{});await t.adv(600);t.click(t.$('n1'));
 t.click(t.$('tSet'));t.click(t.qa('#setTabs .b')[1]);t.click(t.q('[data-a=rs]'));t.click(t.q('[data-a=rsOk]'));await t.adv(300);
 ok(t.$('labV').classList.contains('on')&&!t.$('batV').classList.contains('on'),'azzeramento dalla Battaglia: si torna al laboratorio');
 ok(t.S().ch&&t.S().ch.ps&&t.S().ch.ps.prem===1,'azzeramento: il Premium del Pass comprato resta');
 ok(t.errs.length===0,'azzeramento: nessun errore JS '+t.errs.slice(0,2))}
{ // Evocazione oscura: conferma con un secondo tocco, poi si riparte da un livello che si può vincere
 const t=await boot({...base,g:[1,1,...z(18)],run:9e6,st:70,bs:70,ess:0,essT:0,pk:{s:0,a:0,o:0,g:0,b:0},introSeen:1,dl:dl0({last:dn})},{});await t.adv(600);t.click(t.$('n2'));
 t.click(t.$('pr'));ok(t.S().ach.pr===1&&/\?/.test(t.$('pr').textContent),'Evocazione oscura: il primo tocco chiede conferma ('+t.$('pr').textContent.slice(0,40)+')');
 await t.adv(6000);ok(t.S().ach.pr===1&&!/\?/.test(t.$('pr').textContent),'…e dopo qualche secondo la richiesta si annulla da sola');
 t.prestige();await t.adv(300);const s=t.S();ok(s.ach.pr===2&&s.bs===70&&s.st<40,'dopo l\'Evocazione si riparte dal livello '+s.st+' (record '+s.bs+'), non da uno impossibile');
 t.click(t.$('n1'));const st0=t.S().st;await t.adv(20000);ok(t.S().st>=st0,'…e la squadra non continua a perdere (livello '+t.S().st+')');
 ok(t.errs.length===0,'Evocazione oscura: nessun errore JS '+t.errs.slice(0,2))}
{ // l'unione automatica non toglie di mano il mostro selezionato
 const t=await boot({...base,am:1,up:{l:0,d:0,o:0,a:0,m:9},g:[2,2,2,5,...z(16)],introSeen:1,dl:dl0({last:dn})},{});await t.adv(600);const c=t.qa('#grid .c');t.click(c[0]);
 await t.adv(16000);ok(c[0].classList.contains('sel')&&t.S().g[0]===2&&t.S().g[1]===3,'unione automatica: il mostro selezionato resta selezionato, si uniscono gli altri ('+t.S().g.slice(0,4)+')')}
{ // nido: il premio mostrato è quello che si riceve (calcolato alla partenza)
 const t=await boot({...base,ae:0,introSeen:1,dl:dl0({last:dn}),inc:{r:[{k:1,t:1,st:1.8e12-9e6,b:10}],h:2,nes:1,k:[0,1,2,3]}},{});await t.adv(600);t.click(t.$('tExp'));t.click(t.qa('#tmTabs .b')[1]);
 const txt=(t.q('#tmB [data-a=nc]').closest('.nr').querySelector('small').textContent.match(/[\d.]+[A-Z]*/)||[''])[0];t.click(t.q('#tmB [data-a=nc]'));await t.adv(10);const got=(t.$('toast').textContent.match(/[\d.]+[A-Z]*/)||['?'])[0];
 ok(txt===got,'nido: premio mostrato = premio ricevuto ('+txt+' / '+got+')')}
{ // due mostri nuovi uno dopo l'altro: la seconda scheda resta per tutto il suo tempo
 const t=await boot({...base,g:[8,8,8,8,...z(16)],disc:Array(39).fill(0).map((_,i)=>i<8?1:0),dl:dl0({last:dn})},{});const c=t.qa('#grid .c'),cl=()=>t.$('cele').textContent;
 t.click(c[0]);t.click(c[1]);const c1=cl();t.click(c[2]);t.click(c[3]);await t.adv(1800);t.click(c[1]);t.click(c[3]);const c2=cl();await t.adv(1500);
 ok(c1&&c2!==c1&&t.$('cele').classList.contains('on'),'due mostri nuovi di fila: la seconda scheda non sparisce prima del tempo');await t.adv(1500);ok(!t.$('cele').classList.contains('on'),'…e poi si chiude')}
{ // la finestra dell'offerta aspetta che si chiuda quella di uno sblocco
 const pay=calls=>({payments:{isSupported:true,getCatalog:async()=>[{id:'starter_pack',price:'4.99 $'}],getPurchases:async()=>[],purchase:async id=>({id,orderId:'x'}),consumePurchase:async()=>{}}});
 const t=await boot({...base,g:[5,5,...z(18)],disc:[1,1,1,1,1,...z(34)],ach:{...base.ach,pr:0},ul:['v2','ups','ads','day','col','exp','pr','u2','u3','u4'],run:9e5,introSeen:1,dl:dl0({last:dn})},{bridge:true,bx:pay});await t.adv(600);
 t.click(t.$('n2'));t.prestige();await t.adv(4500);ok(!!t.q('#ulpB [data-a=go]'),'offerta: non copre la finestra «Nuova funzione sbloccata»');
 for(let k=0;k<4&&t.q('#ulpB [data-a=go]')&&t.$('ulp').classList.contains('on');k++){t.$('ulp').dispatchEvent(new t.w.MouseEvent('click',{bubbles:true}));await t.adv(1200)}
 await t.adv(5000);ok(t.$('ulp').classList.contains('on')&&!!t.q('#ulpB [data-a=ofr]'),'…e compare dopo');ok(t.errs.length===0,'offerta: nessun errore JS '+t.errs.slice(0,2))}
{ // finestre che si aprono da sole mentre si gioca («Nuova funzione!», «Offerta speciale!»): un tocco partito per il gioco sotto non le chiude
 const bg=t=>t.$('ulp').dispatchEvent(new t.w.MouseEvent('click',{bubbles:true})),on=t=>t.$('ulp').classList.contains('on'),apre=async t=>{for(let i=0;i<200&&!on(t);i++)await t.adv(25);return on(t)};
 const t=await boot({g:[3,3,...z(18)],tut:3,disc:[1,1,1,...z(36)],ul:['v2','ups'],introSeen:0},{});await t.adv(600);const c=t.qa('#grid .c');t.click(c[0]);t.click(c[1]);ok(await apre(t),'«Nuova funzione!» si apre');
 bg(t);ok(on(t),'…un tocco fuori appena si apre non la chiude');await t.adv(250);t.click(t.q('#ulp [data-a=go]'));ok(on(t),'…e nemmeno uno finito per caso sul pulsante');
 await t.adv(500);bg(t);ok(!on(t),'…dopo mezzo secondo un tocco fuori la chiude come prima');
 const pay=()=>({payments:{isSupported:true,getCatalog:async()=>[{id:'starter_pack',price:'4.99 $'}],getPurchases:async()=>[],purchase:async id=>({id,orderId:'x'}),consumePurchase:async()=>{}}});
 const t2=await boot({...base,introSeen:1,dl:dl0({last:dn})},{bridge:true,bx:pay});ok(await apre(t2),'«Offerta speciale!» si apre');bg(t2);t2.click(t2.q('#ulp [data-a=ofr]'));ok(on(t2)&&!t2.$('shop').classList.contains('on'),'…e ignora anche lei i tocchi appena aperta');
 await t2.adv(700);t2.click(t2.q('#ulp [data-a=ofr]'));ok(!on(t2)&&t2.$('shop').classList.contains('on'),'…poi il pulsante funziona');ok(t.errs.length+t2.errs.length===0,'finestre che si aprono da sole: nessun errore JS')}
{ // pannello Squadra aperto: si aggiorna quando il laboratorio cambia
 const t=await boot({...base,am:1,g:[4,4,3,2,...z(16)],up:{l:0,d:0,o:0,a:0,m:9},introSeen:1,dl:dl0({last:dn})},{});await t.adv(600);t.click(t.$('n1'));t.click(t.$('team'));await t.adv(10);const h0=t.$('sqB').innerHTML;await t.adv(16000);
 ok(t.$('sqp').classList.contains('on')&&t.$('sqB').innerHTML!==h0,'squadra: il pannello segue le unioni fatte nel frattempo')}
{ // tastiera e mouse sul PC: il clic fuori chiude il pannello, la barra spaziatrice preme il pulsante attivo. Esc no: Playgama lo riserva all'uscita dallo schermo intero (1.5.2)
 const t=await boot({...base,introSeen:1,dl:dl0({last:dn})},{});await t.adv(600);const key=(k,el)=>{const e=new t.w.KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true});(el||t.w.document.body).dispatchEvent(e);return e};
 t.click(t.$('n2'));const es=key('Escape');ok(t.$('ups').classList.contains('on')&&!es.defaultPrevented,'Esc non fa nulla nel gioco: serve al browser per uscire dallo schermo intero');
 t.click(t.$('app'));ok(!t.$('ups').classList.contains('on'),'clic fuori dalla finestra: si chiude');
 ok(!key(' ',t.$('spawn')).defaultPrevented&&key(' ').defaultPrevented,'spazio: preme il pulsante selezionato, ma non fa scorrere la pagina');ok(t.errs.length===0,'tastiera: nessun errore JS '+t.errs.slice(0,2))}
{ // finestre dell'avvio una alla volta: introduzione, poi (chiusa quella) il bonus del giorno
 const t=await boot({...base,introSeen:0,dl:dl0({last:dn-1})},{});await t.adv(4000);const n=()=>t.qa('.ov.on').map(x=>x.id).join();
 ok(n()==='intro','avvio: una finestra sola alla volta ('+n()+')');t.click(t.q('#introOk'));await t.adv(1600);ok(n()==='daily','…poi il bonus del giorno ('+n()+')');ok(t.errs.length===0,'avvio: nessun errore JS '+t.errs.slice(0,2))}
{ // tenere premuto un potenziamento lo compra più volte; al rilascio si ferma e non ne compra uno in più
 const t=await boot({...base,c:1e9,up:{l:0,d:0,o:0,a:0},introSeen:1,dl:dl0({last:dn})},{});await t.adv(600);t.click(t.$('n2'));const u=t.$('u0');t.down(u);await t.adv(1500);const l1=t.S().up.l;t.up(u);t.click(u);await t.adv(800);
 ok(l1>=6&&t.S().up.l===l1,'potenziamento tenuto premuto: '+l1+' livelli, fermo al rilascio');await t.adv(400);t.down(u);t.up(u);t.click(u);ok(t.S().up.l===l1+1,'il tocco semplice compra un livello solo');
 t.click(t.qa('#upsTabs .b')[1]);const b=()=>t.q('#upsBat [data-k=a]');t.down(b());await t.adv(1500);t.up(b());ok(t.S().ub.a>=6,'anche nella scheda Battaglia (i pulsanti si ridisegnano): '+t.S().ub.a+' livelli')}

// ====== Stile del gioco: Cartone, Oro, Neon. Icone, mostri e colori cambiano subito, la scelta resta salvata ======
const PIT=/\p{Extended_Pictographic}/gu,vis=(t,el)=>{const c=(el||t.w.document.body).cloneNode(true);c.querySelectorAll('[hidden],script,style,#boot').forEach(e=>e.remove());return c.textContent};
const ricco={...base,st:30,bs:30,wd:3,introSeen:1,ess:40,essT:40,disc:Array(39).fill(1),ach:{...base.ach,wn:40,pr:3},pk:{s:1,a:1,o:0,g:1,b:1,x:2,t:2},dl:dl0({last:dn}),ch:{t:5,tm:900,own:{0:2,3:3,20:1},cp:{},ld:[0],pr:0,pl:0,n:1,free:1.8e12,adD:-1,adN:0}};
const FIN=[['ups','n2'],['daily','tDaily'],['mis','tMis'],['col','tCol'],['trop','tTr'],['tm','tExp'],['por','tPor'],['pas','tPas'],['shop','tShop'],['set','tSet'],['tow','bTow'],['tri','bTri'],['inv','bInv'],['sqp','team']];
{const res=[];let ico=0;for(const lp of ['it','en','es','fr','ru','zh']){const t=await boot({...ricco,lp});await t.adv(900);
  const guarda=n=>{for(const m of vis(t).matchAll(PIT))if(!'★☆'.includes(m[0]))res.push(lp+' '+n+' '+m[0])};t.w.document.querySelectorAll('.ov.on').forEach(e=>e.classList.remove('on'));guarda('laboratorio');t.click(t.$('n1'));await t.adv(700);guarda('battaglia');
  for(const [id,btn] of FIN){t.w.document.querySelectorAll('.ov.on,#ups.on').forEach(e=>e.classList.remove('on'));t.click(t.$(btn));await t.flush();guarda(id);const k=t.qa('#'+id+' .tabs .b').length;for(let i=1;i<k;i++){t.click(t.qa('#'+id+' .tabs .b')[i]);await t.flush();guarda(id+i)}}
  ico+=t.qa('x-ico').length;if(t.errs.length)res.push(lp+' errore '+t.errs[0])}
 ok(!res.length&&ico>600,'icone disegnate: nessuna emoji resta a schermo in 6 lingue, '+(FIN.length+2)+' schermate e tutte le schede ('+ico+' icone) '+[...new Set(res)].slice(0,8).join(' | '))}
{const t=await boot(ricco);await t.adv(600);const b=t.q('#tDaily b'),i=b.firstChild,css=()=>[...t.w.document.styleSheets].flatMap(s=>[...s.cssRules]).map(r=>r.cssText).join('\n');
 ok(i.nodeName==='X-ICO'&&i.classList.contains('i-gift')&&b.textContent==='🎁'&&!vis(t,b).trim(),'l\'icona prende il posto dell\'emoji, che resta nascosta nel testo (lettori di schermo esclusi)');
 ok(/\.i-gift\s*\{[^}]*background-image:\s*url\("?data:image\/svg/.test(css())&&!/\.i-petri\b/.test(css()),'si disegnano solo le icone davvero comparse');
 const sp=t.q('#goal span');sp.textContent='⚔️ Vinci 3 ✨ e 🔒 ora';await t.flush();const x=[...sp.querySelectorAll('x-ico')].map(e=>e.className);ok(x.length===3&&/i-swords/.test(x[0])&&sp.textContent==='⚔️ Vinci 3 ✨ e 🔒 ora','più icone nella stessa frase, testo intatto ('+x+')');
 const c=sp.cloneNode(true);t.$('goal').appendChild(c);await t.flush();ok(c.querySelectorAll('x-ico').length===3&&c.querySelectorAll('x-ico x-ico').length===0,'un testo già disegnato e copiato altrove non si ridisegna due volte');c.remove()}
{const R=[];const t=await boot({...ricco,look:undefined},{bridge:true,bx:(calls,w)=>{w.Image=class{set src(v){this.u=v;R.push(this)}decode(){return Promise.resolve()}};return{}}});await t.adv(600);const H=t.w.document.documentElement,mon=()=>H.style.getPropertyValue('--mon'),fogli=()=>R.filter(r=>/mon\/\w+\.webp/.test(r.u)).map(r=>r.u.match(/mon\/(\w+)/)[1]).join();
 const css=()=>[...t.w.document.styleSheets].flatMap(s=>[...s.cssRules]).map(r=>r.cssText).filter(r=>/^\.i-gift\s*\{/.test(r)).join();
 ok(H.dataset.look==='cartone'&&t.S().look===0&&fogli()==='cartone'&&mon()==='','si parte in stile Cartone e si scarica solo il suo foglio di mostri');
 R.find(r=>/cartone/.test(r.u)).onload();await t.flush();ok(/mon\/cartone\.webp/.test(mon()),'i mostri compaiono quando il foglio è arrivato');
 t.click(t.$('tSet'));const b=()=>t.qa('#setB [data-a=look]');ok(b().length===3&&b()[0].classList.contains('on')&&b().map(x=>vis(t,x).trim()).join()==='Cartone,Oro,Neon','impostazioni: scelta fra tre stili, quello attuale segnato ('+b().map(x=>vis(t,x).trim())+')');
 const g0=css();t.click(b()[2]);await t.adv(50);ok(H.dataset.look==='neon'&&t.S().look===2&&b()[2].classList.contains('on')&&css()!==g0&&t.$('set').classList.contains('on'),'Neon: colori e icone cambiano subito, senza ricaricare e senza chiudere le impostazioni');
 ok(fogli()==='cartone,neon'&&/cartone/.test(mon()),'finché il nuovo foglio non è arrivato restano i mostri di prima (mai caselle vuote)');const neon=()=>R.filter(r=>/mon\/neon/.test(r.u)),dopo=[];for(let k=0;k<60;k++){const l=neon().pop();if(!l.ko){l.ko=1;l.onerror();dopo.push(k)}await t.adv(1000)}
 ok(neon().length>=4&&neon().length<=6&&/cartone/.test(mon()),'rete assente: si riprova da soli, sempre più di rado (dopo '+dopo+' s)');neon().pop().onload();await t.flush();ok(/neon/.test(mon()),'…e appena il foglio arriva i mostri cambiano');
 t.click(b()[1]);t.click(b()[0]);await t.adv(50);const u=R.filter(r=>/mon\/oro/.test(r.u)).pop();if(u)u.onload();await t.flush();ok(H.dataset.look==='cartone'&&/cartone/.test(mon()),'cambio e ripensamento veloce: vale l\'ultima scelta');
 t.click(b()[1]);await t.adv(50);t.click(t.$('setClose'));t.click(t.$('n2'));t.click(t.qa('#upsTabs .b')[2]);t.prestige();await t.adv(900);ok(t.S().look===1&&H.dataset.look==='oro','lo stile resta dopo l\'Evocazione oscura');
 t.w.document.querySelectorAll('.ov.on,#ups.on').forEach(e=>e.classList.remove('on'));t.click(t.$('tSet'));t.click(t.qa('#setTabs .b')[1]);t.click(t.q('[data-a=rs]'));t.click(t.q('[data-a=rsOk]'));await t.adv(400);ok(t.S().look===1&&H.dataset.look==='oro'&&t.S().tut===0,'…e anche dopo l\'azzeramento, come lingua e audio');
 ok(t.errs.length===0,'stili: nessun errore JS '+t.errs.slice(0,2))}
for(const [v,n] of [['x',0],[7,0],[-1,0],[null,0],[1.5,0],[2,2]]){const t=await boot({...base,introSeen:1,look:v});await t.adv(300);ok(t.S().look===n,'stile salvato '+JSON.stringify(v)+' → '+n)}
// anche lo scenario (sfondo e arena) segue lo stile: si scarica solo quello del mondo e dello stile in uso, e quello di prima resta finché il nuovo non è pronto
{const mk=async s=>{const R=[],t=await boot({...ricco,disc:[...Array(s.wd===3?30:20).fill(1),...z(s.wd===3?9:19)],...s},{bridge:true,bx:(calls,w)=>{w.Image=class{set src(v){this.u=v;R.push(this)}decode(){return Promise.resolve()}};return{}}});await t.adv(600);const H=t.w.document.documentElement;
  t.sc=()=>R.filter(r=>/scene/.test(r.u)).map(r=>r.u.match(/(scene\w*(-\w+)?)\.webp/)[1]).join();t.attr=()=>H.dataset.sc;t.arriva=async n=>{const r=R.filter(r=>r.u.endsWith('/'+n+'.webp')).pop();r.onload();await t.flush()};t.R=R;return t};
 const t=await mk({look:0,wd:2});await t.arriva('scene2');ok(!/-/.test(t.sc())&&(t.attr()||'cartone')==='cartone','Cartone: nessuno scenario in più da scaricare ('+t.sc()+')');
 t.click(t.$('tSet'));const b=k=>t.qa('#setB [data-a=look]')[k];t.click(b(1));await t.adv(50);ok(/(^|,)scene2-oro$/.test(t.sc())&&(t.attr()||'cartone')==='cartone','Oro nel mondo 2: si chiede solo il suo scenario, intanto resta quello di prima ('+t.sc()+')');
 await t.arriva('scene2-oro');ok(t.attr()==='oro','…e lo sfondo cambia quando è arrivato');t.click(b(2));t.click(b(0));await t.adv(50);ok(t.attr()==='cartone','ritorno al Cartone: subito, è già in memoria');await t.arriva('scene2-neon');ok(t.attr()==='cartone','uno scenario arrivato tardi non copre l\'ultima scelta');
 const n=await mk({look:2,wd:3});ok(/scene3-neon/.test(n.sc())&&!/scene3(,|$)/.test(n.sc()),'avvio in Neon nel mondo 3: si scarica scene3-neon e non quello normale ('+n.sc()+')');
 const css=t.w.document.documentElement.outerHTML;const manca=[];for(const l of ['oro','neon'])for(const w of ['','2','3']){if(!css.includes('scene'+w+'-'+l+'.webp')||!fs.existsSync(P+'/public/scene'+w+'-'+l+'.webp'))manca.push(w+l)}ok(!manca.length,'uno scenario per ogni mondo e stile '+manca);ok(![t,n].some(x=>x.errs.length),'scenari: nessun errore JS '+[t,n].flatMap(x=>x.errs).slice(0,2))}
// regola Playgama (Required steps, 2): prima il Bridge. Finché non è pronto la pagina non chiede immagini né caratteri: un <img> nascosto si scarica lo
// stesso, e un carattere dichiarato parte appena c'è un elemento che lo usa, anche vuoto. Perciò i caratteri si accendono in bootShow()
{const car=d=>[...d.querySelectorAll('style')].filter(s=>/@font-face/.test(s.textContent)).map(s=>s.media),w=new JSDOM(html,{pretendToBeVisual:true}).window,d=w.document,b=d.getElementById('boot'),v=()=>w.getComputedStyle(b.querySelector('.bt-in')).display;const prima=v(),c0=car(d);b.classList.add('on');
 ok(d.querySelectorAll('img[src],link[rel=preload],video,audio').length===0&&prima==='none'&&v()==='flex','prima del Bridge la pagina non scarica immagini ('+[d.querySelectorAll('img[src]').length,prima,v()]+')');
 const t=await boot({...base,introSeen:1},{bridge:true});ok(c0.join()==='not all'&&car(t.w.document).join()==='all','…né caratteri, che si accendono quando il Bridge è pronto ('+c0+' → '+car(t.w.document)+')');
 const s=await boot({...base,introSeen:1});ok(car(s.w.document).join()==='all','…e anche se il Bridge non c\'è')}
// vittoria e sconfitta: l'ultimo numero del danno non resta dietro alla scritta
for(const [st,c,n] of [[9,'w','vittoria'],[14,'l','sconfitta']]){const t=await boot({...base,st,bs:40,introSeen:1,fm:1});await t.adv(600);t.click(t.$('n1'));let v=0,colpi=0,sopra=0;const num=()=>t.qa('#arena .dm').filter(e=>!/\bsp\b/.test(e.className)).length;
 for(let k=0;k<900&&v<3;k++){await t.adv(50);if(t.q('#arena .say.'+c)){if(colpi){v++;sopra+=num()}}else if(!t.q('#arena .say'))colpi+=num()}
 ok(v===3&&colpi>0&&!sopra,'battaglia, '+n+': la scritta non si sovrappone ai numeri del danno ('+[v,colpi,sopra]+')')}
// pallino sulle impostazioni finché non le si apre una volta: così si scopre che lo stile si può scegliere. Non durante i primi passi
{const punto=t=>t.$('tSet').classList.contains('n')&&!!t.q('#tSet .dot'),apri=async s=>{const t=await boot({...base,introSeen:1,...s});await t.adv(1200);return t};
 const t=await apri({});ok(punto(t),'stile mai visto: pallino sulle impostazioni');t.click(t.$('tSet'));await t.adv(400);ok(!punto(t)&&t.S().lookN===1,'…aperte una volta, sparisce');const u=await apri(t.S());ok(!punto(u),'…e non torna più');
 ok(!punto(await apri({tut:1}))&&!punto(await apri({st:2,bs:2})),'niente pallino durante il tutorial e nei primi livelli')}
{const n={};for(const lp of ['it','en','es','fr','ru','zh']){const t=await boot({...base,introSeen:1,lp});await t.adv(300);t.click(t.$('tSet'));n[lp]=t.qa('#setB [data-a=look]').map(x=>vis(t,x).trim())}
 ok(Object.values(n).every(x=>x.length===3&&x.every(Boolean)&&new Set(x).size===3)&&new Set(Object.values(n).map(String)).size===6,'nomi degli stili in 6 lingue: '+Object.values(n).map(x=>x.join('/')).join(' · '))}
// --- unione: i due mostri si tuffano uno nell'altro, lampo e scintille, il nuovo salta fuori. Solo grafica: il gioco va avanti subito
{const g=[3,3,4,4,2,2,1,1,5,5,...z(10)],mk=async(calmo,look=0)=>{const t=await boot({...base,g,introSeen:1,look,am:0},{bridge:true,bx:(calls,w)=>{w.matchMedia=()=>({matches:!!calmo,addEventListener(){}});return{}}});await t.adv(600);t.n=s=>t.qa('#app>'+s).length;t.c=i=>t.qa('#grid .c')[i];return t};
 const t=await mk();t.click(t.c(0));t.click(t.c(1));const sub=t.S().g[1];await t.flush();
 ok(sub===4&&t.c(1).dataset.t==='4'&&t.n('.fly')===2&&t.n('.mfx')===1&&t.qa('.mfx i').length>=8&&t.c(1).classList.contains('mrg')&&!!t.q('.mfx .m4'),'unione a mano: il mostro nuovo c\'è subito, i due vecchi volano, scoppio e scintille');
 t.click(t.c(1));t.click(t.c(2));await t.flush();ok(t.S().g[2]===5&&t.n('.mfx')===1&&!t.q('.mfx .m4')&&!t.c(1).classList.contains('mrg'),'unione subito dopo sulla stessa casella: resta solo l\'effetto nuovo');
 await t.adv(1500);ok(t.n('.fly')+t.n('.mfx')===0,'…e la pagina torna pulita da sola');
 t.click(t.c(2));t.click(t.c(12));await t.flush();ok(!t.c(12).classList.contains('mrg')&&t.n('.mfx')===0&&t.c(12).dataset.t==='5','spostare un mostro non fa ripartire l\'effetto');
 const u=await mk();u.click(u.$('mall'));await u.flush();ok(u.n('.mfx')>=1&&u.n('.mfx')<=3,'«Unisci tutto»: al massimo tre scoppi insieme ('+u.n('.mfx')+')');
 const c=await mk(1);c.click(c.c(0));c.click(c.c(1));await c.flush();ok(c.S().g[1]===4&&c.n('.fly')+c.n('.mfx')===0&&!c.c(1).classList.contains('mrg'),'con «riduci animazioni» l\'unione non lampeggia');
 // l'effetto cresce con la rarità del mostro nuovo (posizione nel suo mondo) e per i dorati; le caselle vicine vengono spinte via e tornano a posto
 const forza=async(gg,gv,look=0)=>{const x=await boot({...base,g:[...gg,...z(20-gg.length)],gv:[...(gv||[]),...z(20-(gv||[]).length)],disc:Array(39).fill(1),wd:3,introSeen:1,look,am:0},{bridge:true,bx:(calls,w)=>{w.Math.random=()=>.5;return{}}});await x.adv(600);x.w.document.querySelectorAll('.ov.on').forEach(e=>e.classList.remove('on'));const c=x.qa('#grid .c');c.forEach((e,i)=>{e.getBoundingClientRect=()=>({left:i%4*90,top:(i/4|0)*90,width:80,height:80,right:i%4*90+80,bottom:(i/4|0)*90+80,x:i%4*90,y:(i/4|0)*90})});x.click(c[0]);x.click(c[1]);await x.flush();const m=x.q('#app>.mfx');return{x,f:m?+m.dataset.f:-1,n:x.qa('.mfx i').length,p:c.map((e,i)=>e.classList.contains('psh')?i:-1).filter(i=>i>=0)}};
 const a=await forza([2,2,1,1,1,1,1,1]),b=await forza([5,5,1,1,1,1,1,1]),d=await forza([9,9,1,1,1,1,1,1]),w2=await forza([14,14,1,1]),w3=await forza([36,36,1,1]);
 ok(a.f===1&&b.f===2&&d.f===3&&a.n<b.n&&b.n<d.n&&d.n<=24,'effetto più grande per i mostri più rari, con un tetto alle scintille ('+[a,b,d].map(x=>x.f+':'+x.n)+')');ok(w2.f===1&&w3.f===3,'…vale in ogni mondo: conta la posizione nel mondo ('+[w2.f,w3.f]+')');
 ok((await forza([2,2,1,1],[1,1])).f===2,'due dorati: un gradino in più');ok(a.p.length===0&&b.p.length>=3&&!b.p.includes(1)&&!b.p.includes(0)&&b.p.includes(2)&&b.p.includes(5)&&!b.p.includes(7+8),'le caselle vicine vengono spinte via, non quella dell\'unione né quelle lontane ('+b.p+')');
 await b.x.adv(1500);ok(!b.x.q('#grid .psh')&&b.x.n===undefined&&!b.x.q('#app>.mfx'),'…poi tutto torna a posto');const au=await mk();au.click(au.$('mall'));await au.flush();ok(au.qa('.mfx').every(m=>m.dataset.f==='0')&&!au.q('.psh'),'«Unisci tutto» e unione automatica: effetto leggero');
 ok([a,b,d,w2,w3].every(q=>!q.x.errs.length),'effetti a tre gradini: nessun errore JS '+[a,b,d].flatMap(q=>q.x.errs).slice(0,2));
 const ic=[];for(const k of [0,1,2]){const x=await mk(0,k);x.click(x.c(0));x.click(x.c(1));await x.flush();ic.push([...new Set(x.qa('.mfx i x-ico').map(e=>e.className))].sort().join('+'))}ok(new Set(ic).size===3,'scintille diverse in ogni stile: '+ic.join(' | '));
 ok([t,u,c].every(x=>!x.errs.length),'unione: nessun errore JS '+[t,u,c].flatMap(x=>x.errs).slice(0,2))}
process.exit(fails?1:0);
