
(() => {
 const work=[{"key": "site", "name": "Tidewater Roofing", "label": "Website", "detail": "A contractor website that makes residential, commercial and property-manager inquiries easy to route.", "url": "#examples"}, {"key": "sales", "name": "Sellax Roofing", "label": "Sales materials", "detail": "A capabilities booklet that turns service plans into something a property manager can read and keep.", "url": "#examples"}, {"key": "social", "name": "Carefree Gutter Guard", "label": "Social creative", "detail": "A consistent visual identity carried through social posts and profile assets.", "url": "#examples"}, {"key": "texas", "name": "Texas Roof Repair", "label": "Mobile website", "detail": "A phone-size look at the path from project examples to a roof assessment request.", "url": "#examples"}, {"key": "rapid", "name": "Rapid Roof Care", "label": "Website", "detail": "A published website for Rapid Roof Care\u2019s licensing and contractor support program.", "url": "#examples"}, {"key": "leak", "name": "Leak Alert", "label": "App design", "detail": "The Leak Alert App design shown in Gain Street\u2019s published portfolio.", "url": "#examples"}, {"key": "van", "name": "Laing Roofing", "label": "Vehicle graphics", "detail": "A design mockup showing how the Laing brand could look on a service van.", "url": "#examples"}, {"key": "uniform", "name": "Portfolio sample", "label": "Workwear", "detail": "A uniform design sample from Gain Street\u2019s published portfolio.", "url": "#examples"}, {"key": "guide", "name": "Centerpoint Connect", "label": "Brand guidelines", "detail": "A published brand guide showing how Centerpoint Connect\u2019s identity is used consistently.", "url": "#examples"}];const stage=document.querySelector('.studio-stage');
 const buttons=[...document.querySelectorAll('[data-show]')];
 function select(key){
  const picked=work.find(w=>w.key===key);if(!picked)return;
  stage.dataset.active=key;
  stage.querySelector('.gs-expand').setAttribute('aria-label','Expand '+picked.name+' example');
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.show===key));
  for(const figure of stage.querySelectorAll('[data-piece]')){
   figure.setAttribute('aria-hidden',String(figure.dataset.piece!==key));
  }
  document.querySelector('#studio-name').textContent=picked.name;
  document.querySelector('#studio-kind').textContent=picked.label;
  document.querySelector('#studio-detail').textContent=picked.detail;
 }
 buttons.forEach(button=>button.addEventListener('click',event=>{
  select(button.dataset.show);
  const gallery=stage.parentElement;
  if(event.detail>0 && gallery.getBoundingClientRect().top<(document.getElementById('gs-trail')?.offsetHeight||0) && (window.innerWidth<=950 || gallery.getBoundingClientRect().bottom<window.innerHeight*.4)){
    gallery.scrollIntoView({behavior:reduce.matches?'instant':'smooth',block:'start'});
  }
 }));
 select('site');
})();
