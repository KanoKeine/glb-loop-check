'use strict';
const assert=require('node:assert/strict'),t=require('node:test'),Loop=require('../src/analyze.js');
const sample=require('../examples/build.cjs');
const {execFileSync,spawnSync}=require('node:child_process');
const disk=require('node:path').join(__dirname,'../examples/Bell-07.glb');
function file(metadata,binary){
  const js=Buffer.from(JSON.stringify(metadata)),pad=Buffer.alloc((4-js.length%4)%4,32);
  const p=Buffer.concat([js,pad]),q=Buffer.concat([binary,Buffer.alloc((4-binary.length%4)%4)]);
  const b=Buffer.alloc(28+p.length+q.length);
  [0x46546c67,2,b.length,p.length,0x4E4F534A].forEach((x,i)=>b.writeUInt32LE(x,i*4));
  p.copy(b,20);b.writeUInt32LE(q.length,20+p.length);b.writeUInt32LE(0x004e4942,24+p.length);
  q.copy(b,28+p.length);return b;
}
function fixture({time=[0,1],value=[0,0,0,0,0,0],type='translation',mode='LINEAR',count=2,modify=()=>{}}={}) {
  const v=Buffer.from(new Float32Array([...time,...value]).buffer);
  const doc={asset:{version:'2.0'},buffers:[{byteLength:v.length}],nodes:[{name:'Test',mesh:0}],
    meshes:[{primitives:[{targets:[{},{}]}]}],
    bufferViews:[{buffer:0,byteLength:time.length*4},{buffer:0,byteOffset:time.length*4,byteLength:value.length*4}],
    accessors:[{bufferView:0,componentType:5126,type:'SCALAR',count:time.length},
      {bufferView:1,componentType:5126,type:type==='weights'?'SCALAR':type==='rotation'?'VEC4':'VEC3',count}],
    animations:[{channels:[{target:{node:0,path:type},sampler:0}],
      samplers:[{input:0,output:1,interpolation:mode}]}]};
  modify(doc,v);return file(doc,v);
}
const result=x=>Loop.scan(fixture(x)).clips[0].entries[0];
const approx=(x,y,eps=1e-5)=>assert(Math.abs(x-y)<eps, x+' versus '+y);
t('original training buoy exercises four cases',()=>{
  const r=Loop.scan(sample);
  assert.equal(r.trackCount,8);
  assert.deepEqual(r.clips.map(c=>c.entries[0].flags),[[],['offset'],['turn'],['step']]);
  approx(r.clips[1].maximum.translation,60);
  assert(r.clips[3].entries[0].stepWrap>23);
  assert.equal(r.clips[3].entries[0].gap,0);
  for(const fps of [24,30,60,120,240])
    assert.deepEqual(Loop.scan(sample,{fps}).clips.map(x=>x.attention),[0,1,1,1]);
});
t('binary lengths, alignment and views',()=>{
  const b=fixture();
  assert.throws(()=>Loop.scan(b.subarray(0,-1)));
  const padded=Buffer.concat([Buffer.alloc(17),b]);
  assert.equal(Loop.scan(padded.subarray(17)).trackCount,1);
  assert.equal(Loop.scan(new Uint8Array(b)).trackCount,1);
  assert.equal(Loop.scan(Uint8Array.from(b).buffer).trackCount,1);
  for(const fps of [-1,0,1.5,241,NaN,Infinity])assert.throws(()=>Loop.scan(b,{fps}));
  for(const k of Loop.paths)assert.throws(()=>Loop.scan(b,{tolerance:{[k]:0}}));
});
t('STEP, held keys, static metadata and morph weights',()=>{
  const v=result({mode:'STEP',value:[0,0,.002,0,0,0]});
  assert.deepEqual(v.flags,['offset']);approx(v.gap,2);assert.equal(v.stepWrap,0);
  assert.equal(Loop.scan(fixture({time:[0],count:1,value:[4,6,2]})).clips[0].state,'static');
  const r=result({time:[1,2],type:'weights',count:4,value:[.5,.4,.5,.8]});
  approx(r.gap,.4);assert.equal(r.start,1);assert.equal(r.end,2);
  approx(result({type:'scale',value:[1,1,1,1,.999,1]}).gap,.001);
  assert.equal(result({value:[.0000001,0,0,0,0,0]}).flags.length,0);
  const shifted=fixture({value:[0,0,0,0,0,.00099]});
  assert.equal(Loop.scan(shifted,{tolerance:{translation:1}}).clips[0].state,'matched');
});
t('unit quaternions, hemisphere correction and a half turn',()=>{
  const q=x=>result({type:'rotation',value:[0,0,0,1,...x]});
  approx(q([0,0,0,-1]).gap,0);
  approx(q([0,0,1,0]).gap,180);
  approx(q([0,.707106781,0,-.707106781]).gap,90);
  assert.deepEqual(q([0,0,0,2]).flags,['norm']);
  assert.throws(()=>q([0,0,0,0]));
});
t('all four normalized integer encodings and signed clamping',()=>{
  for(const [id,w,isSigned]of [[5120,1,1],[5121,1,0],[5122,2,1],[5123,2,0]]){
    const r=result({type:'rotation',value:Array(8).fill(0),modify(d,b){
      const a=d.accessors[1];a.componentType=id;a.normalized=true;
      const peak=2**(8*w-isSigned)-1;
      b.writeUIntLE(peak,8+3*w,w);
      if(isSigned)b.writeIntLE(-peak-1,8+7*w,w);else b.writeUIntLE(peak,8+7*w,w);
    }});
    approx(r.gap,0);assert.deepEqual(r.flags,[]);
  }
});
t('CUBICSPLINE uses middle values and tangents scaled by time',()=>{
  const x={mode:'CUBICSPLINE',time:[0,2],value:[99,0,0, 0,0,0, 1,0,0, 0,0,0, 0,0,0, 20,0,0],count:6};
  const t=require('../src/glb.js').open(fixture(x)).clips[0].tracks[0];
  approx(Loop.sample(t,1)[0],.25);
  approx(Loop.sample(t,0)[0],0);approx(Loop.sample(t,4)[0],0);
  const v=result(x);approx(v.gap,0);assert.deepEqual(v.flags,['turn']);
  const w=result({mode:'CUBICSPLINE',type:'weights',value:[9,9,0,.4,7,7, 9,9,.1,.4,8,8],count:12});
  approx(w.gap,.1);
});
t('sparse with zero base, sparse override and index validation',()=>{
  function sparse(index,remove,kind){
    return result({value:[0,0,0,0,0,0],modify(d,b){
      if(remove)delete d.accessors[1].bufferView;
      d.bufferViews.push({buffer:0,byteOffset:8,byteLength:4},{buffer:0,byteOffset:12,byteLength:12});
      d.accessors[1].sparse={count:1,indices:{componentType:kind,bufferView:2},values:{bufferView:3}};
      b.writeUInt32LE(index,8);b.writeFloatLE(.01,12);
    }});
  }
  for (const kind of [5121,5123,5125]) {
    approx(sparse(1,true,kind).gap,10);approx(sparse(0,false,kind).gap,10);
    assert.throws(()=>sparse(2,true,kind));
  }
  assert.throws(()=>sparse(0,true,5122));
});

