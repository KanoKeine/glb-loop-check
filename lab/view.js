// All positions in the two windows come from the embedded GLB.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const data=Uint8Array.from(atob($('embedded').textContent.trim()),c=>c.charCodeAt(0));
const read=BellStage.read(data),left=read.setup($('left')),right=read.setup($('right'));
const names=GlbTracks.open(data).clips.map(c=>c.name);
const dictionary={
 check:['Check my GLB ↗','检查 GLB ↗'],intro:['GLB LOOP CHECK  /  BELL 07','GLB 动画检查　/　航标 07'],
 title:['Catch the jump at the loop.','接缝处为什么会跳？'],
 lead:['Move across the seam in a two-second animation. Compare the original take with one possible edit.','把两秒动画的首尾接起来。拖动时间轴或单步播放，查看原动作和一种修改方案。'],
 go:['Get the model ↓','下载模型 ↓'],pick:['Choose a loop','选择一种动作'],
 drift:['01　Drift','01　位置偏移'],turn:['02　Reversal','02　方向突变'],step:['03　STEP reset','03　阶梯复位'],clean:['04　Full turn','04　完整转圈'],
 play:['Play','播放'],pause:['Pause','暂停'],seam:['Seam','接缝'],seen:['In the original','原始动作'],idea:['One possible edit','修改示例'],
 fileTitle:['Take the buoy apart.','把航标带回自己的工程。'],
 fileInfo:['Seven animations, four nodes and one MIT-licensed model. Use the first clip for a regular loop. The next three are deliberate tests.','一个 MIT 授权模型，四个节点、七段动画。第一段可循环，接着三段故意保留问题，最后三段是修改示例。'],
 dl:['Download GLB ↓','下载 GLB ↓'],code:['Source ↗','查看源码 ↗'],related:['Check another model','检查自己的模型'],
 inspect:['Find the node that moves.','定位发生跳动的节点。'],
 private:['Open a local GLB in the free checker. Review end gaps, changes in speed and held poses. Files stay on your device.','在免费检查器里打开 GLB，查看首尾差值、速度变化和最后一个保持姿势。文件留在本机。'],
 method:['Method ↗','检测方法 ↗'],field:['See the same checks on 36 character clips, including a crab with a change in leg speed.','查看 36 段角色动作的检测记录，包括螃蟹侧移时腿部变速的实例。'],
 example:['View the production example ↗','查看制作案例 ↗'],credit:['Original example built with AI assistance','原创示例，使用 AI 辅助制作'],
 back:['Previous frame','上一帧'],ahead:['Next frame','下一帧'],frame:['Frame relative to the seam at 30 fps','相对接缝的帧位置，30 帧每秒'],
 speed:['Change playback speed','切换播放速度'],original:['Original','原动作'],edit:['Edit','修改后'],reference:['Start pose','初始姿势'],
 referenceMsg:['What to check','检查方法']
};
const stories=[
 [
  ['360° leads back to 0°','转满 360° 后回到原位'],
  ['Follow the orange mark on the beacon. Its last quaternion is the negative of the first. Both represent the same rotation. The right view stays on frame zero.','观察灯上的橙色标记。末帧四元数与首帧符号相反，却代表同一朝向。右侧保持在第 0 帧，便于对照。'],
  ['Keep the intermediate keys.','保留中间关键帧。'],
  ['Compare the orientations, then scrub the full turn. Replacing the whole spin with just the matching endpoints would erase the motion.','先比较朝向，再检查完整旋转。只剩首尾两个等效姿势时，最短路径插值会让旋转消失。']
 ],
 [
  ['The float drifts 60 mm.','浮筒向右漂移 60 毫米。'],
  ['Watch X as the timeline crosses zero. The last visible frame reaches 59 mm. The terminal key is at 60 mm, then the loop returns to the origin.','注意接缝处的 X 数值。第 59 帧在 59 毫米处，终点关键帧在 60 毫米处。循环播放时会直接回到原点。'],
  ['Bring it back before the cut.','提前回到起始位置。'],
  ['For a moored buoy, move out 60 mm and ease back over the second half. For a moving character, confirm whether the game consumes root motion before removing any drift.','这里让系泊浮筒在前一秒移动 60 毫米，后一秒平滑返回。角色行走可能需要根运动，处理偏移前先确认引擎的用法。']
 ],
 [
  ['The bell reverses abruptly.','铃铛突然反向。'],
  ['Its opening and closing angles agree. Move from frame −1 to +1. The angle falls at about 20° per second and immediately rises at the same rate.','首尾角度吻合。单步从 −1 到 +1，原动作以每秒约 20° 的速度摆回，又立即以相同速度反向摆出。'],
  ['Slow down at the turn.','在摆动折返点减速。'],
  ['The edit samples a cosine at 30 fps. It preserves the peak angle while reducing the movement on either side of zero. An intentionally sharp mechanical reversal can also be valid.','示例以每秒 30 帧采样余弦曲线，保留峰值角度，减小接缝两侧的步幅。如果要表现机械撞击，原来的急转也可以保留。']
 ],
 [
  ['The last hold is 24.1° off.','最后的保持角度相差 24.1°。'],
  ['The end key equals the start. STEP keeps the previous value until that exact instant. The flag still jumps when playback wraps.','终点与起点关键帧相同，STEP 插值会将之前的值保持到终点。实际播放时，旗帜仍会在接缝处跳变。'],
  ['Hold the reset pose early.','在结束前就回到原位。'],
  ['The edited flag takes smaller steps and holds its opening angle from 1.6 seconds onward. Check frame −1 with the first frame, especially when the last key duplicates the first.','调整后的旗帜分更小的步幅回转，从第 1.6 秒开始保持初始角度。遇到首尾重复关键帧，记得对照实际播放的最后一帧和首帧。']
 ]
];
let lang=/^zh/i.test(navigator.language)?1:0;
let id=1,frame=-1,playing=false,speed=.5,handle=0,start=null,origin=0;
const L=key=>dictionary[key][lang];
function display(){
  const t=(frame+60)%60/30,next=id?3+id:0;
  left(id,t);right(next,id?t:0);
  function value(index,time){
    const v=read.measure(index,time);
    const n=Number(v.value.toFixed(2));
    return n.toFixed(2)+(v.unit==='mm'?' ':'')+v.unit;
  }
  $('aVal').textContent=value(id,t);
  $('bVal').textContent=value(next,id?t:0);
  $('counter').textContent=(frame>0?'+':'')+frame+(lang?' 帧':' f')+' / 30';
  $('frame').value=String(frame);
  $('frame').setAttribute('aria-valuetext',frame+(lang?' 帧，距接缝 ':' frames, offset ')+(frame/30).toFixed(2)+' s');
}
function content(){
  document.documentElement.lang=lang?'zh-CN':'en';
  for(const e of document.querySelectorAll('[data-label]'))e.textContent=L(e.dataset.label);
  $('language').textContent=lang?'English':'中文';
  for(const [el,k] of [['prev','back'],['next','ahead'],['speed','speed'],['frame','frame']])$(el).setAttribute('aria-label',L(k));
  $('play').textContent=L(playing?'pause':'play');
  for(let i=0;i<4;i++)$('case'+i).setAttribute('aria-pressed',String(id===i));
  $('leftLabel').textContent=L('original');
  $('rightLabel').textContent=L(id?'edit':'reference');
  $('aName').textContent=names[id];
  $('bName').textContent=id?names[id+3]:names[0];
  const metric=[['Beacon / Y','旋灯 / Y'],['Float / X','浮筒 / X'],['Bell / Z','铃铛 / Z'],['Pennant / Y','旗帜 / Y']][id][lang];
  $('aMetric').textContent=metric;$('bMetric').textContent=metric;
  $('idea').textContent=L(id?'idea':'referenceMsg');
  for(const [i,name]of ['signal','diagnosis','action','explain'].entries())$(name).textContent=stories[id][i][lang];
  display();
}
function stop(){
  if(handle)cancelAnimationFrame(handle);
  handle=0;playing=false;start=null;$('play').textContent=L('play');
}
function tick(now){
  if(!playing)return;
  if(start===null)start=now;
  const off=origin+Math.floor((now-start)*.03*speed);
  const step=off<=30?off:(off+30)%60-30;
  if(step!==frame){frame=step;display()}
  handle=requestAnimationFrame(tick);
}
function run(){playing=true;origin=frame;start=null;$('play').textContent=L('pause');handle=requestAnimationFrame(tick)}
function jump(n){stop();frame=Math.min(30,Math.max(-30,Math.round(n)||0));display()}
$('play').onclick=()=>playing?stop():run();
$('next').onclick=()=>jump(frame===30?-29:frame+1);
$('prev').onclick=()=>jump(frame===-30?29:frame-1);
$('zero').onclick=()=>jump(0);
$('frame').oninput=()=>jump(Number($('frame').value));
$('speed').onclick=()=>{
  const active=playing;stop();speed=speed===.5?1:speed===1 ? .25 : .5;
  $('speed').textContent=String(speed)+'×';if(active)run();
};
for(let i=0;i<4;i++)$('case'+i).onclick=()=>{stop();id=i;frame=i===2?-5:-1;content()};
$('language').onclick=()=>{lang=1-lang;content()};
$('get').onclick=()=>{
  const a=document.createElement('a'),b=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));
  a.href=b;a.download='Bell-07-Workshop.glb';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(b),2000);
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
content();
})();
