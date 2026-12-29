// Reads a roof from public data: building outline + USGS 3DEP LiDAR -> slopes, pitch and a drawable surface.
// Loaded only after a visitor searches an address. Runs in a Web Worker; the same file runs in Node for tests.
// Deterministic geometry: no server, no generative model, nothing stored.
const R=6378137,RAD=Math.PI/180
export const metres=lat=>{const a=lat*RAD;return{mx:111412.84*Math.cos(a)-93.5*Math.cos(3*a)+.118*Math.cos(5*a),my:111132.92-559.82*Math.cos(2*a)+1.175*Math.cos(4*a)}}
export const toMerc=(x,y)=>[R*x*RAD,R*Math.log(Math.tan(Math.PI/4+y*RAD/2))]
export const fromMerc=(x,y)=>[x/R/RAD,(2*Math.atan(Math.exp(y/R))-Math.PI/2)/RAD]
export const localise=(ring,o)=>{const{mx,my}=metres(o[1]);return ring.map(p=>[(p[0]-o[0])*mx,(p[1]-o[1])*my])}
export const planArea=P=>{let s=0;for(let i=0,j=P.length-1;i<P.length;j=i++)s+=P[j][0]*P[i][1]-P[i][0]*P[j][1];return Math.abs(s)/2}
export const SQFT=1/.09290304
export function inside(x,y,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[c,d]=P[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)o=!o}return o}
export function edgeDistance(x,y,P){let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[j],[c,d]=P[i],u=c-a,v=d-b,l=u*u+v*v,t=l?Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/l)):0;m=Math.min(m,Math.hypot(x-a-t*u,y-b-t*v))}return m}

// ---------- survey ----------
export const S3='https://s3-us-west-2.amazonaws.com/usgs-lidar-public/'
const W='USGS_LPC_MI_WayneCo_2017_LAS_2018',county=(n,y=2016)=>'USGS_LPC_MI_31Co_'+n+'_'+y+'_LAS_2019'
const O=county('Oakland'),M=county('Macomb'),A=county('Washtenaw'),N=county('Monroe'),C=county('StClair'),L=county('Livingston',2018)
// SEMCOG building ids start with a county digit (8 is Detroit). Neighbours follow for homes near a county line.
export const surveysFor=id=>({1:[W,O,M,A,N],2:[O,W,M,L,A,C],3:[M,O,W,C],4:[A,L,W,N,O],5:[N,W,A],6:[C,M,O],7:[L,O,A],8:[W,O,M]})[String(id)[0]]||[O,W,M,A,C,L,N]
export async function readSurvey(name,box,{get,laz,onProgress=()=>{},maxNodes=12}){
 const base=S3+name+'/',json=async u=>JSON.parse(new TextDecoder().decode(await get(base+u)))
 const [ept,root]=await Promise.all([json('ept.json'),json('ept-hierarchy/0-0-0-0.json')])
 const b=ept.bounds,index={...root},found=[]
 let level=[[0,0,0,0]]
 while(level.length){
  const need=level.map(k=>k.join('-')).filter(k=>index[k]===-1)
  for(const part of await Promise.all(need.map(k=>json('ept-hierarchy/'+k+'.json'))))Object.assign(index,part)
  const next=[]
  for(const [d,x,y,z] of level){
   const key=[d,x,y,z].join('-'),n=index[key];if(!(n>0))continue
   const w=(b[3]-b[0])/2**d,x0=b[0]+x*w,y0=b[1]+y*w,ox=Math.min(box[2],x0+w)-Math.max(box[0],x0),oy=Math.min(box[3],y0+w)-Math.max(box[1],y0)
   if(ox<=0||oy<=0)continue
   found.push({key,n,gain:n*ox*oy/(w*w)})
   for(let i=0;i<8;i++)next.push([d+1,2*x+(i&1),2*y+(i>>1&1),2*z+(i>>2)])
  }
  level=next
 }
 found.sort((p,q)=>q.gain-p.gain)
 const total=found.reduce((s,f)=>s+f.gain,0),pick=[];let sum=0
 for(const f of found){if(pick.length>=maxNodes||sum>total*.965)break;pick.push(f);sum+=f.gain}
 let bytes=0,done=0;const out=pick.map(()=>[])
 onProgress(0,pick.length)
 await Promise.all(pick.map(async(f,i)=>{
  const buf=await get(base+'ept-data/'+f.key+'.laz');bytes+=buf.length
  decode(buf,laz,box,out[i]);onProgress(++done,pick.length)
 }))
 return{points:out.flat(),bytes,nodes:pick.length}
}
function decode(buf,L,box,out){
 const h=new DataView(buf.buffer,buf.byteOffset,buf.byteLength),sx=h.getFloat64(131,true),sy=h.getFloat64(139,true),sz=h.getFloat64(147,true),ox=h.getFloat64(155,true),oy=h.getFloat64(163,true),oz=h.getFloat64(171,true)
 const p=L._malloc(buf.length);L.HEAPU8.set(buf,p);const z=new L.LASZip();let q=0
 try{
  z.open(p,buf.length);const n=z.getCount(),size=z.getPointLength(),fmt=z.getPointFormat();q=L._malloc(size)
  for(let i=0;i<n;i++){
   z.getPoint(q);const v=new DataView(L.HEAPU8.buffer,q,size),x=v.getInt32(0,true)*sx+ox;if(x<box[0]||x>box[2])continue
   const y=v.getInt32(4,true)*sy+oy;if(y<box[1]||y>box[3])continue
   const r=v.getUint8(14),big=fmt>5
   out.push([x,y,v.getInt32(8,true)*sz+oz,big?v.getUint8(16):v.getUint8(15)&31,big?r&15:r&7,big?r>>4:r>>3&7,big?v.getFloat64(22,true):fmt&&fmt!==2?v.getFloat64(20,true):0])
  }
 }finally{if(q)L._free(q);z.delete();L._free(p)}
}
// GPS standard time minus 1e9 seconds, as stored in these surveys
export const flown=pts=>{const t=pts.map(p=>p[6]).filter(v=>v>1e7&&v<1e9).sort((a,b)=>a-b);return t.length<20?null:new Date(Date.UTC(1980,0,6)+(t[t.length>>1]+1e9)*1000)}

