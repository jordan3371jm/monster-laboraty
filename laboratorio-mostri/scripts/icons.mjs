// Controllo delle icone e dei disegni dei mostri: nessuna emoji del gioco resta senza il suo disegno, in nessuno dei tre stili.
import {readdirSync,readFileSync,statSync,existsSync} from 'node:fs';import {join,relative} from 'node:path';import {fileURLToPath} from 'node:url';import {JSDOM} from 'jsdom';
import {EMO,I,iconSVG} from '../src/data/icons.js';import {LOOKS,MAXT} from '../src/data/config.js';
const P=fileURLToPath(new URL('..',import.meta.url));let fails=0;const ok=(c,m)=>{console.log((c?'✓ ':'✗ ')+m);if(!c)fails++};
// segni che ogni carattere sa scrivere e che nel gioco sono testo, non icone
const TESTO='★☆';
const files=[join(P,'index.html')];(function walk(d){for(const f of readdirSync(d)){const p=join(d,f);if(statSync(p).isDirectory())walk(p);else if(/\.(js|css)$/.test(f)&&f!=='icons.js')files.push(p)}})(join(P,'src'));
const senza={},usate=new Set();let n=0;
for(const f of files){const t=readFileSync(f,'utf8').replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g,'').split('\n').map(l=>l.replace(/(^|\s)\/\/.*$/,'')).join('\n');
 for(const [e] of t.matchAll(/\p{Extended_Pictographic}(?:\uFE0F?\u200D\p{Extended_Pictographic})*/gu)){if(TESTO.includes(e))continue;n++;if(f.endsWith('.css')||!EMO[e])(senza[e]??=new Set).add(relative(P,f));else usate.add(EMO[e])}}
ok(!Object.keys(senza).length,'ogni emoji del gioco ha la sua icona ('+n+' usi, '+usate.size+' icone)'+Object.entries(senza).map(([e,s])=>' '+e+' in '+[...s].join(', ')).join(' ·'));
const vuote=Object.entries(EMO).filter(([,k])=>!I[k]).map(([e])=>e),inutili=Object.keys(I).filter(k=>!usate.has(k));
ok(!vuote.length&&!inutili.length,'nessuna icona mancante o mai usata '+vuote.concat(inutili).join(' '));
const X=new (new JSDOM('').window.DOMParser)();
for(const st of LOOKS){const rotte=Object.keys(I).filter(k=>{const s=iconSVG(k,st),d=X.parseFromString(s,'image/svg+xml');return/NaN|undefined|null|\[object/.test(s)||d.getElementsByTagName('parsererror').length||d.documentElement.nodeName!=='svg'||d.querySelectorAll('path,circle,rect,ellipse').length<1});
 ok(!rotte.length,'stile '+st+': '+Object.keys(I).length+' icone ben formate '+rotte.join(' '))}
ok(new Set(LOOKS.map(s=>iconSVG('gift',s))).size===3,'i tre stili sono davvero diversi');
// fogli dei mostri: WebP 8×5 con una casella quadrata per mostro
const dim=f=>{if(!existsSync(f))return[0,0];const b=readFileSync(f),k=b.toString('latin1',12,16);return k==='VP8X'?[1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]:k==='VP8 '?[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]:[0,0]};
for(const st of LOOKS){const [w,h]=dim(join(P,'public/mon/'+st+'.webp'));ok(w>=8*192&&w/8===h/5&&8*5>=MAXT,'mostri in stile '+st+': foglio '+w+'×'+h+' con posto per '+MAXT)}
// ritratti di campioni, nemici e boss (public/m): nessuno semitrasparente. La trasparenza sta nel pezzo ALPH del WebP (compresso come un'immagine a sé):
// con Python e Pillow lo controlla scripts/corpi.py; dove non ci sono si salta
{const {spawnSync}=await import('node:child_process'),r=spawnSync('python3',['-I',join(P,'scripts/corpi.py'),'--controlla'],{encoding:'utf8'});
 if(r.error||/ModuleNotFoundError/.test(r.stderr||''))console.log('– ritratti semitrasparenti: controllo saltato (servono python3, numpy e Pillow)');else ok(r.status===0,'ritratti di campioni, nemici e boss: '+r.stdout.trim())}
process.exit(fails?1:0);
