/* Build the free static example with no network request or third-party runtime. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'..'),read=(p,enc='utf8')=>fs.readFileSync(path.join(dir,p),enc);
const out=(name,d)=>fs.writeFileSync(path.join(dir,'docs',name),d);
const base='https://kanokeine.github.io/glb-loop-check/';
const check=read('GLB-Loop-Check.html');
function safe(html){
  assert(!/__([A-Z]+)__|\/Users\/|@[a-z0-9._-]*[.]com|<iframe|fetch\(|XMLHttpRequest|<form|document\.cookie|innerHTML|localStorage|eval\(|<script [^<>]*src=/i.test(html));
  assert(html.includes("connect-src 'none'")&&html.includes("form-action 'none'"));
  assert(!/[\r]/.test(html));
  return html;
}
const script=name=>{
 const s=read(name);assert(!s.toLowerCase().includes('</script'));return s;
};
const scripts={READER:script('src/glb.js'),ANALYZE:script('src/analyze.js'),STAGE:script('lab/stage.js'),VIEW:script('lab/view.js')};
const hash=s=>"'sha256-"+crypto.createHash('sha256').update(s).digest('base64')+"'";
const CSP=Object.values(scripts).map(hash).join(' ');
const meta=[
 '<link rel="canonical" href="'+base+'">',
 '<meta property="og:type" content="website">',
 '<meta property="og:url" content="'+base+'">',
 '<meta property="og:title" content="GLB loop workshop · Bell 07">',
 '<meta property="og:description" content="Scrub through three animation glitches. Learn how to check a GLB in your browser.">',
 '<meta property="og:image" content="'+base+'bell-07.jpg">',
 '<meta property="og:image:width" content="1280"><meta property="og:image:height" content="720">',
 '<meta name="twitter:card" content="summary_large_image">'
].join('\n');
function build(online){
 const map={...scripts,CSP,MODEL:read('examples/Bell-07-Workshop.glb','base64'),
  STYLE:read('lab/page.css'),META:online?meta:'',LICENSE:read('LICENSE').replaceAll('&','&amp;').replaceAll('<','&lt;'),
  CHECK:online?'check.html':'GLB-Loop-Check-1.0.html'};
 return safe(read('lab/template.html').replace(/__([A-Z]+)__/g,(_,k)=>{assert(Object.hasOwn(map,k));return map[k]}));
}
out('index.html',build(true));
out('check.html',safe(check));
out('.nojekyll','');
if(process.argv.includes('--offline')){
 fs.writeFileSync(path.join(dir,'Bell-07-Workshop.html'),build(false));
}
console.log('Built the public lesson and the standalone checker.');
