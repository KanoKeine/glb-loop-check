(function(){
'use strict';
const el=id=>document.getElementById(id),api=LoopCheck;
const text={
offline:['Runs on your device','本机离线检查'],lead:['Check the moment a 3D animation wraps. Find the node that drifts, snaps back or changes speed.','检查动画从结尾重新回到开头的一刻，找出发生位移、突然复位或变速的节点。'],
pick:['Open a GLB','选择 GLB'],reset:['Try Bell 07','加载航标示例'],limit:['Or drop one embedded GLB here. Up to 128 MiB. No uploads.','也可在此拖入内嵌数据的 GLB，最大 128 MiB。文件不会上传。'],
rate:['Test fps','检测帧率'],save:['JSON report ↓','导出 JSON ↓'],clips:['Clips','动作'],only:['Review only','只看需复核'],matched:['Matched','吻合'],review:['Review','需复核'],static:['Static','静态'],
demo:['Training asset','练习模型'],bellTitle:['Bell 07 · animated buoy','Bell 07 · 动画航标'],bellText:['The buoy above is a sample rendering. Download the MIT model with one working loop and three deliberate test cases. The checker reads animation tracks without rendering your model.','上方始终展示示例航标。可下载 MIT 许可的模型，内有一段正常循环和三段特意设置异常的动作。检查器读取轨道，不会渲染你选择的模型。'],
glb:['Download Bell-07.glb ↓','下载 Bell-07.glb ↓'],case:['Production example','实际案例'],caseText:['Six couriers, 36 clips and 600 tracks. At 30 fps all endpoints match. The checker highlights a leg reversal in the crab’s sideways walk. The separate preview links to our paid packs.','六个角色、36 段动作、600 条轨道。按 30 帧检测，所有首尾姿势都吻合，灯塔蟹横移时有一条腿的变速提示。独立预览中有付费商品链接。'],
reel:['Get the motion gallery and the clip table ↗','获取动作预览和检测表 ↗'],help:['What the checker measures','检查口径与使用限制'],code:['Source, licence and CLI ↗','源码、许可和命令行 ↗'],
pause:['Pause','暂停'],play:['Play example','播放示例'],local:['Local model','本地模型'],example:['Sample · intentional tests','示例 · 含特意设置的问题'],tracks:['Tracks','轨道'],nodes:['Nodes','节点'],flagged:['Flagged tracks','提示轨道'],node:['Node','节点'],keys:['Keys','关键帧'],path:['Property','属性'],gap:['End gap','首尾差'],turn:['Sharp turn','变速'],offset:['Offset','偏差'],norm:['Rotation norm','旋转未归一'],step:['Step jump','阶跃复位'],state:['Result','结果'],
rotation:['Rotation','旋转'],translation:['Position','位置'],scale:['Scale','缩放'],weights:['Weights','形变权重'],frames:['frames at this rate','帧（按检测帧率换算）'],
empty:['No clips need review under these settings.','按当前设置，没有需要复核的动作。'],again:['Show all clips','显示所有动作'],
normal:['The checked endpoints agree within tolerance. Confirm the motion visually before release.','首尾数值差在阈值以内。发布前请检查实际播放效果。'],
single:['The track set has no measurable cycle.','轨道未提供可比较的动画周期。'],
curve:['Distance from the opening pose','距起始姿势的差值'],end:['END','结尾'],start:['START','开头'],
details:['Select a node to inspect the wrap. Values are local to the parent.','点节点名检查接缝。数值均相对父节点。'],
warnOffset:['Check root travel or an unmatched key. A one-shot or a moving root may be intentional.','检查根节点移动和首尾关键帧。单次动作或带根运动的动画可能有意保留位移。'],
warnTurn:['The incoming and outgoing steps change sharply compared with nearby steps. Inspect their timing.','相邻帧间的变化量在接缝处突变。请查看动作节奏，确认是否符合预期。'],
warnStep:['A held pose changes at the wrap. Check the final visible hold before the closing key.','阶跃轨道在回到开头时突然复位。请检查闭合关键帧前最后保持的姿势。'],
warnNorm:['A stored rotation is far from unit length. Check export normalization.','旋转四元数偏离单位长度。请检查导出的归一化设置。'],
why1:['Thresholds are 0.1 mm of local translation, 0.05° of rotation and 0.0001 per component for scale or morph weights. Opposite quaternion signs describe the same orientation. We compare the shortest rotation.','阈值为局部位移 0.1 毫米、旋转 0.05°、缩放与形变权重单分量 0.0001。互为相反数的四元数表示同一姿势，采用最短旋转。'],
why2:['Each clip begins at time zero and ends at its last sampled key. Earlier track endings hold their final values. STEP also tests the last visible hold. Speed changes use finite differences near both ends. Linear tracks use a window at least as long as both end key intervals. A turn alert is heuristic.','动作从 0 秒开始，在最晚的关键帧结束。提前结束的轨道保持尾值。阶跃轨道还会检查最后保持的姿势。变速比较接缝两侧的局部运动。线性轨道的采样间隔至少覆盖两端各自的关键帧间隔。变速只作提示。'],
why3:['Core translation, rotation, scale and morph weights in one embedded GLB. Sparse and cubic spline channels are supported. No external buffers, meshopt animation data or pointer tracks. This tool does not check collisions, world-space foot contact, retargeting, skin weights or every frame of a curve.','支持单个内嵌数据 GLB 的位移、旋转、缩放和形变权重，含稀疏数据和三次样条。暂不支持外部缓冲、meshopt 压缩动画或指针轨道。未检查碰撞、世界坐标落脚、重定向、蒙皮权重或曲线每一帧。'],
why4:['Reports include clip names, node names, local metrics and analysis settings. Check names before sharing a report. Files stay in memory until replaced or closed. The tool makes no network requests. Links open external pages when selected.','报告包含动作名、节点名、局部测量值和检测设置。对外分享前请检查名称。所选文件只保留在内存中，切换文件或关闭页面即可释放。工具本身不请求网络，点击外部链接会打开相应页面。'],
bad:['Could not inspect that file. The previous report is unchanged.','无法检查该文件，已保留上一份报告。'],one:['Choose one GLB of at most 128 MiB.','请选择一个不超过 128 MiB 的 GLB。'],
prev:['Previous','上一页'],next:['Next','下一页'], loading:['Reading the animation…','正在读取动画…']
};
let lang=/^zh/i.test(navigator.language)?1:0;
const L=k=>text[k][lang];
let model,report,raw,filename='Bell-07.glb',demo=true,clip=0,track=0,page=0,trackPage=0,request=0;
const data=Uint8Array.from(atob(el('model').textContent.trim()),c=>c.charCodeAt(0));
const motion=el('bell').getAttribute('src'),still=el('bell').parentNode.querySelector('source').getAttribute('srcset');
el('bell').parentNode.querySelector('source').remove();
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function toggle(){el('bell').src=playing?motion:still;el('still').textContent=L(playing?'pause':'play')}
el('still').onclick=()=>{playing=!playing;toggle()};
const number=x=>x===null?'—':x===0||Math.abs(x)<1e-8?'0':Number(x.toPrecision(4)).toString();
function tag(kind,str,cls){
  const t=document.createElement(kind);
  if(str!==undefined)t.textContent=str;
  if(cls)t.className=cls;
  return t;
}
function btn(str,fn,cls){
  const b=tag('button',str,cls);b.type='button';b.onclick=fn;return b;
}
function badge(key){return tag('span',L(key),'chip '+(key==='matched'?'':key==='static'?'grey':'warn'))}
function download(blob,filename){
  const url=URL.createObjectURL(blob),b=tag('a');
  b.href=url;b.download=filename;document.body.append(b);b.click();b.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function nav(id,page,total,go){
  const area=el(id);area.replaceChildren();
  if(total<2)return;
  const line=tag('div',undefined,'nav'),p=btn('‹ '+L('prev'),()=>go(page-1)),n=btn(L('next')+' ›',()=>go(page+1));
  p.disabled=!page;n.disabled=page+1===total;line.append(p,tag('span',(page+1)+' / '+total),n);area.append(line);
}
function chart(t,duration){
  if(!duration)return null;
  const width=Math.min(.35,duration/2),first=api.sample(t,0);
  const diff=s=>{
    const v=api.displacement(t.path,first,api.sample(t,s));
    return t.path==='rotation'||t.path==='translation'?Math.hypot(...v):Math.max(...v.map(Math.abs));
  };
  const left=Array.from({length:41},(_,i)=>diff(duration-width*(40-i)/40));
  if(t.mode==='STEP' && t.time.length>1 && t.time[t.time.length-1]===duration)left[40]=diff(Math.max(0,duration-1e-9*Math.max(duration,1e-15)));
  const right=Array.from({length:41},(_,i)=>diff(width*i/40));
  const top=Math.max(report.tolerance[t.path],...left,...right);
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 590 124');svg.setAttribute('class','chart');svg.setAttribute('aria-hidden','true');
  function add(k,attrs,label){
    const x=document.createElementNS(ns,k);for(const [a,b] of Object.entries(attrs))x.setAttribute(a,b);
    if(label)x.textContent=label;svg.append(x);
  }
  const y=v=>91-61*v/top;
  for(const v of [0,.5,1])add('line',{x1:6,x2:584,y1:y(v*top),y2:y(v*top),stroke:'#bdcac4','stroke-dasharray':v?'4 5':'0'});
  const draw=(args,c,x)=>{
    let points=args.map((v,i)=>[x+i*6.7,y(v)]);
    if(t.mode==='STEP')points=points.flatMap((q,i)=>i?[[q[0],points[i-1][1]],q]:[q]);
    add('polyline',{points:points.map(v=>v.join(',')).join(' '),stroke:c,fill:'none','stroke-width':'3.2','stroke-linejoin':'round'});
  };
  draw(left,'#b7431d',8);draw(right,'#15645b',314);
  add('line',{x1:276,x2:314,y1:y(left[40]),y2:y(right[0]),stroke:'#465962','stroke-width':1.7,'stroke-dasharray':'4 3'});
  for(const [x,v,c]of [[276,left[40],'#b7431d'],[314,right[0],'#15645b']])add('circle',{cx:x,cy:y(v),r:5,fill:c});
  add('text',{x:7,y:16},number(top)+' '+api.units[t.path]);add('text',{x:7,y:115},'−'+number(width)+' s');
  add('text',{x:276,y:115,'text-anchor':'end'},L('end'));add('text',{x:314,y:115},L('start'));
  add('text',{x:582,y:115,'text-anchor':'end'},'+'+number(width)+' s');
  return svg;
}

function renderDetail(){
  const detail=el('detail'),rows=el('rows');
  detail.replaceChildren();rows.replaceChildren();el('more').replaceChildren();
  const c=report.clips[clip];
  if(!c){
    detail.append(tag('p',L('empty'),'empty'),btn(L('again'),()=>{el('flagged').checked=false;chooseFirst()}));return;
  }
  const r=c.entries[track];
  const head=tag('div',undefined,'pair');
  head.append(tag('h2',c.name),badge(c.state));
  detail.append(head,tag('p',number(c.duration)+' s   ·   '+c.frames+' '+L('frames')+'   ·   '+c.trackCount+' '+L('tracks'),'sub'));
  const note=tag('section',undefined,'finding'+(r.flags.length?' alert':''));
  note.append(tag('h3','#'+r.node+'  '+r.name+'  /  '+L(r.path)));
  if(!r.flags.length)note.append(tag('p',L(c.state==='static'?'single':'normal')));
  for(const f of r.flags){
    const v=f==='turn'?r.bend:f==='step'?r.stepWrap:r.gap;
    note.append(tag('p',L(f)+(f==='norm'?'':'  '+number(v)+api.units[r.path])+' · '+
      L({offset:'warnOffset',turn:'warnTurn',norm:'warnNorm',step:'warnStep'}[f])));
  }
  const t=model.clips[clip].tracks.find(a=>a.node===r.node&&a.path===r.path);
  const u=api.units[r.path];
  note.append(tag('p',r.mode+'  ·  '+r.keys+' '+L('keys')+'  ·  '+number(r.start)+'–'+number(r.end)+' s  ·  '+L('gap')+' '+number(r.gap)+u,'soft'));
  try{
    const g=chart(t,c.duration);
    if(g)note.append(tag('p',L('curve')+(u?' ('+u+')':''),'soft'),g);
  }catch(_){note.append(tag('p',lang?'部分采样点无法计算，请检查插值曲线。':'Some samples were undefined. Inspect the interpolation curve.'))}
  detail.append(note,tag('p',L('details'),'soft'));
  const wrap=tag('div',undefined,'scroll'),table=tag('table'),thead=tag('thead'),body=tag('tbody'),titles=tag('tr');
  for(const name of ['node','path','keys','gap','state'])titles.append(tag('th',L(name)));
  thead.append(titles);table.append(thead,body);wrap.append(table);rows.append(wrap);
  for(const [j,q]of c.entries.slice(trackPage*8,trackPage*8+8).entries()){
    const i=j+trackPage*8, tr=tag('tr'),name=tag('td');
    const b=btn('#'+q.node+' '+q.name,()=>{track=i;renderDetail();el('rows').querySelector('button[aria-pressed=true]')?.focus({preventScroll:true})});
    b.setAttribute('aria-pressed',String(i===track));name.append(b);
    const status=tag('td');if(q.flags.length)for(const f of q.flags)status.append(badge(f));else status.append(badge(c.state==='static'?'static':'matched'));
    tr.append(name,tag('td',L(q.path)),tag('td',q.keys),tag('td',number(q.gap)+api.units[q.path]),status);
    body.append(tr);
  }
  nav('more',trackPage,Math.ceil(c.entries.length/8),p=>{trackPage=p;track=p*8;renderDetail()});
}
function pool(){return report.clips.filter(c=>!el('flagged').checked||c.state!=='matched')}
function chooseFirst(){
  page=track=trackPage=0;
  const items=pool(),start=items.find(c=>c.state==='review')||items[0];
  clip=start?.index??-1;
  if(start)page=Math.floor(items.indexOf(start)/8);
  render();
}
function render(){
  el('name').textContent=filename;
  el('origin').textContent=L(demo?'example':'local');
  const m=el('metrics');m.replaceChildren();
  for(const [key,value]of [['clips',report.clips.length],['nodes',report.nodes],['tracks',report.trackCount],
    ['flagged',report.clips.reduce((n,c)=>n+c.attention,0)]]){
    const block=tag('div');block.append(tag('span',L(key)),tag('b',value));m.append(block);
  }
  const items=pool(),list=el('clips');list.replaceChildren();
  for(const c of items.slice(page*8,page*8+8)){
    const b=btn('',()=>{clip=c.index;track=trackPage=0;render();el('clips').querySelector('button[aria-pressed=true]')?.focus({preventScroll:true})},'take');
    b.setAttribute('aria-pressed',String(c.index===clip));
    const top=tag('span',undefined,'pair');
    top.append(tag('b',c.name),badge(c.state));
    b.append(top,tag('small',number(c.duration)+' s    ·    '+c.trackCount+' '+L('tracks')));
    list.append(b);
  }
  nav('pages',page,Math.ceil(items.length/8),p=>{page=p;track=trackPage=0;clip=items[p*8].index;render()});
  renderDetail();
}
function explain(){
  document.documentElement.lang=lang?'zh-CN':'en';
  for(const e of document.querySelectorAll('[data-i]'))e.textContent=L(e.dataset.i);
  el('lang').textContent=lang?'English':'中文';
  el('explain').replaceChildren(...[1,2,3,4].map(n=>tag('p',L('why'+n))));
  el('still').textContent=L(playing?'pause':'play');
}
function note(message){
  el('error').hidden=!message;el('error').textContent=message;
}
function load(bytes,name,isExample){
  try{
    const tracks=bytes===raw?model:GlbTracks.open(bytes);
    const next=api.analyzeModel(tracks,{fps:Number(el('fps').value)});
    raw=bytes;report=next;model=tracks;filename=name;demo=isExample;
    el('flagged').checked=false;note('');chooseFirst();
  }catch(e){
    if(report)el('fps').value=String(report.fps);
    note(L('bad')+' '+e.message);
  }
}
async function pick(files){
  const id=++request;
  if(files.length!==1||files[0].size>api.maxBytes){note(L('one'));return}
  const f=files[0];note(L('loading'));
  try{
    const src=new Uint8Array(await f.arrayBuffer());
    if(request===id)load(src,f.name,false);
  }catch(_){if(request===id)note(L('bad'))}
}
el('file').onchange=()=>{const files=Array.from(el('file').files);el('file').value='';if(files.length)pick(files)};
el('choose').onclick=()=>el('file').click();
el('lang').onclick=()=>{lang=1-lang;explain();if(report)render()};
el('reset').onclick=()=>{request++;load(data,'Bell-07.glb',true)};
el('flagged').onchange=chooseFirst;
el('fps').onchange=()=>{request++;load(raw,filename,demo)};
el('save').onclick=()=>download(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}),'loop-report.json');
el('sampleFile').onclick=()=>download(new Blob([data],{type:'model/gltf-binary'}),'Bell-07.glb');
const drop=el('drop');
document.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)drop.classList.remove('over')});
document.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');pick(Array.from(e.dataTransfer.files))});
explain();toggle();load(data,'Bell-07.glb',true);
})();