t('clamped starts and ends, quaternion interpolation, rotations with many axes',()=>{
  const a=[0,0,0,1], b=[0,0,-1,0],time=[1,3];
  const raw={type:'rotation',value:[...a,...b],time};
  const track=require('../src/glb.js').open(fixture(raw)).clips[0].tracks[0];
  assert.deepEqual(Loop.sample(track,-1),a);
  assert.deepEqual(Loop.sample(track,4),b);
  approx(Loop.sample(track,2)[2],-Math.SQRT1_2);
  let state=123456;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296-.5);
  const q=()=>{const a=Array.from({length:4},rand),n=Math.hypot(...a);return a.map(x=>x/n)};
  for(let j=0;j<10_000;j++){
    const p=q(),r=q();
    const angle=2*Math.acos(Math.min(1,Math.abs(p.reduce((s,x,i)=>s+x*r[i],0))))*180/Math.PI;
    approx(Math.hypot(...Loop.displacement('rotation',p,r)),angle,1e-8);
    approx(Math.hypot(...Loop.displacement('rotation',p,p.map(x=>-x))),0,1e-8);
  }
});
t('a later key in a different channel holds a STEP value beyond its own range',()=>{
  const r=Loop.scan(fixture({mode:'STEP',modify(d,b){
    d.nodes.push({});d.accessors.push({...d.accessors[0],bufferView:1});
    b.writeFloatLE(2,12);
    d.animations[0].samplers.push({input:2,output:1,interpolation:'STEP'});
    d.animations[0].channels.push({sampler:1,target:{node:1,path:'translation'}});
  }}));
  assert.equal(r.clips[0].duration,2);
  assert.equal(r.clips[0].entries.find(x=>x.node===0).stepWrap,null);
});
t('invalid metadata is rejected without loading resources',()=>{
  const invalid=[
    d=>d.animations[0].channels.push(d.animations[0].channels[0]),
    d=>d.animations[0].channels[0].target.path='material',
    d=>d.animations[0].channels[0].target.node=1,
    d=>d.buffers[0].uri='https://invalid.example/none.bin',
    d=>d.nodes[0].matrix=[],
    d=>d.accessors[1].count=-1,
    d=>d.accessors[1].count=2**32,
    d=>d.accessors[1].normalized=true,
    d=>d.accessors[1].componentType=5121,
    d=>d.accessors[0].type='VEC2',
    d=>d.bufferViews[1].byteLength=0,
    d=>d.bufferViews[0].byteOffset=1,
    d=>d.bufferViews[0].byteStride=4,
    d=>d.extensionsRequired=['KHR_animation_pointer'],
    d=>d.animations[0].samplers[0].interpolation='OTHER',
    d=>d.animations[0].channels[0].sampler=2,
    d=>d.asset.version='1.0',
    d=>d.animations=[],
    d=>d.bufferViews[1].extensions={EXT_meshopt_compression:{}},
    d=>d.accessors[1].sparse={count:1,indices:{componentType:5121},values:{}}
  ];
  for(const modify of invalid)assert.throws(()=>result({modify}));
  for(const time of [[NaN,1],[0,0],[1,0],[-1,1],[0,Infinity]])assert.throws(()=>result({time}));
  assert.throws(()=>result({value:[0,NaN,0,0,0,0]}));
  assert.throws(()=>result({mode:'CUBICSPLINE'}));
  assert.throws(()=>result({type:'weights',value:[0,1],count:2}));
  const b=fixture();
  for(let k=0;k<b.length;k++)assert.throws(()=>Loop.scan(b.subarray(0,k)));
});
t('CLI exit codes are stable',()=>{
  const cli=require('node:path').join(__dirname,'../check.cjs');
  const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  const good=run('--json',disk);
  assert.equal(good.status,0);assert.deepEqual(JSON.parse(good.stdout).clips.map(c=>c.attention),[0,1,1,1]);
  assert.equal(run('--fail-on-review',disk).status,1);
  assert.equal(run('--fps','0',disk).status,2);
  assert.equal(run('--fail-on-review',__filename).status,2);
  assert.equal(run('--help').status,0);
});
