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
 if(signal||disabled||self!==top||nav.webdriver||l.origin!=='https://gainstreetstrategy.com'||document.hidden&&document.prerendering)return;
 if(document.querySelector('meta[name="robots"][content*="noindex"],form,iframe,textarea,input[type=email],input[type=password],[contenteditable="true"]'))return;
 if(document.getElementById('gs-web-counts')||document.querySelector('script[data-cf-beacon]'))return;
 // No preview, checkout, application, or arbitrary paths. Only known public page routes.
 const pages=new Set(["/","/about.html","/b2b-software-website-crm/","/branding-design.html","/branding/","/coaching-consulting-website-crm/","/crane-rigging-website-crm/","/crm.html","/custom-apps/","/education-training-website-crm/","/exterior-remodeling-website-crm/","/flight-school-website-crm/","/graphic-design/","/gutter-guard-website-crm/","/home-services-website-and-crm/","/industries/","/makers-website-and-crm/","/marine-detailing-website-crm/","/marketing.html","/metal-fabrication-website-crm/","/resources/","/results.html","/roofing-websites-and-crm/","/seo/","/services/","/services/additional-crm-pipeline/","/services/additional-website-page/","/services/advanced-estimator/","/services/analytics-conversion-setup/","/services/basic-local-seo/","/services/brand-kit/","/services/brochure-design/","/services/browser-workflow-tool/","/services/business-card-design/","/services/business-project-video/","/services/calculator-care/","/services/campaign-landing-page/","/services/capability-statement/","/services/case-study-production/","/services/clean-contact-import/","/services/client-web-portal/","/services/custom-gpt-maintenance/","/services/direct-mail-campaign/","/services/email-nurture-sequence/","/services/email-signature-design/","/services/email-template-design/","/services/extended-brand-guidelines/","/services/extra-collateral-page/","/services/extra-presentation-slide/","/services/extra-print-ad-size/","/services/extra-revision-round/","/services/extra-video-format/","/services/extra-website-support/","/services/google-search-ads-management/","/services/hourly-graphic-design/","/services/lead-calculator/","/services/lead-form-crm-connection/","/services/linkedin-ads-management/","/services/logo-and-brand-guide/","/services/logo-refresh/","/services/managed-crm-setup/","/services/managed-website-care/","/services/marketing-dashboard-setup/","/services/marketing-strategy-plan/","/services/meta-ads-management/","/services/mobile-app-care/","/services/mobile-field-tool/","/services/mobile-team-app/","/services/monthly-blog-content/","/services/monthly-email-campaigns/","/services/postcard-mailer-design/","/services/premium-local-seo/","/services/presentation-design/","/services/print-ad-design/","/services/print-placement-management/","/services/proposal-template/","/services/reddit-ads-management/","/services/remote-platform-training/","/services/self-managed-crm/","/services/sell-sheet-flyer-design/","/services/short-video-edit/","/services/signage-banner-design/","/services/simple-crm-automation/","/services/simple-motion-graphic/","/services/simple-website-calculator/","/services/single-blog-article/","/services/single-email-campaign/","/services/social-media-management/","/services/social-template-pack/","/services/standalone-crm-setup/","/services/starter-logo-design/","/services/static-ad-creative-pack/","/services/streaming-tv-ads-management/","/services/tiktok-ads-management/","/services/web-app-care/","/services/website-ai-assistant-care/","/services/website-and-managed-crm/","/services/website-care-essentials/","/services/website-migration/","/services/website-page-copy/","/services/website-project/","/services/website-refresh/","/services/website-search-audit/","/tattoo-studio-website-crm/","/trades-website-and-crm/","/website-calculators/","/websites.html"]);
 if(!pages.has(l.pathname))return;
 if(l.hash&&!(l.hash==='#main'||document.getElementById(l.hash.slice(1))))return;
 const params=new URLSearchParams(l.search);
 for(const [k,v]of params){
   if(!/^(utm_(source|medium|campaign|content|id|term)|gclid|gbraid|wbraid)$/.test(k)||!/^[a-zA-Z0-9_ .-]{1,180}$/.test(v))return;
 }
 if(document.referrer){
   let r;
   try{r=new URL(document.referrer)}catch(_){return}
   if(!/^https?:$/.test(r.protocol)||r.username||r.password||r.search||r.hash)return;
   if(r.origin===l.origin?!pages.has(r.pathname):r.pathname!=='/')return;
 }
 const tag=document.createElement('script');
 tag.type='module';tag.id='gs-web-counts';tag.referrerPolicy='origin';tag.src='https://static.cloudflareinsights.com/beacon.min.js';
 tag.setAttribute('data-cf-beacon',JSON.stringify({token:'00cb223929254bcab5f01c78daaa70bb',spa:false}));
 document.head.appendChild(tag);
})();