// ---------- roof fit ----------
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const median=a=>{const s=[...a].sort((p,q)=>p-q),m=s.length>>1;return s.length?s.length%2?s[m]:(s[m-1]+s[m])/2:NaN}
function lsq(P,ix){
 let n=0,x=0,y=0,z=0;for(const i of ix){n++;x+=P[i][0];y+=P[i][1];z+=P[i][2]}x/=n;y/=n;z/=n
 let xx=0,xy=0,yy=0,xz=0,yz=0;for(const i of ix){const a=P[i][0]-x,b=P[i][1]-y,c=P[i][2]-z;xx+=a*a;xy+=a*b;yy+=b*b;xz+=a*c;yz+=b*c}
 const D=xx*yy-xy*xy;if(Math.abs(D)<1e-6*n*n)return null
 const a=(xz*yy-yz*xy)/D,b=(yz*xx-xz*xy)/D;return[a,b,z-a*x-b*y]
}
class Grid{constructor(P,s){this.s=s;this.m=new Map;P.forEach((p,i)=>{const k=this.k(p[0],p[1]);(this.m.get(k)||this.m.set(k,[]).get(k)).push(i)})}
 k(x,y){return Math.floor(x/this.s)*100003+Math.floor(y/this.s)}
 *near(x,y,r){const c=Math.ceil(r/this.s),a=Math.floor(x/this.s),b=Math.floor(y/this.s);for(let i=-c;i<=c;i++)for(let j=-c;j<=c;j++){const l=this.m.get((a+i)*100003+b+j);if(l)yield*l}}}
