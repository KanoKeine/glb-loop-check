/* Recreate the small original training buoy using only Node.js. MIT. */
'use strict';
const fs=require('node:fs'), path=require('node:path');
const pi=Math.PI, tau=2*pi, X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,t)=>a.map(x=>x*t);
const sub=(a,b)=>add(a,mul(b,-1));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const dir=a=>mul(a,1/Math.hypot(...a));
const spin=(axis,angle)=>[...mul(axis,Math.sin(angle/2)),Math.cos(angle/2)];
const at=(o,u,a,v,b)=>add(add(o,mul(u,a)),mul(v,b));
const workshop=require.main===module&&process.argv.includes('--workshop');
const paint={
  Ink:'142f42', Iron:'365669', Sea:'008d89', Orange:'f25125',
  Cream:'ffecc5', Gold:'ffb432', Lens:'acf9dc', Dark:'092733'
};
const names=Object.keys(paint);
const doc={asset:{version:'2.0',generator:'Kanokeine Tools · Bell 07',copyright:'MIT © 2026 Kanokeine Tools',extras:{license:fs.readFileSync(path.join(__dirname,'../LICENSE'),'utf8')}},
  scene:0,scenes:[{name:'Bell 07',nodes:[0]}],nodes:[],meshes:[],
  materials:names.map((name,i)=>{
    const c=paint[name].match(/../g).map(q=>parseInt(q,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return {name,pbrMetallicRoughness:{baseColorFactor:[...c,1],roughnessFactor:.61,
      metallicFactor:[0,1,5].includes(i)?.28:0},...(name==='Lens'?{emissiveFactor:[.22,.57,.38]}:{})}
  }),bufferViews:[],accessors:[],animations:[],buffers:[{}]};
const parts=[];let len=0;
function field(a,n,attribute=false){
  const raw=Buffer.alloc(4*a.length);
  a.forEach((x,i)=>raw.writeFloatLE(x,i*4));
  const view=doc.bufferViews.push({buffer:0,byteOffset:len,byteLength:raw.length,...(attribute?{target:34962}:{})})-1;
  len+=raw.length;parts.push(raw);
  const min=Array(n).fill(Infinity),max=Array(n).fill(-Infinity);
  a.forEach((x,i)=>{min[i%n]=Math.min(min[i%n],Math.fround(x));max[i%n]=Math.max(max[i%n],Math.fround(x))});
  return doc.accessors.push({bufferView:view,componentType:5126,count:a.length/n,type:n===1?'SCALAR':'VEC'+n,min,max})-1;
}
let batch={};
function tri(color,a,b,c) {
  const n=dir(cross(sub(b,a),sub(c,a)));
  if(!Number.isFinite(n[0]))return;
  const q=batch[color]??={p:[],n:[]};
  q.p.push(...a,...b,...c);q.n.push(...n,...n,...n);
}
function quad(color,a,b,c,d){tri(color,a,b,c);tri(color,a,c,d)}
function turn(color,base,r,h,r2=r,count=16,axis=Y) {
  const u=axis===Y?X:Y, v=cross(u,axis),center=add(base,mul(axis,h));
  const pt=(origin,radius,j)=>at(origin,u,radius*Math.cos(tau*j/count),v,radius*Math.sin(tau*j/count));
  for(let i=0;i<count;i++){
    const a=pt(base,r,i),b=pt(center,r2,i),c=pt(center,r2,i+1),d=pt(base,r,i+1);
    quad(color,a,b,c,d);tri(color,base,a,d);tri(color,center,c,b);
  }
}
function lathe(color,y,r,h,r2=r,n=16){turn(color,[0,y,0],r,h,r2,n)}
function block(color,center,dx,dy,dz){
  const half=[dx/2,dy/2,dz/2],points=[X,Y,Z].map((e,i)=>mul(e,half[i]));
  for(let j=0;j<3;j++)for(let s of [-1,1]){
    const o=add(center,mul(points[j],s)),u=points[(j+1)%3],v=mul(points[(j+2)%3],s);
    quad(color,at(o,u,-1,v,-1),at(o,u,1,v,-1),at(o,u,1,v,1),at(o,u,-1,v,1));
  }
}
function finish(name,t=[0,0,0],kids){
  const primitives=Object.entries(batch).map(([k,v])=>({
    attributes:{POSITION:field(v.p,3,true),NORMAL:field(v.n,3,true)},material:names.indexOf(k)
  }));
  const mesh=doc.meshes.push({name,primitives})-1;
  doc.nodes.push({name,mesh,translation:t,...(kids?{children:kids}:{})});
  batch={};
}
lathe('Dark',-.30,.34,.09,.49);
lathe('Ink',-.21,.49,.10,.58);
lathe('Orange',-.11,.58,.18,.56);
lathe('Cream',.07,.56,.075,.52);
lathe('Orange',.145,.52,.115,.41);
lathe('Iron',.26,.41,.025,.39);
lathe('Ink',.285,.39,.03,.39);
lathe('Orange',.315,.28,.055,.245);
lathe('Cream',.37,.245,.13,.22);
lathe('Orange',.50,.22,.09,.21);
lathe('Ink',.59,.25,.035,.25);
lathe('Gold',.625,.21,.025,.21);
for(let i=0;i<8;i++){
  const a=tau*i/8;
  turn('Gold',[.333*Math.cos(a),.313,.333*Math.sin(a)],.022,.019,.019,6);
}
for(let j of [-1,1]) {
  block('Ink',[j*.515,-.016,0],.09,.12,.25);
  block('Iron',[j*.58,-.016,0],.05,.07,.19);
}
turn('Iron',[0,.43,.222],.08,.02,.08,12,Z);
turn('Ink',[0,.43,.239],.065,.018,.062,12,Z);
turn('Lens',[0,.43,.255],.043,.011,.038,12,Z);
if(workshop){
  // Extra clearance for the bell when the camera is close.
  block('Ink',[.418,.284,0],.214,.046,.082);
  turn('Iron',[.494,.30,0],.043,.025,.036,10);
}
finish('Float',[0,0,0],[1,2,3]);
lathe('Ink',0,.104,.055);
lathe('Lens',.055,.13,.18,.13,12);
lathe('Ink',.235,.165,.04);
lathe('Sea',.275,.175,.095,.062);
lathe('Gold',.37,.056,.05,.03,8);
for(let j=0;j<4;j++){
  const a=tau*(j+.5)/4;
  turn('Iron',[.139*Math.cos(a),.051,.139*Math.sin(a)],.011,.19,.011,6);
}
block('Orange',[.185,.15,0],.073,.085,.038);
finish('Beacon',[0,.65,0]);
lathe('Iron',0,.022,.96,.018,8);lathe('Gold',.945,.033,.045,.024,8);
for(let j=0;j<6;j++){
  const tail=j>3;
  const y=.785+.012*Math.sin(.9*j);
  const h=tail?.055:.135;
  block(j===1?'Cream':'Sea',[-.035-.047*j,tail?y+.04:y,.012*Math.sin(.82*j)],.049,h,.018);
  if(tail)block('Sea',[-.035-.047*j,y-.04,.012*Math.sin(.82*j)],.049,.043,.018);
}
finish('Pennant',[-.332,.305,0]);
lathe('Ink',.02,.03,.314,.03,8);lathe('Gold',.31,.092,.029,.075,10);
lathe('Gold',.195,.085,.10,.046,10);lathe('Orange',.175,.102,.028,.096,10);
lathe('Dark',.14,.028,.043,.028,8);
finish('Bell',[workshop ? .494 : .334,.31,0]);

function take(name, rows){
  const samplers=[],channels=[];
  for(const [node,target,interpolation,keys,fn]of rows){
    const values=keys.map(fn);
    const input=field(keys,1),output=field(values.flat(),values[0].length);
    channels.push({sampler:samplers.length,target:{node,path:target}});
    samplers.push({input,output,interpolation});
  }
  doc.animations.push({name,samplers,channels});
}
const circle=Array.from({length:61},(_,i)=>i/30);
take('Harbor bob',[
  [0,'translation','LINEAR',circle,t=>[0,.055*Math.sin(pi*t),0]],
  [0,'rotation','LINEAR',circle,t=>spin(Z,.094*Math.sin(pi*t+.45))],
  [1,'rotation','LINEAR',circle,t=>spin(Y,pi*t)],
  [2,'rotation','LINEAR',circle,t=>spin(Y,.28*Math.sin(tau*t))],
  [3,'rotation','LINEAR',circle,t=>spin(Z,.16*Math.cos(pi*t))]
]);
take('Drift 60 mm',[[0,'translation','LINEAR',[0,.5,1,1.5,2],t=>[.03*t,0,0]]]);
take('Bell reversal',[[3,'rotation','LINEAR',[0,.5,1,1.5,2],t=>spin(Z,.35*(1-Math.abs(t-1)))]]);
take('Flag reset',[[2,'rotation','STEP',[0,.5,1,1.5,2],t=>spin(Y,t===2?0:t*.28)]]);
// The optional workshop version keeps all four original clips unchanged.
// These alternatives are specific to this example. Deliberate root motion,
// stylized reversals and stepped motion may be correct in a different asset.
if(workshop){
  take('Float in place',[[0,'translation','LINEAR',circle,t=>[.03*(1-Math.cos(pi*t)),0,0]]]);
  take('Bell eased',[[3,'rotation','LINEAR',circle,t=>spin(Z,.175*(1-Math.cos(pi*t)))]]);
  take('Pennant held',[[2,'rotation','STEP',[0,.4,.8,1.2,1.6,2],(_,i)=>spin(Y,[0,.14,.28,.14,0,0][i])]]);
}
doc.buffers[0].byteLength=len;
const src=Buffer.from(JSON.stringify(doc),'utf8');
const json=Buffer.concat([src,Buffer.alloc((4-src.length%4)%4,32)]);
function ints(...values){
  const b=Buffer.alloc(4*values.length);
  values.forEach((x,i)=>b.writeUInt32LE(x,i*4));return b;
}
const glb=Buffer.concat([ints(0x46546c67,2,28+json.length+len,json.length,0x4E4F534A),
                         json,ints(len,0x004E4942),...parts]);
if(require.main===module)fs.writeFileSync(path.join(__dirname,workshop?'Bell-07-Workshop.glb':'Bell-07.glb'),glb);
module.exports=glb;
