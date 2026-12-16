import {WS} from '../data/config.js';

function fmt(n,d){if(n<1000)return d&&n<10?n.toFixed(1):Math.floor(n)+'';if(!isFinite(n))return '∞';if(n>=1e36)return n.toExponential(2).replace('e+','e');const s=['K','M','B','T','Qa','Qi','Sx','Sp','Oc','No','Dc'];let i=-1;const n0=n;while(n>=1000&&i<s.length-1){n/=1000;i++}let r=n.toFixed(n<10?2:1);
 if(parseFloat(r)>=1000){if(i>=s.length-1)return n0.toExponential(2).replace('e+','e');n/=1000;i++;r=n.toFixed(n<10?2:1)} // 999.950 arrotonda a «1000.0K»: si passa al suffisso successivo
 return r+s[i]}
const hueOf=t=>t*27+[0,140,300][Math.min(2,Math.floor((t-1)/WS))]||0; // tinta della vasca: cambia per ogni mondo
// Icona di un nemico: emoji così com'è, oppure '@nome' → immagine del mostro disegnato
const ico=x=>typeof x==='string'&&x[0]==='@'?'<img class="mimg" src="m/'+x.slice(1)+'.webp" alt="" draggable="false">':x;
// Periodo natalizio (1 dicembre – 10 gennaio, ora locale): neve sullo sfondo, regali 🎁 tra gli eventi casuali ed evento di Natale (game/xmas.js)
const xmas=(d=new Date(Date.now()))=>d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=10);
const xmSeason=(d=new Date(Date.now()))=>d.getMonth()===11?d.getFullYear():d.getFullYear()-1;     // anno del dicembre in cui è iniziata la stagione
const xmEnd=(d=new Date(Date.now()))=>new Date(xmSeason(d)+1,0,11).getTime();                       // fine: mezzanotte tra il 10 e l'11 gennaio
export {fmt,hueOf,ico,xmas,xmSeason,xmEnd};
