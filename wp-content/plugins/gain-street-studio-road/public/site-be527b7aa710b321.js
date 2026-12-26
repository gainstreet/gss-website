(()=>{'use strict';
 const group=document.querySelector('#get-started .gsm-pick');
 if(!group)return;
 const tabs=Array.from(group.querySelectorAll('button[data-gsm-choose]'));
 const cards=Array.from(document.querySelectorAll('#get-started [data-gs-plan]'));
 const mobile=matchMedia('(max-width:700px)');
 const valid=x=>cards.some(c=>c.dataset.gsPlan===x);
 const linked=()=>{let key=location.hash.replace(/^#gs-plan-/,'');return valid(key)?key:null};
 const saved=()=>{try{return sessionStorage.getItem('gs-monthly-plan-v1')}catch(_){return null}};
 let key=linked()||saved()||'bundle';
 function update(k,remember=false){
   key=valid(k)?k:'bundle';
   group.hidden=!mobile.matches;
   tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.gsmChoose===key)));
   cards.forEach(c=>{let yes=c.dataset.gsPlan===key;c.hidden=mobile.matches&&!yes;c.classList.toggle('is-current',yes)});
   if(remember)try{sessionStorage.setItem('gs-monthly-plan-v1',key)}catch(_){}
 }
 const choose=(tab,focus)=>{
   update(tab.dataset.gsmChoose,true);
   if(location.hash.startsWith('#gs-plan-'))history.replaceState(history.state,'',location.pathname+location.search+'#gs-plan-'+key);
   if(focus)tab.focus({preventScroll:true});
 };
 tabs.forEach((tab,i)=>{
   tab.addEventListener('click',()=>choose(tab,false));
   tab.addEventListener('keydown',e=>{
     let j={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
     if(Number.isInteger(j)){e.preventDefault();choose(tabs[j],true)}
   });
 });
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(!a||a.origin!==location.origin||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(a.dataset.plan&&valid(a.dataset.plan))update(a.dataset.plan,true);
  if(a.pathname!==location.pathname||!a.hash.startsWith('#gs-plan-'))return;
  const k=a.hash.slice(9);if(!valid(k))return;
  update(k,true);
  if(mobile.matches){e.preventDefault();history.pushState(null,'',a.hash);document.getElementById('get-started').scrollIntoView({block:'start'});tabs.find(t=>t.dataset.gsmChoose===k).focus({preventScroll:true});}
 });
 update(key);
 const refresh=()=>update(linked()||saved()||key);
 window.addEventListener('pageshow',refresh);window.addEventListener('hashchange',refresh);
 if(mobile.addEventListener)mobile.addEventListener('change',()=>update(key));else mobile.addListener(()=>update(key));
})();

