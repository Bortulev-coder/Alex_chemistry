// Build replaces this line with the bundled data.
const {pages,assets,layout}=SITE_DATA;
const norm=s=>s.normalize("NFKC").toLowerCase().replaceAll("ё","е").replace(/\s+/g," ").trim();
const text=s=>s.replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
const head=html=>text(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]||"").replace(/ *✳/g,"");
const index=[];
function add(id,category,name,body,href="/study/"+id){
 index.push({id,category,name,href,key:norm(name),body:norm(text(body))});
}
for(const [id,p] of Object.entries(pages)){
 if(id==='home')continue;
 const category={tickets:"Билеты",book:"Теория",practice:"Задачи",picrete:"Picrete",map:"Сириус",reg:"ВсОШ"}[p.match(/data-group="(\w+)"/)[1]];
 const ticket=/^b\d+$/.test(id);
 const name=head(p)+(ticket?" · "+(text(p.match(/<p>(.*?)<\/p>/)?.[1]||"Устный рассказ")):"");
 add(id,category,name,ticket?p:p.match(/<article[^>]*>([\s\S]*?)<\/article>/)?.[1]||name);
}
for(const section of pages.map.split('<div class="topic"').slice(1)){
 const id=section.match(/id="(t\d+)"/)[1];
 add(id,"Сириус",text(section.match(/<summary>[\s\S]*?<b>(.*?)<\/b>/)[1]),section,"/study/map#"+id);
}
for(const m of pages.reg.matchAll(/<h3 id="(class\d+)">(.*?)<\/h3>([\s\S]*?)<\/table>/g))
 add(m[1],"ВсОШ",text(m[2]),m[3],"/study/reg#"+m[1]);
function search(raw){
 const q=norm(raw.slice(0,110)),words=q.split(' ');
 const n=q.match(/^(?:№|no|билет\s*(?:№|no)?)?\s*(\d+)$/)?.[1];
 const choices=index.filter(x=>q?words.every(w=>x.body.includes(w)||x.key.includes(w))||x.id==='b'+n:['tickets','book','practice','picrete','map','reg','catalog'].includes(x.id));
 const weight=x=>x.id==='b'+n?4:x.key.startsWith(q)?3:x.key.includes(q)?2:1;
 return choices.sort((a,b)=>weight(b)-weight(a)).slice(0,35).map(({category,name,href})=>({category,name,href}));
}
const headers={"Cache-Control":"private, no-store","X-Robots-Tag":"noindex, nofollow, noarchive, nosnippet, noimageindex","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY"};
export default {
 async fetch(request){
  const u=new URL(request.url),path=u.pathname;
  const send=(content,type,status=200,extra={})=>new Response(request.method==='HEAD'?null:content,{status,headers:{...headers,"Content-Type":type,...extra}});
  if(!['GET','HEAD'].includes(request.method))return send('Method not allowed','text/plain',405);
  if(path==='/robots.txt')return send("User-agent: *\nDisallow: /\n","text/plain");
  if(path==='/find')return send(JSON.stringify(search(u.searchParams.get('q')||'')),"application/json; charset=utf-8");
  if(Object.hasOwn(assets,path)){
   const {mime,bytes}=assets[path];
   return send(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),mime,200,{"Cache-Control":"private, max-age=3600"});
  }
  const id=path==='/'?'home':path.match(/^\/study\/([a-z0-9]+)\/?$/)?.[1];
  if(!id||!Object.hasOwn(pages,id))return send('<meta charset="utf-8"><h1>Страница не найдена</h1><a href="/">К билетам и конспекту</a>',"text/html; charset=utf-8",404);
  const title=head(pages[id]).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  return send(layout.replace('__TITLE__',()=>title+" · Александр Бортулев").replace('__BODY__',()=>pages[id]),"text/html; charset=utf-8")
 }
};
