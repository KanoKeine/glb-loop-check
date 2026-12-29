/* MIT. Read only the core GLB data necessary to inspect animation tracks. */
(function(root, create) {
  if (typeof module === 'object' && module.exports) module.exports = create();
  else root.GlbTracks = create();
})(typeof globalThis === 'object' ? globalThis : this, function() {
  'use strict';
  const MAX_BYTES = 128 * 1024 * 1024;
  const MAX_VALUES = 12_000_000;
  const MAX_CHANNELS = 20_000;
  const widths = new Map([['SCALAR',1],['VEC2',2],['VEC3',3],['VEC4',4]]);
  const sizes = new Map([[5120,1],[5121,1],[5122,2],[5123,2],[5125,4],[5126,4]]);
  const uint = n => Number.isSafeInteger(n) && n >= 0;
  const present = n => n !== undefined;
  function expect(ok, text) {
    if (!ok) throw new Error(text);
  }
  function arr(a, key, name) {
    expect(Array.isArray(a) && uint(key) && key < a.length &&
           a[key] && typeof a[key] === 'object', 'Invalid ' + name + ' reference');
    return a[key];
  }
  function label(s, fallback) {
    return (typeof s === 'string' && s.trim()) ?
      s.trim().replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,140) : fallback;
  }
  function read(view, n, kind, normalized) {
    switch (kind) {
      case 5126: return view.getFloat32(n,true);
      case 5125: return view.getUint32(n,true);
      case 5123: return view.getUint16(n,true)/(normalized ? 65535 : 1);
      case 5122: return Math.max(normalized ? -1 : -32768,view.getInt16(n,true)/(normalized ? 32767 : 1));
      case 5121: return view.getUint8(n)/(normalized ? 255 : 1);
      case 5120: return Math.max(normalized ? -1 : -128,view.getInt8(n)/(normalized ? 127 : 1));
    }
    throw new Error('Unknown component encoding');
  }

  function open(source) {
    const raw = source instanceof ArrayBuffer ? new Uint8Array(source) : source;
    expect(raw instanceof Uint8Array, 'Expected GLB bytes');
    expect(raw.byteLength >= 20 && raw.byteLength <= MAX_BYTES, 'File size outside 20 B to 128 MiB');
    const v = new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
    const u32 = n => v.getUint32(n,true);
    expect(u32(0)===0x46546c67 && u32(4)===2, 'Choose a GLB 2.0 file');
    expect(u32(8)===raw.length, 'GLB length does not match the file');
    let p = 12, doc, bin;
    let chunkCount = 0;
    while (p < raw.length) {
      expect(p+8 <= raw.length, 'Missing chunk header');
      const len = u32(p), type = u32(p+4);
      p += 8;
      expect(len%4===0 && len <= raw.length-p && ++chunkCount <= 128, 'Invalid chunk length or count');
      if (chunkCount===1) {
        expect(type===0x4e4f534a && len>0 && len<=12*1024*1024, 'Expected a JSON chunk under 12 MiB');
        try {
          doc = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw.subarray(p,p+len)));
        } catch (_) { throw new Error('Could not parse GLB metadata'); }
      } else if (type===0x004e4942) {
        expect(chunkCount===2 && !bin, 'The BIN chunk must be second');
        bin = new DataView(raw.buffer,raw.byteOffset+p,len);
      } else expect(type!==0x4e4f534a, 'Repeated JSON chunk');
      p += len;
    }
    expect(doc?.asset?.version==='2.0' && (!doc.asset.minVersion || doc.asset.minVersion==='2.0'),
           'Only glTF 2.0 is supported');
    expect(Array.isArray(doc.animations) && doc.animations.length>0 && doc.animations.length<=2048,
           'Expected 1 to 2048 animation clips');
    expect(Array.isArray(doc.nodes) && doc.nodes.length<=100_000, 'Missing or excessive nodes');
    const req = doc.extensionsRequired ?? [];
    expect(Array.isArray(req) && req.every(s=>typeof s==='string'), 'Bad extension declaration');
    expect(req.every(s=>['KHR_mesh_quantization','KHR_materials_unlit','KHR_draco_mesh_compression',
      'KHR_texture_transform','KHR_texture_basisu','EXT_texture_webp'].includes(s)),
      'Unsupported required extension. Export an uncompressed core GLB.');
    expect(bin && doc.buffers?.length === 1 && !present(doc.buffers[0]?.uri),
           'Expected a single embedded BIN buffer. No external files are loaded.');
    const size = doc.buffers[0].byteLength;
    expect(uint(size) && size>0 && bin.byteLength>=size && bin.byteLength<=size+3, 'Invalid BIN range');
    let budget = MAX_VALUES, evaluated = MAX_VALUES*2;
    const cache = new Map();

    function span(info, elem, count, bytes) {
      const b = arr(doc.bufferViews, info.bufferView, 'bufferView');
      const start = b.byteOffset ?? 0, extra = info.byteOffset ?? 0;
      expect(b.buffer===0 && uint(start) && uint(b.byteLength) && b.byteLength<=size-start &&
             uint(extra) && extra%bytes===0 && (start+extra)%bytes===0,
             'Invalid animation buffer offset');
      expect(!present(b.byteStride), 'Interleaved animation data is not supported');
      expect(!b.extensions?.EXT_meshopt_compression && !b.extensions?.KHR_meshopt_compression,
             'Export animation data without meshopt compression');
      expect(elem*count <= b.byteLength-extra, 'Animation data overflows a buffer view');
      return start+extra;
    }
    function accessor(key, kind, permitted) {
      const a = arr(doc.accessors,key,'accessor');
      const width = widths.get(a.type), bytes = sizes.get(a.componentType);
      expect(a.type===kind && width && bytes, 'Unexpected accessor shape for ' + kind);
      expect(uint(a.count) && a.count>=1 && a.count<=MAX_VALUES, 'Invalid animation key count');
      const fp = a.componentType===5126;
      expect(fp ? !a.normalized : permitted && a.normalized===true &&
             [5120,5121,5122,5123].includes(a.componentType),'Unsupported component encoding');
      if (cache.has(key)) return cache.get(key);
      budget -= a.count*width;
      expect(budget>=0,'The animation data exceeds the decoded value budget');
      const data = new Float64Array(a.count*width);
      function readElement(at,k) {
        for(let i=0;i<width;++i) {
          const value = read(bin,at+i*bytes,a.componentType,a.normalized);
          expect(Number.isFinite(value),'Animation contains nonfinite data');
          data[k*width+i]=value;
        }
      }
      if (present(a.bufferView)) {
        const begin = span(a,width*bytes,a.count,bytes);
        for(let k=0;k<a.count;k++) readElement(begin+k*bytes*width,k);
      } else expect(!a.byteOffset, 'Offset on an accessor without a buffer');
      if (present(a.sparse)) {
        const s = a.sparse;
        expect(s && uint(s.count) && s.count>=1 && s.count<=a.count && s.indices && s.values,
               'Bad sparse accessor');
        const id = s.indices.componentType, b = sizes.get(id);
        expect([5121,5123,5125].includes(id), 'Invalid sparse index type');
        const ii = span(s.indices,b,s.count,b);
        const vv = span(s.values,width*bytes,s.count,bytes);
        let prev = -1;
        for(let k=0;k<s.count;k++) {
          const j = read(bin,ii+k*b,id,false);
          expect(j>prev && j<a.count,'Invalid sparse key order or index');
          readElement(vv+k*width*bytes,j);
          prev=j;
        }
      }
      cache.set(key,data);
      return data;
    }
    let count=0;
    const clips=doc.animations.map((anim,ci)=>{
      expect(anim && Array.isArray(anim.channels) && anim.channels.length>0 &&
        (count+=anim.channels.length)<=MAX_CHANNELS,'Missing or excessive animation channels');
      const seen = new Set();
      const tracks = anim.channels.map(ch=>{
        const target = ch?.target;
        const node = arr(doc.nodes,target?.node,'node');
        const key = target.node+'/'+target.path;
        expect(!seen.has(key),'Duplicate node and path in one clip');
        seen.add(key);
        const path = target.path;
        expect(['translation','scale','rotation','weights'].includes(path) &&
               !target.extensions?.KHR_animation_pointer, 'Unknown target path');
        expect(!present(node.matrix),'Animated nodes cannot specify matrix');
        const s = arr(anim.samplers,ch.sampler,'sampler');
        const mode = s.interpolation ?? 'LINEAR';
        expect(['LINEAR','STEP','CUBICSPLINE'].includes(mode),'Unknown interpolation mode');
        const time = accessor(s.input,'SCALAR',false);
        const values = accessor(s.output,path==='weights'?'SCALAR':path==='rotation'?'VEC4':'VEC3',
                                path==='rotation'||path==='weights');
        evaluated -= time.length+values.length;
        expect(evaluated>=0,'Too many animation samples to analyze');
        const cubic = mode==='CUBICSPLINE';
        expect(!cubic || time.length>=2,'Cubic splines need two or more keys');
        let width = path==='rotation'?4:3;
        if(path==='weights') {
          const mesh = arr(doc.meshes,node.mesh,'mesh');
          const ps = mesh.primitives;
          width = ps?.[0]?.targets?.length;
          expect(uint(width) && width>0 && width<=1024 && Array.isArray(ps)
                && ps.every(p=>Array.isArray(p.targets) && p.targets.length===width),
                'The morph weights require a consistent target count');
        }
        expect(values.length===time.length*width*(cubic?3:1),'Key and output counts do not match');
        for(let i=0;i<time.length;i++) {
          expect(time[i]>=0 && time[i]<=1e8 && (!i || time[i]>time[i-1]),
                 'Times must be finite, nonnegative, increasing and at most 1e8 s');
        }
        return {node:target.node,name:label(node.name,'Node '+target.node),path,mode,width,time,values};
      });
      return {name:label(anim.name,'Clip '+(ci+1)),tracks};
    });
    return {clips, nodes:doc.nodes.length, bytes:raw.byteLength, trackCount:count};
  }
  return Object.freeze({open,MAX_BYTES});
});
