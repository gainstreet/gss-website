(() => {
 const stage=document.querySelector('#work .studio-stage');
 const light=document.querySelector('#gs-proofview');
 const space=light.querySelector('.gs-proof-body'), heading=light.querySelector('strong');
 const grow=light.querySelector('#gs-size');
 let original;
 function fit(){
   space.classList.remove('gs-full');space.scrollTop=0;space.scrollLeft=0;grow.textContent='Actual size';
   grow.setAttribute('aria-pressed','false');
 }
 function show(img,title){
   const duplicate=document.createElement('img');
   duplicate.alt=img.alt;
   duplicate.src=img.currentSrc || img.src;
   heading.textContent=title;
   original=document.activeElement;
   space.replaceChildren(duplicate);
   fit();light.showModal();
   light.querySelector('#gs-dismiss').focus({preventScroll:true});
 }
 document.querySelectorAll('#work [data-proof]').forEach(b=>b.addEventListener('click',()=>{
   show(b.querySelector('img'),b.dataset.title);
 }));
 const enlarge=stage.querySelector('.gs-expand');
 enlarge.addEventListener('click',()=>{
   const shown=stage.querySelector('[data-piece][aria-hidden=false] img');
   if(shown)show(shown,document.querySelector('#studio-name').textContent);
 });
 grow.addEventListener('click',()=>{
   if(space.classList.contains('gs-full'))return fit();
   space.classList.add('gs-full');grow.textContent='Fit image';grow.setAttribute('aria-pressed','true');
   space.scrollTop=0;space.scrollLeft=Math.max(0,(space.scrollWidth-space.clientWidth)/2);
 });
 light.querySelector('#gs-dismiss').addEventListener('click',()=>light.close());
 light.addEventListener('click',e=>{
   if(e.target!==light)return;
   const b=light.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)light.close();
 });
 light.addEventListener('close',()=>{space.replaceChildren();if(original)original.focus({preventScroll:true})});
})();
