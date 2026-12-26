(()=>{'use strict';
 const params=new URLSearchParams(location.search);
 if(!params.has('utm_source'))return;
 for(const a of document.querySelectorAll('a[href]')){
  if(a.origin!==location.origin||a.pathname!=='/contact.html')continue;
  const u=new URL(a.href);
  for(const k of ['utm_source','utm_medium','utm_campaign','utm_id','utm_content','utm_term']){
    const v=params.get(k);
    if(v&&/^[a-zA-Z0-9_ .-]{1,100}$/.test(v))u.searchParams.set(k,v);
  }
  a.href=u.pathname+u.search+u.hash;
 }
})();

(()=>{'use strict';
 // Public, aggregate Web Analytics only. The embed ID is a public site identifier.
 const l=location,nav=navigator,key='gs-no-web-analytics',signal=nav.globalPrivacyControl===true||nav.doNotTrack==='1'||window.doNotTrack==='1';
 const control=document.getElementById('gs-stats-off');
 let disabled=false;
 try{disabled=localStorage.getItem(key)==='1'}catch(_){disabled=true}
 if(control){
   const tell=document.getElementById('gs-stats-response');
   control.checked=disabled||signal;control.disabled=signal;
   if(signal)tell.textContent='Your browser has sent a privacy signal. We skip analytics on this browser.';
   control.addEventListener('change',()=>{
     try{
       if(control.checked)localStorage.setItem(key,'1');else localStorage.removeItem(key);
       tell.textContent=control.checked?'Page counts are off on this browser for future visits.':'Page counts are on for future visits to public marketing pages.';
     }catch(_){control.checked=true;tell.textContent='Browser storage is restricted. We skip analytics when we can’t read your choice.'}
   });
 }
})();