export function fitRoof(raw,ring){
 const reach=ring.reduce((m,p)=>Math.max(m,Math.hypot(...p)),0)
 const ground=raw.filter(p=>p[3]===2&&!inside(p[0],p[1],ring)&&Math.hypot(p[0],p[1])<reach+12).map(p=>p[2])
 const lows=raw.map(p=>p[2]).sort((a,b)=>a-b)
 const g=ground.length>8?median(ground):lows[Math.floor(lows.length*.06)]
 if(!Number.isFinite(g))return{ok:false,why:'empty'}
 // roofs give one solid return; the last return of a pulse is the one below any leaves
 const area=planArea(ring),tall=area>600?130:24 // homes stay under 24 m; larger buildings may not
 let solid=raw.filter(p=>p[3]!==7&&p[3]!==18&&p[4]>=p[5]&&p[2]-g>1.9&&p[2]-g<tall)
 if(solid.length>14000){const k=solid.length/14000;solid=solid.filter((_,i)=>Math.floor(i/k)!==Math.floor((i-1)/k))}
 // outlines traced from photos can sit a metre or two off the survey, so slide to the best overlap first
 let best=[-1e9,0,0]
 for(let dx=-3;dx<=3;dx+=.5)for(let dy=-3;dy<=3;dy+=.5){
  let s=0;for(const p of solid){const x=p[0]-dx,y=p[1]-dy;if(Math.abs(x)>reach+2||Math.abs(y)>reach+2)continue;if(inside(x,y,ring))s++;else if(edgeDistance(x,y,ring)<1.2)s-=.9}
  s-=.6*Math.hypot(dx,dy);if(s>best[0])best=[s,dx,dy]
 }
 const shift=[best[1],best[2]]
 const pts=solid.map(p=>[p[0]-shift[0],p[1]-shift[1],p[2]-g]).filter(p=>inside(p[0],p[1],ring))
 if(pts.length<48)return{ok:false,why:'sparse',points:pts.length,shift}
 // several fixed starting points, keep the reading that explains the most of the roof
 let top=null;for(const seed of pts.length<5000?[8641,271,5077]:[8641]){const f=attempt(seed);if(!top||(f.ok?1:0)-(top.ok?1:0)>0||f.ok===top.ok&&(f.hits||0)*(f.coverage||0)>(top.hits||0)*(top.coverage||0))top=f}
 return top
 function attempt(seed){
 const density=pts.length/area,link=Math.max(.9,Math.min(1.8,1.9/Math.sqrt(density))),grid=new Grid(pts,link),rand=rng(seed)
 const label=new Int16Array(pts.length).fill(-1),planes=[];let left=pts.map((_,i)=>i)
 const need=Math.max(14,Math.min(60,density*5)),tol=.15
 for(let round=0;round<14&&left.length>=need;round++){
  const free=new Set(left);let top=null
  for(let t=0,T=pts.length<1600?800:340;t<T;t++){
   const i=left[Math.floor(rand()*left.length)],near=[];for(const j of grid.near(pts[i][0],pts[i][1],link*1.6))if(free.has(j)&&j!==i)near.push(j)
   if(near.length<5)continue
   const a=pts[i],b=pts[near[Math.floor(rand()*near.length)]],c=pts[near[Math.floor(rand()*near.length)]]
   const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],nz=u[0]*v[1]-u[1]*v[0];if(Math.abs(nz)<.12)continue
   const A=-(u[1]*v[2]-u[2]*v[1])/nz,B=-(u[2]*v[0]-u[0]*v[2])/nz;if(Math.hypot(A,B)>1.75)continue
   const C=a[2]-A*a[0]-B*a[1];let n=0;for(const j of left)if(Math.abs(A*pts[j][0]+B*pts[j][1]+C-pts[j][2])<tol)n++
   if(!top||n>top.n)top={n,p:[A,B,C]}
  }
  if(!top||top.n<need)break
  let p=top.p,members=[]
  for(let k=0;k<3;k++){
   const hit=left.filter(j=>Math.abs(p[0]*pts[j][0]+p[1]*pts[j][1]+p[2]-pts[j][2])<tol),pool=new Set(hit);members=[]
   while(pool.size){const s=pool.values().next().value;pool.delete(s);const q=[s],c=[];while(q.length){const i=q.pop();c.push(i);for(const j of grid.near(pts[i][0],pts[i][1],link))if(pool.has(j)&&Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])<=link){pool.delete(j);q.push(j)}}if(c.length>members.length)members=c}
   const f=members.length>=8&&lsq(pts,members);if(!f||Math.hypot(f[0],f[1])>1.75)break;p=f
  }
  if(members.length<need){const drop=new Set(members.length?members:[left[0]]);left=left.filter(j=>!drop.has(j));continue}
  // fold in a plane that is really the same facet
  const twin=planes.findIndex(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.07&&members.reduce((s,j)=>s+Math.abs(q[0]*pts[j][0]+q[1]*pts[j][1]+q[2]-pts[j][2]),0)/members.length<.13)
  const id=twin<0?planes.push(p)-1:twin;for(const j of members)label[j]=id
  if(twin>=0)planes[id]=lsq(pts,pts.map((_,i)=>i).filter(i=>label[i]===id))||planes[id]
  const took=new Set(members);left=left.filter(j=>!took.has(j))
 }
 if(!planes.length)return{ok:false,why:'rough',points:pts.length,shift}
 const res=(i,q)=>Math.abs(q[0]*pts[i][0]+q[1]*pts[i][1]+q[2]-pts[i][2])
 for(let k=0;k<2;k++)for(let i=0;i<pts.length;i++){
  const vote=new Float32Array(planes.length);for(const j of grid.near(pts[i][0],pts[i][1],link))if(label[j]>=0&&Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])<=link*1.2)vote[label[j]]++
  let bi=-1,bs=1e9;for(let l=0;l<planes.length;l++){if(!vote[l])continue;const s=res(i,planes[l])-.018*Math.min(6,vote[l]);if(res(i,planes[l])<.22&&s<bs){bs=s;bi=l}}label[i]=bi
 }
 const facets=planes.map((_,l)=>{const m=[];for(let i=0;i<pts.length;i++)if(label[i]===l)m.push(i);const p=m.length>7&&lsq(pts,m);return p&&{p,m}}).map((f,l)=>f&&{...f,l,rise:12*Math.hypot(f.p[0],f.p[1]),face:(Math.atan2(-f.p[0],-f.p[1])/RAD+360)%360,rms:Math.sqrt(f.m.reduce((s,i)=>s+res(i,f.p)**2,0)/f.m.length)}).filter(Boolean)
 const hits=facets.reduce((s,f)=>s+f.m.length,0),inliers=hits/pts.length
 // coverage: how much of the outline has a measured facet close by
 const step=Math.max(.5,Math.sqrt(area/900)),xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys)
 const keep=new Map(facets.map((f,i)=>[f.l,i])),count=facets.map(()=>0);let cells=0,seen=0
 for(let x=x0+step/2;x<x1;x+=step)for(let y=y0+step/2;y<y1;y+=step){
  if(!inside(x,y,ring))continue;cells++;let bd=1.9,bl=-1
  for(const j of grid.near(x,y,1.9)){if(!keep.has(label[j]))continue;const d=Math.hypot(pts[j][0]-x,pts[j][1]-y);if(d<bd){bd=d;bl=keep.get(label[j])}}
  if(bl>=0){seen++;count[bl]++}
 }
 facets.forEach((f,i)=>f.share=count[i]/Math.max(1,seen))
 const sloped=facets.filter(f=>f.rise>=1.5).sort((a,b)=>a.rise-b.rise),flat=facets.filter(f=>f.rise<1.5).reduce((s,f)=>s+f.share,0)
 const tot=sloped.reduce((s,f)=>s+f.share,0);let acc=0,mid=0;for(const f of sloped){acc+=f.share;if(acc>=tot/2){mid=f.rise;break}}
 const agree=sloped.filter(f=>Math.abs(f.rise-mid)<1.25).reduce((s,f)=>s+f.share,0)/Math.max(.01,tot)
 const body=facets.filter(f=>f.rise<=14||f.share>.08),factor=body.reduce((s,f)=>s+f.share*Math.hypot(1,f.p[0],f.p[1]),0)/Math.max(1e-6,body.reduce((s,f)=>s+f.share,0)) // turret sides and dormer cheeks aren't roof area
 const even=agree>=.8&&(flat<=.12||flat>.5),average=12*Math.sqrt(Math.max(0,factor*factor-1))
 const coverage=seen/Math.max(1,cells),ok=hits>=48&&inliers>=.68&&coverage>=.84
 return{ok,why:ok?'':'weak',points:pts.length,hits,inliers,coverage,density,shift,ground:g,low:flat>.5,even,pitch:!even?average:flat>.5?facets.reduce((s,f)=>f.rise<1.5&&f.share>s[1]?[f.rise,f.share]:s,[0,0])[0]:mid,flat,agree,factor,
  facets:facets.map(({p,rise,face,share,rms,m})=>({p,rise,face,share,rms,n:m.length})),pts:pts.map((p,i)=>[p[0],p[1],p[2],keep.has(label[i])?keep.get(label[i]):-1])}
 }
}

