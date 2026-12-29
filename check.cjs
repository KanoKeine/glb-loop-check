#!/usr/bin/env node
/* MIT. Read one GLB file. stdout is safe to pipe into a report. */
const fs=require('node:fs'), path=require('node:path');
const Loop=require('./src/analyze.js');
function main(args){
  const usage='node check.cjs [--fps 1..240] [--json] [--fail-on-review] file.glb';
  if(args.includes('--help')) {console.log(usage);return}
  let fps=30,json=false,strict=false,file;
  for(let n=0;n<args.length;n++){
    const v=args[n];
    if(v==='--fps')fps=Number(args[++n]);
    else if(v==='--json')json=true;
    else if(v==='--fail-on-review')strict=true;
    else if(!file && !v.startsWith('-')) file=v;
    else throw new Error(usage);
  }
  if(!file)throw new Error(usage);
  const meta=fs.statSync(file);
  if(!meta.isFile()||meta.size>Loop.maxBytes)throw new Error('Expected a regular file of at most 128 MiB');
  const report=Loop.scan(fs.readFileSync(file),{fps});
  if(json)console.log(JSON.stringify(report,null,2));
  else{
    console.log('GLB Loop Check 1.0   ·  '+fps+' fps   ·   '+report.trackCount+' tracks');
    for(const c of report.clips){
      console.log('\n'+c.state.toUpperCase().padEnd(8)+'  '+c.name+'  '+c.duration.toFixed(4)+'s  × '+c.trackCount);
      for(const r of c.entries)if(r.flags.length){
        const metric=r.flags.includes('step')?r.stepWrap:r.flags.includes('turn')?r.bend:r.gap;
        console.log('    #'+r.node+' '+r.name+'  '+r.path+'  '+r.flags.join(', ')+'  '+metric.toFixed(5)+Loop.units[r.path]);
      }
    }
    console.log('\nLocal transforms only. Inspect root motion, steps and speed changes in context.');
  }
  if(strict && report.clips.some(x=>x.state!=='matched'))process.exitCode=1;
}
try{main(process.argv.slice(2))}
catch(e){console.error('GLB Loop Check · '+(e.code||e.message));process.exitCode=2}
