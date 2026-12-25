
(()=>{
 const scope=document.querySelector('#gain-edition');if(!scope)return;
 const el=id=>scope.querySelector('#'+id),number=n=>n.toLocaleString('en-US');
 function options(name,update){
  const controls=[...scope.querySelectorAll('['+name+']')];
  const set=i=>{controls.forEach((btn,index)=>btn.setAttribute('aria-pressed',String(index===i)));update(controls[i].getAttribute(name))};
  controls.forEach((b,i)=>{
    b.addEventListener('click',()=>set(i));
    b.addEventListener('keydown',e=>{
     const n=controls.length,idx={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
     if(!Number.isInteger(idx))return;e.preventDefault();set(idx);controls[idx].focus();
    });
  });
 }
 options('data-change',k=>{
  const after=k==='after';
  el('path-result').textContent=after?'cedarpeak.example / metal-repair':'cedarpeak.example / services';
  el('title-result').textContent=after?'Metal roof repairs in Kelowna':'Our services';
  el('desc-result').textContent=after?'See how Cedar & Peak handles loose flashing and leaking seams. Ask for an inspection in your neighborhood.':'Welcome to our website. Contact us to learn more about our professional roofing services.';
 });
 options('data-role-demo',k=>{
  let office=k==='office';
  el('job-title').textContent=office?'Review the garage photos':'Check the garage flashing';
  el('job-summary').textContent=office?'Job 014 · Awaiting office review':'Two photos attached · Ready for review';
  el('job-detail').textContent=office?'The office checks the photos and decides who should follow up.':'A crew member checks the notes before handing the job to the office.';
  el('demo-job').classList.toggle('office',office);
 });
 if(el('design-try')){
  const hours=el('design-try'),cost=el('design-budget'),rate=Number(cost.dataset.rate);
  hours.addEventListener('input',()=>{let n=Number(hours.value);el('design-time').textContent=n+(n===1?' hour':' hours');cost.textContent='US$'+number(n*rate)+' once';hours.setAttribute('aria-valuetext',el('design-time').textContent+' · '+cost.textContent)});
 }
 if(el('material-area')){
  const input=el('material-area');
  const draw=()=>{let area=Number(input.value);el('area-copy').textContent=number(area)+' sq ft';el('result-copy').textContent=number(Math.ceil(area*33/1000))+' example bundles';scope.querySelector('.bundle-bars span').style.width=(area/50)+'%';input.setAttribute('aria-valuetext',el('area-copy').textContent)};
  input.addEventListener('input',draw);draw();
 }
 if(el('gs-example'))el('gs-example').addEventListener('change',e=>{el('gs-example-value').textContent=Math.ceil(Number(e.target.value)*33/1000)+' example bundles'});
})();

