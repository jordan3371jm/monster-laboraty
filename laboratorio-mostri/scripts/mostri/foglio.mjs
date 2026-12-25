// Prepara le immagini dei mostri del laboratorio (public/mon): un foglio 8×5 per stile, con una casella da 256 px per mostro, e l'anteprima per le
// impostazioni. Serve solo dopo aver cambiato disegni.mjs o attrezzi.mjs: le immagini pronte sono già nel progetto.
// Uso: node scripts/mostri/foglio.mjs   (richiede Playwright con Chromium, che non è tra le dipendenze del gioco)
import {createRequire} from 'node:module';import {writeFileSync,mkdirSync} from 'node:fs';import {fileURLToPath} from 'node:url';
import {monster,STILI} from './attrezzi.mjs';import {M} from './disegni.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),C=256,COL=8,ROW=5,OUT=fileURLToPath(new URL('../../public/mon/',import.meta.url)),uri=s=>'data:image/svg+xml,'+encodeURIComponent(s);
mkdirSync(OUT,{recursive:true});const b=await chromium.launch(),p=await b.newPage();
// 1) quanto spazio occupa davvero ogni mostro (senza aloni e ombra a terra): così riempiono tutti la casella allo stesso modo, con i piedi alla stessa altezza
const box=await p.evaluate(async L=>{const r=[],n=480,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});
 for(const u of L){const i=new Image();i.src=u;await i.decode();x.clearRect(0,0,n,n);x.drawImage(i,0,0,n,n);const d=x.getImageData(0,0,n,n).data;let a=n,t=n,e=0,f=0;
  for(let y=0;y<n;y++)for(let q=0;q<n;q++)if(d[(y*n+q)*4+3]>110){if(q<a)a=q;if(q>e)e=q;if(y<t)t=y;if(y>f)f=y}r.push([a,t,e+1,f+1].map(v=>v/3-30))}return r},M.map(f=>uri(monster(f,'cartone',{solo:1}))));
const fit=box.map(([a,t,c,d])=>{const w=c-a,h=d-t,k=Math.min(94/w,93/h,1.12);return`translate(${(50-(a+c)/2*k).toFixed(2)} ${(96.5-d*k-Math.max(0,(93-h*k)*.35)).toFixed(2)}) scale(${k.toFixed(3)})`});
// 2) i fogli: disegnati al doppio e rimpiccioliti, poi WebP
const foglio=(L,w,h,c,q)=>p.evaluate(async([L,w,h,c,q])=>{const k=document.createElement('canvas');k.width=w*c;k.height=h*c;const x=k.getContext('2d');x.imageSmoothingQuality='high';
 for(let n=0;n<L.length;n++){const i=new Image(c*2,c*2);i.src=L[n];await i.decode();const s=document.createElement('canvas');s.width=s.height=c*2;s.getContext('2d').drawImage(i,0,0,c*2,c*2);x.drawImage(s,n%w*c,(n/w|0)*c,c,c)}
 return k.toDataURL('image/webp',q).split(',')[1]},[L,w,h,c,q]);
const salva=(n,d)=>{const f=Buffer.from(d,'base64');writeFileSync(OUT+n+'.webp',f);console.log(n+'.webp',Math.round(f.length/1024)+' KB')};
for(const s in STILI)salva(s,await foglio(M.map((f,i)=>uri(monster(f,s,{fit:fit[i]}))),COL,ROW,C,.8));
salva('stili',await foglio(Object.keys(STILI).map(s=>uri(monster(M[0],s,{fit:fit[0]}))),3,1,176,.82)); // anteprima: l'uovo nei tre stili
await b.close();
