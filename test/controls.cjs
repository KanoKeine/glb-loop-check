'use strict';
// Logic tests. A minimal in-memory node stub exercises event handlers without a browser.
const {test}=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),p=require('node:path');
const assert=require('node:assert/strict'),buoy=require('../examples/build.cjs');
const html=fs.readFileSync(p.join(__dirname,'../GLB-Loop-Check.html'),'utf8');
class Item{
  constructor(name){this.name=name;this.attrs={};this.children=[];this.classList={add:()=>{},remove:()=>{}}}
  getAttribute(s){return this.attrs[s]}
  setAttribute(s,v){this.attrs[s]=v}
  append(...a){this.children.push(...a)}
  replaceChildren(...a){this.children=[...a]}
  focus(){}remove(){}
  click(){this.onclick?.()}
  querySelector(s){return s==='source'?this.source:null}
}
function init(zh){
  const items={},urls=[],events={};
  for(const a of html.matchAll(/\sid="([^"]+)"/g)){assert(!items[a[1]]);items[a[1]]=new Item(a[1])}
  const labels=Array.from(html.matchAll(/data-i="([^"]+)"/g),m=>({dataset:{i:m[1]}}));
  items.model.textContent=html.match(/type="application\/octet-stream">([^<]+)<\/script>/)[1];
  items.bell.attrs.src='animated';items.bell.parentNode=new Item('picture');
  items.bell.parentNode.source=new Item('source');items.bell.parentNode.source.attrs.srcset='still';
  items.fps.value='30';
  const doc={getElementById:id=>items[id],createElement:x=>new Item(x),createElementNS:(_,x)=>new Item(x),
    addEventListener:(name,fn)=>events[name]=fn,documentElement:{},body:new Item('body'),
    querySelectorAll:()=>labels};
  const context=vm.createContext({document:doc,URL:{createObjectURL:b=>{urls.push(b);return 'blob:local'},revokeObjectURL:()=>{}},
    navigator:{language:zh?'zh-CN':'en'},matchMedia:()=>({matches:zh}),Blob,Uint8Array,ArrayBuffer,DataView,TextDecoder,
    setTimeout:fn=>fn(),atob});
  const scripts=Array.from(html.matchAll(/<script>([^]*?)<\/script>/g),m=>m[1]);
  assert.equal(scripts.length,3);
  for(const s of scripts)vm.runInContext(s,context,{timeout:2000});
  return {items,labels,urls,events,doc};
}
const wait=()=>new Promise(resolve=>setImmediate(resolve));
const asFile=(content,name='fixture.glb')=>({name,size:content.length,arrayBuffer:async()=>Uint8Array.from(content).buffer});
async function check(zh,real=null){
  const {items,labels,urls,events,doc}=init(zh);
  assert.equal(items.error.hidden,true);
  assert.equal(items.bell.src,zh?'still':'animated');
  items.still.click();assert.equal(items.bell.src,!zh?'still':'animated');
  assert.equal(items.clips.children.length,4);
  assert.equal(items.detail.children[0].children[0].textContent,'Drift 60 mm');
  assert(labels.length>=16);
  for(let i=0;i<4;i++){
    assert(labels.every(x=>x.textContent?.length));
    items.lang.click();
  }
  assert.equal(doc.documentElement.lang,zh?'zh-CN':'en');
  for(const fps of [24,30,48,60,120]){
    items.fps.value=String(fps);items.fps.onchange();
    for(let i=0;i<4;i++){
      items.clips.children[i].click();
      assert.equal(items.clips.children[i].attrs['aria-pressed'],'true');
      assert(items.detail.children.length===4);
    }
    items.flagged.checked=true;items.flagged.onchange();assert.equal(items.clips.children.length,3);
  }
  items.save.click();
  const report=JSON.parse(await urls.pop().text());
  assert.equal(report.fps,120);assert.equal(report.clips[0].state,'matched');
  items.sampleFile.click();const original=Buffer.from(await urls.pop().arrayBuffer());
  assert.equal(original.length,buoy.length);
  assert.deepEqual(require('../src/analyze.js').scan(original).clips.map(c=>c.state),['matched','review','review','review']);
  const drop=async files=>{events.drop({preventDefault(){},dataTransfer:{files}});await wait()};
  await drop([]);assert.equal(items.error.hidden,false);
  await drop([{size:999_000_000}]);assert.equal(items.error.hidden,false);
  await drop([asFile(Buffer.alloc(1))]);assert.equal(items.error.hidden,false);
  assert.equal(items.name.textContent,'Bell-07.glb');
  const fn='<b>example</b>.glb';
  await drop([asFile(original,fn)]);assert.equal(items.name.textContent,fn);assert.equal(items.error.hidden,true);
  let complete;
  await drop([{name:'delayed.glb',size:original.length,arrayBuffer:()=>new Promise(r=>complete=r)}]);
  items.reset.click();complete(original);await wait();assert.equal(items.name.textContent,'Bell-07.glb');
  if(real){
    for(const [name,data]of real){
      items.file.files=[asFile(data,name)];items.file.onchange();await wait();
      assert.equal(items.error.hidden,true);assert.equal(items.clips.children.length,6);
      for(let i=0;i<6;i++){
        items.clips.children[i].click();
        let moved=0;
        do{
          const table=()=>items.rows.children[0].children[0].children[1];
          for(let j=0;j<table().children.length;j++){
            table().children[j].children[0].children[0].click();
            assert.equal(table().children[j].children[0].children[0].attrs['aria-pressed'],'true');
            moved++;
          }
          const next=items.more.children[0]?.children[2];
          if(!next||next.disabled)break;
          next.click();
        }while(moved<400);
        items.save.click();
        const q=JSON.parse(await urls.pop().text());assert.equal(moved,q.clips[i].entries.length);
      }
      items.flagged.checked=true;items.flagged.onchange();
      if(!items.clips.children.length){items.detail.children[1].click();assert.equal(items.clips.children.length,6)}
    }
  }
}
if(require.main===module||process.env.NODE_TEST_CONTEXT){
  test('standalone controls, English',()=>check(false));
  test('standalone controls, Chinese / reduced motion',()=>check(true));
}
module.exports=check;
