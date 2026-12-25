
(()=>{
'use strict';
const field=document.getElementById('answers'), search=document.getElementById('query'), topic=document.getElementById('subject'), tally=document.getElementById('howmany'), wipe=document.getElementById('wipe');
if(!field||!search||!topic||!tally||!wipe)return;
const units=tally.textContent.includes('articles')?'article':'answer';
const norm=s=>s.normalize('NFKD').toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const all=Array.from(field.querySelectorAll('details.answer')).map(el=>({el,tag:el.dataset.sub,terms:norm(el.dataset.term+' '+el.querySelector('summary').textContent+' '+el.querySelector('.bodycopy').textContent+' '+el.querySelector('.exercise').textContent+' '+el.id)}));
function update(){
 const filter=norm(search.value).split(' ').filter(Boolean);
 let visible=0;
 for(const {el,tag,terms} of all){
  const show=(!topic.value||topic.value===tag)&&filter.every(term=>terms.includes(term));
  el.hidden=!show;
  if(show)visible++;else el.open=false;
 }
 document.getElementById('nohits').hidden=visible>0;
 tally.textContent=(visible===all.length?'Showing all '+visible:visible+' of '+all.length)+' '+units+'s';
}
function clear(){
 search.value='';topic.value='';all.forEach(({el})=>el.open=false);update();
}
function jump(){
 const el=document.getElementById(location.hash.slice(1));
 if(el&&el.matches('details.answer')&&field.contains(el)){
  if(el.hidden)clear();
  el.open=true;
  el.querySelector('summary').focus({preventScroll:true});
  requestAnimationFrame(()=>el.scrollIntoView({block:'start'}));
 }
}
function resetHash(){
 if(location.hash&&document.getElementById(location.hash.slice(1))?.matches('details.answer')){
  try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 }
}
search.addEventListener('input',()=>{resetHash();update()});
topic.addEventListener('change',()=>{resetHash();update()});
wipe.addEventListener('click',()=>{resetHash();clear();search.focus()});
window.addEventListener('hashchange',jump);
window.addEventListener('pageshow',()=>{update();jump()});
document.getElementById('gain-edition').addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(a&&a.hash===location.hash)jump();
});
update();jump();
})();

