/* Exercising shipped scripts with a memory-backed page. This does not test browser layout. */
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {test}=require('node:test'),parse=require('../src/glb.js'),check=require('../src/analyze.js'),stage=require('../lab/stage.js');
const local=s=>fs.readFileSync(path.join(__dirname,'..',s));
const bytes=local('examples/Bell-07-Workshop.glb'),orig=local('examples/Bell-07.glb'),page=local('docs/index.html').toString();
const near=(val,expected,eps=1e-4)=>assert(Math.abs(val-expected)<eps,String(val)+' vs '+expected);
const demo=stage.read(bytes);
test('workshop adds three takes without changing original channel samples',()=>{
 const a=parse.open(orig),b=parse.open(bytes);
 assert.deepEqual(b.clips.slice(0,4),a.clips);assert.equal(b.clips.length,7);
 for(const fps of [24,30,48,60,120]){
   const out=check.scan(bytes,{fps});
   assert.deepEqual(out.clips.map(c=>c.entries.flatMap(q=>q.flags)),[[],['offset'],['turn'],['step'],[],[],[]]);
   assert(out.clips.every(c=>c.frames===fps*2&&c.duration===2));
 }
 assert.throws(()=>stage.read(orig),/Expected Bell/);
});
test('position, angle, step hold and orientation agree with the source curves',()=>{
 for(let f=0;f<=60;f++){
   const t=f/30;
   near(demo.measure(0,t).value,t*180);
   near(demo.measure(1,t).value,30*t);
   near(demo.measure(2,t).value,.35*(1-Math.abs(t-1))*180/Math.PI);
   near(demo.measure(3,t).value,(t===2?0:.14*Math.floor(t*2))*180/Math.PI);
   near(demo.measure(4,t).value,30*(1-Math.cos(Math.PI*t)));
   near(demo.measure(5,t).value,.175*(1-Math.cos(Math.PI*t))*180/Math.PI);
   const sample=t>=Math.fround(1.6)?0:t>=Math.fround(1.2) ? .14 : t>=Math.fround(.8) ? .28 : t>=Math.fround(.4) ? .14 : 0;
   near(demo.measure(6,t).value,sample*180/Math.PI);
   for(let c=0;c<7;c++)for(const p of demo.pose(c,t)){
     for(const vec of p.r)near(Math.hypot(...vec),1,1e-6);
     for(const x of p.t)assert(Number.isFinite(x));
   }
 }
 const start=demo.pose(0,0),end=demo.pose(0,2);
 for(const [idx,p]of start.entries()){
   for(let i=0;i<3;i++){
     near(p.t[i],end[idx].t[i]);
     for(let j=0;j<3;j++)near(p.r[i][j],end[idx].r[i][j]);
   }
 }
});
test('shipped markup includes exactly the expected four scripts and the training asset',()=>{
 const hashes=page.match(/script-src ([^;]+)/)[1].split(' ');
 const scripts=Array.from(page.matchAll(/<script>([^]*?)<\/script>/g),m=>m[1]);
 assert.equal(scripts.length,4);assert.equal(hashes.length,4);
 for(const [j,src]of scripts.entries()){
   assert.equal(hashes[j],"'sha256-"+crypto.createHash('sha256').update(src).digest('base64')+"'");
   assert.equal(src,local(['src/glb.js','src/analyze.js','lab/stage.js','lab/view.js'][j]).toString());
 }
 assert(page.includes("connect-src 'none'"));assert(!page.includes('unsafe-eval'));
 assert.equal(page.match(/href="check.html"/g).length,2);
 assert.equal(Buffer.compare(local('GLB-Loop-Check.html'),local('docs/check.html')),0);
 assert.equal(page.match(/application\/octet-stream">([^<]+)</)[1],bytes.toString('base64'));
});
function init(language){
 const map={},tags=[],events={},urls=[],timers=new Map();let seq=1;
 class Item{
   constructor(){this.attrs={};this.width=112;this.height=75;this.textContent=''}
   setAttribute(k,v){this.attrs[k]=v}
   click(){this.onclick?.()}
   remove(){}
   getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>{this.drawn=(this.drawn||0)+1;this.im=im}}}
 }
 for(const tag of page.matchAll(/<[^<>]+(?:id|data-label)="[^"]+"[^<>]*>/g)){
   const el=new Item(),id=tag[0].match(/ id="([^"]+)"/)?.[1],label=tag[0].match(/ data-label="([^"]+)"/)?.[1];
   if(id){assert(!map[id]);map[id]=el}
   if(label){el.dataset={label};tags.push(el)}
 }
 map.embedded.textContent=page.match(/application\/octet-stream">([^<]+)</)[1];
 const doc={getElementById:k=>map[k],createElement:()=>new Item(),body:{append(){}},documentElement:{},
  addEventListener:(n,f)=>events[n]=f,querySelectorAll:()=>tags};
 const context=vm.createContext({document:doc,navigator:{language},URL:{createObjectURL:b=>{urls.push(b);return 'blob:local'},revokeObjectURL(){}},
   requestAnimationFrame:f=>{timers.set(++seq,f);return seq},cancelAnimationFrame:i=>timers.delete(i),
   setTimeout:f=>f(),atob,Blob,ArrayBuffer,Uint8Array,DataView,TextDecoder});
 for(const s of page.matchAll(/<script>([^]*?)<\/script>/g))vm.runInContext(s[1],context,{timeout:2000});
 function tick(t){assert.equal(timers.size,1);const [id,f]=timers.entries().next().value;timers.delete(id);f(t)}
 return {map,tags,urls,events,doc,timers,tick};
}
for(const lang of ['en-US','zh-CN'])test(lang+' supports stepping, scrubbing, switching, pause, backgrounding and download',async()=>{
 const {map:m,tags,urls,events,doc,timers,tick}=init(lang);
 assert.equal(m.aVal.textContent,'59.00 mm');assert(tags.every(x=>x.textContent.length));
 const old=doc.documentElement.lang;m.language.click();assert.notEqual(old,doc.documentElement.lang);
 assert(tags.every(x=>x.textContent.length));m.language.click();
 m.next.click();assert.equal(m.aVal.textContent,'0.00 mm');
 m.prev.click();assert.equal(m.aVal.textContent,'59.00 mm');
 for(let c=0;c<4;c++){
   m['case'+c].click();assert.equal(m['case'+c].attrs['aria-pressed'],'true');
   for(const n of [-30,-5,-1,0,1,8,30]){
     m.frame.value=String(n);m.frame.oninput();
     near(parseFloat(m.aVal.textContent),demo.measure(c,(n+60)%60/30).value,.006);
     near(parseFloat(m.bVal.textContent),demo.measure(c?c+3:0,c?(n+60)%60/30:0).value,.006);
   }
   m.next.click();assert.equal(m.frame.value,'-29');m.prev.click();m.prev.click();assert.equal(m.frame.value,'29');
   m.zero.click();assert.equal(m.frame.value,'0');
 }
 m.play.click();tick(0);tick(1000);assert.equal(m.frame.value,'15');
 m.speed.click();tick(1020);tick(2020);assert.equal(m.frame.value,'-15');
 m.speed.click();tick(2030);tick(2430);assert.equal(m.frame.value,'-12');
 m.play.click();assert.equal(timers.size,0);
 m.play.click();doc.hidden=true;events.visibilitychange();assert.equal(timers.size,0);
 assert(m.left.drawn>35&&m.right.drawn===m.left.drawn);
 m.get.click();assert.equal(urls.length,1);assert.deepEqual(Buffer.from(await urls.pop().arrayBuffer()),bytes);
});
