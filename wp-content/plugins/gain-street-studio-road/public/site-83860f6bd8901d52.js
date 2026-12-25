(()=>{'use strict';
 const params=new URLSearchParams(location.search);
 const line=document.getElementById('gs-intent');
 const p=params.get('from');
 const options={website:'Website · US$147/month',websites:'Website · US$147/month',crm:'Marketing CRM · US$97/month',bundle:'Website + Marketing CRM · US$197/month'};
 if(line&&Object.prototype.hasOwnProperty.call(options,p))line.textContent=options[p];
 const a=document.getElementById('calendar-link'),f=document.getElementById('SCoyY9gEdddT2vtw8hi2_contact');
 if(!a||!f)return;
 const u=new URL(a.href);
 for(const k of ['utm_source','utm_medium','utm_campaign','utm_id','utm_content','utm_term']){
   const value=params.get(k);
   if(value&&/^[a-zA-Z0-9_ .-]{1,100}$/.test(value))u.searchParams.set(k,value)
 }
 if(u.href!==a.href){a.href=u.href;f.src=u.href}
})();
