
(()=>{
 const host=document.querySelector('#gain-edition');
 if(!host)return;
 const items=[...host.querySelectorAll('[data-situation]')],panes=[...host.querySelectorAll('[data-case]')];
 function select(i){
   items.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===i)));
   panes.forEach((box,n)=>box.hidden=n!==i);
 }
 items.forEach((b,n)=>{
   b.addEventListener('click',()=>select(n));
   b.addEventListener('keydown',ev=>{
     const idx={ArrowRight:(n+1)%items.length,ArrowLeft:(n-1+items.length)%items.length,Home:0,End:items.length-1}[ev.key];
     if(!Number.isInteger(idx))return;
     ev.preventDefault();items[idx].focus();select(idx);
   });
 });
})();

