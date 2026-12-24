// Attrezzi per disegnare i mostri del laboratorio (vedi disegni.mjs): ogni parte del corpo è una forma scritta a mano su una tavola di 100×100;
// volume, riflessi, bordo di luce e ombra su ciò che sta dietro li danno i filtri SVG qui sotto. I filtri girano solo quando si preparano le
// immagini (foglio.mjs), non nel gioco: niente lavoro sul telefono e stesso aspetto su ogni browser (Safari li disegna male).
export const OL='#24103d';
const rgb=c=>{const n=parseInt(c.slice(1),16);return[n>>16,n>>8&255,n&255]},hx=a=>'#'+a.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
export const mix=(a,b,t)=>hx(rgb(a).map((v,i)=>v+(rgb(b)[i]-v)*t));
let ST='cartone';const lum=c=>{const[a,b,d]=rgb(c);return(.3*a+.59*b+.11*d)/255},chiara=c=>ST==='neon'&&c[0]==='#'&&lum(c)<.42?mix(c,'#ffffff',.74):c; // nel neon i corpi sono scuri: le linee scure diventano chiare
let n=0,defs=[];export const reset=()=>{n=0;defs=[]},getDefs=()=>defs.join('');const uid=p=>p+(++n);
// colore pieno di luce: caldo in alto a sinistra, viola in ombra
export const gr=(c,o={})=>{const i=uid('g');defs.push(`<radialGradient id="${i}" cx="${o.cx??.36}" cy="${o.cy??.24}" r="${o.r??.88}"><stop offset="0" stop-color="${mix(c,o.hi??'#fff6cf',o.a??.46)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${mix(c,o.lo??'#2a0a5e',o.b??.46)}"/></radialGradient>`);return`url(#${i})`};
export const lg=(s,o={})=>{const i=uid('l');defs.push(`<linearGradient id="${i}" x1="${o.x1??0}" y1="${o.y1??0}" x2="${o.x2??0}" y2="${o.y2??1}">${s.map(([p,c,a])=>`<stop offset="${p}" stop-color="${c}"${a!==undefined?` stop-opacity="${a}"`:''}/>`).join('')}</linearGradient>`);return`url(#${i})`};
export const rgd=(s,o={})=>{const i=uid('r');defs.push(`<radialGradient id="${i}" cx="${o.cx??.5}" cy="${o.cy??.5}" r="${o.r??.5}">${s.map(([p,c,a])=>`<stop offset="${p}" stop-color="${c}"${a!==undefined?` stop-opacity="${a}"`:''}/>`).join('')}</radialGradient>`);return`url(#${i})`};
const g=(k,s)=>k?`<g filter="url(#${k})">${s}</g>`:s;
const clip=(sh,inn)=>{const i=uid('c');defs.push(`<clipPath id="${i}">${sh}</clipPath>`);return`<g clip-path="url(#${i})">${inn}</g>`};
const fill=(c,o)=>c.startsWith('url')?c:gr(c,o);
// parti con volume: P tracciato, E ellisse, S tubo (linea spessa). in = disegni sulla pelle (macchie, righe) · k = tipo di volume: v grande, s piccolo, f piatto
// nel neon i disegni sulla pelle si ridisegnano sopra: quelli luminosi (glw) accesi del tutto, gli altri a metà
const sopra=(s,o)=>ST==='neon'&&o.in?clip(s,`<g opacity=".5">${o.in}</g>`+(o.in.match(/<g class="glw">[^]*?<\/g>/g)||[]).join('')):'';
const sh=(s,c,o={})=>sopra0(s,c,o)+sopra(s,o);
const sopra0=(s,c,o)=>g(o.k===undefined?'v':o.k,((q)=>`${s.replace('/>',` fill="${q}"${o.rj?` stroke="${q}" stroke-width="${o.rj}" stroke-linejoin="round"`:''}/>`)}${o.in?clip(s,o.in):''}`)(fill(c,o)));
export const P=(d,c,o)=>sh(`<path d="${d}"/>`,c,o),E=(x,y,rx,ry,c,o)=>sh(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry??rx}"${o?.t?` transform="rotate(${o.t} ${x} ${y})"`:''}/>`,c,o);
export const S=(d,c,w,o={})=>g(o.k??'s',`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
// senza volume
export const f=(d,c,a=1)=>`<path d="${d}" fill="${c}" opacity="${a}"/>`,fe=(x,y,rx,ry,c,a=1,t=0)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${a}"${t?` transform="rotate(${t} ${x} ${y})"`:''}/>`,L=(d,c=OL,w=2.4,a=1)=>`<path d="${d}" fill="none" stroke="${chiara(c)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${a}"/>`;
export const T=(t,s)=>`<g transform="${t}">${s}</g>`,ground=(w=30,y=93.5)=>`<ellipse class="gnd" cx="50" cy="${y}" rx="${w}" ry="4.2" fill="${rgd([[0,'#0a0218',.62],[.6,'#0a0218',.35],[1,'#0a0218',0]])}"/>`;
export const glow=(x,y,r,c,a=.75)=>(r=Math.min(r,x+9,109-x,y+9,109-y),`<circle class="glw" cx="${x}" cy="${y}" r="${r}" fill="${rgd([[0,c,a],[.45,c,a*.45],[1,c,0]])}"/>`);
// occhio lucido: i iride, l sguardo, lid palpebra (0-1) col suo colore, a inclinazione (arrabbiato), slit pupilla da gatto
export function eye(x,y,r,o={}){const i=o.i??'#7a4bf0',[dx,dy]=o.l??[0,0],ix=x+dx*r*.3,iy=y+dy*r*.3,ir=r*(o.ir??.7);
 const w=rgd([[0,'#ffffff'],[.62,'#fbf7ff'],[1,'#c9b8ea']],{cx:.42,cy:.62,r:.62}),q=rgd([[0,mix(i,'#ffffff',.55)],[.55,i],[1,mix(i,'#12042a',.6)]],{cx:.5,cy:.78,r:.75});
 let s=`<circle cx="${x}" cy="${y}" r="${r*1.13}" fill="${OL}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${o.w??w}"/>`;
 const inn=`<circle cx="${ix}" cy="${iy}" r="${ir}" fill="${q}" stroke="${mix(i,'#12042a',.7)}" stroke-width="${r*.09}"/>`+(o.slit?`<ellipse cx="${ix}" cy="${iy}" rx="${ir*.24}" ry="${ir*.8}" fill="#12042a"/>`:`<circle cx="${ix}" cy="${iy}" r="${ir*.56}" fill="#12042a"/>`)
  +`<circle cx="${ix-ir*.36}" cy="${iy-ir*.42}" r="${ir*.34}" fill="#fff"/><circle cx="${ix+ir*.36}" cy="${iy+ir*.38}" r="${ir*.15}" fill="#fff" opacity=".85"/><path d="M${x-r*1.1} ${y-r*1.1}H${x+r*1.1}V${y-r*.42}Q${x} ${y-r*.86} ${x-r*1.1} ${y-r*.42}Z" fill="${OL}" opacity=".2"/>`
  +(o.lid?T(`rotate(${o.a??0} ${x} ${y})`,`<rect x="${x-r*1.6}" y="${y-r*1.7}" width="${r*3.2}" height="${r*1.7-r+2*r*o.lid}" fill="${o.lc??'#888'}"/><path d="M${x-r*1.6} ${y-r+2*r*o.lid}H${x+r*1.6}" stroke="${OL}" stroke-width="${r*.24}"/>`):'');
 return s+clip(`<circle cx="${x}" cy="${y}" r="${r*1.02}"/>`,inn)}
export const happy=(x,y,w,c=OL,k=2.8)=>L(`M${x-w} ${y+w*.35}Q${x} ${y-w*1.05} ${x+w} ${y+w*.35}`,c,k);
export const brow=(x,y,w,a,c=OL,k=3.2)=>T(`rotate(${a} ${x} ${y})`,L(`M${x-w} ${y+.8}Q${x} ${y-1.6} ${x+w} ${y+.8}`,c,k));
export const smile=(x,y,w,d=4,k=2.4)=>L(`M${x-w} ${y}Q${x} ${y+d*1.5} ${x+w} ${y}`,OL,k)+L(`M${x-w-1.2} ${y-1.4}L${x-w+.6} ${y+.6}M${x+w+1.2} ${y-1.4}L${x+w-.6} ${y+.6}`,OL,k*.8);
export const cheek=(x,y,r=4,c='#ff5f93')=>fe(x,y,r,r*.64,rgd([[0,c,.8],[.6,c,.45],[1,c,0]]));
export const tooth=(x,y,w=2.6,h=4.4,c='#fffdf2')=>`<path d="M${x-w} ${y}H${x+w}L${x+w*.15} ${y+h}Q${x} ${y+h*1.08} ${x-w*.15} ${y+h}Z" fill="${c}" stroke="${OL}" stroke-width=".9" stroke-linejoin="round"/>`;
// bocca aperta: w mezza larghezza, h altezza; t denti sopra, l lingua
export function mouth(x,y,w,h,o={}){const d=`M${x-w} ${y}Q${x} ${y+h*(o.c??.28)} ${x+w} ${y}Q${x+w*.86} ${y+h*1.02} ${x} ${y+h*1.06}Q${x-w*.86} ${y+h*1.02} ${x-w} ${y}Z`;
 return`<path d="${d}" fill="${lg([[0,'#2a0620'],[1,'#6b1338']])}" stroke="${OL}" stroke-width="2.4" stroke-linejoin="round"/>`+clip(`<path d="${d}"/>`,(o.l===0?'':`<ellipse cx="${x}" cy="${y+h*1.02}" rx="${w*.62}" ry="${h*.42}" fill="${gr('#ff6d8f',{b:.25})}"/>`)+(o.t?`<path d="M${x-w} ${y-2}H${x+w}V${y+h*.2}Q${x} ${y+h*.52} ${x-w} ${y+h*.2}Z" fill="#fffdf2"/>`+Array.from({length:o.t-1},(_,k)=>{const q=x-w+(k+1)*2*w/o.t;return L(`M${q} ${y-1}V${y+h*.42}`,'#cfc2e0',.9)}).join(''):''))}
export const starD=(x,y,R,r=R*.45,p=5,a0=0)=>{let d='';for(let i=0;i<p*2;i++){const a=a0+i*Math.PI/p,q=i%2?r:R;d+=(i?'L':'M')+(x+q*Math.sin(a)).toFixed(1)+' '+(y-q*Math.cos(a)).toFixed(1)}return d+'Z'};
export const spark=(x,y,r,c='#fff')=>`<path class="glw" d="M${x} ${y-r}Q${x+r*.16} ${y-r*.16} ${x+r} ${y}Q${x+r*.16} ${y+r*.16} ${x} ${y+r}Q${x-r*.16} ${y+r*.16} ${x-r} ${y}Q${x-r*.16} ${y-r*.16} ${x} ${y-r}Z" fill="${c}"/>`;
// palla di pelo: contorno a ciuffi
export const furD=(x,y,rx,ry,k=18,h=.13)=>{let d='';for(let i=0;i<k;i++){const a=i/k*2*Math.PI,c=(i+1)/k*2*Math.PI,q=[.7,1.25,.85,1.4,.6,1.1][i*5%6],giu=.55+.45*(1-Math.cos((a+c)/2))/1.4,H=h*q*giu,verso=Math.sin((a+c)/2)>=0?1:-1,t=(a+c)/2+verso*Math.min(.16,2.2/k),p=(u,m)=>`${(x+rx*m*Math.sin(u)).toFixed(1)} ${(y-ry*m*Math.cos(u)).toFixed(1)}`;d+=(i?'':`M${p(a,1)}`)+`C${p(a+(c-a)*.3,1+H*.35)} ${p(t-verso*.05,1+H*.8)} ${p(t,1+H)}C${p(t+.02,1+H*.55)} ${p(c-(c-a)*.12,1+H*.1)} ${p(c,1)}`}return d+'Z'};
// specchio di un tracciato (x → 100-x): la luce resta quella giusta, con scale(-1) no
export const mir=d=>{let o='';for(const m of d.matchAll(/([MLCQSTHVAZmz])([^MLCQSTHVAZmz]*)/g)){const c=m[1],v=(m[2].match(/-?[\d.]+/g)||[]).map(Number);if(c==='H')o+='H'+(100-v[0]);else if(c==='V')o+='V'+v[0];else if(c==='A'){for(let i=0;i<v.length;i+=7)o+=`A${v[i]} ${v[i+1]} ${-v[i+2]} ${v[i+3]} ${1-v[i+4]} ${100-v[i+5]} ${v[i+6]}`}else o+=c+v.map((q,i)=>i%2?q:+(100-q).toFixed(1)).join(' ')}return o};
export const spiralD=(x,y,r0,r1,giri,a0=0,k=40)=>{let d='';for(let i=0;i<=k;i++){const t=i/k,a=a0+t*giri*2*Math.PI,r=r0+(r1-r0)*t;d+=(i?'L':'M')+(x+r*Math.cos(a)).toFixed(1)+' '+(y+r*Math.sin(a)).toFixed(1)}return d};
// parte e la sua gemella specchiata, coi disegni sulla pelle specchiati anche loro
const mirS=t=>t.replace(/ d="([^"]+)"/g,(q,d)=>` d="${mir(d)}"`).replace(/ cx="(-?[\d.]+)"/g,(q,x)=>` cx="${100-x}"`).replace(/rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)\)/g,(q,a,x,y)=>`rotate(${-a} ${100-x} ${y})`);
export const due=(d,c,o={})=>P(d,c,o)+P(mir(d),c,o.in?{...o,in:mirS(o.in)}:o);
export const lava=(d,w=2.4,c='#ffb52e')=>`<g class="glw">${L(d,'#ff5a1f',w*2.1,.55)}${L(d,c,w)}</g>`;
// --- luce: cartone (vinile lucido), oro (luce calda, bordo dorato), neon (corpo scuro, bordi accesi del loro colore)
const vol=(id,b,st,rim,key,line)=>`<filter id="${id}" filterUnits="userSpaceOnUse" x="-60" y="-60" width="220" height="220" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${b}" result="b"/>
<feDiffuseLighting in="b" surfaceScale="${b*1.55}" diffuseConstant="1.18" lighting-color="${key}" result="d"><feDistantLight azimuth="236" elevation="53"/></feDiffuseLighting><feGaussianBlur in="d" stdDeviation="${(b*.32).toFixed(2)}" result="d"/><feBlend in="SourceGraphic" in2="d" mode="multiply"/><feComposite in2="SourceAlpha" operator="in" result="m"/>
<feSpecularLighting in="b" surfaceScale="${b*1.7}" specularConstant=".62" specularExponent="8" lighting-color="${rim}" result="r"><feDistantLight azimuth="38" elevation="14"/></feSpecularLighting><feGaussianBlur in="r" stdDeviation="${(b*.3).toFixed(2)}" result="r"/><feComposite in="r" in2="SourceAlpha" operator="in" result="r"/>
<feSpecularLighting in="b" surfaceScale="${b*1.5}" specularConstant=".72" specularExponent="26" lighting-color="#fffdf0" result="s"><feDistantLight azimuth="236" elevation="50"/></feSpecularLighting><feGaussianBlur in="s" stdDeviation="${(b*.22).toFixed(2)}" result="s"/><feComposite in="s" in2="SourceAlpha" operator="in" result="s"/>
<feBlend in="r" in2="m" mode="screen" result="m"/><feBlend in="s" in2="m" mode="screen" result="m"/>
<feMorphology in="SourceAlpha" operator="dilate" radius=".85" result="o"/><feFlood flood-color="${line}"/><feComposite in2="o" operator="in" result="o"/><feGaussianBlur in="SourceAlpha" stdDeviation="1.9"/><feOffset dx=".6" dy="2"/><feComponentTransfer result="z"><feFuncA type="linear" slope=".5"/></feComponentTransfer><feFlood flood-color="#160428"/><feComposite in2="z" operator="in" result="z"/><feMerge><feMergeNode in="z"/><feMergeNode in="o"/><feMergeNode in="m"/></feMerge></filter>`;
const neon=(id,w,gl)=>`<filter id="${id}" filterUnits="userSpaceOnUse" x="-60" y="-60" width="220" height="220" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="erode" radius="${w}" result="e"/><feGaussianBlur in="e" stdDeviation=".35" result="e"/><feComposite in="SourceGraphic" in2="e" operator="out" result="k"/><feComponentTransfer in="k" result="k"><feFuncR type="linear" slope="1.25" intercept=".2"/><feFuncG type="linear" slope="1.25" intercept=".2"/><feFuncB type="linear" slope="1.25" intercept=".24"/></feComponentTransfer><feComposite in="k" in2="SourceAlpha" operator="in" result="k"/>
<feGaussianBlur in="k" stdDeviation="${gl}" result="h"/><feComponentTransfer in="h" result="h"><feFuncA type="linear" slope="1.5"/></feComponentTransfer><feColorMatrix in="SourceGraphic" type="saturate" values="1.7"/><feComponentTransfer result="c"><feFuncR type="linear" slope=".34" intercept=".02"/><feFuncG type="linear" slope=".3" intercept=".01"/><feFuncB type="linear" slope=".4" intercept=".07"/></feComponentTransfer><feComposite in="c" in2="SourceAlpha" operator="in" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="h"/><feMergeNode in="k"/></feMerge></filter>`;
// allarga in tondo di circa w: sfoca e taglia
const tondo=(w,res,c)=>`<feGaussianBlur in="a" stdDeviation="${w}"/><feComponentTransfer result="${res}"><feFuncA type="linear" slope="${(9/Math.max(.6,w)*1.6).toFixed(1)}" intercept="-.55"/></feComponentTransfer><feFlood flood-color="${c}"/><feComposite in2="${res}" operator="in" result="${res}"/>`;
const out=(w,c,w2,c2)=>`<filter id="out" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB"><feComponentTransfer in="SourceAlpha" result="a"><feFuncA type="linear" slope="6" intercept="-3.6"/></feComponentTransfer>${w2?tondo(w2,'x',c2):''}${tondo(w,'o',c)}<feMerge>${w2?'<feMergeNode in="x"/>':''}<feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
export const STILI={cartone:()=>vol('v',3.3,1,'#b98cff','#ffffff',OL)+vol('s',1.5,1,'#b98cff','#ffffff',OL)+out(1.15,OL),
 oro:()=>vol('v',3.3,1,'#ffb52e','#fff1cc','#4a2400')+vol('s',1.5,1,'#ffb52e','#fff1cc','#4a2400')+out(1.05,'#4a2400',2.1,'#ffcb45'),
 neon:()=>neon('v',1.3,2)+neon('s',.9,1.3)+out(.5,'#0b0220')};
export const monster=(fn,st='cartone',o={})=>{reset();ST=st;const {pre='',body,post=''}=(b=>typeof b==='string'?{body:b}:b)(fn()),V=o.solo?'-30 -30 160 160':'0 0 100 100',t=q=>o.fit?`<g transform="${o.fit}">${q}</g>`:q;
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${V}"><defs>${STILI[st]()}${getDefs()}</defs>${t((o.solo?'':pre)+`<g filter="url(#out)">${body}</g>`+post)}</svg>`};
