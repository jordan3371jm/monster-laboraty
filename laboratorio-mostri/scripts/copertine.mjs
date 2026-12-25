// Fotografa le copertine per Playgama da store/cover.html: normali in store/, di Natale in store/natale/ (16:9 1920×1080, 1:1 800×800, 9:16 1080×1920).
// Si scattano al doppio e si rimpiccioliscono, così i bordi sono morbidi. I mostri del riquadro sono caselle vere del gioco (store/casella.html).
// Uso: node scripts/copertine.mjs [cartella] [parametri di cover.html, es. "st=0&m=6"]   (richiede Playwright con Chromium, che non è tra le dipendenze del gioco)
import {createRequire} from 'node:module';import {createServer} from 'node:http';import {createReadStream,existsSync,mkdirSync,statSync,writeFileSync} from 'node:fs';import {extname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright'),P=fileURLToPath(new URL('..',import.meta.url)),OUT=process.argv[2]||join(P,'store'),EX=process.argv[3]?'&'+process.argv[3]:'';
const MT={'.html':'text/html','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
const srv=createServer((q,r)=>{const f=join(P,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(P)||!existsSync(f)||statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MT[extname(f)]||'application/octet-stream'});createReadStream(f).pipe(r)});
await new Promise(k=>srv.listen(0,'127.0.0.1',k));const U='http://127.0.0.1:'+srv.address().port+'/store/cover.html',b=await chromium.launch(),rotti=[];
mkdirSync(join(OUT,'natale'),{recursive:true});
await Promise.all(['','natale/'].flatMap(d=>[['h','16x9',1920,1080],['q','1x1',800,800],['v','9x16',1080,1920]].map(async([f,n,w,h])=>{
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2}),p=await c.newPage();p.on('response',r=>{if(r.status()>399&&!/favicon/.test(r.url()))rotti.push(r.url())});p.on('pageerror',e=>rotti.push(e.message));
 await p.goto(U+'?f='+f+(d?'&xmas=1&bg=ai/natale-'+n+'.jpg':'')+EX,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
 const grande='data:image/png;base64,'+(await p.screenshot()).toString('base64');await c.close();
 // rimpicciolita su un canvas e fotografata a grandezza naturale: così il PNG non ha il canale di trasparenza
 const m=await b.newPage({viewport:{width:w,height:h}});await m.setContent('<body style="margin:0"><canvas style="display:block"></canvas>');
 await m.evaluate(async([u,w,h])=>{const i=new Image();i.src=u;await i.decode();const k=document.querySelector('canvas');k.width=w;k.height=h;const x=k.getContext('2d',{alpha:false});x.imageSmoothingQuality='high';x.drawImage(i,0,0,w,h)},[grande,w,h]);
 const F=await m.screenshot();await m.close();writeFileSync(join(OUT,d,'cover-'+n+'.png'),F);console.log(d+'cover-'+n+'.png',w+'×'+h,(F.length/1048576).toFixed(1)+' MB')})));
await b.close();srv.close();if(rotti.length){console.error('PROBLEMI:',rotti.join(' | '));process.exit(1)}
