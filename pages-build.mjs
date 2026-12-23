// Static GitHub Pages edition. All paths are relative to the project root.
import {readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync} from "node:fs";
import assert from "node:assert/strict";
const read=p=>readFileSync(p,"utf8");
const out='dist/pages';
for(const path of ['study',out+'/study',out+'/assets'])mkdirSync(path,{recursive:true});
const pages=Object.fromEntries(readdirSync('pages').filter(x=>x.endsWith('.html')).map(x=>[x.slice(0,-5),read('pages/'+x)]));
const layout=read('layout.html');
const norm=s=>s.normalize("NFKC").toLowerCase().replaceAll("ё","е").replace(/\s+/g," ").trim();
const text=s=>s.replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
const head=html=>text(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]||"").replace(/ *✳/g,"");
const index=[];
function add(id,category,name,body,href="study/"+id+'.html'){
 const words=[...new Set(norm(text(body)).split(/\s+/))].sort().join(' ');
 index.push({id,category,name,href,key:norm(name),body:words});
}
for(const [id,p] of Object.entries(pages)){
 const prefix=id==='home'?'./':'../';
 const title=head(p).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const file=id==='home'?'index.html':'study/'+id+'.html';
 const html=layout.replace('__TITLE__',()=>title+" · Александр Бортулев").replace('__BODY__',()=>p)
 .replaceAll('href="/"','href="'+prefix+'index.html"')
 .replaceAll('/assets/main.js','/assets/pages.js')
 .replaceAll('"/assets/','"'+prefix+'assets/')
 .replace(/href="\/study\/(\w+)/g,(_,k)=>'href="'+prefix+'study/'+k+'.html')
 .replace('noindex,nofollow','noindex,nofollow,noarchive,nosnippet,noimageindex')
 .replace('<title>','<meta name="referrer" content="no-referrer"><title>');
 assert(!/(?:href|src)="\/|google\.com|__TITLE__|__BODY__/.test(html),file);
 writeFileSync(file,html);
 copyFileSync(file,out+'/'+file);
 if(id==='home')continue;
 const category={tickets:"Билеты",book:"Теория",practice:"Задачи",picrete:"Picrete",map:"Сириус",reg:"ВсОШ"}[p.match(/data-group="(\w+)"/)[1]];
 const ticket=/^b\d+$/.test(id);
 const name=head(p)+(ticket?" · "+(text(p.match(/<p>(.*?)<\/p>/)?.[1]||"Устный рассказ")):"");
 add(id,category,name,ticket?p:p.match(/<article[^>]*>([\s\S]*?)<\/article>/)?.[1]||name);
}
for(const section of pages.map.split('<div class="topic"').slice(1)){
 const id=section.match(/id="(t\d+)"/)[1];
 add(id,"Сириус",text(section.match(/<summary>[\s\S]*?<b>(.*?)<\/b>/)[1]),section,"study/map.html#"+id);
}
for(const m of pages.reg.matchAll(/<h3 id="(class\d+)">(.*?)<\/h3>([\s\S]*?)<\/table>/g))
 add(m[1],"ВсОШ",text(m[2]),m[3],"study/reg.html#"+m[1]);
assert.equal(index.length,205);
const src=read('assets/main.js');
const client='const base=new URL("../",document.currentScript.src);\n'+src
 .replace('(?:№|билет\\s*№?)','(?:№|no|билет\\s*(?:№|no)?)')
 .replace("a.pathname===(group==='home'?'/':'/study/'+group)","a.pathname===new URL(group==='home'?'index.html':'study/'+group+'.html',base).pathname")
 .replace("location.assign('/study/b'+options[Math.floor(Math.random()*options.length)])","location.assign(new URL('study/b'+options[Math.floor(Math.random()*options.length)]+'.html',base))")
 .replace(/let request, timer;[\s\S]*?if\(!choices.length\)/,()=>[
  "let timer;const searchIndex="+JSON.stringify(index)+";",
  "async function results(){",
  "const q=norm(input.value.slice(0,110)), n=number(q),words=q.split(' '),hit=by('hits');",
  "const choices=searchIndex.filter(x=>q?words.every(w=>x.body.includes(w)||x.key.includes(w))||x.id==='b'+n:['tickets','book','practice','picrete','map','reg','catalog'].includes(x.id));",
  "const weight=x=>x.id==='b'+n?4:x.key.startsWith(q)?3:x.key.includes(q)?2:1;",
  "choices.sort((a,b)=>weight(b)-weight(a));hit.replaceChildren();if(!choices.length)"
 ].join('\n'))
 .replace("a.href=x.href;","a.href=new URL(x.href,base);")
 .replace(/ \}catch\(e\)\{if\(e.name[^\n]+/,'');
assert(!client.includes("fetch("));
writeFileSync('assets/pages.js',client);
for(const f of readdirSync('assets')){
 if(/^(?:picrete-\d{2}\.jpg|manrope-[4-8]00\.ttf|Manrope-OFL\.txt|pages\.js|portrait\.png|theme\.css)$/.test(f))copyFileSync('assets/'+f,out+'/assets/'+f);
}
writeFileSync('.nojekyll','');
copyFileSync('.nojekyll',out+'/.nojekyll');
console.log(Object.keys(pages).length+" pages · "+index.length+" search entries");
