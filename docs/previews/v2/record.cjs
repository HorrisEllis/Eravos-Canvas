// node docs/previews/v2/record.cjs — renders synth-adapt.html frame by frame (frame(t), 30 fps) to f/; then: ffmpeg -framerate 30 -i f/%05d.png -c:v libx264 -pix_fmt yuv420p synth-adapt.mp4 (a preview tool, not a test)
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('file://'+__dirname+'/synth-adapt.html');
fs.rmSync(__dirname+'/f',{recursive:true,force:true});fs.mkdirSync(__dirname+'/f');const only=process.argv[2];
const ts=only?only.split(',').map(Number):[...Array(790)].map((_,i)=>i/30);let n=0;
for(const t of ts){await p.evaluate(t=>frame(t),t);await p.screenshot({path:__dirname+'/f/'+String(n++).padStart(5,'0')+'.png'});}
console.log('frames',n,'errors',errs);await b.close()})();
