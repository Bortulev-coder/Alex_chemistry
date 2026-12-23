const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)), by=id=>document.getElementById(id);
const norm=s=>s.normalize("NFKC").toLowerCase().replaceAll("ё","е").replace(/\s+/g," ").trim();
const topics=$$('.topic'),tickets=$$('a.ticketrow'),box=by('searchBox'),input=by('query');
const mobile=matchMedia('(max-width: 860px)');
function menu(open){
 by('toggle').setAttribute('aria-expanded',String(open));by('nav').classList.toggle('open',open)
}
by('toggle').onclick=()=>menu(!by('nav').classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false);if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}});
function filters(id,rows,fn){
 const bar=by(id);if(!bar)return null;
 function update(){
 let n=0;rows.forEach(x=>{x.hidden=!fn(x);if(!x.hidden)n++});
 bar.querySelector('span').textContent=n+' из '+rows.length;
 bar.parentElement.querySelector('.zero').hidden=n!==0
 }
 const reset=()=>{bar.querySelectorAll('input,select').forEach(e=>e.value='');update()};
 bar.oninput=bar.onchange=update;bar.querySelector('button').onclick=reset;update();return {reset,update}
}
function number(s){return s.match(/^(?:№|билет\s*№?)?\s*(\d+)$/)?.[1]}
const picRows=$$('.picrow');
if(picRows.length){
 const bar=by('picfilter'), search=by('picq'), group=by('picgroup');
 const clean=s=>norm(s).replace(/№|\bno\b|\s+/g,'').replace(/,/g,'.');
 const updatePic=()=>{
  const q=clean(search.value);
  let count=0;
  for(const row of picRows){
   const text=clean(row.textContent+' '+row.dataset.term);
   row.hidden=!!((group.value && row.dataset.group!==group.value)||!text.includes(q));
   if(!row.hidden)count++;
  }
  for(const g of $$('.picgroup'))g.hidden=!g.querySelector('.picrow:not([hidden])');
  bar.querySelector('span').textContent=count+' из '+picRows.length;
  $('.zero').hidden=count!==0;
 };
 bar.oninput=bar.onchange=updatePic;
 bar.querySelector('button').onclick=()=>{search.value=group.value='';updatePic();search.focus()};
 updatePic();
}
const bf=filters('bf',tickets,x=>{
 const q=norm(by('bq').value),n=number(q);
 return (!by('type').value||by('type').value===x.dataset.kind)&&(n?x.dataset.num===n:norm(x.textContent).includes(q))
});
const mf=filters('mf',topics,x=>{
 const v=k=>by(k).value;
 return (!v('ch')||x.dataset.ch===v('ch'))&&(!v('ticket')||x.dataset.n.split(' ').includes(v('ticket')))&&(!v('kind')||(v('kind')==='gap'?x.dataset.gap==='1':!x.querySelector('input').checked))&&norm(x.textContent).includes(norm(v('q')))
});
function score(){
 const count=topics.filter(t=>t.querySelector('input').checked).length;
 by('done').value=count;by('score').textContent='Повторено '+count+' из '+topics.length+' тем';mf.update()
}
for(let t of topics){
 const x=t.querySelector('input'),key='ic-20261216-'+x.id;
 try{x.checked=localStorage.getItem(key)==='1'}catch{}
 x.onchange=()=>{try{localStorage.setItem(key,x.checked?'1':'0')}catch{} score()}
}
if(topics.length)score();
const shown=$('.page');
function reading(){
 const h=document.documentElement.scrollHeight-innerHeight;
 by('reading').style.transform='scaleX('+(h>0?Math.min(1,scrollY/h):0)+')'
}
window.addEventListener('scroll',reading,{passive:true});
function anchor(){
 const el=by(location.hash.slice(1));
 if(!el)return;
 if(el.matches('details.info'))el.open=true;
 if(el.classList.contains('topic')){
   if(el.hidden)mf.reset();
   el.querySelector('details').open=true
 }
 el.scrollIntoView({block:'start'})
}
for(const a of $$('#nav a, .side a')){
 const group=a.closest('nav')?shown.dataset.group:shown.id;
 if(a.pathname===(group==='home'?'/':'/study/'+group))a.setAttribute('aria-current','page')
}
const side=$('.side');
if(side){
 side.querySelector('details').open=!mobile.matches;
 const curr=side.querySelector('[aria-current]');
 if(curr)side.scrollTop=Math.max(0,curr.offsetTop-130)
}
const allTickets=[1,2,4,5,7,8,9,10,11,12,13,14,15,16,17,18,20,21,22,24,25,26,27,28,29,30,31,32,33,34,36,37,38,40,41,42,44,45,46,47,48,49,50];
document.addEventListener('click',e=>{
 const a=e.target.closest('a');
 if(!e.target.closest('#toggle'))menu(false);
 if(a){
   if(box.open)box.close();
   if(a.hash&&a.href===location.href){e.preventDefault();anchor()}
 }
 if(e.target.closest('[data-draw]')){
   const options=allTickets.filter(n=>'b'+n!==shown.id);
   location.assign('/study/b'+options[Math.floor(Math.random()*options.length)])
 }
 if(e.target.closest('[data-top]'))scrollTo(0,0)
});
mobile.addEventListener('change',()=>{if(side)side.querySelector('details').open=!mobile.matches;menu(false)});
let before=[];window.onbeforeprint=()=>{before=[...shown.querySelectorAll('details:not([open])')];before.forEach(d=>d.open=true)};
window.onafterprint=()=>before.forEach(d=>d.open=false);
let request, timer;
async function results(){
 const q=input.value.trim().slice(0,110);
 const hit=by('hits');hit.textContent='Поиск…';
 request?.abort();request=new AbortController();
 try{
 const res=await fetch('/find?q='+encodeURIComponent(q),{signal:request.signal});
 if(!res.ok)throw new Error();
 const choices=await res.json();
 if(input.value.trim().slice(0,110)!==q)return;
 hit.replaceChildren();
 if(!choices.length)hit.textContent='Ничего не найдено. Попробуй другое слово или номер билета.';
 for(const x of choices){
 const a=document.createElement('a'),small=document.createElement('small');a.href=x.href;small.textContent=x.category;a.append(small,x.name);
 if(x.category==='Сириус')a.classList.add('sir');
 hit.append(a)
 }
 hit.scrollTop=0
 }catch(e){if(e.name!=='AbortError')hit.textContent='Не удалось загрузить результаты. Повтори поиск.'}
}
function openSearch(){menu(false);input.value='';box.showModal();input.focus();results()}
by('find').onclick=openSearch;by('close').onclick=()=>box.close();
input.oninput=()=>{clearTimeout(timer);by('hits').textContent='Поиск…';timer=setTimeout(results,200)};
input.onkeydown=async e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(timer);await results();if(box.open)$('#hits a')?.click()}};
box.onclick=e=>{if(e.target===box)box.close()};
window.addEventListener('hashchange',anchor);anchor();reading();
window.addEventListener('pageshow',()=>{if(topics.length)score();reading()});
