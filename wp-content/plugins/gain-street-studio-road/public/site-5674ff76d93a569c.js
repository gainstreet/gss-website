(() => {
 'use strict';
 const bar=document.getElementById('gs-trail');
 if (!bar || bar.hasAttribute('data-ready')) return;
 const toggle=bar.querySelector('#gsn-toggle'), label=toggle.querySelector('.gsn-toggle-text');
 const panel=bar.querySelector('#gsn-main'), groups=[...panel.querySelectorAll('details')];
 const triggers=groups.map(d=>d.querySelector('summary'));
 const small=matchMedia('(max-width:940px)');
 const expanded=()=>toggle.getAttribute('aria-expanded')==='true';
 const shut=(except)=>groups.forEach(d=>{if(d!==except)d.open=false});
 function closeNav(focus){
   shut();toggle.setAttribute('aria-expanded','false');label.textContent='Menu';
   if(focus)toggle.focus({preventScroll:true});
 }
 function locate(g){
   if(!g.open || !small.matches || !expanded())return;
   const trigger=g.querySelector('summary'), y=trigger.getBoundingClientRect().top-panel.getBoundingClientRect().top;
   if(y<0||y>panel.clientHeight*.35)panel.scrollTop+=y-6;
 }
 toggle.addEventListener('click',()=>{
  if(expanded()){closeNav(false);return;}
  toggle.setAttribute('aria-expanded','true');label.textContent='Close';panel.scrollTop=0;
 });
 groups.forEach((g,i)=>{
  g.addEventListener('toggle',()=>{if(g.open){shut(g);locate(g)}});
  const trigger=triggers[i];
  const mainLink=g.parentElement.querySelector('.gsn-direct');
  mainLink.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault();shut(g);g.open=true;
     const choices=g.querySelectorAll('a');
     choices[e.key==='ArrowDown'?0:choices.length-1].focus();return;
   }
   if(['Home','End','ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();shut();
     const next=e.key==='Home'?0:e.key==='End'?groups.length-1:(i+(e.key==='ArrowRight'?1:-1)+groups.length)%groups.length;
     groups[next].parentElement.querySelector('.gsn-direct').focus();
   }
  });
  trigger.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   const k=e.key;
   if(k==='ArrowDown'||k==='ArrowUp'){
    e.preventDefault();shut(g);g.open=true;
    const links=g.querySelectorAll('a');
    if(links.length)links[k==='ArrowDown'?0:links.length-1].focus();
   }
   if(['Home','End','ArrowLeft','ArrowRight'].includes(k)){
    e.preventDefault();
    const next=k==='Home'?0:k==='End'?groups.length-1:(i+(k==='ArrowRight'?1:-1)+groups.length)%groups.length;
    shut();triggers[next].focus();
   }
  });
  const links=[...g.querySelectorAll('a')];
  links.forEach((link,idx)=>link.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
   e.preventDefault();
   if(e.key==='ArrowUp'&&idx===0){trigger.focus();return}
   const next=e.key==='Home'?0:e.key==='End'?links.length-1:(idx+(e.key==='ArrowDown'?1:-1)+links.length)%links.length;
   links[next].focus();
  }));
 });
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||e.defaultPrevented)return;
   const active=groups.find(g=>g.open);
   if(active){
     e.preventDefault();shut();active.querySelector('summary').focus({preventScroll:true});
     if(small.matches && expanded())panel.scrollTop=0;
     return;
   }
   if(expanded()){e.preventDefault();closeNav(true)}
 });
 document.addEventListener('click',e=>{
   if(!(e.target instanceof Element))return;
   if(!bar.contains(e.target)){ closeNav(false); return; }
   const a=e.target.closest('a[href]');
   if(!a || e.defaultPrevented || e.button!==0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)return;
   // Native activation must finish before hiding a tapped link. Other pages
   // get their own fresh header. The browser restores a closed menu on Back.
   if(a.origin===location.origin && a.pathname===location.pathname && a.search===location.search){
     setTimeout(()=>{if(a.isConnected)closeNav(false)},0);
   }
 });
 // Tapping a summary or link can focus the header on iOS before native
 // activation. Do not remove that link while the tap is in progress.
 let tapping=false,releaseTap;
 function startTap(e){
   clearTimeout(releaseTap);
   tapping=bar.contains(e.target);
   if(tapping)releaseTap=setTimeout(()=>{tapping=false},1500);
 }
 const endTap=()=>{tapping=false;clearTimeout(releaseTap)};
 document.addEventListener('pointerdown',startTap,{capture:true,passive:true});
 document.addEventListener('touchstart',startTap,{capture:true,passive:true});
 ['pointercancel','touchcancel','keydown'].forEach(k=>document.addEventListener(k,endTap,true));
 document.addEventListener('click',()=>{setTimeout(endTap,0)},true);
 document.addEventListener('focusin',e=>{
   if(tapping || e.target===bar)return;
   if(!bar.contains(e.target)){closeNav(false);return}
   if(panel.contains(e.target)){
     // On a phone, focus arrives before pointer release. Collapsing the
     // preceding group here moves the next summary away from the pointer.
     // Leave the rows in place until the native toggle activates the new one.
     if(!small.matches)shut(e.target.closest('details'));
     return;
   }
   if(e.target!==toggle && e.target!==bar)closeNav(false);
 });
 // Returning focus is not enough after rotation or a change of text size. Leave
 // the user's scroll position alone when the original control is already visible.
 function showReturn(control) {
   if (!control || !control.isConnected || document.activeElement!==control) return;
   const box=control.getBoundingClientRect();
   if (box.width<=0 || box.height<=0) return;
   const ceiling=bar.getBoundingClientRect().bottom+8;
   if (box.top<ceiling || box.bottom>document.documentElement.clientHeight-8)
     control.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
 }
 document.addEventListener('close',e=>{
    const dialog=e.target;
    if(!dialog || (dialog.id!=='gs-viewer' && dialog.id!=='gs-proofview' && dialog.id!=='gs-work-zoom'))return;
    const previous=document.activeElement;
    requestAnimationFrame(()=>{
       if (dialog.open || document.querySelector('dialog[open]'))return;
       const current=document.activeElement;
       if (!current || !current.matches('button') || bar.contains(current))return;
       if (previous!==current && previous && previous!==document.body && !dialog.contains(previous))return;
       showReturn(current);
    });
 },true);

 const reset=()=>closeNav(false);
 function breakpoint(){
   const focused=document.activeElement;
   const group=panel.contains(focused)?focused.closest('details'):null;
   const wasToggle=focused===toggle;
   closeNav(false);
   if (small.matches && panel.contains(focused))toggle.focus({preventScroll:true});
   if (!small.matches && wasToggle)triggers[0].focus({preventScroll:true});
   if (!small.matches && group)group.querySelector('summary').focus({preventScroll:true});
 }
 if(small.addEventListener)small.addEventListener('change',breakpoint);else small.addListener(breakpoint);
 window.addEventListener('pageshow',reset);
 window.addEventListener('pagehide',reset);
 // A browser may jump to a fragment before fonts and line breaks settle.
 // Restrict any correction to links in this menu that point to this page.
 const sections=new Set([...panel.querySelectorAll('a[href*="#"]')]
   .filter(a=>a.origin===location.origin && a.pathname===location.pathname && /^#[a-z0-9-]+$/.test(a.hash))
   .map(a=>a.hash));
 if(sections.size){
   let revision=0, observer=null, deadline=0, pending=0;
   function stop(){
     if(observer){observer.disconnect();observer=null}
     clearTimeout(deadline);
     cancelAnimationFrame(pending);
     pending=0;
   }
   // Stop before a wheel scroll, tap or keypress can compete with the jump.
   function cancel(){revision++;stop()}
   ['wheel','touchstart','pointerdown','keydown','pagehide'].forEach(name=>
     window.addEventListener(name,cancel,{capture:true,passive:true}));
   function alignSection(hash,sequence){
     if(!sections.has(hash))return;
     const target=document.getElementById(hash.slice(1));
     if(!target)return;
     stop();
     function align(){
       if(sequence!==revision || location.hash!==hash || expanded() || document.querySelector('dialog[open]'))return;
       if(!target.getClientRects().length || target.matches('details:not([open])'))return;
       const box=target.getBoundingClientRect();
       const safeTop=Math.ceil(bar.getBoundingClientRect().bottom)+8;
       const padding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
       const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0;
       const intended=Math.max(safeTop,padding+margin);
       const delta=Math.round(box.top-intended);
       if(Math.abs(delta)>3){
         // Reload can restore a reader farther down the page. Leave that intact.
         if(box.top<-Math.max(innerHeight,480) || box.top>innerHeight+intended)return;
         const max=document.documentElement.scrollHeight-document.documentElement.clientHeight;
         if((delta>0 && scrollY>=max-1) || (delta<0 && scrollY<1))return;
         // Absolute placement prevents an outstanding browser jump from
         // being added to the requested offset.
         const top=Math.max(0,Math.min(max,Math.round(scrollY+box.top-intended)));
         window.scrollTo({top,behavior:'instant'});
       }
     }
     const paint=()=>{
       if(pending || sequence!==revision)return;
       pending=requestAnimationFrame(()=>{pending=requestAnimationFrame(()=>{pending=0;align()})});
     };
     // A late resize can come after the load event or the first paint.
     // Observe only during initial placement. No polling while reading.
     if('ResizeObserver' in window){
       observer=new ResizeObserver(paint);
       observer.observe(document.body);
       observer.observe(document.documentElement);
       observer.observe(target);
     }
     paint();
     if(document.fonts && document.fonts.ready)document.fonts.ready.then(()=>{
       if(sequence!==revision)return;
       // A cached font can finish before the next animation frame. Realign
       // when the browser has both the section and the final font metrics.
       if(location.hash===hash && document.readyState==='complete')align();
       else paint();
     });
     deadline=window.setTimeout(()=>{
       if(sequence!==revision)return;
       stop();
       // Late reflow can move the section down as well as under the header.
       if(location.hash===hash)align();
     },850);
   }
   window.addEventListener('pageshow',e=>{
     if(e.persisted || revision!==0 || !location.hash)return;
     const visit=window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
     if(visit && visit.type==='back_forward')return;
     alignSection(location.hash,revision);
   },{once:true});
   panel.addEventListener('click',e=>{
     if(e.defaultPrevented || e.button!==0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)return;
     const a=e.target instanceof Element && e.target.closest('a[href]');
     if(a && a.origin===location.origin && a.pathname===location.pathname && sections.has(a.hash)){
       alignSection(a.hash,++revision);
     }
   });
 }

 function keepReturn(){
   const cta=bar.querySelector('.gsn-cta'), link=document.querySelector('#gain-edition .bar a.back');
   if(!link||!cta||link.origin!==location.origin||!['/','/roofing-websites-and-crm/'].includes(link.pathname))return;
   if(!/^#(?:gs-(?:row|open)-[a-z0-9-]+|get-started|build-package)$/.test(link.hash))return;
   cta.setAttribute('href',link.pathname+link.hash);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',keepReturn,{once:true});else keepReturn();
 bar.setAttribute('data-ready','');
})();
