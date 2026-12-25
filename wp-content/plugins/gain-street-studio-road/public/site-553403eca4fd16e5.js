(()=>{
'use strict';
const section=document.getElementById('service-finder'),input=document.getElementById('gsv-search');
if(!section||!input)return;
const groups=[...section.querySelectorAll('details.gsv-collection')];
const live=document.getElementById('gsv-matches');
const words=s=>s.toLowerCase().replace(/\b(e-mail)\b/g,'email').replace(/\bweb site\b/g,'website').replace(/\badwords\b/g,'google').replace(/\bp(?:ay per click|pc)\b/g,'google').replace(/\bsearch engine optimi[sz]ation\b/g,'seo').replace(/\bhighlevel\b/g,'crm').replace(/\bfacebook\b|\binstagram\b/g,'meta').replace(/\bnewsletters?\b/g,'email').replace(/\bapps?\b|\bapplications?\b/g,'app').replace(/\bsites?\b|\bwebsites\b/g,'website').replace(/\bdesigning\b/g,'design').replace(/\badvertising\b/g,'ads').replace(/\b(optimi[sz])ation\b/g,'optimization').replace(/\bvideo editing\b/g,'video').replace(/\blogos\b/g,'logo').replace(/\bcalculators\b/g,'calculator').replace(/\bgraphics\b/g,'graphic').replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(Boolean);
const entries=groups.map(group=>{
 const options=[...group.querySelectorAll('li')].map(li=>{
  const a=li.querySelector('a');
  return {li,lookup:words(a.querySelector('span').textContent+' '+a.dataset.tags)};
 });
 return {group,options,number:group.querySelector('summary small')};
});
const total=entries.reduce((sum,t)=>sum+t.options.length,0);
const isWord=(w,t)=>w===t||w===t+'s'||w+'s'===t||(t.length>=4&&w.startsWith(t));
let original=null;
function apply(){
 const tokens=words(input.value);
 if(tokens.length&&!original)original=groups.filter(g=>g.open);
 let n=0;
 for(const {group,options,number} of entries){
  let matches=0;
  for(const {li,lookup} of options){
   const pass=tokens.every(t=>lookup.some(w=>isWord(w,t)));
   li.hidden=!pass;if(pass)matches++;
  }
  number.textContent=String(matches);
  group.hidden=!matches;
  if(tokens.length)group.open=matches>0;
  else if(original)group.open=original.includes(group);
  n+=matches;
 }
 section.querySelectorAll('#gsv-results > div').forEach(c=>{c.hidden=!c.querySelector('details:not([hidden])');});
 if(!tokens.length)original=null;
 live.textContent=!tokens.length?'Browse by topic below.':n===0?'No match. Try “website”, “CRM” or “print”.':n+' of '+total+' shown.';
}
const reset=()=>{input.value='';apply();input.focus({preventScroll:true});};
input.addEventListener('input',apply);
input.addEventListener('keydown',e=>{if(e.key==='Escape'&&input.value){e.preventDefault();reset();}});
section.querySelector('.gsv-query button').addEventListener('click',reset);
const reveal=()=>{
 const g=groups.find(it=>'#'+it.id===location.hash);
 if(g){if(input.value){input.value='';apply();}g.open=true;}
};
section.querySelector('.gsv-query').hidden=false;
apply();reveal();
window.addEventListener('hashchange',reveal);
window.addEventListener('pageshow',()=>{apply();reveal();});
})();