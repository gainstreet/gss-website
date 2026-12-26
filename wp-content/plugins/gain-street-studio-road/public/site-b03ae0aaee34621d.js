(()=>{'use strict';
 const params=new URLSearchParams(location.search);
 const line=document.getElementById('gs-intent');
 const p=params.get('from');
 const options={website:'Website · US$147/month from signup',websites:'Website · US$147/month from signup',crm:'Marketing CRM · 14 days free, then US$97/month',bundle:'Website + Marketing CRM · US$197/month from signup'};
 if(line&&Object.prototype.hasOwnProperty.call(options,p)){
   line.textContent=options[p];
   const detail=document.getElementById('gs-intent-note');
   if(detail){
     detail.textContent=p==='crm'?'Cancel before the trial ends to avoid the first charge. Email, texts and calls may cost extra.':(p==='bundle'?'Up to 10 custom website pages included. No build fee. Domain registration, renewal and messaging usage are separate.':'Up to 10 custom website pages included. No build fee. Domain registration and renewal are separate.');
     detail.hidden=false;
   }
 }
 const a=document.getElementById('calendar-link'),f=document.getElementById('SCoyY9gEdddT2vtw8hi2_contact');
 if(!a||!f)return;
 const u=new URL(a.href);
 for(const k of ['utm_source','utm_medium','utm_campaign','utm_id','utm_content','utm_term']){
   const value=params.get(k);
   if(value&&/^[a-zA-Z0-9_ .-]{1,100}$/.test(value))u.searchParams.set(k,value)
 }
 if(u.href!==a.href){a.href=u.href;f.src=u.href}
})();
