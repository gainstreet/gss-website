// Address -> building outline on an aerial photo -> pitch and 3D roof, inside the Kanga planner.
// Loaded the first time a visitor uses the address box. Calls public services only, on request:
//   SEMCOG       address search and 2024 building outlines (licence needs the copyright line shown under the photo)
//   USGS         aerial photos, public domain (USDA NAIP)
//   USGS 3DEP    LiDAR, read in roof-reader.js
// Nothing is sent to Kanga Roof or Gain Street, and nothing is stored.
import{metres,localise,planArea,inside,edgeDistance,SQFT,toMerc,fromMerc,surveysFor}from'./roof-reader.js'

const GIS='https://gis.semcog.org/server/rest/services/'
const $=id=>document.getElementById(id),still=matchMedia('(prefers-reduced-motion: reduce)'),NS='http://www.w3.org/2000/svg'
const PHOTOS='usgs'
const planner=window.roofPlanner,number=n=>n.toLocaleString('en-US')
let run=0,home=null,job=null,aerial=null,moved=false

async function ask(path,params,ms=14000){
 const r=await fetch(GIS+path+'?'+new URLSearchParams(params),{signal:AbortSignal.timeout(ms),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'})
 if(!r.ok)throw Error('HTTP '+r.status)
 const d=await r.json();if(d.error)throw Error(d.error.message);return d
}
function say(text,problem=false){const s=$('hf-status');s.textContent=text;s.classList.toggle('problem',problem)}
const busy=on=>{$('hf-go').setAttribute('aria-busy',on);$('hf-go').textContent=on?'Finding…':'Find my home'}

// ---------- address ----------
const SHORT={STREET:'ST',AVENUE:'AVE',AV:'AVE',ROAD:'RD',DRIVE:'DR',LANE:'LN',COURT:'CT',CIRCLE:'CIR',BOULEVARD:'BLVD',PLACE:'PL',PARKWAY:'PKWY',HIGHWAY:'HWY',TERRACE:'TER',TRAIL:'TRL',SQUARE:'SQ',CRESCENT:'CRES',NORTH:'N',SOUTH:'S',EAST:'E',WEST:'W',NORTHEAST:'NE',NORTHWEST:'NW',SOUTHEAST:'SE',SOUTHWEST:'SW',MT:'MOUNT',TOWNSHIP:'TWP'}
const TYPES=new Set(['ST','AVE','RD','DR','LN','CT','CIR','BLVD','PL','PKWY','HWY','TER','TRL','SQ','CRES','WAY','RUN','PATH','LOOP','ROW','PASS','XING','CV','PT']),SIDES=new Set(['N','S','E','W','NE','NW','SE','SW'])
const words=s=>s.toUpperCase().replace(/[.#]/g,' ').split(/[\s]+/).filter(Boolean).map(w=>SHORT[w]||w)
// The search will quietly swap East for West or fix a street name, so check what was typed before trusting a match
export function sameAddress(typed,match){
 const[street,...tail]=typed.split(','),t=words(street),[ms,mc='',mz='']=match.split(','),m=words(ms)
 if(t[0]!==m[0])return false
 const type=TYPES.has(m.at(-1))?m.at(-1):'',name=m.slice(1).filter((w,i,a)=>!(i===a.length-1&&w===type)&&!SIDES.has(w)),sides=m.slice(1).filter(w=>SIDES.has(w))
 let last=0;for(const w of name){const i=t.indexOf(w,1);if(i<0)return false;last=Math.max(last,i)}
 const next=t[last+1];if(type&&next&&TYPES.has(next)&&next!==type)return false
 const said=t.slice(1,last+3).filter(w=>SIDES.has(w));if(said.some(w=>!sides.includes(w))||sides.some(w=>!said.includes(w)))return false
 const place=words(tail.join(' ')).filter(w=>!['MI','MICHIGAN','USA','US'].includes(w)),city=words(mc)
 return place.every(w=>/^\d{5}(-\d+)?$/.test(w)?w.slice(0,5)===mz.trim():city.includes(w)||w==='TWP')
}
const tidy=s=>{const[a,b='',c='']=s.split(',').map(x=>x.trim()),cap=x=>x.toLowerCase().replace(/\b[a-z]/g,l=>l.toUpperCase()).replace(/\b(Ne|Nw|Se|Sw)\b/g,w=>w.toUpperCase());return cap(a)+(b?', '+cap(b):'')+(c?' '+c:'')}
async function geocode(text){
 const d=await ask('terra_addresses/GeocodeServer/findAddressCandidates',{SingleLine:text,outSR:4326,outFields:'Match_addr,Addr_type,building_id',maxLocations:8,f:'json'}),seen=new Set
 return(d.candidates||[]).filter(c=>c.score>=75&&c.attributes.Addr_type==='PointAddress'&&!seen.has(c.attributes.Match_addr)&&seen.add(c.attributes.Match_addr)).slice(0,5)
  .map(c=>({label:tidy(c.attributes.Match_addr),lon:c.location.x,lat:c.location.y,id:c.attributes.building_id,exact:sameAddress(text,c.attributes.Match_addr),whole:words(text.split(',')[0]).join(' ').startsWith(words(c.attributes.Match_addr.split(',')[0]).join(' '))}))
}
export async function search(text,sample=''){
 clear(true);const me=++run;busy(true);say('Looking up that address…')
 try{
  const hits=await geocode(text);if(me!==run)return
  if(!hits.length)return say('We couldn’t find that address in Southeast Michigan. Check the street number and city, or enter your measurements below.',true)
  let exact=hits.filter(h=>h.exact);if(exact.length>1){const most=Math.max(...exact.filter(h=>h.whole).map(h=>h.label.split(',')[0].length),0);exact=exact.filter(h=>h.whole&&h.label.split(',')[0].length===most)}
  if(exact.length===1)return await open({...exact[0],sample},me)
  say(hits.length===1?'Did you mean this address?':'Which one is yours?');options(hits,h=>{const me=++run;options([]);busy(true);open(h,me).finally(()=>me===run&&busy(false))})
 }catch(e){if(me===run)say('The address search isn’t responding right now. Try again in a minute, or enter your measurements below.',true)}
 finally{if(me===run)busy(false)}
}
function options(list,pick){
 if(list.length)$('hf-credit').hidden=false
 const box=$('hf-options');box.replaceChildren(...list.map(h=>{const b=document.createElement('button');b.type='button';b.textContent=h.label;b.onclick=()=>pick(h);return b}));box.hidden=!list.length
 if(list.length)box.firstChild.focus()
}

// ---------- outline ----------
function shape(f){
 const g=f.geometry;if(!g)return null
 const rings=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(p=>p[0]),o=rings[0][0],size=r=>planArea(localise(r,o)),ring=rings.sort((a,b)=>size(b)-size(a))[0].slice()
 if(ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1])ring.pop()
 return ring.length>2?{id:f.properties.building_id,ring}:null
}
const outFields='building_id',base={outFields,outSR:4326,geometryPrecision:8,f:'geojson'}
async function open(hit,me){
 say('Found '+hit.label+'. Loading its outline…')
 let list
 try{
  list=(await ask('Hosted/Buildings_2024/FeatureServer/2/query',{...base,where:'demolished IS NULL',geometry:hit.lon+','+hit.lat,geometryType:'esriGeometryPoint',inSR:4326,distance:80,units:'esriSRUnit_Meter',spatialRel:'esriSpatialRelIntersects',resultRecordCount:80})).features.map(shape).filter(Boolean)
  if(hit.id&&!list.some(b=>b.id===hit.id))list.push(...(await ask('Hosted/Buildings_2024/FeatureServer/2/query',{...base,where:'demolished IS NULL AND building_id='+Number(hit.id)})).features.map(shape).filter(Boolean))
 }catch(e){if(me===run)say('We found the address, but its outline didn’t load. Try again, or enter your measurements below.',true);return}
 if(me!==run)return
 const linked=list.find(b=>b.id===hit.id),o=[hit.lon,hit.lat]
 const near=list.map(b=>{const r=localise(b.ring,o);return{b,d:inside(0,0,r)?0:edgeDistance(0,0,r),m:planArea(r)}}).filter(n=>n.d<26&&n.m>42&&n.m<1850).sort((a,b)=>a.d-b.d)
 const guess=!linked&&near.length&&(near.length===1||near[1].d-near[0].d>=6)?near[0].b:null
 if(!linked&&!near.length)return say('We found the address, but there’s no building outline for it yet. Enter your measurements below.',true)
 aerial??=new Aerial($('roofAerial'))
 home=null;moved=false
 $('hf-credit').hidden=false
 aerial.show(o,list,linked||guess)
 tabs(true);view('aerial');bring()
 if(linked)settle(linked,hit)
 else if(guess){aerial.confirm(()=>settle(guess,hit));say('We think this is '+hit.label+'. Is it the right building?')}
 else{aerial.pick();say('Tap your home on the photo.')}
 aerial.onpick=b=>settle(b,hit)
}
function settle(b,hit){
 home={...b,hit,first:b.ring};const feet=sqft(b.ring)
 if(feet<100||feet>1e6){home=null;return say('That outline doesn’t look like a home roof. Enter your measurements below.',true)}
 aerial.select(b);planner.start(feet,from('The 6/12 pitch is an example until the survey loads.'));$('homeFinder').classList.add('found');scan()
}
const middle=r=>{const x=r.map(p=>p[0]),y=r.map(p=>p[1]);return[(Math.min(...x)+Math.max(...x))/2,(Math.min(...y)+Math.max(...y))/2]}
const sqft=r=>Math.round(planArea(localise(r,middle(r)))*SQFT)
const place=()=>home.hit.sample||home.hit.label
const from=extra=>'Footprint estimated from the public building outline for '+place()+'.'+(extra?' '+extra:'')
function bring(){const f=$('homeFinder'),m=$('roofModel').getBoundingClientRect();if(m.bottom>innerHeight||f.getBoundingClientRect().top<0)f.scrollIntoView({block:'start',behavior:still.matches?'auto':'smooth'})}

// ---------- LiDAR ----------
function stop(){if(job){job.w.terminate();clearTimeout(job.clock);job=null}}
export function clear(keepInput=false){
 run++;stop();home=null;moved=false
 if(!keepInput)$('hf-address').value=''
 planner.clearLookup()
 if(aerial){
  aerial.o=aerial.home=aerial.yes=aerial.onpick=null;aerial.list=[]
  aerial.svg.replaceChildren();aerial.bar.replaceChildren();aerial.tiles.replaceChildren();aerial.imgs?.clear();aerial.progress(0)
 }
 $('hf-how-text').textContent='';$('hf-how').open=false;$('hf-photo').textContent=''
 $('roofScan').width=$('roofScan').width
 $('homeFinder').classList.remove('found');tabs(false);view('model');options([]);say('');busy(false);$('hf-how').hidden=true;$('hf-credit').hidden=true;window.showRoofScan(null)}
function scan(){
 const first=home.roof;home.paint=home.roof=null
 stop();window.showRoofScan(null);$('hf-how').hidden=true;$('hf-credit').hidden=false;tab3d(false)
 say(first?'Footprint updated to about '+number(sqft(home.ring))+' sq ft. Redrawing the 3D roof…':'Found '+place()+'. Reading the pitch from USGS LiDAR…')
 let w;const failed=why=>{if(job?.w!==w)return;stop();if(first){planner.set({note:from('Pitch estimated from USGS LiDAR flown '+first.when+'.')});tabs(true);return say('Footprint updated to about '+number(sqft(home.ring))+' sq ft. We kept the pitch from the first scan. The 3D view shows an example shape because this outline doesn’t match the survey.')}const y=why.year?' '+why.year:'';say(place()+': about '+number(sqft(home.ring))+' sq ft of footprint. '+(
   why.kind==='new'?'The'+y+' LiDAR survey shows no roof here, so this building may be newer. Choose its pitch below.':
   why.kind==='weak'?'Trees or a complex shape hid this roof from the'+y+' LiDAR survey. Choose its pitch below.':'The LiDAR survey didn’t load. Choose the pitch below.'));tabs(true)}
 try{w=window.__roofWorker?window.__roofWorker():new Worker(new URL('./roof-reader.js',import.meta.url),{type:'module'})}catch(e){job={w:{terminate(){}}};w=job.w;return failed({})}
 job={w,clock:setTimeout(()=>failed({}),24000)}
 w.onerror=()=>failed({})
 w.onmessage=({data})=>{
  if(job?.w!==w)return
  if('done'in data)return aerial.progress(data.total?data.done/data.total:0)
  if(data.error)return failed({})
  const r=data.roof,year=r.flown?.slice(0,4)
  if(!r.ok)return failed({kind:r.why==='sparse'||r.why==='empty'?'new':'weak',year:r.why==='empty'?'':year})
  stop();finish(r)
 }
 w.postMessage({outline:home.ring,origin:middle(home.ring),surveys:surveysFor(home.id)})
}
function finish(r){
 const when=r.flown?new Date(r.flown+'T12:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'}):'',year=r.flown?.slice(0,4)||''
 const pitch=planner.pitches.reduce((a,b)=>Math.abs(b-r.pitch)<Math.abs(a-r.pitch)?b:a),name=pitch?pitch+'/12':'flat',kept=planner.set({pitch,note:from('Pitch estimated from USGS LiDAR flown '+when+'.')})
 home.roof={r,pitch,feet:sqft(home.ring),year,when}
 const part=r.low?0:r.flat
 say(place()+': about '+number(home.roof.feet)+' sq ft of footprint, '+(pitch?(r.even?'':'averaging ')+name+' pitch':'flat or nearly flat')+'. '+(part>.12?'Part of it is nearly flat. ':'')+(kept?'Survey flown '+when+'.':'We kept the pitch you chose.'))
 $('hf-how').hidden=false
 $('hf-how-text').textContent='We matched the building outline to '+number(r.points)+' laser points from a USGS survey flown in '+when+', then fitted '+(r.facets.length===1?'one roof slope':r.facets.length+' roof slopes')+' to them. They cover '+Math.round(r.coverage*100)+'% of the outline. '+(r.even?'Pitch is the most common slope, rounded. ':'Slopes vary on this roof, so the pitch is the average that gives the same total area, rounded. ')+'An addition, a new roof or trees can change the result, so ask Kanga Roof to confirm it. Detached garages usually aren’t in the outline, so add one as another section. Walls in the 3D view are illustrative.'
 home.paint=painter($('roofScan'),r.surface);tab3d(true);sync()
 const go=()=>{if(!moved&&!still.matches&&home?.roof?.r===r)view('model',true)}
 if(still.matches)sync();else setTimeout(go,1500)
}
// show the scanned roof only while the numbers still describe it
function sync(){
 const s=planner.sections(),h=home?.roof,live=!!h&&s[0]&&s[0].feet===h.feet&&s[0].pitch===h.pitch
 window.showRoofScan(live?home.paint:null)
 if(live){$('roofState').textContent='Your roof';$('roofCount').textContent=(h.pitch?h.pitch+'/12 pitch':'Flat')+(s.length>1?' · main roof':'');$('roofHint').textContent='Drag to rotate · Roof from '+h.year+' LiDAR · Walls illustrative'}
 else $('roofHint').textContent='Drag to rotate · Illustrative shape only'
}
document.addEventListener('roofupdate',sync)

// ---------- panel tabs ----------
const tabs=on=>{$('rm-tabs').hidden=!on}
const tab3d=ready=>$('tab-model').classList.toggle('ready',ready)
export function view(which,reveal){
 for(const[k,p,t]of[['aerial','roofAerial','tab-aerial'],['model','roofView','tab-model']]){const on=k===which;$(p).classList.toggle('off',!on);$(t).setAttribute('aria-selected',on);$(t).tabIndex=on?0:-1}
 if(which==='aerial')aerial?.draw();else{if(reveal&&home?.paint)home.paint.reveal();window.redrawRoof?.()}
}
for(const[k,o]of[['aerial','model'],['model','aerial']]){$('tab-'+k).onclick=()=>{moved=true;view(k,k==='model')};$('tab-'+k).onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();moved=true;view(o,o==='model');$('tab-'+o).focus()}}}

