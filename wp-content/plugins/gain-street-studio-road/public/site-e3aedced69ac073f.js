(()=>{'use strict';
 // An inquiry is never a purchase. Only named plans, known public pages and campaign labels
 // can leave this page. No visitor identifiers, click IDs or arbitrary query text are copied.
 const byId=id=>document.getElementById(id);
 const field=byId('gs-topic'),line=byId('gs-intent'),detail=byId('gs-intent-note');
 const a=byId('calendar-link'),f=byId('SCoyY9gEdddT2vtw8hi2_contact'),note=byId('message-link');
 if(!field||!line||!detail||!a||!note)return;
 const here=new URL(location.href),params=here.searchParams;
 const plans=new Map([
  ['website',['Website','Website · US$147/month from signup','Up to 10 custom website pages included. No build fee. Domain registration and renewal are separate.']],
  ['crm',['Marketing CRM','Marketing CRM · 14 days free, then US$97/month','Cancel before the trial ends to avoid the first charge. Email, texts and calls may cost extra.']],
  ['bundle',['Website + Marketing CRM','Website + Marketing CRM · US$197/month from signup','Up to 10 custom website pages included. No build fee. Domain registration, renewal and messaging usage are separate.']],
  ['general',['General inquiry','Meet Gain Street','']]
 ]);
 const pages=new Map([
  ['/roofing-websites-and-crm/',['roofing','Roofing']],['/',['home','Homepage']],['/websites.html',['websites','Websites']],
  ['/crm.html',['crm','Marketing CRM']],['/results.html',['work','Portfolio']],['/about.html',['about','About']],
  ['/services/website-and-managed-crm/',['setup','Managed website and CRM']],
  ['/services/self-managed-crm/',['self_managed','Self-managed CRM']],['/services/managed-crm-setup/',['managed_setup','Managed CRM setup']],['/contact.html',['contact','Contact']]
 ]);
 const get=k=>params.getAll(k).length===1?params.get(k):'';
 const allowedPage=[...pages.values()].find(p=>p[0]===get('via'));
 let prior=null;
 try{const ref=new URL(document.referrer);if(ref.origin===location.origin)prior=pages.get(ref.pathname)}catch(_){}
 const campaign='gss_us_roofing_website_crm';
 const paid=get('utm_campaign')===campaign&&get('utm_medium')==='cpc'&&['google','adwords'].includes(get('utm_source'));
 const creative=new Map([['search_rsa_1','roofing'],['roofing_examples','work'],['marketing_crm','crm'],['wordpress_services','websites'],['compare_plans','home'],['bundle_setup','setup'],['about_gain_street','about']]);
 const asset=paid&&creative.has(get('utm_content'))?get('utm_content'):'';
 const [via,page]=allowedPage||prior||[...pages.values()].find(p=>asset&&p[0]===creative.get(asset))||pages.get('/contact.html');
 const channel=(paid?'Google Ads / ':'Gain Street / ')+page;
 const live=Boolean(f)&&new URL(a.href).origin==='https://link.gainstreet.ca'&&new URL(note.href).origin==='https://form.jotform.com';
 const cal=a.href,msg=note.href,email=byId('gs-plan-email'),baseMail=email?.href;
 const summary=byId('gs-message-intent'),fallback=byId('gs-note-copy');
 const initial=get('from')==='websites'?'website':get('from');
 const first=plans.has(initial)?initial:'general';
 field.value=first;
 const update=(next,remember=false)=>{
   const key=plans.has(next)?next:'general';
   const [label,price,description]=plans.get(key);
   line.textContent=price;
   detail.textContent=description;
   detail.hidden=!description;
   summary.textContent=key==='general'?label:price;
   const context=(key==='general'?'General inquiry':price)+'\nSource: '+channel;
   fallback.textContent='The message opens with your topic and source filled in. You can edit both before sending.';
   byId('gs-contact-origin').textContent='Inquiry source · '+channel;
   if(live){
     const u=new URL(cal);
     // HighLevel uses adwords for Google paid-search attribution. Keep the original
     // campaign and creative in reporting. Changing the topic does not create a lead.
     u.searchParams.set('source',channel+' / '+label);
     u.searchParams.set('plan',key);
     u.searchParams.set('via',via);
     u.searchParams.set('utm_content',[asset,via,key].filter(Boolean).join('__'));
     if(paid){
       u.searchParams.set('utm_source','adwords');
       u.searchParams.set('utm_medium','cpc');
       u.searchParams.set('utm_campaign',campaign);
       const term=get('utm_term').toLowerCase().trim();
       if(new Set(["roofing website design","roofing company website design","roofing contractor website design","roofing website designer","websites for roofers","web design for roofers","affordable roofing website design","roofing web design agency","roofing website design company","websites for roofing companies","commercial roofing website design","build a website for my roofing business"]).has(term)){u.searchParams.set('utm_term',term);u.searchParams.set('utm_keyword',term)}
     }
     a.href=u.href.replace(/\+/g,'%20');
     if(f.getAttribute('src')!==a.href)f.src=a.href;
     const j=new URL(msg);
     j.searchParams.set('anythingYou',context+'\n\n');
     // Jotform decodes %20 as a space but displays URLSearchParams' plus signs literally.
     note.href=j.href.replace(/\+/g,'%20');
     email.href=baseMail+'?subject='+encodeURIComponent('Gain Street inquiry — '+label)+'&body='+encodeURIComponent(context+'\r\n\r\n');
   }else{
     // WordPress preview can only hand off to the live contact page.
     for(const link of document.querySelectorAll('#calendar-link,#message-link,.gs-booking a')){
       const u=new URL(link.href);
       if(u.origin!=='https://gainstreetstrategy.com'||u.pathname!=='/contact.html')continue;
       u.searchParams.set('from',key);u.searchParams.set('via',via);u.hash=link===note?'send-a-message':'book-a-call';link.href=u.href;
     }
     fallback.textContent='Your topic carries over to the public contact page. No message is sent here.';
   }
   if(remember){
     const u=new URL(location.href);u.searchParams.set('from',key);u.searchParams.set('via',via);
     try{history.replaceState(history.state,'',u.pathname+u.search+u.hash)}catch(_){}
   }
 };
 field.addEventListener('change',()=>update(field.value,true));
 update(first);
 byId('gs-topic-wrap').hidden=false;
 byId('gs-change-topic').hidden=false;
 byId('gs-message-intent').hidden=false;
 window.addEventListener('pageshow',e=>{if(e.persisted&&field.value!==new URL(location.href).searchParams.get('from'))update(field.value)});
})();
