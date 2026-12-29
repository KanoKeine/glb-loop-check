'use strict';
const fs=require('node:fs'),p=require('node:path');
const read=(name,encoding='utf8')=>fs.readFileSync(p.join(__dirname,name),encoding);
let html=read('src/shell.html');
for(const [key,value]of Object.entries({
  NOTICE:read('LICENSE'),CSS:read('src/view.css'),READ:read('src/glb.js'),CHECK:read('src/analyze.js'),VIEW:read('src/view.js'),
  EXAMPLE:read('examples/Bell-07.glb','base64'),
  STILL:'data:image/png;base64,'+read('examples/Bell-07.png','base64'),
  ANIM:'data:image/webp;base64,'+read('examples/Bell-07.webp','base64')
})){
  if(value.toLowerCase().includes('</script')||!html.includes('__'+key+'__'))throw new Error(key);
  html=html.replace('__'+key+'__',()=>value);
}
if(/__[A-Z]+__|\/Users\/|<iframe|fetch\(|new XMLHttpRequest|<form|document\.cookie|innerHTML|localStorage|eval\(/.test(html))throw new Error('Review build');
fs.writeFileSync(p.join(__dirname,'GLB-Loop-Check.html'),html);
console.log('Built GLB-Loop-Check.html',Buffer.byteLength(html),'bytes')