(()=>{
const $=s=>document.querySelector(s);
(()=>{
 const area=$('#quote-story');if(!area)return;
 const options=Array.from(area.querySelectorAll('[data-show-crm]')),next=$('#gsm-next'),modal=$('#gsm-zoom'),pane=$('#gsm-zoom-viewport'),fit=$('#gsm-fit');
 let focused=null;
 // Warm the second screen only once the visitor is approaching this section.
 if('IntersectionObserver' in window){
   const warm=new IntersectionObserver(entries=>{
     if(entries.some(e=>e.isIntersecting)){
       const image=$('#gsm-inbox img');if(image)image.loading='eager';warm.disconnect();
     }
   },{rootMargin:'340px 0px'});
   warm.observe($('#crm-tour'));
 }
 function change(index,scroll=false){
   options.forEach((opt,i)=>{
    const opened=i===index;
    opt.setAttribute('aria-pressed',String(opened));
    document.getElementById(opt.getAttribute('aria-controls')).hidden=!opened;
   });
   next.firstChild.textContent=['See Mia’s reply ','See an email campaign ','See the social calendar ','Back to pipeline '][index];
   next.lastElementChild.textContent=index===options.length-1?'←':'→';
   if(scroll){options[index].focus({preventScroll:true});$('#crm-tour').scrollIntoView({block:'start',behavior:'instant'});}
 }
 options.forEach((button,index)=>{
   button.addEventListener('click',()=>change(index));
   button.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){
    e.preventDefault();const k=e.key==='Home'?0:e.key==='End'?options.length-1:(index+(e.key==='ArrowLeft'?-1:1)+options.length)%options.length;change(k);options[k].focus({preventScroll:true});
   }});
 });
 next.addEventListener('click',()=>change((options.findIndex(btn=>btn.getAttribute('aria-pressed')==='true')+1)%options.length,true));
 const web=Array.from(area.querySelectorAll('[data-web]'));
const blurbs={
 quote:'Sam asks for a quote on a leak above the garage.',
 service:'Explain your services and let mobile visitors tap to call.',
 work:'Show local projects and lead visitors to a quote form.'
};
function chooseSite(option){
 for(const button of web){
   const on=button===option;
   button.setAttribute('aria-pressed',String(on));
   document.getElementById(button.getAttribute('aria-controls')).hidden=!on;
 }
 document.getElementById('gs-web-cap').textContent=blurbs[option.dataset.web];
}
web.forEach((button,i)=>{
 button.addEventListener('click',()=>chooseSite(button));
 button.addEventListener('keydown',e=>{
   const j={Home:0,End:web.length-1,ArrowLeft:(i+web.length-1)%web.length,ArrowRight:(i+1)%web.length}[e.key];
   if(Number.isInteger(j)){e.preventDefault();chooseSite(web[j]);web[j].focus({preventScroll:true})}
 });
});
area.querySelectorAll('[data-enlarge-demo]').forEach(button=>{
 button.addEventListener('click',()=>{
   let phone=button.querySelector('.gsp-phone');
   const view=(phone||button.closest('figure').querySelector('.gsp-crm')).cloneNode(true);
   const wrap=document.createElement('div');
   wrap.className=phone?'gsp-web-zoom':'gsp-board-zoom';
   if(phone&&button.classList.contains('gsp-work'))wrap.classList.add('gsp-work');
   wrap.append(view);
   $('#gsm-caption').textContent=button.dataset.enlargeDemo+' · Demo';
   focused=button;pane.replaceChildren(wrap);zoom(false);modal.showModal();
 });
});

 function zoom(on){fit.textContent=on?'Fit view':'Zoom in';fit.setAttribute('aria-pressed',String(on));pane.toggleAttribute('data-expanded',on);pane.scrollTop=0;pane.scrollLeft=0;}
 for(const source of area.querySelectorAll('[data-screen]')){
  source.addEventListener('click',()=>{
    const k=source.dataset.screen,img=area.querySelector('.gsm-picture[data-screen="'+k+'"] img'),detail=new Image();
    detail.src=img.currentSrc||img.src;detail.alt=img.alt;
    $('#gsm-caption').textContent=({pipeline:'Opportunities',inbox:'Conversations',site:'Website'})[k];
    focused=source;pane.replaceChildren(detail);zoom(false);modal.showModal();
  });
 }
 fit.addEventListener('click',()=>zoom(!pane.hasAttribute('data-expanded')));
 $('#gsm-close').addEventListener('click',()=>modal.close());
 modal.addEventListener('close',()=>{pane.replaceChildren();if(focused)focused.focus({preventScroll:true});});
 modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)modal.close();
 });
})();
(function(exhibit){
 if(!exhibit)return;
 const qs=(box,sel)=>box.querySelector(sel), many=(box,sel)=>Array.from(box.querySelectorAll(sel));
 const viewer=qs(exhibit,'#gs-viewer');if(!viewer)return;
 const caption=qs(viewer,'#gs-view-name'),size=qs(viewer,'#gs-size'),screen=qs(viewer,'.folio-inner');
 let opener=null;
 function zoom(on){
  screen.toggleAttribute('data-large',on);
  size.setAttribute('aria-pressed',String(on));size.textContent=on?'Fit view':'Zoom in';
  screen.scrollTop=0;screen.scrollLeft=0;
 }
 function show(panel){
  opener=qs(panel,'[data-zoom]');caption.textContent=opener.dataset.zoom;
  const content=qs(panel,'[data-view]').cloneNode(true);
  many(content,'img').forEach(img=>img.loading='eager');
  screen.replaceChildren(content);zoom(false);viewer.showModal();
 }
 size.addEventListener('click',()=>zoom(!screen.hasAttribute('data-large')));
 qs(viewer,'#gs-hide').addEventListener('click',()=>viewer.close());
 viewer.addEventListener('click',e=>{
  if(e.target!==viewer)return;
  const r=viewer.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close();
 });
 viewer.addEventListener('close',()=>{screen.replaceChildren();if(opener)opener.focus({preventScroll:true});});
 many(exhibit,'[data-deck]').forEach(deck=>{
  const tabs=many(deck,'[data-pick]'),panels=many(deck,'.folio-panel');
  function choose(i){
   tabs.forEach((t,n)=>t.setAttribute('aria-pressed',String(n===i)));
   panels.forEach((p,n)=>p.hidden=n!==i);
  }
  tabs.forEach((tab,i)=>{
   tab.addEventListener('click',()=>choose(i));
   tab.addEventListener('keydown',e=>{
    const n=tabs.length;const at={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
    if(!Number.isInteger(at))return;
    e.preventDefault();choose(at);tabs[at].focus();
   });
  });
  panels.forEach(panel=>{
   qs(panel,'[data-zoom]').addEventListener('click',()=>show(panel));
   qs(panel,'[data-view]').addEventListener('click',()=>show(panel));
  });
 });
})(document.getElementById('gss-roofing-funnel')||document.getElementById('gain-edition')||document.getElementById('gs-supplement'));
})();