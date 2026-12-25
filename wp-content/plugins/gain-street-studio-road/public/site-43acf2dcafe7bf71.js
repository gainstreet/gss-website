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
