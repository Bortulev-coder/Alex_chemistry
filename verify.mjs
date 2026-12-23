import assert from 'node:assert/strict';
import site from './dist/server/index.js';
import fs from 'node:fs';
const get=route=>site.fetch(new Request('https://example.test'+route));
const videos=new Set(),tasks=new Set();
for(const f of fs.readdirSync('pages').filter(x=>x.endsWith('.html'))){
 const id=f.slice(0,-5);
 const res=await get(id==='home'?'/':'/study/'+id);
 assert.equal(res.status,200);assert.match(res.headers.get('X-Robots-Tag'),/noindex/);
 const html=await res.text();
 assert.equal(html.match(/<section class="page/g).length,1);
 assert(!/drive\.google\.com|docs\.google\.com|__TITLE__|__BODY__|data:image\/png|file:\/\/\//.test(html));
 for(const m of html.matchAll(/href="\/study\/(\w+)(?:#(\w+))?"/g)){
  const file='pages/'+m[1]+'.html';
  assert(fs.existsSync(file));
  if(m[2])assert(fs.readFileSync(file,'utf8').includes('id="'+m[2]+'"'));
 }
 for(const m of html.matchAll(/href="(https:\/\/edu.sirius.online\/[^"]+)"/g)){
  if(m[1].includes('video_'))videos.add(m[1]);
  if(m[1].includes('task_'))tasks.add(m[1]);
 }
}
assert.equal(videos.size,107);assert.equal(tasks.size,66);
for(const p of ['/dist/server/index.js','/pages/s1.html','/.git/config','/index.zip','/server.mjs','/layout.html','/assets','/study/constructor'])assert.equal((await get(p)).status,404);
for(const q of ['HF','Нернст','№ 20','буфер','термохимия','8.238','Пирсона','9.53']){
 const results=await (await get('/find?q='+encodeURIComponent(q))).json();
 assert(results.length>0&&results.every(r=>Object.keys(r).length===3));
 console.log(q,results[0].href);
 if(q==='№ 20')assert.equal(results[0].href,'/study/b20');
}
for (const n of [2,5,9,10,13,16,17,21,22,25,26,32,33,36,37,41,42,45,49,50]) {
 const hits=await (await get('/find?q='+n)).json();
 assert.equal(hits[0].href,'/study/b'+n);
}
console.log('Verified all routes, 107 lectures and 66 exercises.');
