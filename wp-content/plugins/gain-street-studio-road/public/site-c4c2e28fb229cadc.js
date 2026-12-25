/* Local, progressively enhanced portfolio. Original approved files and captions remain the fallback. */
(() => {
 'use strict';
 const items={
  'work-sample-01.webp':[1,'Roof inspection booklet'],
  'print-example-2cfe4c6345.webp':[2,'Laing Roofing van'],
  'work-sample-03.webp':[3,'Flat roof postcard'],
  'work-sample-04.webp':[2,'Recruiting banner'],
  'work-sample-05.webp':[2,'Roof access sign'],
  'work-sample-06.webp':[4,'Tidewater social post'],
  'work-sample-08.webp':[2,'Roofing services banner'],
  'work-sample-09.webp':[1,'Commercial sales booklet'],
  'work-sample-10.webp':[3,'Services postcard'],
  'work-sample-11.webp':[3,'Roof maintenance flyer'],
  'work-sample-12.webp':[3,'Letterhead and envelope'],
  'work-sample-13.webp':[1,'Multifamily roof care'],
  'work-sample-14.webp':[2,'Trade show banner'],
  'roofing-campaign-81f034a84e.webp':[4,'Leak Alert app'],
  'work-sample-17.webp':[1,'Texas Roof Repair booklet'],
  'social-creative-692194c75a.webp':[4,'Gutter guard social post'],
  'work-sample-19.webp':[3,'Recruitment flyer'],
  'work-sample-20.webp':[1,'Leak Alert booklet'],
  'brand-design-65f834a281.webp':[2,'Mack Kirk workwear'],
  'work-sample-23.webp':[1,'App user guide']
 };
 const el=(tag,cl,txt)=>{
   const node=document.createElement(tag);
   if(cl)node.className=cl;
   if(txt)node.textContent=txt;
   return node;
 };
 const btn=(cl,label)=>{const node=el('button',cl,label);node.type='button';return node};
 function activate() {
   const area=document.querySelector('#work-samples .work-grid');
   if(!area||area.hasAttribute('data-gsw')||!window.HTMLDialogElement||!HTMLDialogElement.prototype.showModal)return;
   const records=[];
   for (const box of area.querySelectorAll('.work-card')){
     const img=box.querySelector('.work-image img'),tag=box.querySelector('.ph-label');
     if(!img||!img.alt||!tag)return;
     const url=new URL(img.getAttribute('src'),location.href);
     if(url.origin!==location.origin)return;
     const file=url.pathname.split('/').pop();
     if(!Object.prototype.hasOwnProperty.call(items,file))return;
     const [category,title]=items[file];
     records.push({box,img,tag,file,category,title});
   }
   if(records.length!==20||new Set(records.map(entry=>entry.file)).size!==20)return;
   area.setAttribute('data-gsw','ready');
   area.id=area.id||'gsw-portfolio';
   const tray=el('div','gsw-filter'),count=el('span');
   tray.setAttribute('role','group');
   tray.setAttribute('aria-label','Filter work samples');
   count.setAttribute('role','status');
   count.setAttribute('aria-atomic','true');
   let shown=records,current=0,opener=null;
   const filters=['All work','Booklets','Signs & gear','Print & mail','Digital'].map((label,index)=>{
     const control=btn('',label);
     control.setAttribute('aria-pressed',String(index===0));
     control.setAttribute('aria-controls',area.id);
     control.addEventListener('click',()=>{
       filters.forEach(b=>b.setAttribute('aria-pressed',String(b===control)));
       shown=records.filter(entry=>index===0||entry.category===index);
       for (const entry of records)entry.box.hidden=!shown.includes(entry);
       count.textContent=shown.length+' of '+records.length+' examples';
     });
     tray.append(control);return control;
   });
   count.textContent=records.length+' examples';tray.append(count);
   area.before(tray);
   const modal=el('dialog','gsw-dialog'),head=el('div','gsw-top'),picture=el('div','gsw-middle'),foot=el('div','gsw-bottom');
   modal.id='gs-work-zoom';
   const title=el('h2'),close=btn('gsw-close','Close ×'),back=btn('','Previous'),next=btn('','Next'),number=el('span');
   title.id='gsw-label';
   modal.setAttribute('aria-labelledby',title.id);
   close.setAttribute('aria-label','Close example');
   number.setAttribute('role','status');
   number.setAttribute('aria-atomic','true');
   head.append(title,close);foot.append(back,number,next);
   modal.append(head,picture,foot);document.body.append(modal);
   const show=i=>{
     current=(i+shown.length)%shown.length;
     const entry=shown[current],image=entry.img.cloneNode(false);
     image.removeAttribute('id');image.loading='eager';image.decoding='async';
     title.textContent=entry.title;
     number.textContent=(current+1)+' of '+shown.length;
     number.setAttribute('aria-label',entry.title+', '+number.textContent);
     picture.replaceChildren(image);
     modal.scrollTop=0;
   };
   for (const entry of records){
     const button=btn('gsw-open',entry.title);
     button.setAttribute('aria-haspopup','dialog');
     button.setAttribute('aria-label',entry.title+', open example');
     button.addEventListener('click',()=>{
       if(modal.open||!shown.includes(entry))return;
       opener=button;show(shown.indexOf(entry));
       modal.showModal();close.focus({preventScroll:true});
     });
     entry.tag.replaceChildren(button);
   }
   back.addEventListener('click',()=>show(current-1));
   next.addEventListener('click',()=>show(current+1));
   close.addEventListener('click',()=>modal.close());
   modal.addEventListener('keydown',e=>{
     if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
     if(e.key==='ArrowRight'){e.preventDefault();show(current+1)}
     if(e.key==='ArrowLeft'){e.preventDefault();show(current-1)}
   });
   modal.addEventListener('click',e=>{
     if(e.target!==modal)return;
     const b=modal.getBoundingClientRect();
     if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close();
   });
   modal.addEventListener('close',()=>{
     picture.replaceChildren();
     if(opener&&opener.isConnected)opener.focus({preventScroll:true});
     opener=null;
   });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',activate,{once:true});else activate();
})();
