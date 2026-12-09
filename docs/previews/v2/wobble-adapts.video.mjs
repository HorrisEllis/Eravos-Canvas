// node docs/previews/v2/wobble-adapts.video.mjs — the real Wobble Bass window, its cards laid out by a track's sections (adapt-inpage.js), frames to f/, then ffmpeg -framerate 30 -i f/%05d.png wobble-adapts.mp4. A preview, not shipped.
import { chromium } from '../../../host/driver/glass.js'; import fs from 'fs';
const ROOT=new URL('../../..',import.meta.url).pathname.replace(/\/$/,''), D=new URL('.',import.meta.url).pathname;
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1080},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>{window.ERAVOS_CATALOG_ALL=true});
await p.goto('file://'+ROOT+'/canvas/index.html?noboot');await p.waitForFunction(()=>window.Shell&&window.Shell.X);
await p.evaluate(()=>{Shell.activate();Shell.X.enterMode('music');});
await p.evaluate(()=>{CanvasWM.world.querySelectorAll('.wm-win').forEach(w=>{if(!w.closest('#dock'))w.remove()});const d=document.getElementById('dock');if(d)d.style.display='none';
 window.__wb=OrganismFactory.spawn('eravos.wobble-bass',{x:262,y:6});});
await p.waitForTimeout(1500);await p.evaluate(()=>{CanvasWM.place(window.__wb,{w:1100,h:900});});await p.waitForTimeout(600);
await p.evaluate(()=>{const c=document.getElementById('canvas');c.style.height='calc(100vh - 52px)';c.style.bottom='0'});await p.waitForTimeout(200);
await p.evaluate(fs.readFileSync(D+'adapt-inpage.js','utf8'));
const only=process.argv[2];const ts=only?only.split(',').map(Number):[...Array(Math.round(23*30))].map((_,i)=>i/30);
fs.rmSync(D+'f',{recursive:true,force:true});fs.mkdirSync(D+'f');let n=0;
for(const t of ts){await p.evaluate(t=>window.__adapt.set(t),t);await p.screenshot({path:D+'f/'+String(n++).padStart(5,'0')+'.png'});}
console.log('frames',n,'errors',errs.slice(0,3));await b.close();