// ---------- aerial photo ----------
class Aerial{
 constructor(el){
  this.el=el
  el.innerHTML='<div class="hf-tiles" aria-hidden="true"></div><svg class="hf-over" xmlns="'+NS+'"></svg><div class="hf-zoom"><button type="button" aria-label="Zoom in">+</button><button type="button" aria-label="Zoom out">−</button><button type="button" aria-label="Center on the home"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button></div><div class="hf-bar2"></div><span class="hf-scan" aria-hidden="true"></span>'
  this.tiles=el.querySelector('.hf-tiles');this.svg=el.querySelector('.hf-over');this.bar=el.querySelector('.hf-bar2');this.line=el.querySelector('.hf-scan')
  const[a,b,c]=el.querySelectorAll('.hf-zoom button');a.onclick=()=>this.zoom(1.4);b.onclick=()=>this.zoom(1/1.4);c.onclick=()=>{this.fit();this.draw()}
  this.svg.onpointerdown=e=>this.down(e);new ResizeObserver(()=>{if(this.o&&!el.classList.contains('off'))this.draw()}).observe(el)
 }
 get w(){return this.el.clientWidth||320}get h(){return this.el.clientHeight||320}
 show(o,list,b){this.o=o;this.m=metres(o[1]);this.list=list.map(q=>({...q,p:localise(q.ring,o)}));this.source=PHOTOS;this.bad=0;this.tiles.replaceChildren();this.imgs=new Map;this.mode='view';this.home=null;if(b)this.home={...b,p:localise(b.ring,o)};this.fresh=true;this.fit();this.tools();this.draw()}
 select(b){this.mode='view';this.home={...b,p:localise(b.ring,this.o)};this.fresh=true;this.fit();this.tools();this.draw()}
 fit(){const p=this.home?.p||[[-22,-22],[22,22]],x=p.map(q=>q[0]),y=p.map(q=>q[1]);this.x=(Math.min(...x)+Math.max(...x))/2;this.y=(Math.min(...y)+Math.max(...y))/2;this.s=Math.max(1.6,Math.min(17,Math.min(this.w*.5/(Math.max(...x)-Math.min(...x)),this.h*.5/(Math.max(...y)-Math.min(...y)))))}
 zoom(k){moved=true;this.s=Math.max(1.6,Math.min(24,this.s*k));this.draw()}
 px(q){return[this.w/2+(q[0]-this.x)*this.s,this.h/2-(q[1]-this.y)*this.s]}
 at(e){const r=this.el.getBoundingClientRect();return[(e.clientX-r.left-this.w/2)/this.s+this.x,-(e.clientY-r.top-this.h/2)/this.s+this.y]}
 back(){return this.home.p.map(q=>[this.o[0]+q[0]/this.m.mx,this.o[1]+q[1]/this.m.my])}
 photo(){
  const z=16,n=2**z,W=2*Math.PI*6378137,corner=(sx,sy)=>{const q=[(sx-this.w/2)/this.s+this.x,-(sy-this.h/2)/this.s+this.y],m=toMerc(this.o[0]+q[0]/this.m.mx,this.o[1]+q[1]/this.m.my);return[(m[0]/W+.5)*n,(.5-m[1]/W)*n]}
  const a=corner(0,0),b=corner(this.w,this.h),keep=new Set
  for(let i=Math.floor(a[0]);i<=Math.floor(b[0]);i++)for(let j=Math.floor(a[1]);j<=Math.floor(b[1]);j++){
   const k=[this.source,z,j,i].join('/');keep.add(k)
   if(!this.imgs.has(k)){const im=new Image;im.alt='';im.decoding='async';im.referrerPolicy='no-referrer';im.draggable=false
    im.onload=()=>im.classList.add('on');im.onerror=()=>{im.remove()}
    im.src=`https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${z}/${j}/${i}`
    this.imgs.set(k,im);this.tiles.append(im)}
   const im=this.imgs.get(k),nw=fromMerc((i/n-.5)*W,(.5-j/n)*W),se=fromMerc(((i+1)/n-.5)*W,(.5-(j+1)/n)*W),p=this.px([(nw[0]-this.o[0])*this.m.mx,(nw[1]-this.o[1])*this.m.my]).map(Math.round),q=this.px([(se[0]-this.o[0])*this.m.mx,(se[1]-this.o[1])*this.m.my]).map(Math.round)
   im.style.cssText=`left:${p[0]}px;top:${p[1]}px;width:${q[0]-p[0]}px;height:${q[1]-p[1]}px`
  }
  for(const[k,im]of this.imgs)if(!keep.has(k)&&!k.startsWith('sharp')){if(im.classList.contains('on')&&k.startsWith(this.source)&&this.imgs.size<40)im.style.width=0;else{im.remove();this.imgs.delete(k)}}
  this.sharp()
  $('hf-photo').textContent='Aerial photo: USGS and USDA NAIP.'
 }
 sharp(){ // one public-domain NAIP picture over the quick, blurry tiles
  const k='sharp',half=70;let im=this.imgs.get(k)
  if(!im){const c=toMerc(...this.o),f=half/Math.cos(this.o[1]*Math.PI/180);im=new Image;im.alt='';im.referrerPolicy='no-referrer';im.draggable=false;im.onload=()=>im.classList.add('on');im.style.zIndex=1
   im.onerror=()=>{if(!im.again)setTimeout(()=>{if(!im.isConnected)return;im.again=true;im.src+='&retry=1'},1500)} // this service sometimes answers 502
   im.src='https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?'+new URLSearchParams({bbox:[c[0]-f,c[1]-f,c[0]+f,c[1]+f].join(),bboxSR:3857,imageSR:3857,size:'900,900',format:'jpg',interpolation:'RSP_CubicConvolution',f:'image'});this.imgs.set(k,im);this.tiles.append(im)}
  const p=this.px([-half,half]),q=this.px([half,-half]);Object.assign(im.style,{left:p[0]+'px',top:p[1]+'px',width:q[0]-p[0]+'px',height:q[1]-p[1]+'px'})
 }
 draw(){if(!this.o)return;this.photo();this.over()}
 over(){
  const{w,h}=this,path=p=>'M'+p.map(q=>this.px(q).map(v=>v.toFixed(1)).join()).join('L')+'Z',el=(t,a,txt)=>{const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(txt!=null)n.textContent=txt;return n},out=[]
  this.svg.setAttribute('viewBox',`0 0 ${w} ${h}`)
  if(this.home)out.push(el('path',{d:`M0 0H${w}V${h}H0Z`+path(this.home.p),'fill-rule':'evenodd',class:'hf-dim'}))
  if(this.mode==='pick')this.list.forEach(b=>{if(b.id===this.home?.id)return;const c=this.px(centre(b.p));if(c[0]<0||c[1]<0||c[0]>w||c[1]>h)return
   const n=el('path',{d:path(b.p),class:'hf-near',tabindex:0,role:'button','aria-label':'Choose the building of about '+number(sqft(b.ring))+' square feet, '+compass(centre(b.p),[this.x,this.y])});n.onclick=()=>this.choose(b);n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();this.choose(b)}};out.push(n)})
  if(this.home){
   const d=path(this.home.p);out.push(el('path',{d,class:'hf-case'}));const line=el('path',{d,class:'hf-home',pathLength:1});if(this.fresh&&!still.matches)line.classList.add('trace');out.push(line);this.fresh=false
   const c=this.px(centre(this.home.p)),text=number(sqft(this.back()))+' sq ft',tw=text.length*7.6+22
   if(this.mode!=='edit')out.push(el('rect',{x:c[0]-tw/2,y:c[1]-15,width:tw,height:30,rx:6,class:'hf-tag'}),el('text',{x:c[0],y:c[1]+5,class:'hf-text'},text))
   else{
    this.home.p.forEach((q,i)=>{const r=this.home.p[(i+1)%this.home.p.length],m=this.px([(q[0]+r[0])/2,(q[1]+r[1])/2]);if(Math.hypot(q[0]-r[0],q[1]-r[1])*this.s>46)out.push(el('circle',{cx:m[0],cy:m[1],r:5,class:'hf-mid','data-mid':i}))})
    this.home.p.forEach((q,i)=>{const p=this.px(q),n=el('circle',{cx:p[0],cy:p[1],r:9,class:'hf-corner',tabindex:0,role:'button','data-i':i,'aria-label':'Corner '+(i+1)+' of '+this.home.p.length+'. Arrow keys move it one foot'});n.onkeydown=e=>this.key(e,i);out.push(n)})
   }
  }
  const at=document.activeElement?.dataset?.i;this.svg.replaceChildren(...out);if(at!=null)this.svg.querySelector('[data-i="'+at+'"]')?.focus({preventScroll:true})
 }
 tools(){
  const b=(t,f,c='')=>{const n=document.createElement('button');n.type='button';n.textContent=t;n.className=c;n.onclick=f;return n},note=t=>{const s=document.createElement('span');s.textContent=t;return s}
  this.bar.replaceChildren(...(this.mode==='pick'?[note('Tap the right building'),...(this.home?[b('Cancel',()=>{this.mode='view';this.tools();this.over()})]:[])]
   :this.mode==='edit'?[note('Drag a corner, or a small dot to add one'),b('Reset',()=>this.reset()),b('Done',()=>this.done(),'go')]
   :this.mode==='confirm'?[b('Yes, that’s it',()=>this.yes(),'go'),b('No, pick another',()=>this.pick())]
   :this.home?[b('Wrong building?',()=>this.pick()),b('Adjust corners',()=>this.edit())]:[]))
 }
 confirm(yes){this.mode='confirm';this.yes=()=>{this.mode='view';this.tools();yes()};this.tools();this.over()}
 pick(){moved=true;this.mode='pick';this.s=Math.min(this.s,Math.min(this.w,this.h)/62);this.tools();this.draw();say('Tap the right building on the photo.')}
 choose(b){this.onpick(b)}
 edit(){moved=true;this.mode='edit';this.s=Math.min(24,this.s*1.15);this.tools();this.draw();say('Drag the corners to match your roof’s edges, then choose Done.')}
 reset(){this.home.p=localise(home.first,this.o);this.over()}
 done(){this.mode='view';this.tools();home.ring=this.back();this.over();planner.set({feet:sqft(home.ring),note:from()});scan()}
 key(e,i){const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!d)return;e.preventDefault();const p=this.home.p.slice(),k=e.shiftKey?1.524:.3048;p[i]=[p[i][0]+d[0]*k,p[i][1]+d[1]*k];if(sound(p)){this.home.p=p;this.over()}}
 progress(f){this.line.style.transform='scaleX('+f+')';this.line.classList.toggle('on',f>0&&f<1)}
 down(e){
  if(!e.isPrimary||e.button)return
  const t=e.target,mid=t.dataset?.mid,start=[e.clientX,e.clientY],x=this.x,y=this.y;let i=t.dataset?.i!=null?+t.dataset.i:null
  if(mid!=null){i=+mid+1;this.home.p.splice(i,0,this.at(e))}
  if(t.classList.contains('hf-near'))return
  const keep=i!=null?this.home.p.map(q=>q.slice()):null;if(mid!=null)keep.splice(i,1)
  if(i!=null)e.preventDefault()
  const move=v=>{if(v.pointerId!==e.pointerId)return;moved=true;if(i!=null){this.home.p[i]=this.at(v);this.over()}else{this.x=x-(v.clientX-start[0])/this.s;this.y=y+(v.clientY-start[1])/this.s;this.draw()}}
  const up=v=>{if(v.pointerId!==e.pointerId)return;removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(i!=null&&!sound(this.home.p)){this.home.p=keep;say('Corners can’t cross. That move was undone.')}this.over()}
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up)
 }
}
const centre=p=>{let a=0,x=0,y=0;for(let i=0,j=p.length-1;i<p.length;j=i++){const c=p[j][0]*p[i][1]-p[i][0]*p[j][1];a+=c;x+=(p[j][0]+p[i][0])*c;y+=(p[j][1]+p[i][1])*c}return[x/(3*a),y/(3*a)]}
const compass=(p,o)=>['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(Math.atan2(p[0]-o[0],p[1]-o[1])/Math.PI*4+8)%8]
function sound(p){ // no crossed edges, and still a usable size
 const n=p.length,turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(n<3||planArea(p)<9)return false
 for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(!i&&j===n-1)continue;const a=p[i],b=p[i+1],c=p[j],d=p[(j+1)%n];if(turn(a,b,c)*turn(a,b,d)<0&&turn(c,d,a)*turn(c,d,b)<0)return false}
 return true
}

