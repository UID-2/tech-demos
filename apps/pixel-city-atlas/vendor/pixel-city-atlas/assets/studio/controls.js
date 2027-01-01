// At review time compare actual, fully composited pixels with the native pose.
let tracking=null,following=null
function probe(kind,s,x,y,ax,ay,flip=false){
 if(!tracking)return
 const u=round(x)-(flip?s.w-ax:ax),v=round(y)-ay
 if(u<0||v<0||u+s.w>W||v+s.h>H)return
 tracking.push({kind,s,u,v,flip})
}
function inspect(){
 tracking=[]
 paint()
 const sample={}
 for(const {kind,s,u,v,flip} of tracking){
   let total=0,lit=0,lo=s.h,hi=0,l=s.w,r=0
   const arr=texture(s)
   for(let j=0;j<s.h;j++)for(let i=0;i<s.w;i++){
     const c=arr[j*s.w+(flip?s.w-1-i:i)]
     if(!c)continue
     total++
     if(pixels[(v+j)*W+u+i]===c){
       lit++;lo=min(lo,j);hi=max(hi,j);l=min(l,i);r=max(r,i)
     }
   }
   const score=lit/total
   if(score>0&&score>(sample[kind]?.score||0))sample[kind]={score,w:r-l+1,h:hi-lo+1,x:u+l,y:v+lo}
 }
 tracking=null
 const wet=waterFrame.spans.reduce((sum,x,i,list)=>i%4===2?sum+x-list[i-1]:sum,0)
 const open=(a,b,z)=>{const x=round(a-b-L),y=round((a+b)/2-z-T);return x>=0&&y>=0&&x<W&&y<H&&heights[y*W+x]<=z+4}
 const doors=CITY.doors.filter(d=>open(d.a,d.b,30)).map(d=>({name:d.name,id:d.id,gap:opening(d,time,visitAt(d,time).open)}))
 const f=CITY.cruise?.stops,ship=f&&harbor.pose(f,time)
 const passengers=f?harbor.passengers(f,time).filter(p=>!p.inside&&open(p.a,p.b,p.z+27)):[]
 return {sample,water:wet,doors,ferry:ship&&open(ship.a,ship.b,101)?{speed:ship.speed,gate:ship.gate,ramp:ship.ramp}:null,passengers:passengers.length,walkers:walkers.filter(p=>p.open).length}
}
function labels(){
 $('play').textContent=paused?'Play':'Pause'
 $('mood').textContent=['Day','Dusk','Night'][mood]
 $('follow').classList.toggle('on',!!following)
 $('follow').textContent=following?'Exit':'Follow'
}
function ferryCenter(f){
 // Keep the people waiting to board in frame, then recenter underway.
 const left=harbor.times[f.i+1]-harbor.times[f.i]-f.dt
 const q=clamp(max((15-f.dt)/5,1-left/2.6),0,1)
 return {x:f.a-f.b+79*q*q*(3-2*q),y:(f.a+f.b)/2-69}
}
function seek(id,t=0,m=0,zoom=1,camera){
 const p=places.find(p=>p[0]===id)
 if(!p)throw Error('Unknown location '+id)
 following=null;paused=true;time=t;mood=m;doorTouches.clear();surfaceTaps.length=0;feedings.clear();ripples.clear()
 $('stops').value=id
 Object.assign(cam,{x:p[2],y:p[3],zoom})
 if(camera==='ferry'){
   if(!CITY.cruise)throw Error('Ferry camera needs a cruise route')
   Object.assign(cam,ferryCenter(harbor.pose(CITY.cruise.stops,t)))
 }
 resize();paint();labels()
}
function locate(id){
 const hold=paused
 seek(id,time,mood)
 paused=hold;labels()
 history.replaceState(null,'','#'+encodeURIComponent(id))
}
function shift(dx,dy){
 following=null;cam.x+=dx;cam.y+=dy;dirty=true;labels()
}
function magnify(step,x=innerWidth/2,y=innerHeight/2){
 const old=scale
 cam.zoom=clamp(cam.zoom*step,.76,4.4)
 resize()
 if(!following)shift((x-innerWidth/2)*(1/old-1/scale),(y-innerHeight/2)*(1/old-1/scale))
}
function follow(key){
 following=key
 if(key){
   paused=false
   if(key==='@ship'){
     const base=min(max(innerWidth/2120,innerHeight/1390,.62),1.4)
     cam.zoom=clamp(min(innerWidth/(innerWidth<600?516:690),innerHeight/460)/base,.76,4.4)
   }else cam.zoom=max(cam.zoom,1.85)
   resize()
 }
 labels()
}
function touch(x,y){
 let guy=null,best=28
 for(const p of walkers)if(p.open){
   const d=hypot(p.x-x,(p.y-y)*.78)
   if(d<best){guy=p;best=d}
 }
 const door=CITY.doors.find(d=>hypot(d.a-d.b-x,(d.a+d.b)/2-y-31)<40)
 if(guy)return follow(guy.key)
 if(door){touchDoor(door,time);paused=false;labels();return}
 const i=floor(y-T)*W+floor(x-L)
 if(ferryDepth?.[i]===depth[i]+1)return follow('@ship')
 if((waterFrame.mask[i]&7)===4&&depth[i]<=heights[i]){
   const pond=CITY.water.find(([type,a,b,r])=>type==='pond'&&hypot(x-a+b,2*(y-(a+b)/2+5))<r)
   if(pond)feedPond(pond,x-pond[1]+pond[2],y-(pond[1]+pond[2])/2+5,time)
   else rippleAt(x,y,time)
   paused=false;labels()
 }else follow(null)
}
function initUI(){
 $('stops').onchange=e=>locate(e.target.value)
 $('mood').onclick=()=>{mood=(mood+1)%3;dirty=true;labels()}
 $('play').onclick=()=>{paused=!paused;labels()}
 $('follow').onclick=()=>{
   const p=walkers.filter(w=>w.open).sort((a,b)=>hypot(a.x-cam.x,a.y-cam.y)-hypot(b.x-cam.x,b.y-cam.y))[0]
   follow(following?null:p?.key||(CITY.cruise?'@ship':null))
 }
 $('plus').onclick=()=>magnify(1.32)
 $('minus').onclick=()=>magnify(1/1.32)
 window.addEventListener('resize',resize)
 view.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0014),e.clientX,e.clientY)}
 const fingers=new Map()
 let drag=false
 const span=()=>{const [p,q]=[...fingers.values()];return hypot(p.x-q.x,p.y-q.y)}
 view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=fingers.size>1}
 view.onpointermove=e=>{
   const p=fingers.get(e.pointerId)
   if(!p)return
   const x=e.clientX,y=e.clientY
   if(!drag&&hypot(x-p.x,y-p.y)<4)return
   drag=true
   const old=fingers.size===2?span():0
   fingers.set(e.pointerId,{x,y})
   if(old>0)magnify(span()/old)
   else shift((p.x-x)/scale,(p.y-y)/scale)
 }
 view.onpointercancel=e=>fingers.delete(e.pointerId)
 view.onpointerup=e=>{
   const rect=view.getBoundingClientRect()
   if(!drag&&fingers.has(e.pointerId))touch(L+(e.clientX-rect.left)*W/rect.width,T+(e.clientY-rect.top)*H/rect.height)
   fingers.delete(e.pointerId)
 }
 window.onkeydown=e=>{
   if(e.target.matches('select,button'))return
   const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
   if(d)shift(d[0]*96/scale,d[1]*96/scale)
   if(e.key===' ')$('play').click()
   if(e.key==='+'||e.key==='=')magnify(1.25)
   if(e.key==='-')magnify(.8)
   if(e.key==='Escape')follow(null)
 }
}
function tick(now){
 const dt=min(.09,(now-lastTime)/1000);lastTime=now
 if(!paused)time+=dt
 if(following&&!paused){
   const p=walkers.find(w=>w.key===following)
   let x=p?.x,y=p?.y
   if(following==='@ship'){
     const center=ferryCenter(harbor.pose(CITY.cruise.stops,time))
     x=center.x;y=center.y
   }
   if(x!=null){
     const move=1-Math.exp(-dt*6)
     cam.x+=(x-cam.x)*move;cam.y+=(y-cam.y)*move;dirty=true
   }else follow(null)
 }
 if(!paused||dirty)paint()
 requestAnimationFrame(tick)
}
async function launch(){
 document.title=$('title').textContent=PLAN.title
 for(const [id,name] of places)$('stops').add(new Option(name,id))
 const assets=loadFleet()
 bake()
 await assets
 loaded=true
 let hash=''
 try{hash=decodeURIComponent(location.hash.slice(1))}catch{}
 seek(byId.has(hash)?hash:PLAN.start||places[0][0],1.86,0)
 paused=matchMedia('(prefers-reduced-motion: reduce)').matches
 labels();initUI()
 $('intro').hidden=true
 window.atlas={seek,inspect,state:()=>({id:$('stops').value,time,mood,paused,W,H,L,T,scale,following})}
 lastTime=stamp();requestAnimationFrame(tick)
}
launch().catch(e=>{$('intro').textContent=e.message;console.error(e);throw e})