// ---------- drawable surface ----------
const at=(p,x,y)=>p[0]*x+p[1]*y+p[2]
function cut(poly,f){ // split a convex polygon where f changes sign: [f<=0, f>0]
 const lo=[],hi=[],seam=[]
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],u=f(a),v=f(b);(u<=0?lo:hi).push(a)
  if((u<=0)!==(v<=0)){const t=u/(u-v),p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];lo.push(p);hi.push(p);seam.push(p)}}
 return[lo.length>2?lo:null,hi.length>2?hi:null,seam]
}
function clip(subject,window_){ // subject may be concave, window_ is convex and counter-clockwise
 let out=subject
 for(let i=0;i<window_.length&&out.length;i++){const a=window_[i],b=window_[(i+1)%window_.length],side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),next=[]
  for(let j=0;j<out.length;j++){const p=out[j],q=out[(j+1)%out.length],u=side(p),v=side(q);if(u>=0)next.push(p);if((u>=0)!==(v>=0)){const t=u/(u-v);next.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}
  out=next}
 return out.filter((p,i)=>{const q=out[(i+1)%out.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.004})
}
export function buildSurface(outline,fit){
 let ring=outline.slice();if(Math.hypot(ring[0][0]-ring.at(-1)[0],ring[0][1]-ring.at(-1)[1])<.01)ring.pop()
 let s=0;for(let i=0,j=ring.length-1;i<ring.length;j=i++)s+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];if(s<0)ring.reverse()
 // square the working grid to the walls
 let u=0,v=0;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=4*Math.atan2(b[1]-a[1],b[0]-a[0]);u+=l*Math.cos(t);v+=l*Math.sin(t)}
 let turn=Math.atan2(v,u)/4;const span=t=>{const w=ring.map(p=>p[0]*Math.cos(t)+p[1]*Math.sin(t));return Math.max(...w)-Math.min(...w)};if(span(turn+Math.PI/2)>span(turn))turn+=Math.PI/2
 const c=Math.cos(turn),d=Math.sin(turn),spin=p=>[p[0]*c+p[1]*d,-p[0]*d+p[1]*c,...p.slice(2)]
 ring=ring.map(spin);const pts=fit.pts.map(spin).filter(p=>p[3]>=0&&fit.facets[p[3]].share>.013),F=fit.facets.map(f=>[f.p[0]*c+f.p[1]*d,-f.p[0]*d+f.p[1]*c,f.p[2]])
 const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
 const size=Math.max(.55,Math.sqrt(planArea(ring)/430)),nx=Math.max(3,Math.round((x1-x0)/size)),ny=Math.max(3,Math.round((y1-y0)/size)),dx=(x1-x0)/nx,dy=(y1-y0)/ny
 const grid=new Grid(pts,1.2),main=new Int16Array(nx*ny).fill(-1),seen=new Float32Array(nx*ny).fill(NaN)
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=x0+(i+.5)*dx,y=y0+(j+.5)*dy;for(const r of[1.1,1.8,2.8]){const w={};for(const k of grid.near(x,y,r)){const e=Math.hypot(pts[k][0]-x,pts[k][1]-y);if(e<=r)w[pts[k][3]]=(w[pts[k][3]]||0)+1/(e*e+.12)}const t=Object.entries(w).sort((a,b)=>b[1]-a[1])[0];if(t){main[i*ny+j]=+t[0];break}}}
 // measured height around each cell, used to reject slopes stretched past where they were seen
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=x0+(i+.5)*dx,y=y0+(j+.5)*dy;for(const r of[1.3,2]){const z=[];for(const k of grid.near(x,y,r))if(Math.hypot(pts[k][0]-x,pts[k][1]-y)<=r)z.push(pts[k][2]);if(z.length>2){seen[i*ny+j]=median(z);break}}}
 const slopeOf=l=>Math.hypot(F[l][0],F[l][1]),fits=(l,x,y,z)=>!Number.isFinite(z)||Math.abs(at(F[l],x,y)-z)<=.7+.6*slopeOf(l)
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const n=i*ny+j,x=x0+(i+.5)*dx,y=y0+(j+.5)*dy;if(main[n]>=0&&!fits(main[n],x,y,seen[n])){let b=-1,e=1e9;const near=new Set;for(const k of grid.near(x,y,2.8))near.add(pts[k][3]);for(const l of near){const d=Math.abs(at(F[l],x,y)-seen[n]);if(d<e){e=d;b=l}}if(b>=0)main[n]=b}}
 for(let k=0;k<nx+ny;k++){let open=0;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)if(main[i*ny+j]<0){open++;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const p=i+a,q=j+b;if(p>=0&&q>=0&&p<nx&&q<ny&&main[p*ny+q]>=0){main[i*ny+j]=main[p*ny+q];seen[i*ny+j]=at(F[main[p*ny+q]],x0+(p+.5)*dx,y0+(q+.5)*dy);break}}}if(!open)break}
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const own=main[i*ny+j],w={};for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const p=i+a,q=j+b;if((a||b)&&p>=0&&q>=0&&p<nx&&q<ny)w[main[p*ny+q]]=(w[main[p*ny+q]]||0)+1}const t=Object.entries(w).sort((a,b)=>b[1]-a[1])[0];if(t&&!w[own]&&t[1]>=4)main[i*ny+j]=+t[0]}
 // how two neighbouring slopes meet: ridge or hip (lower wins), valley (higher wins) or a step
 const memo={},meet=(a,b)=>{if(a>b)[a,b]=[b,a];const k=a+'/'+b;if(memo[k])return memo[k]
  const gap=(m,o)=>{let q=[];for(const p of pts)if(p[3]===m)for(const i of grid.near(p[0],p[1],2.4))if(pts[i][3]===o&&Math.hypot(pts[i][0]-p[0],pts[i][1]-p[1])<2.4){q.push(at(F[o],p[0],p[1])-at(F[m],p[0],p[1]));break}
   if(q.length<4)q=pts.filter(p=>p[3]===m).map(p=>at(F[o],p[0],p[1])-at(F[m],p[0],p[1]));return median(q)}
  const g=gap(a,b),h=gap(b,a);return memo[k]=g>-.05&&h>-.05?'ridge':g<.05&&h<.05?'valley':'step'}
 const cells=[],lines=[]
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const X=x0+i*dx,Y=y0+j*dy,own=main[i*ny+j],near=new Set;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const p=i+a,q=j+b;if(p>=0&&q>=0&&p<nx&&q<ny&&main[p*ny+q]!==own)near.add(main[p*ny+q])}
  let parts=[[[[X,Y],[X+dx,Y],[X+dx,Y+dy],[X,Y+dy]],own]]
  for(const o of near){const next=[];for(const[poly,l]of parts){const how=l===o?'step':meet(l,o);if(how==='step'){next.push([poly,l]);continue}
   const k=how==='ridge'?1:-1,[keep,give,seam]=cut(poly,p=>k*(at(F[l],...p)-at(F[o],...p)))
   if(give){const gx=give.reduce((s,p)=>s+p[0],0)/give.length,gy=give.reduce((s,p)=>s+p[1],0)/give.length;if(!fits(o,gx,gy,seen[i*ny+j])){next.push([poly,l]);continue}}
   if(keep)next.push([keep,l]);if(give)next.push([give,o])
   if(keep&&give&&seam.length===2)lines.push([how,...seam.map(p=>[p[0],p[1],at(F[l],...p)])])}
   parts=next}
  const box=[],full=[[X,Y],[X+dx,Y],[X+dx,Y+dy],[X,Y+dy]].every(p=>inside(p[0],p[1],ring))&&!ring.some(p=>p[0]>X&&p[0]<X+dx&&p[1]>Y&&p[1]<Y+dy)
  for(const[poly,l]of parts){const p=full?poly:clip(ring,poly);if(p.length>2&&planArea(p)>.004)box.push({l,p})}
  if(box.length)cells[i*ny+j]={i,j,box}
 }
 const height=(x,y)=>{const i=Math.floor((x-x0)/dx),j=Math.floor((y-y0)/dy),q=i<0||j<0||i>=nx||j>=ny?null:cells[i*ny+j];if(!q)return null;for(const b of q.box)if(inside(x,y,b.p))return at(F[b.l],x,y);return null}
 const out=[]
 for(const q of cells)if(q)for(const b of q.box){
  const walls=[];for(let i=0;i<b.p.length;i++){const m=b.p[i],n=b.p[(i+1)%b.p.length],l=Math.hypot(n[0]-m[0],n[1]-m[1]);if(l<.02)continue
   const cx=(m[0]+n[0])/2,cy=(m[1]+n[1])/2,ox=(n[1]-m[1])/l,oy=(m[0]-n[0])/l,za=at(F[b.l],...m),zb=at(F[b.l],...n)
   if(edgeDistance(cx,cy,ring)<.02)walls.push([m[0],m[1],za,n[0],n[1],zb,0,1])
   else{const h=height(cx+ox*.03,cy+oy*.03);if(h!==null&&(za+zb)/2-h>.3)walls.push([m[0],m[1],za,n[0],n[1],zb,h,0])}}
  out.push({l:b.l,p:b.p,w:walls})}
 const r=q=>Math.round(q*1000)/1000,eaves=out.flatMap(q=>q.w.filter(w=>w[7]).map(w=>Math.min(w[2],w[5]))).sort((a,b)=>a-b),floor=Math.max(0,(eaves[Math.floor(eaves.length*.06)]??0)-2.5)
 return{turn,floor:r(floor),ring:ring.map(p=>p.map(r)),facets:F.map((p,i)=>({p,rise:fit.facets[i].rise,share:fit.facets[i].share})),cells:out.map(q=>({l:q.l,p:q.p.map(p=>p.map(r)),w:q.w.map(w=>w.map((v,i)=>r(i===6&&w[7]?floor:v)))})),lines:lines.filter(l=>inside((l[1][0]+l[2][0])/2,(l[1][1]+l[2][1])/2,ring)),box:[x0,y0,x1,y1].map(r),top:Math.max(...out.flatMap(q=>q.p.map(p=>at(F[q.l],...p)))),dots:pts.filter((_,i)=>i%Math.ceil(pts.length/700)===0).map(p=>[r(p[0]),r(p[1]),r(p[2])])}
}

