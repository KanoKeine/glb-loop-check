/* MIT. This small orthographic renderer is for Bell 07 only.
   It receives the bundled training asset. It never opens a visitor's file. */
(function(root,make){
  if(typeof module==='object'&&module.exports)module.exports=make(require('../src/glb.js'),require('../src/analyze.js'));
  else root.BellStage=make(root.GlbTracks,root.LoopCheck);
})(typeof globalThis==='object'?globalThis:this,function(parser,analyzer){
 'use strict';
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{const r=Math.hypot(...a);return a.map(x=>x/r)};
 const matMul=(a,b)=>a.map(row=>b[0].map((_,j)=>row[0]*b[0][j]+row[1]*b[1][j]+row[2]*b[2][j]));
 const apply=(r,p)=>[dot(r[0],p),dot(r[1],p),dot(r[2],p)];
 function rot([x,y,z,w]){
   return [[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
     [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
     [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]];
 }
 const grey=[.82,.90,.98], light=unit([-.65,1,.72]), side=unit([.6,.34,-.88]);
 const encode=x=>Math.max(0,Math.min(255,Math.round(255*(x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055))));
 const views=[
    {at:[.01,.47,0],eye:[-.33,.30,1],span:1.91},
    {at:[.03,.47,0],eye:[-.20,.26,1],span:1.84},
    {at:[.443,.47,0],eye:[.41,.21,1],span:.55},
    {at:[-.46,1.09,0],eye:[-.52,1.42,1.18],span:.50}
 ];
 // Geometry in this one asset is already expanded into flat-shaded triangles.
 function read(bytes){
   const clips=parser.open(bytes).clips;
   const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
   const n=view.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+n)));
   if(g.asset.generator!=='Kanokeine Tools · Bell 07'||g.nodes.length!==4||clips.length!==7)throw Error('Expected Bell 07 workshop');
   const vec=i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView];
     if(a.componentType!==5126||a.type!=='VEC3'||v.byteStride||a.byteOffset)throw Error('Unexpected training mesh');
     return new Float32Array(bytes.buffer,bytes.byteOffset+28+n+v.byteOffset,a.count*3)};
   const models=g.nodes.map(node=>g.meshes[node.mesh].primitives.map(prim=>{
     const m=g.materials[prim.material],color=m.pbrMetallicRoughness.baseColorFactor;
     const pos=vec(prim.attributes.POSITION),normal=vec(prim.attributes.NORMAL);
     return {pos,normal,color,em:m.emissiveFactor||[0,0,0],metal:m.pbrMetallicRoughness.metallicFactor};
   }));
   function pose(index,time){
     const parts=g.nodes.map(q=>({t:q.translation,r:rot([0,0,0,1])}));
     for(const channel of clips[index].tracks){
       const val=analyzer.sample(channel,time);
       if(channel.path==='rotation')parts[channel.node].r=rot(val);
       else parts[channel.node].t=val;
     }
     for(const i of g.nodes[0].children){
       const p=parts[i],base=parts[0];
       p.t=add(base.t,apply(base.r,p.t));p.r=matMul(base.r,p.r);
     }
     return parts;
   }
   function measure(index,time) {
     const p=clips[index].tracks.find(t=>index!==0||t.node===1);
     const v=analyzer.sample(p,time);
     if(p.path==='translation')return {value:v[0]*1000,unit:'mm'};
     const angle=2*Math.atan2(v[index===2||index===5?2:1],v[3])*180/Math.PI;
     return {value:angle,unit:'°'};
   }
   function setup(canvas){
     const W=canvas.width,H=canvas.height,ctx=canvas.getContext('2d',{alpha:false});
     const im=ctx.createImageData(W,H),dst=im.data,depth=new Float32Array(W*H);
     const background=new Uint8ClampedArray(dst.length);
     for(let y=0;y<H;y++)for(let x=0;x<W;x++){
       const id=(y*W+x)*4;
       const u=(x/W-.5)*1.45,v=y/H-.40;
       const glow=1-Math.min(1,Math.hypot(u,v)),grid=((x%Math.round(W/12)===0)||(y%Math.round(W/12)===0))?3:0;
       const ripple=Math.sqrt(u*u+Math.pow((v-.454)*3.7,2));
       const edge=(Math.abs(ripple-.604)<1.2/W||Math.abs(ripple-.505)<1.2/W)?25:0;
       const d=Math.exp(-u*u*13-(v-.435)**2*520);
       background[id]=10+glow*19+edge+grid;
       background[id+1]=48+glow*42+edge+grid-d*22;
       background[id+2]=58+glow*33+edge+grid-d*23;
       background[id+3]=255;
     }
     function fill(ax,ay,az,bx,by,bz,cx,cy,cz,r,g,b){
       const loX=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),hiX=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)));
       const loY=Math.max(0,Math.ceil(Math.min(ay,by,cy))),hiY=Math.min(H-1,Math.floor(Math.max(ay,by,cy)));
       if(loX>hiX||loY>hiY)return;
       const ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,det=ux*vy-uy*vx;
       if(Math.abs(det)<1e-7)return;
       const dx=vy/det,dy=-vx/det,ex=-uy/det,ey=ux/det;
       for(let y=loY;y<=hiY;y++){
         let f=(loX-ax)*dx+(y-ay)*dy,h=(loX-ax)*ex+(y-ay)*ey;
         for(let x=loX;x<=hiX;x++,f+=dx,h+=ex){
           if(f< -1e-6||h< -1e-6||f+h>1.000001)continue;
           const i=y*W+x,z=az+(bz-az)*f+(cz-az)*h;
           if(depth[i]>=z)continue;
           depth[i]=z;
           const k=i*4;dst[k]=r;dst[k+1]=g;dst[k+2]=b;
         }
       }
     }
     return function paint(index,time,wide=false){
       const parent=index>3?index-3:index;
       const camera=views[wide?0:parent],scale=Math.min(H/camera.span,W/(camera.span*.86));
       const front=unit(camera.eye),right=unit(cross([0,1,0],front)),up=cross(front,right);
       const basis=[right.map(v=>v*scale),up.map(v=>-v*scale),front];
       const at=camera.at,half=unit(add(front,light)),parts=pose(index,time);
       depth.fill(-Infinity);dst.set(background);
       for(let node=0;node<models.length;node++){
         const p=parts[node],m=matMul(basis,p.r),mv=m.flat(),offset=apply(basis,p.t.map((x,i)=>x-at[i]));
         const a=W*.5+offset[0],b=H*.50+offset[1],c=offset[2];
         for(const {pos,normal,color,em,metal} of models[node]){
           for(let i=0;i<pos.length;i+=9){
             const norm=apply(p.r,[normal[i],normal[i+1],normal[i+2]]);
             const facing=dot(norm,front);if(facing<=1e-7)continue;
             const diffuse=.22+.13*norm[1]+.71*Math.max(0,dot(norm,light))+.29*Math.max(0,dot(norm,side));
             const spec=.18*Math.pow(Math.max(0,dot(half,norm)),18)+(.045+metal*.27)*Math.pow(1-facing,3);
             const lum=k=>encode(color[k]*diffuse+em[k]*.74+grey[k]*spec+(k===0?0:.009));
             const x=pos[i],y=pos[i+1],z=pos[i+2],u=pos[i+3],v=pos[i+4],w=pos[i+5],l=pos[i+6],j=pos[i+7],k=pos[i+8];
             fill(a+mv[0]*x+mv[1]*y+mv[2]*z,b+mv[3]*x+mv[4]*y+mv[5]*z,c+mv[6]*x+mv[7]*y+mv[8]*z,
               a+mv[0]*u+mv[1]*v+mv[2]*w,b+mv[3]*u+mv[4]*v+mv[5]*w,c+mv[6]*u+mv[7]*v+mv[8]*w,
               a+mv[0]*l+mv[1]*j+mv[2]*k,b+mv[3]*l+mv[4]*j+mv[5]*k,c+mv[6]*l+mv[7]*j+mv[8]*k,
               lum(0),lum(1),lum(2));
           }
         }
       }
       ctx.putImageData(im,0,0);
     };
   }
   return {pose,measure,setup};
 }
 return {read};
});
