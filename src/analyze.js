/* MIT. Local transform deltas at the clip seam. Units are per property. */
(function(root, make) {
  if (typeof module === 'object' && module.exports) module.exports=make(require('./glb.js'));
  else root.LoopCheck=make(root.GlbTracks);
})(typeof globalThis === 'object'?globalThis:this,function(Reader) {
  'use strict';
  const paths=['translation','rotation','scale','weights'];
  const defaults=Object.freeze({translation:.1,rotation:.05,scale:.0001,weights:.0001});
  const units=Object.freeze({translation:'mm',rotation:'°',scale:'',weights:''});
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const unit=a=>{
    const norm=Math.hypot(...a);
    if(!Number.isFinite(norm)||norm<1e-9) throw new Error('Zero or undefined rotation');
    return a.map(x=>x/norm);
  };
  const vec=(row,offset,n)=>Array.from(row.subarray(offset,offset+n));
  function at(t,k,part=0) {
    const offset=t.mode==='CUBICSPLINE'?3*k+1+part:k;
    return vec(t.values,offset*t.width,t.width);
  }
  function key(t,k) {
    const q=at(t,k);
    return t.path==='rotation'?unit(q):q;
  }
  function value(t,s) {
    const time=t.time;
    if(s<=time[0])return key(t,0);
    if(s>=time[time.length-1])return key(t,time.length-1);
    let lo=0,hi=time.length-1;
    while(hi-lo>1){
      const i=(lo+hi)>>1;
      if(s<time[i])hi=i;else lo=i;
    }
    const a=key(t,lo);
    if(t.mode==='STEP'||time[lo]===s)return a;
    const b=key(t,hi), dt=time[hi]-time[lo], u=(s-time[lo])/dt;
    if(t.mode==='CUBICSPLINE'){
      // glTF Hermite tangents are derivatives per second. Keep the quaternion
      // signs in the source data and normalize after evaluating the curve.
      const f=u*u*(3-2*u), p=dt*u*(1-u)*(1-u), r=dt*u*u*(u-1);
      const m=at(t,lo,1), n=at(t,hi,-1);
      const v=a.map((x,i)=>(1-f)*x+f*b[i]+p*m[i]+r*n[i]);
      return t.path==='rotation'?unit(v):v;
    }
    if(t.path!=='rotation')return a.map((x,i)=>x+u*(b[i]-x));
    const d=dot(a,b), sign=d<0?-1:1, angle=Math.acos(Math.min(1,Math.abs(d)));
    if(angle<1e-6)return unit(a.map((x,i)=>(1-u)*x+sign*u*b[i]));
    const f=Math.sin((1-u)*angle),g=sign*Math.sin(u*angle);
    return unit(a.map((x,i)=>f*x+g*b[i]));
  }
  function displacement(path,a,b) {
    if(path!=='rotation'){
      const factor=path==='translation'?1000:1;
      return b.map((x,i)=>factor*(x-a[i]));
    }
    // Relative rotation b * inverse(a), selecting the shorter arc. atan2
    // retains precision for almost identical rotations and the pair q/-q.
    const [x,y,z,w]=a,[i,j,k,l]=b;
    const v=[i*w-l*x-j*z+k*y, j*w-l*y-k*x+i*z, k*w-l*z-i*y+j*x];
    const norm=Math.hypot(...v),d=dot(a,b);
    if(norm===0)return [0,0,0];
    const f=(d<0?-1:1)*2*Math.atan2(norm,Math.abs(d))*180/Math.PI/norm;
    return v.map(r=>r*f);
  }
  function magnitude(path,v){
    return path==='scale'||path==='weights'?v.reduce((s,x)=>Math.max(s,Math.abs(x)),0):Math.hypot(...v);
  }
  const minus=(a,b)=>a.map((x,i)=>x-b[i]);
  function inspectTrack(t,duration,fps,tolerance){
    const last=t.time.length-1, path=t.path, limit=tolerance[path];
    // A finite difference shorter than a LINEAR key interval makes the two
    // within-segment accelerations zero. Compare no finer than the end keys.
    const h=t.mode==='LINEAR' && last>0?
      Math.max(1/fps,t.time[1]-t.time[0],t.time[last]-t.time[last-1]):1/fps;
    let normIssue=false;
    if(path==='rotation'){
      for(let i=0;i<=last;i++){
        const offset=t.mode==='CUBICSPLINE'?(3*i+1)*4:i*4;
        const len=Math.hypot(t.values[offset],t.values[offset+1],t.values[offset+2],t.values[offset+3]);
        if(len<1e-9)throw new Error('Zero-length quaternion');
        if(Math.abs(len-1)>.002)normIssue=true;
      }
    }
    const first=key(t,0), end=key(t,last), mag=v=>magnitude(path,v);
    const gap=mag(displacement(path,end,first));
    const stepWrap=t.mode==='STEP' && last>0 && t.time[last]===duration?
      mag(displacement(path,key(t,last-1),first)):null;
    const flags=[];
    if(gap>limit)flags.push('offset');
    if(stepWrap!==null && stepWrap>limit)flags.push('step');
    if(normIssue)flags.push('norm');
    let bend=null, ratio=null;
    if(t.mode!=='STEP' && duration+1e-7>=4*h) {
      const left=value(t,duration-h),right=value(t,h);
      const incoming=displacement(path,left,end),outgoing=displacement(path,first,right);
      const prev=displacement(path,value(t,duration-2*h),left);
      const next=displacement(path,right,value(t,2*h));
      bend=mag(minus(incoming,outgoing));
      const local=Math.max(limit,mag(minus(incoming,prev)),mag(minus(next,outgoing)));
      ratio=bend/local;
      if(ratio>4 && bend>2*limit)flags.push('turn');
    }
    return {node:t.node,name:t.name,path,mode:t.mode,keys:t.time.length,start:t.time[0],end:t.time[last],
            gap,stepWrap,bend,windowSeconds:bend===null?null:h,ratio,flags};
  }
  function scan(bytes,config={}) { return analyzeModel(Reader.open(bytes),config); }
  function analyzeModel(model,config={}) {
    const fps=config.fps??30;
    if(!(Number.isInteger(fps)&&fps>0&&fps<=240))throw new Error('Use an integer frame rate from 1 to 240');
    const tolerance={...defaults,...config.tolerance};
    for(const k of paths){
      if(!(Number.isFinite(tolerance[k])&&tolerance[k]>=1e-9&&tolerance[k]<=1e6))
        throw new Error('Choose positive tolerances in the supported range');
    }
    const clips=model.clips.map((clip,index)=>{
      const duration=clip.tracks.reduce((s,t)=>Math.max(s,t.time[t.time.length-1]),0);
      const entries=clip.tracks.map(t=>inspectTrack(t,duration,fps,tolerance));
      const counts={offset:0,turn:0,norm:0,step:0};
      const maximum=Object.fromEntries(paths.map(k=>[k,null]));
      for(const row of entries) {
        maximum[row.path]=Math.max(maximum[row.path]??0,row.gap);
        for(const f of row.flags)counts[f]++;
      }
      const score=row=>Math.max(row.gap/tolerance[row.path],(row.stepWrap||0)/tolerance[row.path],
                                (row.ratio||0)/4,row.flags.includes('norm')?1:0);
      entries.sort((a,b)=>Number(b.flags.length>0)-Number(a.flags.length>0)||score(b)-score(a)||a.node-b.node);
      const attention=entries.filter(row=>row.flags.length).length;
      const frozen=entries.every(row=>row.keys===1);
      return {index,name:clip.name,duration,frames:Math.round(duration*fps),trackCount:entries.length,
        attention,counts,maximum,state:duration===0||frozen?'static':attention?'review':'matched',entries};
    });
    return {schema:'glb-loop-check/1',fps,tolerance,units,bytes:model.bytes,nodes:model.nodes,
            trackCount:model.trackCount,clips};
  }
  return Object.freeze({scan,analyzeModel,defaults,units,paths:Object.freeze(paths),maxBytes:Reader.MAX_BYTES,
                         sample:value,displacement});
});
