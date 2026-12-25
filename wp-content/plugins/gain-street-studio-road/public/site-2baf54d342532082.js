
// Local, synthetic tour. No campaign, social or payment controls.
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
