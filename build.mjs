import fs from 'node:fs';
import path from 'node:path';
const read=file=>fs.readFileSync(file,'utf8');
const pages={},assets={},layout=read('layout.html');
for(const f of fs.readdirSync('pages').filter(f=>f.endsWith('.html'))){
 pages[f.slice(0,-5)]=read('pages/'+f);
}
const types={'.jpg':'image/jpeg','.ttf':'font/ttf','.png':'image/png','.txt':'text/plain; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};
for(const f of fs.readdirSync('assets')){
 if(f==='pages.js')continue;
 const mime=types[path.extname(f)];
 if(mime)assets['/assets/'+f]={mime,bytes:fs.readFileSync('assets/'+f).toString('base64')};
}
fs.mkdirSync('dist/server',{recursive:true});
if(fs.existsSync('.openai/hosting.json')){
 fs.mkdirSync('dist/.openai',{recursive:true});
 fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
}
const worker=read('server.mjs').replace('SITE_DATA',()=>JSON.stringify({layout,pages,assets}));
fs.writeFileSync('dist/server/index.js',worker);
console.log(Object.keys(pages).length+' pages built');
