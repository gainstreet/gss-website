(()=>{
'use strict';
const main=document.getElementById('main');
if(!main||!main.dataset.service)return;
try{
 const answers=JSON.parse(sessionStorage.getItem('gs-review-choices-2026-12-25-r7')||'null');
 if(answers&&answers.home===true&&Number.isFinite(answers.at)&&Math.abs(Date.now()-answers.at)<=3600000){
  main.querySelectorAll('a[data-gsv-back]').forEach(a=>{const path=a.dataset.gsvBack;if(/^\/#(?:gs-plan-(?:bundle|crm|website)|build-package)$/.test(path))a.setAttribute('href',path);});
 }
}catch(_e){}
const options=[...main.querySelectorAll('.gsv-list input[type=checkbox]')];
const status=main.querySelector('.gsv-counter');
const refresh=()=>{const done=options.filter(o=>o.checked).length;status.textContent=done+' of '+options.length+' ready'+(done===options.length?' · Ready to review':'');};
options.forEach(o=>o.addEventListener('change',refresh));
window.addEventListener('pageshow',refresh);refresh();
document.getElementById('gsv-reset').addEventListener('click',()=>{options.forEach(o=>o.checked=false);refresh();});
const tools=document.getElementById('gsv-tools');
const save=document.getElementById('gsv-save');
tools.hidden=false;
if(!window.Blob||!window.URL||!URL.createObjectURL)save.hidden=true;
else save.addEventListener('click',()=>{
 const read=q=>main.querySelector(q).textContent.trim();
 const copy=[
  read('h1')+' | Gain Street Strategy','Planning checklist. Confirm scope and pricing with Gain Street.',location.origin+location.pathname,'',
  read('.gsv-deck'),...Array.from(main.querySelectorAll('.gsv-cost > *'),n=>n.textContent.trim()),'',
  read('#scope-title'),...Array.from(main.querySelectorAll('.gsv-brief h3,.gsv-brief p'),n=>n.textContent.trim()),'',
  'What to prepare',...options.map(o=>(o.checked?'[x] ':'[ ] ')+o.nextElementSibling.textContent.trim()),'',
  'How to check the work',read('.gsv-test'),''
 ].join('\r\n');
 const url=URL.createObjectURL(new Blob([copy],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='Gain-Street-'+main.dataset.service+'.txt';document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
});
})();