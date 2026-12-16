import {sfx} from '../audio.js';
import {$} from '../core/dom.js';
import {R,S} from '../core/state.js';
import {fmt,xmas} from '../core/util.js';
import {addT} from '../game/meta.js';
import {has} from '../game/unlocks.js';
import {tr} from '../data/text.js';
import {earn,incBase} from '../game/economy.js';
import {save} from '../save.js';
import {toast} from './common.js';
import {ui} from './hud.js';
import {prog} from './missions.js';
import {XM_EV,XM_GIFT,xmAdd} from '../game/xmas.js';

// ---- Eventi casuali a schermo (👻 monete, 💎 boost; a Natale anche 🎁: 60s di guadagni, ❄️ per l'evento e, col Portale sbloccato, 1 🎫) ----
function evTick(dt){const el=$('ev');
 if(R.evK){R.evX-=dt;if(R.evX<=0){R.evK=null;el.style.display='none'}return}
 R.evT-=dt;if(R.evT>0)return;
 if(S.tut<3||R.pend||document.hidden||document.querySelector('.ov.on,#ups.on')){R.evT=5;return}
 R.evK=xmas()&&Math.random()<.3?'x':Math.random()<.65?'g':'d';R.evX=9;R.evT=(45+Math.random()*60)*(1-.02*(S.pk.v||0));
 el.textContent=R.evK==='x'?'🎁':R.evK==='g'?'👻':'💎';el.style.left=(8+Math.random()*70)+'%';el.style.top=(24+Math.random()*38)+'%';el.style.display='block'}
$('ev').onpointerdown=e=>{if(!R.evK)return;e.preventDefault();const k=R.evK;R.evK=null;$('ev').style.display='none';S.ach.ev++;prog('event',1);
 if(k==='g'){const c=Math.max(incBase()*30,20);earn(c);toast('👻 🪙 +'+fmt(c))}
 else if(k==='x'){const c=Math.max(incBase()*60,40);earn(c);const t=has('por');if(t)addT(1);xmAdd(XM_GIFT-XM_EV);toast('🎁 '+tr('xmas')+' 🪙 +'+fmt(c)+' · ❄️ +'+XM_GIFT+(t?' · 🎫 +1':''))}
 else{S.boost=Math.max(Date.now(),S.boost)+30000;toast('💎 ⚡x2 · 30s')}
 sfx('new');save();ui()};
export {evTick};