// ---------- whole job ----------
export async function readRoof({outline,origin,surveys},tools){
 const M=outline.map(p=>toMerc(...p)),pad=14,box=[Math.min(...M.map(p=>p[0]))-pad,Math.min(...M.map(p=>p[1]))-pad,Math.max(...M.map(p=>p[0]))+pad,Math.max(...M.map(p=>p[1]))+pad]
 const ring=localise(outline,origin);let last={ok:false,why:'empty'}
 for(const survey of surveys){
  const s=await readSurvey(survey,box,tools);if(s.points.length<80)continue
  const raw=s.points.map(p=>{const q=localise([fromMerc(p[0],p[1])],origin)[0];return[q[0],q[1],...p.slice(2)]}),fit=fitRoof(raw,ring),day=flown(s.points)
  const{pts,...plain}=fit;last={...plain,survey,flown:day&&day.toISOString().slice(0,10),bytes:s.bytes}
  if(fit.ok)last.surface=buildSurface(ring,fit)
  return last
 }
 return last
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=async({data})=>{
 try{
  const{default:create}=await import('./laz-perf.js'),laz=await create({locateFile:()=>new URL('laz-perf.wasm',import.meta.url).href})
  const get=async u=>{for(let t=0;;t++)try{const r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('HTTP '+r.status);return new Uint8Array(await r.arrayBuffer())}catch(e){if(t)throw e}}
  self.postMessage({roof:await readRoof(data,{get,laz,onProgress:(done,total)=>self.postMessage({done,total})})})
 }catch(e){self.postMessage({error:String(e&&e.message||e)})}
}
