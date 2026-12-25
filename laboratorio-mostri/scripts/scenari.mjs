// Prepara gli scenari degli stili Oro e Neon (public/scene*-oro.webp, scene*-neon.webp) partendo da quelli del Cartone, uno per mondo.
// Serve solo dopo aver cambiato scene.webp, scene2.webp o scene3.webp: le immagini pronte sono già nel progetto.
// Uso: node scripts/scenari.mjs [cartella di uscita]   (richiede Playwright con Chromium, che non è tra le dipendenze del gioco)
import {createRequire} from 'node:module';import {readFileSync,writeFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright'),PUB=fileURLToPath(new URL('../public/',import.meta.url)),OUT=process.argv[2]?process.argv[2].replace(/\/?$/,'/'):PUB;
const lavora=async([src,st,mondo])=>{
 const im=new Image();im.src=src;await im.decode();const w=im.width,h=im.height,n=w*h,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const I=x.getImageData(0,0,w,h),d=I.data;
 const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
 // sfocatura (tre passate di media: come una gaussiana) su un canale 0-1
 const sfoca=(f,r)=>{r=Math.max(1,Math.round(r));let a=f,b=new Float32Array(n);const k=2*r+1;for(let p=0;p<3;p++){
   for(let y=0;y<h;y++){let s=0;for(let i=-r;i<=r;i++)s+=a[y*w+cl(i,0,w-1)];for(let q=0;q<w;q++){b[y*w+q]=s/k;s+=a[y*w+Math.min(w-1,q+r+1)]-a[y*w+Math.max(0,q-r)]}}
   const e=new Float32Array(n);for(let q=0;q<w;q++){let s=0;for(let i=-r;i<=r;i++)s+=b[cl(i,0,h-1)*w+q];for(let y=0;y<h;y++){e[y*w+q]=s/k;s+=b[Math.min(h-1,y+r+1)*w+q]-b[Math.max(0,y-r)*w+q]}}a=e}return a};
 const R=new Float32Array(n),G=new Float32Array(n),B=new Float32Array(n),L=new Float32Array(n),S=new Float32Array(n),H=new Float32Array(n);
 for(let i=0;i<n;i++){const r=R[i]=d[i*4]/255,g=G[i]=d[i*4+1]/255,b=B[i]=d[i*4+2]/255,M=Math.max(r,g,b),m=Math.min(r,g,b),q=M-m;L[i]=.3*r+.59*g+.11*b;S[i]=M?q/M:0;H[i]=q?((M===r?(g-b)/q+6:M===g?(b-r)/q+2:(r-g)/q+4)*60)%360:0}
 // il finestrone: centro e raggio del vetro
 const cx=.5012*w,cy=.394*h,rv=.1935*w,vetro=i=>{const X=i%w-cx,Y=(i/w|0)-cy;return 1-sm(rv-3,rv+3,Math.hypot(X,Y))};
 const muro=[272,196,20][mondo-1],tubo=[343,268,84][mondo-1],dist=(a,b)=>{const q=Math.abs(a-b)%360;return q>180?360-q:q},O=new Float32Array(n*3);
 // massimo o minimo in un quadrato di lato 2r+1: servono a trovare le righe scure e sottili (i telai del finestrone), chiare o scure che siano intorno
 const estr=(f,r,F)=>{const b=new Float32Array(n),e=new Float32Array(n);for(let y=0;y<h;y++)for(let q=0;q<w;q++){let v=f[y*w+q];for(let i=Math.max(0,q-r);i<=Math.min(w-1,q+r);i++)v=F(v,f[y*w+i]);b[y*w+q]=v}
  for(let y=0;y<h;y++)for(let q=0;q<w;q++){let v=b[y*w+q];for(let i=Math.max(0,y-r);i<=Math.min(h-1,y+r);i++)v=F(v,b[i*w+q]);e[y*w+q]=v}return e};
 // liquidi, ampolle e mostriciattoli: colori vivi lontani da quello dei muri e dei tubi
 const vivo=i=>sm(15,32,dist(H[i],muro))*sm(16,32,dist(H[i],tubo))*sm(.28,.55,S[i]);
 if(st==='oro'){ // metallo: rampa bruno → bronzo → oro → crema. I liquidi delle vasche restano come gemme, il cielo dietro al finestrone prende un tono profondo
  const RA=[[0,.035,.015,.005],[.12,.13,.065,.02],[.26,.36,.19,.05],[.42,.68,.41,.11],[.58,.93,.66,.22],[.76,1,.86,.48],[1,1,.98,.86]],ram=(v,k)=>{for(let j=1;j<RA.length;j++)if(v<=RA[j][0]){const a=RA[j-1],b=RA[j],t=(v-a[0])/(b[0]-a[0]);return mix(a[k+1],b[k+1],t)}return RA[RA.length-1][k+1]};
  const cielo=[[.36,.13,.62],[.08,.26,.62],[.62,.08,.16]][mondo-1];
  // telai del finestrone → oro lucente; vetri → cielo; luna e fulmini tengono i loro particolari, più caldi
  const ls=sfoca(L,1),ch=estr(estr(ls,10,Math.max),10,Math.min);let te=new Float32Array(n);for(let i=0;i<n;i++){const X=i%w-cx,Y=(i/w|0)-cy,so=[.39,.342,.39][mondo-1]-.085*cl(-Y/(rv*.45))*sm(.5,.8,Math.hypot(X,Y)/rv);te[i]=vetro(i)*sm(.04,.09,ch[i]-ls[i])*(1-sm(so,so+.035,ls[i]))}te=sfoca(te,1); // i telai sono scuri (di più in alto, verso il bordo): le nuvole accanto ai fulmini no
  for(let i=0;i<n;i++){const l=L[i],v=vetro(i),liq=vivo(i)*sm(.14,.32,l)*(1-v),tel=v*cl(Math.max(te[i]*1.5,1-sm(14,28,dist(H[i],tubo))-sm(.55,.7,l))),cie=v*(1-tel),ll=cl(mix(l*1.22+.015,.36+l*.95,tel)),lu=sm(.5,.8,l);
   for(let k=0;k<3;k++){const o=[R,G,B][k][i],met=ram(ll,k),ci=mix(cielo[k]*(.28+l*2),o*[1.05,.97,.76][k],lu);O[i*3+k]=mix(mix(met,ci,cie),o*1.02,liq*.92)}}
  // un filo di luce calda dal finestrone
  const lum=new Float32Array(n);for(let i=0;i<n;i++)lum[i]=vetro(i)*sm(.55,.9,L[i]);const al=sfoca(lum,34);for(let i=0;i<n;i++)for(let k=0;k<3;k++)O[i*3+k]=cl(O[i*3+k]+al[i]*(1-vetro(i)*.8)*[.5,.33,.12][k])}
 else{ // buio, contorni accesi del loro colore e alone; luna, fulmini e liquidi fanno da insegne
  const l1=sfoca(L,1),l2=sfoca(L,2),ed=new Float32Array(n);
  for(const [f,p] of [[l1,1],[l2,.8]])for(let y=1;y<h-1;y++)for(let q=1;q<w-1;q++){const i=y*w+q,gx=f[i-w+1]+2*f[i+1]+f[i+w+1]-f[i-w-1]-2*f[i-1]-f[i+w-1],gy=f[i+w-1]+2*f[i+w]+f[i+w+1]-f[i-w-1]-2*f[i-w]-f[i-w+1];ed[i]=Math.max(ed[i],p*Math.hypot(gx,gy))}
  const col=[R,G,B].map(f=>sfoca(f,3)),A=[[],[],[]];const E=[0,1,2].map(()=>new Float32Array(n));
  const base=[[.72,.28,1],[.1,.75,1],[1,.42,.12]][mondo-1],altro=[[.12,.9,1],[1,.3,.85],[1,.16,.5]][mondo-1];
  for(let i=0;i<n;i++){const r=col[0][i],g=col[1][i],b=col[2][i],M=Math.max(r,g,b,.001),m=Math.min(r,g,b),e=sm(.09,.42,ed[i]),liq=Math.max(vivo(i),sm(28,62,dist(H[i],muro))*sm(.3,.55,S[i]));
   const y=(i/w|0)/h,t=cl(.5+.5*Math.sin((i%w)/w*5+y*3)); // sui muri il tubo passa piano da un colore all'altro
   const c3=[r,g,b].map((v,k)=>mix(mix(base[k],altro[k],t*.55),Math.pow((v-m*.75)/(M-m*.75),1.1),liq));for(let k=0;k<3;k++)E[k][i]=e*c3[k]}
  const g1=E.map(f=>sfoca(f,2)),g2=E.map(f=>sfoca(f,9));
  for(let i=0;i<n;i++){const l=L[i],v=vetro(i),lu=sm(.62,.92,l)*v,liq=vivo(i)*sm(.2,.4,l)*(1-v);
   for(let k=0;k<3;k++){const o=[R,G,B][k][i],bu=o*mix(.17,.5,liq)*[.8,.72,1.15][k]+[.012,.004,.03][k];O[i*3+k]=cl(mix(bu,o*mix(1,base[k],.35),lu*.9)+E[k][i]*1.05+g1[k][i]*.75+g2[k][i]*.95)}}}
 for(let i=0;i<n;i++){for(let k=0;k<3;k++)d[i*4+k]=Math.round(cl(O[i*3+k])*255)}
 x.putImageData(I,0,0);return c.toDataURL('image/webp',st==='oro'?.8:.78).split(',')[1]};
const b=await chromium.launch();
await Promise.all([1,2,3].flatMap(m=>['oro','neon'].map(async st=>{const f='scene'+(m>1?m:''),p=await b.newPage(),r=await p.evaluate(lavora,['data:image/webp;base64,'+readFileSync(PUB+f+'.webp').toString('base64'),st,m]),q=Buffer.from(r,'base64');writeFileSync(OUT+f+'-'+st+'.webp',q);console.log(f+'-'+st+'.webp',Math.round(q.length/1024)+' KB');await p.close()})));
await b.close();
