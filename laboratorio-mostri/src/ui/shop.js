import {sfx} from '../audio.js';
import {$} from '../core/dom.js';
import {R,S} from '../core/state.js';
import {fmt} from '../core/util.js';
import {tr} from '../data/text.js';
import {save,saveSure} from '../save.js';
import {setT,toast} from './common.js';
import {ui,ulShow} from './hud.js';
import {track} from '../analytics.js';
import {PROD,adOk,buy,catalog,owned,payOn,restore} from '../platform.js';
import {adThen} from './ads.js';
import {dayNum} from '../game/economy.js';
import {addT} from '../game/meta.js';

// ---- Negozio 🛒 (dopo lo sblocco dei Potenziamenti).
// In cima un premio gratis con video (1 🎫, SAD_MAX al giorno); sotto i prodotti Playgama: solo quelli già comprati o con un prezzo vero.
// Dove i pagamenti non ci sono non deve esserci nemmeno un negozio (regola Playgama): resta il biglietto gratis, sotto l'etichetta «🎫 Gratis».
// Se non ci sono nemmeno i video, l'icona non c'è.
let CAT=[],busy=false;const SAD_MAX=3;
// Offerta a tempo: dopo la prima Evocazione oscura compare una volta la finestra «Offerta speciale!» e da quel momento (S.iap.of) il Pacchetto iniziale
// si compra per OFFER_MS. Solo dove il prodotto è davvero in vendita: altrimenti il tempo passerebbe senza che nessuno veda l'offerta.
// (S.iap.os, il vecchio inizio, partiva anche con gli acquisti spenti: non si legge più)
const OFFER_MS=72*3600e3,ofLeft=()=>S.iap.of?Math.max(0,S.iap.of+OFFER_MS-Date.now()):0;
const fmtLeft=ms=>{const h=Math.floor(ms/3600e3),m=Math.floor(ms%3600e3/6e4);return h>=24?Math.floor(h/24)+'d '+h%24+'h':h+'h '+m+'m'};
const hidden=id=>id==='starter_pack'&&!owned(id)&&ofLeft()<=0;
let ofWait=0;const ofOk=()=>!S.iap.of&&S.ach.pr&&S.tut>=3&&payOn()&&priceOf('starter_pack')&&!owned('starter_pack');
function offerCheck(){if(ofWait||!ofOk())return;ofWait=1;setTimeout(offerShow,2500)}
// Una finestra per volta: se ce n'è un'altra aperta (o uno sblocco in arrivo) l'offerta aspetta
function offerShow(){if(!ofOk()){ofWait=0;return}if(document.querySelector('.ov.on,#ups.on')||R.ulT||R.ulq.length){setTimeout(offerShow,1500);return}
 ofWait=0;S.iap.of=Date.now();save(true);
 ulShow('<div class="ulc"><small>'+tr('ofT')+'</small><i>🎁</i><b>'+tr('p_starter_pack')+'</b><p>'+tr('ofD')+'</p><button class="b g" data-a="ofr">'+tr('ofGo')+'</button></div>');track('offer_show')}
$('ulp').addEventListener('click',e=>{if(e.target.closest('[data-a=ofr]')){$('ulp').classList.remove('on');renderShop();$('shop').classList.add('on');track('offer_open')}});
const priceOf=id=>{const p=CAT.find(x=>x.id===id);return p?String(p.price):''}; // prezzo dal catalogo della piattaforma ('' se non in vendita)
const prods=()=>payOn()?Object.keys(PROD).filter(id=>owned(id)||!hidden(id)&&priceOf(id)):[],shopOn=()=>adOk()||prods().length>0;
const shopName=()=>prods().length?['🛒',tr('shopT'),tr('shopT')]:['🎫',tr('shopFree'),tr('lb_free')]; // icona, titolo del pannello, etichetta del pulsante
const what=g=>[g.t?'🎫 +'+g.t:'',g.e?'🔮 +'+g.e:'',g.c?'🪙 +'+fmt(g.c):''].filter(Boolean).join(' · ');
const sadLeft=()=>S.sad.d===dayNum()?Math.max(0,SAD_MAX-S.sad.n):SAD_MAX;
function renderShop(){const left=sadLeft(),ps=prods(),wait=busy||R.pend; // un pagamento o un video in corso: pulsanti spenti
 setT('shopB',(adOk()?(ps.length?'<div class="dh">'+tr('shopFree')+'</div>':'')
 +'<button class="b sh" data-a="ad"'+(left<1||wait?' disabled':'')+'><i>🎫</i><span><b>'+tr('shopAdT')+'</b><small>'+tr('shopAdD').replace('{n}',left).replace('{m}',SAD_MAX)+'</small></span><strong>📺 AD</strong></button>':'')
 +(ps.length?'<div class="dh">'+tr('shopT')+'</div>':'')
 +ps.map(id=>{const d=PROD[id],own=owned(id),of=id==='starter_pack'&&!own;
  return '<button class="b sh'+(of?' ofr':'')+'" data-id="'+id+'"'+(own||wait?' disabled':'')+'><i>'+d.ic+'</i><span><b>'+tr('p_'+id)+'</b><small>'+tr('p_'+id+'_d')+(of?'<em class="oft">⏳ '+tr('ofLeft').replace('{t}',fmtLeft(ofLeft()))+'</em>':'')+'</small></span><strong>'+(own?'✓ '+tr('owned'):priceOf(id))+'</strong></button>'}).join('')
 +(CAT.length&&ps.length?'<div class="dc">'+tr('shopNote')+'</div>':''))}
// A ogni giro dell'interfaccia: offerta in arrivo e, a negozio aperto, pulsanti e conto alla rovescia aggiornati (anche se il video è partito da un altro pulsante)
function shopUi(){offerCheck();if($('shop').classList.contains('on'))renderShop()}
async function initShop(){try{const got=await restore(saveSure);if(got.length){toast('🛒 '+(got.map(what).filter(Boolean).join(' · ')||tr('bought')),1);save(true)}}catch(e){}
 CAT=await catalog();if($('shop').classList.contains('on'))renderShop();ui()}
$('tShop').onclick=()=>{renderShop();$('shop').classList.add('on')};$('shopClose').onclick=()=>$('shop').classList.remove('on');
$('shopB').onclick=async e=>{
 const ad=e.target.closest('[data-a=ad]');if(ad&&!ad.disabled&&!busy){adThen('shop',()=>{const d=dayNum();if(S.sad.d!==d)S.sad={d,n:0};S.sad.n++;addT(1);toast('🎫 +1',1);sfx('claim')}).then(renderShop);renderShop();return}
 const b=e.target.closest('[data-id]');if(!b||b.disabled||busy)return;const id=b.dataset.id;busy=true;renderShop();
 try{const g=await buy(id,saveSure);if(g){sfx('win');toast('🛒 '+tr('bought')+(what(g)?' '+what(g):''),1);track('iap',{id});ui();await g.done}}
 catch(x){toast(tr('buyFail'))}
 busy=false;renderShop();ui()};
export {initShop,renderShop,shopUi,priceOf,shopOn,shopName};