// ---------- scanned roof, drawn in the planner's own style ----------
function painter(canvas,S){
 const g=canvas.getContext('2d'),mix=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*Math.max(0,Math.min(1,t)))).join()+')',mid=[(S.box[0]+S.box[2])/2,(S.box[1]+S.box[3])/2],reach=Math.max(...S.ring.map(p=>Math.hypot(p[0]-mid[0],p[1]-mid[1])))
 const at=(p,x,y)=>p[0]*x+p[1]*y+p[2]-S.floor,swatch=(w,h,f)=>{const c=document.createElement('canvas');c.width=w*2;c.height=h*2;const x=c.getContext('2d');x.scale(2,2);f(x);return g.createPattern(c,'repeat')}
 const lines=(x,c,w,d)=>{x.strokeStyle=c;x.lineWidth=w;x.stroke(new Path2D(d))}
 const texture={tiles:()=>swatch(72,36,x=>{x.fillStyle='#ffffff1a';for(const r of[[0,0,36,12],[23,12,18,12],[53,24,19,12]])x.fillRect(...r);x.fillStyle='#051b1d30';for(const r of[[36,0,18,12],[5,12,18,12],[17,24,36,12]])x.fillRect(...r);lines(x,'#a2bfbb70',.7,'M0 1h72M0 13h72M0 25h72');lines(x,'#142425',1.2,'M0 11.5h72M0 23.5h72M0 35.5h72M0 0v12M36 0v12M54 0v12M5 12v12M23 12v12M58 12v12M17 24v12M53 24v12')}),
  metal:()=>swatch(28,28,x=>{lines(x,'#1e302c',2.6,'M3 0v28');lines(x,'#bde0d5',1.1,'M1 0v28')}),roll:()=>swatch(76,38,x=>{lines(x,'#59716588',1.3,'M2 0v38');lines(x,'#f5fff388',.9,'M4 0v38')}),deck:()=>swatch(72,28,x=>lines(x,'#69381399',1,'M0 1h72M2 0v28'))}
 const cache={},pattern=(l,k)=>cache[l+k]??=texture[k](),slope=S.facets.map(f=>{const[a,b]=f.p,n=Math.hypot(a,b),l=Math.hypot(1,a,b);return{a,b,n,normal:[-a/l,-b/l,1/l],u:n>.02?[-b/n,a/n]:[1,0],v:n>.02?[-a/n,-b/n]:[0,-1]}})
 const items=S.cells.map(c=>({c,x:c.p.reduce((s,p)=>s+p[0],0)/c.p.length,y:c.p.reduce((s,p)=>s+p[1],0)/c.p.length})).concat(S.lines.map(l=>({l,x:(l[1][0]+l[2][0])/2,y:(l[1][1]+l[2][1])/2})))
 const E=.62,CE=Math.cos(E),SE=Math.sin(E),far={u:0,up:0,down:0},pad=1.5,B=[[S.box[0]-pad,S.box[1]-pad],[S.box[2]+pad,S.box[1]-pad],[S.box[2]+pad,S.box[3]+pad],[S.box[0]-pad,S.box[3]+pad]]
 for(let i=0;i<24;i++){const c=Math.cos(i*Math.PI/12),s=Math.sin(i*Math.PI/12),see=(x,y,z)=>{x-=mid[0];y-=mid[1];const v=(s*x+c*y)*SE-z*CE;far.u=Math.max(far.u,Math.abs(c*x-s*y));far.up=Math.max(far.up,-v);far.down=Math.max(far.down,v)};B.forEach(p=>see(...p,0));S.cells.forEach(q=>q.p.forEach(p=>see(...p,at(S.facets[q.l].p,...p))))}
 let started=-1e9
 const paint=(angle,split,mat=[])=>{
  const W=canvas.clientWidth,H=canvas.clientHeight,ratio=Math.min(2,devicePixelRatio||1);if(!W||!H)return
  if(canvas.width!==Math.round(W*ratio)||canvas.height!==Math.round(H*ratio)){canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)}
  const age=still.matches?1:Math.min(1,(performance.now()-started)/1500),rise=1-(1-Math.max(0,Math.min(1,(age-.38)/.62)))**3
  const c=Math.cos(angle),s=Math.sin(angle),ce=CE,se=SE,gap=reach*.34,lift=[0,gap*.5,gap].map(v=>v*split),k=Math.min(W*.47/far.u,H*.97/(far.up+far.down+lift[2]*ce)),cy=H*.985-far.down*k
  const P=(x,y,z)=>{x-=mid[0];y-=mid[1];return[W/2+(c*x-s*y)*k,cy+((s*x+c*y)*se-z*ce)*k]},light=(n)=>{const vx=c*n[0]-s*n[1],vy=s*n[0]+c*n[1];return Math.max(0,-.52*vx-.1*vy+.78*n[2])}
  const poly=pts=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath()},fill=(pts,color)=>{poly(pts);g.fillStyle=g.strokeStyle=color;g.lineWidth=.7;g.fill();g.stroke()}
  g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,W,H);g.lineJoin='round'
  const shade=g.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,'#092a2370');shade.addColorStop(.78,'#1b4d3c26');shade.addColorStop(1,'#12382c00');g.save();g.translate(...P(mid[0],mid[1],0));g.scale((reach+2.4)*k,(reach+2.4)*k*se);g.fillStyle=shade;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()
  poly(B.map(p=>P(...p,0)));g.strokeStyle='#809f8d';g.setLineDash([4,4]);g.lineWidth=1;g.stroke();g.setLineDash([])
  g.strokeStyle='#48755e';g.lineWidth=1.3;for(const[x,y]of B)for(const[a,b]of[[.45,0],[0,.45]]){g.beginPath();g.moveTo(...P(x-a,y-b,0));g.lineTo(...P(x+a,y+b,0));g.stroke()}
  if(age<1){g.fillStyle='#e8691a';const up=Math.min(1,age/.36);g.globalAlpha=Math.min(1,age*5);for(const d of S.dots){const p=P(d[0],d[1],(d[2]-S.floor)*up);g.fillRect(p[0]-1,p[1]-1,2.1,2.1)}g.globalAlpha=1}
  if(rise>0){
   items.sort((a,b)=>(s*a.x+c*a.y+(a.l?.35:0))-(s*b.x+c*b.y+(b.l?.35:0)))
   const kind=i=>S.facets[i].rise<2,cover=String(mat[0]||''),flatCover=String(mat[1]||'')
   for(let j=split>.03?0:2;j<3;j++)for(const q of items){
    const z0=lift[j]
    if(q.l){if(j<2)continue;g.strokeStyle=q.l[0]==='ridge'?'#f7efc4':'#152826';g.lineWidth=q.l[0]==='ridge'?1.5:1.1;g.beginPath();g.moveTo(...P(q.l[1][0],q.l[1][1],(q.l[1][2]-S.floor)*rise+z0));g.lineTo(...P(q.l[2][0],q.l[2][1],(q.l[2][2]-S.floor)*rise+z0));g.stroke();continue}
    const{l,p,w}=q.c,F=S.facets[l].p,f=slope[l],low=kind(l)
    if((-F[0]*s-F[1]*c)*ce*rise+se>0){
     const t=(light(f.normal)-.28)/.72,pts=p.map(([x,y])=>P(x,y,at(F,x,y)*rise+z0))
     fill(pts,j===0?mix([176,92,30],[255,178,92],t):j===1?mix([33,50,44],[62,88,78],t):low?(flatCover.includes('EPDM')?mix([44,58,58],[78,97,95],t):flatCover.includes('Modified')?mix([112,124,121],[156,168,164],t):mix([176,196,190],[246,248,238],t)):mix([31,52,51],[112,146,141],t))
     const tex=pattern(l,j===0?'deck':j===1||low?'roll':cover.toLowerCase().includes('metal')?'metal':'tiles'),m=.026,o=mid,A=P(...o,at(F,...o)*rise+z0),U=[o[0]+f.u[0]*m,o[1]+f.u[1]*m],V=[o[0]+f.v[0]*m/Math.hypot(1,f.n),o[1]+f.v[1]*m/Math.hypot(1,f.n)],u=P(...U,at(F,...U)*rise+z0),v=P(...V,at(F,...V)*rise+z0)
     tex.setTransform(new DOMMatrix([u[0]-A[0],u[1]-A[1],v[0]-A[0],v[1]-A[1],...A]));poly(pts);g.fillStyle=tex;g.fill()
    }
    for(const[x1,y1,z1,x2,y2,z2,b,outer]of w){
     const L=Math.hypot(x2-x1,y2-y1),n=[(y2-y1)/L,(x1-x2)/L,0],faces=n[0]*s+n[1]*c>0,a=(z1-S.floor)*rise+z0,d=(z2-S.floor)*rise+z0,foot=(b-S.floor)*rise+(outer?0:z0)
     if(faces){
      if(!outer||j===(split>.03?0:2))fill([P(x1,y1,a),P(x2,y2,d),P(x2,y2,foot),P(x1,y1,foot)],mix([128,152,138],[232,234,221],light(n)*1.5))
      if(outer){const h=Math.min(.28,(z1-S.floor)*.2)*(j===1?.35:1);fill([P(x1,y1,a),P(x2,y2,d),P(x2,y2,d-h),P(x1,y1,a-h)],['#b47235','#243934','#f77b25'][j])}
     }else if(outer&&j===2){g.strokeStyle='#ffb979';g.lineWidth=1.2;g.beginPath();g.moveTo(...P(x1,y1,a));g.lineTo(...P(x2,y2,d));g.stroke()}
    }
   }
  }
  const N=[26,H-24]
  {const wx=Math.sin(S.turn),wy=Math.cos(S.turn),X=c*wx-s*wy,Y=(s*wx+c*wy)*se,q=14/Math.hypot(X,Y||1e-6);g.strokeStyle='#365e4b';g.fillStyle='#234f3c';g.lineWidth=1.6;g.beginPath();g.moveTo(N[0]-X*q*.5,N[1]-Y*q*.5);g.lineTo(N[0]+X*q*.5,N[1]+Y*q*.5);g.stroke();g.beginPath();g.arc(N[0]+X*q*.5,N[1]+Y*q*.5,2.6,0,7);g.fill();g.font='700 11px BodyBarlow,Arial,sans-serif';g.textAlign='center';g.fillText('N',N[0]+X*q*1.25,N[1]+Y*q*1.25+4)}
  if(age<1)requestAnimationFrame(()=>window.redrawRoof?.())
 }
 paint.reveal=()=>{if(!still.matches)started=performance.now()}
 return paint
}

/* License for the bundled laz-perf.js and laz-perf.wasm, copyright Hobu, Inc. and contributors.

                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright [yyyy] [name of copyright owner]

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.

*/
