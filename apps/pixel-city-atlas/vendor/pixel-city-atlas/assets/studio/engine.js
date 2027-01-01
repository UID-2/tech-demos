let {S,cols,rows,places,size:TS}=CITY
const {PI,sin,cos,abs,max,min,round,floor,hypot,sqrt}=Math,TAU=PI*2
const mod=(v,d)=>(v%d+d)%d, clamp=(x,l,h)=>max(l,min(h,x))
const $=id=>document.getElementById(id)
const view=typeof document==='undefined'?null:$('view'),g=view?.getContext('2d',{alpha:false,desynchronized:true})
const cam={x:places[0][2],y:places[0][3],zoom:1}
let W,H,L,T,scale,screen,pixels,background,heights,depth,dirty=true,ready=false
let offline=false
let mood=0, paused=false,time=0,loaded=false,lastTime=0,frameStamp=0
const tiles=new Map(),sprites={},missing=new Set()
const water=Water
const waterFrame={spans:[],mask:new Uint8Array(0)}
const stamp=()=>performance.now()
function rgba(r,g,b){return (255<<24)|(min(255,b)<<16)|(min(255,g)<<8)|min(255,r)}
function color(c){return rgba(c>>16&255,c>>8&255,c&255)}
function shade(c,m,k){
 const r=c&255,g=c>>8&255,b=c>>16&255
 if(m===0)return c
 if(k===5)return m===2?rgba(r*.91+2,g*1.07+4,b*1.14+8):rgba(r+22,g*.85+15,b*.77+3)
 if(k===2)return rgba(54+r*1.32,29+g*1.11,b*1.08+8)
 if(k===1)return m===1?rgba(225+r*.25,117+g*.56,54+b*.37):rgba(238+r*.2,123+g*.66,38+b*.46)
 if(k===3)return rgba(47+r*.63,129+g*.52,159+b*.51)
 if(m===1){
   const v=(r+g+b)*.37
   return rgba(18+r*.89+v*.21,10+g*.62+v*.142,39+b*.47+v*.032)
 }
 return rgba(9+r*.178+g*.044,12+g*.295+b*.037,36+b*.447+r*.068)
}
async function decode(b64){
 const im=new Image()
 im.src='data:image/'+(b64.startsWith('UklG')?'webp':'png')+';base64,'+b64
 await im.decode()
 const c=document.createElement('canvas')
 c.width=im.width;c.height=im.height
 let ctx=c.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(im,0,0)
 const result={w:c.width,h:c.height,buf:new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer)}
 c.width=c.height=1
 return result
}
function texture(s){
 if(s.mood===mood)return s.buf
 let out=s.data
 if(mood){
  out=new Uint32Array(s.data.length)
  for(let k=0;k<out.length;k++)if(s.data[k])out[k]=shade(s.data[k],mood,s.map?(s.map[k]>>8)&255:0)
 }
 s.mood=mood;s.buf=out;return out
}
async function loadFleet(){
 Fleet.generate(sprites)
 await Promise.all(Object.entries(FLEET).map(async ([id,[x,y,src,h]])=>{
   let [im,aux]=await Promise.all([decode(src),h?decode(h):null])
   sprites[id]={x,y,w:im.w,h:im.h,data:im.buf,map:aux?.buf}
 }))

}

const poses=new Map()
function poseSprite(id,row,frame){
 id=mod(id,People.count)
 const key=(id*15+row)*12+frame
 if(poses.has(key))return poses.get(key)
 const data=People.pose(id,row,frame,CITY.wardrobe?.[id])
 for(let i=0;i<data.length;i++)if(data[i])data[i]=color(data[i])
 if(poses.size>640)poses.delete(poses.keys().next().value)
 const im={data,w:64,h:64}
 poses.set(key,im)
 return im
}
function want(x,y){return tiles.get(x+'_'+y)}
function litTile(tile){
 if(tile.mood===mood)return tile.buf
 tile.mood=mood
 let data=tile.data
 if(!mood){tile.buf=data;return data}
 const out=new Uint32Array(data.length)
 for(let i=0;i<data.length;i++){
    const tag=tile.light[i]
    if((tag&7)===4){out[i]=water.light(data[i],tag>>3,mood);continue}
    let c=shade(data[i],mood,tag&7)
    if(tag>=8){
      const v=(tag>>3)*(mood===2?1:.42)
      c=rgba((c&255)+2.7*v,(c>>8&255)+1.38*v,(c>>16&255)+v*.77)
    }
    out[i]=c
  }
 const [u,v]=tile.key.split('_').map(Number),x0=CITY.L+u*TS,y0=CITY.T+v*TS
 for(let [x,y,r,k,z] of CITY.lights){
   let X=x-x0,Y=y-y0
   if(X+r<0||Y+r<0||X-r>=TS||Y-r>=TS)continue
   const s=(k===2||k===3) ? .58 : 1
   for(let j=max(0,floor(Y-r*s));j<min(TS,Y+r*s);j++)for(let i=max(0,X-r);i<min(TS,X+r);i++){
    const d=((j-Y)**2/(s*s)+(i-X)**2)/(r*r)
    if(d>=1)continue
    let p=j*TS+i,c=out[p],f=(1-sqrt(d))**2*(mood===2?1:.5)
    if(tile.z[p]>z+(k===1?120:19))continue
    if(k===3)f*=.32
    out[p]=rgba((c&255)+f*(k===1?28:165),(c>>8&255)+f*(k===1?155:101),(c>>16&255)+f*(k===1?186:30))
   }
 }
 // Narrow reflected columns on glass and broken runs of light across the
 // paving. Use world-space bands so moving the camera never shifts a glint.
 for(const [x,y,r,len,tint] of CITY.glow||[]){
   const X=x-x0,Y=y-y0
   if(X+r<0||X-r>=TS||Y+len<0||Y-142>=TS)continue
   const cr=tint>>16,cg=tint>>8&255,cb=tint&255
   const gain=mood===2?1:.32
   for(let j=max(0,floor(Y-142));j<min(TS,Y+len);j++){
     const d=j-Y
     const run=Math.imul((j+y0)^((j+y0)>>4),0x45d9f3b)>>>16
     for(let i=max(0,floor(X-r));i<min(TS,X+r);i++){
       const k=j*TS+i,z=tile.z[k],h=d+z
       if(z>149||h< -59||h>len||z>6&&(tile.light[k]&7))continue
       const u=i-X
       const q=1-u*u/(r*r)-(h<0?h*h/(59*59):h*h/(len*len))
       if(q<=0)continue
       const band=(floor((u+(run%17)-floor(h*.04))/10)+911)%15
       const mask=z>6?.18*max(0,1-z/149):.18+(band%5===1?.07:0)+(run%57<8?.045:0)
       const f=gain*mask*q*q,c=out[k]
       out[k]=rgba((c&255)+f*cr,(c>>8&255)+f*cg,(c>>16&255)+f*cb)
     }
   }
 }
 tile.buf=out
 return out
}
function resize(){
 scale=min(max(innerWidth/2120,innerHeight/1390,.62),1.4)*cam.zoom
 scale=max(scale,innerWidth/min(3200,CITY.W),innerHeight/min(2200,CITY.H),sqrt(innerWidth*innerHeight/7800000))
 view.style.imageRendering=scale*devicePixelRatio<.96?'auto':'pixelated'
 let w=round(innerWidth/scale),h=round(innerHeight/scale)
 if(w!==W||h!==H){
  W=view.width=w;H=view.height=h
  screen=g.createImageData(w,h)
  pixels=new Uint32Array(screen.data.buffer)
  background=new Uint32Array(w*h)
  heights=new Uint16Array(w*h)
 }
 dirty=true
}

function center(){
 cam.x=clamp(cam.x,CITY.L+W/2,CITY.L+CITY.W-W/2)
 cam.y=clamp(cam.y,CITY.T+H/2,CITY.T+CITY.H-H/2)
 L=round(cam.x-W*.5);T=round(cam.y-H*.5)
}
function terrain(){
 center()
 let l=L-CITY.L,t=T-CITY.T
 const {spans}=waterFrame
 spans.length=0
 if(waterFrame.mask.length!==W*H)waterFrame.mask=new Uint8Array(W*H)
 for(let y=floor(t/TS);y<=floor((t+H-1)/TS);y++)for(let x=floor(l/TS);x<=floor((l+W-1)/TS);x++){
  let tile=want(x,y)
  let u=x*TS-l,v=y*TS-t
  let x0=max(0,-u),y0=max(0,-v),x1=min(TS,W-u),y1=min(TS,H-v)
  let data=litTile(tile)
  const {starts,edges}=water.chart(tile,TS)
  for(let j=y0;j<y1;j++){
   let k=j*TS+x0,p=(v+j)*W+u+x0
   background.set(data.subarray(k,k+x1-x0),p)
   heights.set(tile.z.subarray(k,k+x1-x0),p)
   waterFrame.mask.set(tile.light.subarray(k,k+x1-x0),p)
   for(let i=starts[j];i<starts[j+1];i+=3){
     const a=max(x0,edges[i]),b=min(x1,edges[i+1])
     if(a<b)spans.push(v+j,u+a,u+b,edges[i+2])
   }
  }
 }

 ready=true;dirty=false
}
const visible=(x,y,w=98,h=w)=>x>-w&&x<W+w&&y>-w&&y<H+h
function pixel(x,y,z,c,w=1,h=1){
 x=round(x);y=round(y)
 if(x<0||y<0||x+w>W||y+h>H)return
 for(let j=0;j<h;j++)for(let p=(y+j)*W+x,e=p+w;p<e;p++)if(heights[p]<=z)pixels[p]=c
}
function blob(x,y,z,rx,ry,alpha=.36){
 x=round(x);y=round(y)
 if(!visible(x,y,rx,ry))return
 for(let j=-ry;j<=ry;j++){
  if(y+j<0||y+j>=H)continue
  let w=round(rx*sqrt(1-j*j/(ry*ry)))
  for(let p=(y+j)*W+max(x-w,0),e=(y+j)*W+min(x+w,W);p<e;p++){
    if(depth[p]>z+3)continue
    let c=pixels[p]
    pixels[p]=rgba((c&255)*(1-alpha)+19*alpha,(c>>8&255)*(1-alpha)+17*alpha,(c>>16&255)*(1-alpha*.75)+31*alpha)
  }
 }
}
function blit(s,x,y,z,flip=false,sx=0,sy=0,w=s.w,h=s.h,ax=s.x,ay=s.y,warm=0){
 const arr=texture(s),u=round(x)-(flip?w-ax:ax),v=round(y)-ay
 let l=max(0,-u),t=max(0,-v),end=min(w,W-u),bot=min(h,H-v),step=flip?-1:1
 for(let j=t;j<bot;j++){
  let p=(j+v)*W+u+l,q=(sy+j)*s.w+sx+(flip?w-1-l:l),e=p+end-l,h0=z+max(3,ay-j)
  if(s.map){
   for(;p<e;p++,q+=step)if(arr[q]){
     const h1=z+(s.map[q]&255)+1
     if(depth[p]<=h1){
       depth[p]=h1
       if(!warm||j>=52)pixels[p]=arr[q]
       else{
         // A bicycle has its own depth map. Light the cyclist above the
         // saddle without brightening the tires or changing the headlamp.
         const k=warm*min(1,(52-j)/14),m=arr[q],c=s.data[q]
         pixels[p]=rgba((m&255)+(c&255)*k,(m>>8&255)+(c>>8&255)*k*.65,(m>>16&255)+(c>>16&255)*k*.29)
       }
     }
   }
  }else if(warm){
   const k=warm*(1.08-.32*j/h)
   for(;p<e;p++,q+=step)if(arr[q]&&depth[p]<=h0){
     depth[p]=h0
     const m=arr[q],c=s.data[q]
     pixels[p]=rgba((m&255)+(c&255)*k,(m>>8&255)+(c>>8&255)*k*.65,(m>>16&255)+(c>>16&255)*k*.29)
   }
  }else{
   for(;p<e;p++,q+=step)if(arr[q]&&depth[p]<=h0){pixels[p]=arr[q];depth[p]=h0}
  }
 }
}
let queue=[]
function actor(a,b,z,draw,span=70,groundOffset=0){
 let x=round(a-b)-L,y=round((a+b)*.5-z)-T
 if(visible(x,y,span,span+65))queue.push([y+z+groundOffset,x,y,z,draw])
}
const citizenCount=People.count
let groundLights=[]
function localLight(x,y,z){
 if(mood!==2)return 0
 let v=CITY.fillLight??.185
 for(let l of groundLights){
   let u=x+L-l[0],w=1.68*(y+T-l[1])
   if(abs(u)>l[2]||abs(w)>l[2]||abs(z-l[4])>32)continue
   const q=1-(u*u+w*w)/(l[2]*l[2])
   if(q>0)v+=q*q*.54
 }
 return min(.84,v)
}
// Project the actual animation frame onto the pavement. Cache one horizontal
// silhouette per pose and light angle, independent of the camera or tile.
function walkingShadow(sprite,u,v,x,y,z,flip,amount=1){
 if(!visible(x,y,100)||mood===2)return
 const cache=sprite.shadeRows??=new Map()
 const key=(v*sprite.w+u)*4+mood*2+Number(flip)
 let lines=cache.get(key)
 if(!lines){
   const scale=mood===0?1:1.62
   const bounds=[]
   for(let j=58;j>=0;j--){
     const h=58-j,a=round(h*.59*scale),b=round(h*.21*scale)
     const start=(v+j)*sprite.w+u
     let l=0,r=63
     while(l<64&&!sprite.data[start+l])l++
     if(l===64)continue
     while(r>l&&!sprite.data[start+r])r--
     const s=a+(flip?31-r:l-32),e=a+(flip?31-l:r-32)
     if(!bounds[b])bounds[b]=[s,e]
     else{bounds[b][0]=min(s,bounds[b][0]);bounds[b][1]=max(e,bounds[b][1])}
   }
   lines=[]
   for(let b=0;b<bounds.length;b++)if(bounds[b])lines.push([b,...bounds[b]])
   cache.set(key,lines)
 }
 const shade=(mood===0?.26:.32)*amount
 for(const [dy,l,r] of lines){
   const yy=y+dy
   if(yy<0||yy>=H)continue
   const a=yy*W
   for(let i=max(0,x+l);i<=min(W-1,x+r);i++){
     const p=a+i
     if(abs(depth[p]-z)>4)continue
     const c=pixels[p],q=i===x+l||i===x+r?shade*.55:shade
     pixels[p]=rgba((c&255)*(1-q)+25*q,(c>>8&255)*(1-q)+23*q,(c>>16&255)*(1-q)+60*q)
   }
 }
}
const crowd=[]
// Raise the forearm, wave twice and lower the hand before turning away.
function wavePose(progress){
 return [0,1,2,3,2,3,2,1,0][clamp(floor(progress*9),0,8)]
}

function person(a,b,z,id,row,frame,flip=false,idle=false,walker=null,visitor=null){
 actor(a,b,z,(x,y,z)=>{
   if(!offline&&!visitor?.inside)crowd.push({x,y,walker})
   if(row<8&&idle){
     frame=row
     row=mod(time+id*2.23,4.3)<.14?9:8
   }
   let s=poseSprite(id,row,frame),u=0,v=0,warm=localLight(x,y,z)
   if(walker?.seated)probe("seated",s,x,y,32,58)
   else if(!visitor?.inside&&row<10)probe("person",s,x,y,32,58)
   if(visitor&&mood===2)warm=min(.92,warm+.65*visitor.light)
   if(walker&&!visitor?.inside)walker.pose={s,u,v,x,y,z,flip}
   if(row!==10&&!visitor?.inside){
     const amount=visitor?clamp(visitor.dist/15,0,1):1
     walkingShadow(s,u,v,x,y,z,flip,amount)
     blob(x,y,z,10,3,(mood===2?.26:.18)*amount)
   }
   if(idle&&row!==10&&mod(time+id*.33,3.7)<1.6){
     blit(s,x,y,z,flip,u,v+42,64,22,32,16,warm)
     blit(s,x,y-1,z+1,flip,u,v,64,43,32,58,warm)
   }else blit(s,x,y,z,flip,u,v,64,64,32,58,warm)
   if(visitor)drawErrandProp(visitor,x,y,z,warm)
 })
}
// Sample the same sidewalk a little ahead of the handler. On a turn the
// dog rounds the bend first, rather than passing through the owner's feet.
function terrier(owner,dog,id,t){
 const dir=dog.row>=4?-1:1,stride=dog.stop?0:sin((dog.dist+id)*.56)
 actor(dog.x,dog.y,dog.z,(x,y,h)=>{
  blob(x+2,y,h,14,4)
  const tint=c=>shade(color(c),mood,0)
  const coat=tint(0xdf8645),white=tint(0xffefc9),brown=tint(0x633c34),eye=tint(0x211c2c)
  const mark=(i,j,c,w=1,r=1)=>{
   const u=round(x+i*dir)-(dir<0?w:0),v=round(y-j)
   for(let k=max(0,v);k<min(v+r,H);k++)for(let l=max(0,u);l<min(u+w,W);l++){
    const index=k*W+l,z=h+y-k+2
    if(depth[index]<=z){pixels[index]=c;depth[index]=z}
   }
  }
  // Follow the swinging wrist. Sag becomes more pronounced when the dog
  // doubles back and the leash goes slack.
  const {fx,fy}=handAt(round(owner.x-owner.y)-L,round((owner.x+owner.y)*.5-owner.z)-T,
    id,owner.row,owner.step,owner.stop,1)
  const u=fx-x,v=fy+1-y
  const slack=clamp(10-hypot(u,v+13)*.17,2,8),n=max(1,round(hypot(u-4*dir,v+13)))
  for(let i=0;i<=n;i++){
    const k=i/n,sag=4*slack*k*(1-k)
    const a=round(x+4*dir*(1-k)+u*k),b=round(y-13+(v+13)*k+sag)
    if(a<0||a>=W||b<0||b>=H)continue
    const j=b*W+a,z=round(h+13+(-v-13)*k-sag)
    if(depth[j]<=z){pixels[j]=brown;depth[j]=z}
  }
  for(let k=0;k<4;k++){
   const side=k===0||k===3?1:-1
   const leg=(k<2?-8:3)+k%2*3+round(stride*side*2),lift=round(max(0,stride*side)*2)
   mark(leg,7,side>0?coat:brown,3,6-lift);mark(leg,2+lift,white,4,2)
  }
  mark(-10,13,brown,18,8);mark(-9,13,coat,17,6);mark(-6,8,white,12,2)
  mark(-6,13,tint(0xfcb661),9,1);mark(-3,13,white,4,5)
  for(let k=0;k<6;k++)mark(-9-k,12+k+sin(t*9)*k*.5,k>=4?white:coat,3,3)
  const lift=round(abs(stride))
  mark(4,16,tint(0xbe3435),4,9);mark(5,12,tint(0xffce4e),2,3)
  mark(5,19+lift,brown,10,10);mark(6,18+lift,coat,8,8);mark(6,21+lift,brown,4,7)
  mark(10,13+lift,white,8,4);mark(16,14+lift,eye,3,2);mark(12,17+lift,eye,2,2)
 },98)
}
// Walk a pair of offset lanes with rounded turns. A round trip has no
// instantaneous position switch when someone reaches the end of a path.
function strideAt(a,b,u,v,z,id,d,clock,lane=12,speed,slope){
 const duration=d/speed,turn=.98+id%4*.19,half=duration+turn
 const p=mod(clock,half*2),back=p>=half,f=p%half,along=min(f*speed,d)
 // For occasional short pauses, plant both feet at the apex. Otherwise
 // keep stepping through the bend instead of sliding in the idle pose.
 const rest=lane<=9&&id%3===0?.28:0,elapsed=f-duration,mid=(turn-rest)*.5
 const q=clamp((elapsed-clamp(elapsed-mid,0,rest))/(turn-rest),0,1)
 const flip=back?-1:1,offset=flip*lane*cos(PI*q)
 const r=min(lane,8),dist=(back?d-along:along)+flip*r*sin(PI*q)
 const x=a+(u-a)/d*dist-(v-b)/d*offset
 const y=b+(v-b)/d*dist+(u-a)/d*offset
 // Quantize the actual tangent to the eight sprite headings.
 const bearing=Math.atan2(v-b,u-a)
 const bend=q?Math.atan2(lane*sin(PI*q),r*cos(PI*q)):0
 const row=mod(1+round((bend-bearing)*4/PI)+(back?4:0),8)
 const arc=PI*(lane+r)/2,leg=d+arc
 const steps=max(1,round(leg/15.8))*6
 const step=mod(floor((along+arc*q)*steps/leg)+(back?steps:0)+id*6,12)
 let elevation=z
 if(slope){
   const [lo,hi,z0,z1]=slope
   const k=clamp((dist-lo)/(hi-lo),0,1)
   elevation=z0+(z1-z0)*(slope[4]==='arch'?sin(PI*k):k)
 }
 return {x,y,z:elevation,row,dist,back,stop:rest>0&&elapsed>=mid&&elapsed<mid+rest,step,q}
}
// Reserve a strip along the shop windows. Only displace through traffic
// when somebody is actually using the forecourt, tapering off along it.
const forecourts=new WeakMap(),customerReach=new WeakMap()
function linkForecourts(path){
 const [a,b,u,v,,z,,lane=12,slope]=path
 if(slope)return
 const nearby=[]
 for(const d of CITY.doors){
   if((d.s?a!==u:b!==v)||abs(z-(d.z??4))>3)continue
   const gap=d.s?a-d.a:b-d.b
   const margin=max(lane,8)+16
   if(gap<=0||gap>d.reach+margin)continue
   const start=d.s?d.b:d.a,end=start+d.dir*d.run
   if(max(start,end)<(d.s?b:a)||min(start,end)>(d.s?v:u))continue
   const reach=min(d.reach,max(14,gap-margin))
   customerReach.set(d,reach)
   nearby.push({d,nudge:max(0,reach+margin-gap)})
 }
 if(nearby.length)forecourts.set(path,nearby)
}
function sidewalkAt(path,t,i,lead=0){
 const [a,b,u,v,n,z,id,lane=12,slope]=path
 const length=hypot(u-a,v-b),speed=(slope?23:29)+id%11
 const half=length/speed+.98+id%4*.19,slot=2*half/n
 const clock=t+id*.33+slot*i+lead/speed
 const s=strideAt(a,b,u,v,z,id,length,clock,lane,speed,slope)
 // On narrow walks, open a little room as two people pass. Uniform phase
 // spacing gives the nearest oncoming walker without a crowd-wide scan.
 if(lane<8&&n>1&&!slope&&s.q===0){
   const delta=abs(mod(half+length/speed-2*clock+slot*.5,slot)-slot*.5)*speed
   const room=(8-lane)*slide((66-delta)/54)*slide(min(s.dist,length-s.dist)/25)
   const side=room*(s.back?-1:1)/length
   s.x-=(v-b)*side
   s.y+=(u-a)*side
 }
 const near=forecourts.get(path)
 if(near){
   let shift=0
   for(const {d,nudge} of near){
     const along=d.s?s.y-d.b:s.x-d.a
     if(!nudge||abs(along)>d.run+70)continue
     const p=visitAt(d,t).actors[0]
     const distance=abs(d.s?s.y-p.b:s.x-p.a)
     shift=max(shift,nudge*slide(p.dist/customerReach.get(d))*slide((70-distance)/60))
   }
   if(a===u)s.x+=shift
   else s.y+=shift
 }
 return s
}
// Reserve an outfit along the whole path so a turn, a pan or a change
// in crowd visibility can never switch a walker's appearance.
function onStreet(side,lane,segment){
 return !CITY.roads||CITY.roads[side+','+lane+','+segment]
}
function dressNeighborhoods(){
 const assigned=new Map(),used=Array.from({length:citizenCount},()=>[])
 function choose(id,a,b,u=a,v=b,fixed=false){
   const x=min(a,u),y=min(b,v),r=max(a,u),s=max(b,v)
   let best=-1,look=0
   for(let i=0;i<citizenCount;i++){
     const variant=mod(id+17*i,citizenCount)
     let nearest=520**2
     for(const p of used[variant]){
       const dx=max(0,p.x-r,x-p.r),dy=max(0,p.y-s,y-p.s)
       nearest=min(nearest,dx*dx+dy*dy)
     }
     if(nearest>best){look=variant;best=nearest}
     if(fixed||best===520**2)break
   }
   used[look].push({x,y,r,s})
   return look
 }
 for(const [a,b,z,id] of CITY.locals||[])choose(id,a,b,a,b,true)
 for(const [a,b,z,id] of CITY.pairs){
   choose(id,a-12,b+8,a-12,b+8,true)
   choose(id+3,a+12,b-8,a+12,b-8,true)
 }
 for(const seat of CITY.sit)assigned.set(seat,choose(seat[4],seat[0],seat[1]))
 for(const path of CITY.walk){
   const [a,b,u,v,n,z,id]=path
   linkForecourts(path)
   assigned.set(path,Array.from({length:n},(_,i)=>choose(id+i*7,a,b,u,v)))
 }
 // A pedestrian waiting at a light stays visible next to the sidewalk
 // crowd. Include both kerbs in the reservation, including the return trip.
 for(let side of [0,1])for(let lane=0;lane<(side?cols:rows);lane++){
   if(!CITY.roads)continue
   for(let j=1;j<(side?rows:cols);j++){
     if(CITY.roads){
       if(!onStreet(side,lane,j)||!onStreet(side,lane,j-1)||!onStreet(1-side,j,lane)||!onStreet(1-side,j,lane-1))continue
     }else if(!lane&&(side||j>4)||side&&j===2)continue
     const plaza=CITY.noThrough[side?0:1],block=CITY.noThrough[side?1:0]
     if(j===block&&abs(lane-plaza)<=1||lane===plaza&&abs(j-block)<=1)continue
     const id=lane*23+j*41+side*18,k=j*S
     const group=[]
     for(let i=0;i<1+Number(id%5===0);i++){
       const other=lane*S+((i+id)%2?106:-106)+(i-1)*5
       const outfit=side?choose(id+i,other,k-136,other,k+136):choose(id+i,k-136,other,k+136,other)
       group.push({id:id+i,other,outfit})
     }
     assigned.set(side+','+lane+','+j,group)
   }
 }
 return assigned
}
let outfits
const walkers=[]
function people(t){
 walkers.length=0
 for(const path of CITY.walk){
   const [a,b,u,v,n,z,id,,slope]=path
   if(!visible((a+u-b-v)*.5-L,(a+b+u+v)*.25-z-T,(abs(a-u)+abs(b-v))*.5+195))continue
   for(let i=0;i<n;i++){
     const s=sidewalkAt(path,t,i)
     const who=outfits.get(path)[i],identity=id+i*7
     let walker=null
     if(!offline){
       const x=s.x-s.y,y=(s.x+s.y)/2-s.z-30
       const xx=round(x-L),yy=round(y-T)
       const open=xx>16&&xx<W-16&&yy>34&&yy<H-29&&heights[(yy-14)*W+xx]<s.z+45
       walker={id:who,x,y,open,key:a+','+b+','+identity,row:s.row,step:s.step,stop:s.stop,
         predict:dt=>sidewalkAt(path,t+dt,i)}
       walkers.push(walker)
     }
     if(i===0&&id%5===1&&b===v&&z===4&&u-a>375&&!slope)terrier(s,sidewalkAt(path,t,i,36),who,t)
     if(!s.stop&&i%3===0)emit('foot',s.x,s.y,s.z,.78,identity)
     person(s.x,s.y,s.z,who,s.row,s.step,false,s.stop,walker)
   }
 }
 for(const seat of CITY.sit){
   const [a,b,s,z,id]=seat
   let f=id%3?((t+id)%7.1<1.25?1:0):2
   person(a,b,z+1,outfits.get(seat),10,f,!!s,true)
 }
 for(let [a,b,z,id] of CITY.pairs){
   const gest=mod(t+id,14)
   if(gest<1.4)person(a-12,b+8,z,id,11,id%2?0:3,false,true)
   else person(a-12,b+8,z,id,1,0,false,true)
   if(gest>6&&gest<7.3)person(a+12,b-8,z,id+3,14,wavePose((gest-6)/1.3),true,true)
   else person(a+12,b-8,z,id+3,7,0,false,true)
 }
 for(let [a,b,z,id,role,flip] of CITY.locals||[]){
   const k=mod(t+id*.57,9.8)
   if(k>2.5&&k<5.35)person(a,b,z,id,11,role,!!flip,true)
   else person(a,b,z,id,flip?7:1,0,false,true)
 }
}
// Project a tire-to-tire footprint, plus a softer cast shadow on the sunlit
// side. Cut each scan line against the two sloping edges of the road plane.
function carShadow(x,y,side,bus){
 const half=bus?89:48,wide=bus?24:21
 function pass(dx,dy,w,l,q){
   const extent=(w+l)>>1
   for(let j=-extent;j<=extent;j++){
     const v=y+j+dy
     if(v<0||v>=H)continue
     let lo=max(-2*l-j*2,j*2-2*w),hi=min(2*l-j*2,j*2+2*w)
     if(side)[lo,hi]=[-hi,-lo]
     const a=max(0,x+dx+lo),b=min(W-1,x+dx+hi)
     for(let k=a+v*W,end=b+v*W;k<=end;k++){
       if(depth[k]>3)continue
       const c=pixels[k]
       pixels[k]=rgba((c&255)*(1-q)+13*q,(c>>8&255)*(1-q)+14*q,(c>>16&255)*(1-q)+30*q)
     }
   }
 }
 if(mood!==2){
   const shift=(bus?18:12)*(mood===1?2:1)
   pass(shift,round(shift*.31),wide,half,.23)
 }
 pass(0,1,wide+2,half+2,.21)
 pass(0,1,wide-1,half-2,.39)
}
// Draw the two headlights and a short reflection from the tail lights in
// road coordinates. Reflections are clipped to the road and nearer objects.
function roadLights(x,y,side,rev,bus,braking,bike=false){
 const axis=(side?-1:1),dir=rev?-1:1,half=bike?23:bus?90:50
 for(const tail of [false,true]){
   const forward=tail?-dir:dir,reach=bike?(tail?9:45):(tail?18:70)
   for(let i=0;i<reach;i++){
     const u=(half+i)*forward,fade=1-i/reach
     const width=bike?5+i*.19:tail?11:12+i*.39,offset=bike?0:(bus?18:15)+i*.065
     const end=Math.ceil(offset+width)
     for(let v=-end;v<=end;v++){
       const k=1-abs(abs(v)-offset)/width
       if(k<=0)continue
       const xx=x+axis*(u-v),yy=y+round((u+v)*.5)
       if(xx<0||xx>=W||yy<0||yy>=H)continue
       const p=yy*W+xx
       if(depth[p]>2)continue
       const c=pixels[p],f=k*(.25+.75*k)*fade*(bike?.55:tail?(braking ? .84 : .3):.85)
       pixels[p]=rgba((c&255)+f*107,(c>>8&255)+f*(tail?15:102),(c>>16&255)+f*(tail?7:78))
     }
   }
 }
}
const brakeSkins=new WeakMap()
function brakeSkin(s){
 if(!brakeSkins.has(s)){
   const data=s.data.slice(),red=color(0xe52526)>>>0,orange=color(0xff473b)>>>0,core=color(0xff9f77)>>>0
   for(let i=0;i<data.length;i++)if(((s.map[i]>>8)&255)===2){
     if(data[i]===red||data[i]===orange)data[i]=color(0xff483c)
     else if(data[i]===core)data[i]=color(0xffe1af)
   }
   brakeSkins.set(s,{x:s.x,y:s.y,w:s.w,h:s.h,data,map:s.map})
 }
 return brakeSkins.get(s)
}
// The signal has a short all-red interval before the opposing green.
function signalPhase(t,side){
 const phase=mod(t-side*6,12)
 return phase<4.6?0:phase<5.54?1:2
}
// Integrate a smooth rise and fall in velocity. The stable vehicle id is
// carried to the next block so reaction time and bumper clearance carry too.
function trafficMotion(phase,id,kind='car'){
 const bike=kind==='bike',bus=kind==='bus'
 const pace=mod(id*7,13)/12,style=mod(id*13,19)/18
 const reaction=bike?.1+.24*pace:.12+.61*pace+(bus?.1:0)
 const duration=bike?10.3+.5*style:bus?7+.3*style:6.18+.65*style
 const accel=(bike?1.08:bus?1.85:1.22)+.25*style
 const brake=(bike?1.57:bus?1.92:1.38)+.23*pace
 const t=clamp(phase-reaction,0,duration),left=duration-t
 const r=min(1,t/accel,left/brake)
 const curve=r*r*r*(1-r*.5)
 const length=duration-(accel+brake)*.5
 const distance=t<accel?accel*curve:left<brake?length-brake*curve:t-accel*.5
 const stop=144+(bike?26:bus?90:50)+mod(id*5,9)
 return {progress:distance/length,speed:r*r*(3-2*r),stop,braking:!t||left<brake}
}
// Each group stops before a zebra crossing and reaches the next stop line
// at rest. Pedestrians walk with parallel traffic.
function traffic(t){
 const len=12
 for(let side of [0,1]){
   let phase=mod(t-side*6,len),turn=floor((t-side*6)/len)
   for(let lane=0;lane<=(side?cols:rows);lane++){
    if(!CITY.roads)continue
    let road=lane*S
    for(let j=0;j<=(side?rows:cols);j++){
     let k=j*S,X=(side?road-k:k-road)-L,Y=(k+road)*.5-T
     if(!visible(X,Y,S+220))continue
     for(let rev of [0,1]){
      // Cull relative to the actual intersection in both directions.
      // An extra block of offset made receding cars vanish before braking.
      let dir=rev?-1:1
      let id=mod(lane*41+(j-turn*dir)*17+side*9+rev*25,120)
      let bus=id%9===1
      if(id%8===0&&lane!==CITY.noThrough[side?0:1])continue
      // Two local streets terminate at the plaza. They carry parked
      // cars on marked bays, never through traffic into the ring.
      const local=lane===CITY.noThrough[side?0:1]
      if(local){
        if(j>=(side?rows:cols)||j===CITY.noThrough[side?1:0]||j===CITY.noThrough[side?1:0]-1)continue
        const slot=mod(j*7+lane+rev*3,12)
        if(slot!==0)actor(side?road+(rev?30:-30):k+S*.5,side?k+S*.5:road+(rev?-30:30),1,(x,y,z)=>{
          carShadow(x,y,side,false);blit(sprites['c'+(slot+rev*12)],x,y,z,!!side)
        },100)
        continue
      }
      const {progress,speed,stop,braking}=trafficMotion(phase,id,bus?'bus':'car')
      const pos=k+dir*(-stop+progress*S),other=road+(side?-1:1)*dir*28*(CITY.leftTraffic?-1:1)
      if(pos<45||pos>(side?rows:cols)*S-45||!onStreet(side,lane,floor(pos/S)))continue
      let a=side?other:pos,b=side?pos:other
      if(speed>0)emit('car',a,b,2,(bus?1.5:1)*speed,id)
      let sprite=sprites[bus?'b'+rev:CITY.taxis&&id%5<2?'taxi'+rev:'c'+(id%12+rev*12)]
      actor(a,b,1,(x,y,z)=>{
        carShadow(x,y,side,bus)
        if(mood===2)roadLights(x,y,side,rev,bus,braking)
        let skin=sprite
        if(rev&&braking)skin=brakeSkin(skin)
        blit(skin,x,y,z,!!side)
        probe(bus?"bus":"car",skin,x,y,skin.x,skin.y,!!side)
      },175)
     }
     const group=outfits.get(side+','+lane+','+j)
     if(!group)continue
     for(let i=0;i<group.length;i++){
       const {id,other,outfit}=group[i]
       const f=clamp((phase-.21-i*.5)/4.57,0,1)
       const q=f<.08?f*f/.1472:f>.92?1-(1-f)**2/.1472:(f-.04)/.92
       const rev=mod(turn+id,2),pos=k+(rev?1-q:q)*272-136
       const turnBack=clamp((phase-5.65-mod(id,5)*.33)/.74,0,1)
       const row=mod((side?7:1)+4*rev+round(4*turnBack),8)
       person(side?other:pos,side?pos:other,3,outfit,row,floor(q*272/31.6*12+i*6)%12,false,!q||q===1)
     }
    }
   }
 }
 for(let [x,y,s,k,z] of CITY.signals){
   const active=signalPhase(t,1-s)
   if(k===active)pixel(x-L-2,y-T-2,z+5,color([0x46fbac,0xffb341,0xff5144][k]),5,5)
 }
}
function bikes(t){
 for(let side=0;side<2;side++)for(let lane=1;lane<(side?cols:rows);lane++){
   if(!CITY.roads||lane===CITY.noThrough[side?0:1])continue
   let d=mod(t-side*6,12),step=floor((t-side*6)/12)
   for(let i=0;i<=(side?rows:cols);i++){
    const rev=(lane+side)%2,dir=rev?-1:1
    if(mod(i-step*dir+lane+side,3)!==0)continue
    let u=lane*S+(side?-1:1)*dir*68*(CITY.leftTraffic?-1:1)
    const id=lane*17+side*29+(i-step*dir)*11
    const {progress,speed,braking,stop}=trafficMotion(d,id,'bike')
    let k=i*S+dir*(-stop+progress*S)
    if(k<36||k>(side?rows:cols)*S-36||!onStreet(side,lane,floor(k/S)))continue
    if(d>1.17&&d<2.42&&mod(lane+i+step,3)===0)emit('bike',side?u:k,side?k:u,2,1,lane+side*20)
    // Eight pedal revolutions per block. End on the low pedal so the
    // rider can slide off it onto the pavement, then push off again.
    let f=round(progress*128)%16
    if(speed===0){
      const glance=d-11.47+mod(id,5)*.072
      f=abs(glance)<.18?21:glance>.21&&glance<.32?22:20
    }else if(speed<.21){
      const shift=min(3,floor(speed/.0525))
      f=braking?19-shift:23+shift
    }
    actor(side?u:k,side?k:u,2,(x,y,z)=>{
      const s=Riders.get(mod(id,4),rev,f),slope=side?-1:1
      probe("rider",s,x,y,s.x,s.y,!!side)
      walkingShadow(s,0,s.y-58,x,y,z,!!side,.72)
      for(let w of [-15,15])blob(x+w*slope,y+w*.5,z,7,3,.34)
      blob(x,y+1,z,12,4,.19)
      if(f>=19&&f<=23)blob(x-8*slope,y+4,z,5,2,.36)
      if(mood===2)roadLights(x,y,side,rev,false,braking,true)
      blit(s,x,y,z,!!side,0,0,s.w,s.h,s.x,s.y,localLight(x,y,z))
    })
   }
 }
}
let emitters=[]
function emit(kind,a,b,z,volume,id){
 const x=a-b,y=(a+b)*.5-z
 if(abs(x-L-W/2)<1700&&abs(y-T-H/2)<1060)emitters.push([kind,x,y,volume,id])
}
// Sliding pairs occupy the same isometric planes as the baked shopfronts.
// Cache each elevation in its own coordinates, with the sill at the bottom.
const doorArt=new Map()
function doorElevation(kind,side,half,lo,hi,gap,name){
 const arcade=name==='ARCADE',cafe=/^(CAFE|DINER|COFFEE|BEAN|BOBA|BAGELS|BAKERY|BAR|DELI|BREAD)$/.test(name)
 const key=kind+':'+side+':'+mood+':'+gap+':'+(arcade?1:cafe?2:0)
 if(doorArt.has(key))return doorArt.get(key)
 const office=kind==='office',theatre=kind==='theatre',night=mood===2
 const rail=hi-7,art=new Uint32Array((half+2)*2*(hi-lo+1))
 const metal=theatre?0xce5438:office?0x7192a4:0x407786
 const trim=theatre?0xffbf5f:office?0xc0dee0:0x96cecd
 const dark=theatre?0x572938:0x21364c
 // Looking through a portal reveals a tiled floor, the near return wall,
 // then the back of a shallow lobby. The sight line shifts one pixel along
 // the facade for every pixel of depth into the building.
 function lobby(x,h){
   const back=office?15:theatre?18:13,reach=half+x
   const v=x-h
   if(h<min(reach,back)){
     if(theatre)return abs(v)>half-6?0x803342:abs(v)===half-6?0xffb644:0xc04138
     if(h<5&&abs(v)<half-4)return h===0||h===4?0x454356:h%2?0x755a55:0x86665b
     if(h===back-1||mod(v,12)===0)return office?0x516376:arcade?0x5e3474:0xb06844
     return office?h<10?0x7a8fa0:0x62778e:arcade?0x40314e:h<8?0xd68a56:0xbe7847
   }
   if(reach<back){
     if(reach<=2)return reach===1?metal:dark
     if(theatre)return reach%5<2?0xb7363d:0x782942
     return office?reach%6?0x355470:0x517391:reach%4?0x6b4041:0x8e4e3c
   }
   const y=h-back,u=x-back
   if(theatre){
     if(y>7&&y<15&&abs(u+8)<2)return 0xffc258
     return y<2?0x742635:mod(u,7)<2?0xa93443:0x651f3c
   }
   if(office){
     // Reception desk, monitor and recessed ceiling lights.
     if(u<6&&u>-19){
       if(y<2)return 0x21374c
       if(y<10)return y===8?0x51959c:0x346177
       if(y<12)return y===11?0xbcf9ef:0x84c3c9
       if(y<19&&u>-12&&u<-3)return y===18||u===-4?0x9fbec3:0x162b41
     }
     if(y>19&&y<22&&mod(u,17)<10)return 0xffe6a0
     return mod(u,12)?0x283c58:0x3a506d
   }
   if(arcade){
     // Two cabinets with contrasting marquees and control decks.
     const j=mod(u,11),accent=u<0?0x69dbf7:0xff7196
     if(y>25||j===0)return 0x291a39
     if(y>21||y===11)return accent
     if(y<12)return j===1?accent:y===10?0x47385e:0x282740
     if(y>13&&y<20&&j>1&&j<10)return j===y-12?accent:0x5269bf
     return 0x252348
   }
   if(cafe){
     if(y<2)return 0x533b40
     if(y<10)return mod(u,4)?0xa86343:0x804736
     if(y<13)return y===12?0xffda8b:0xc9864f
     if(y<17&&mod(u,6)<3)return y===16?0xffefbd:0xd6b891
     const j=abs(mod(u+2,14)-7)
     if(y>23&&j<1)return 0x342a36
     if(y>=20&&y<24&&j<=24-y)return y===20?0xffed9e:0xf4943c
   }
   // Shelves with irregular silhouettes and warm under-shelf light.
   const k=y%12,j=mod(u+floor(y/12)*7,17)
   if(k===0||k===11)return k?0xffc074:0x84423b
   if(j<3&&k<6)return 0x8bad7b
   if(j>4&&j<9&&k<4)return 0xe48b45
   if(j>10&&j<14&&k<7)return 0xcb5540
   if(j===15&&k<5)return 0xffd487
   return 0x4f3442
 }
 for(let u=-half-2;u<half+2;u++){
   let x=side?-u-1:u,r=u<0?-u-1:u,b=r-gap
   for(let z=lo;z<=hi;z++){
     let c,lit=false,h=z-lo
     if(r>=half||h===0||z>=rail){
       c=r===half+1||z>=rail+3?dark:h===0||z===rail?trim:metal
       if(z>=rail&&abs(x)<=3)c=z===rail+1&&!x?0x80fce0:dark
     }else if(b<0){
       c=lobby(x,h-1)
       lit=true
     }else if(b===0||h<=3){
       c=b===0?dark:h===3?trim:metal
     }else if(b===1||h===4){
       c=trim
     }else{
       // The reflected sky and safety band ride with each moving pane.
       const streak=mod((u<0?-b:b)-floor(h*.36),half+6)
       lit=night
       c=night?(office?0x4585ad:arcade?0x594d9f:theatre?0x73354a:0xa66447)
              :side?(h<18?0x214764:0x285674):(h<18?0x28516c:0x316887)
       if(streak<3||streak===5)c=night?(office?0x70b0c8:arcade?0x7584de:0xcb8752):side?0x4984a2:0x5897b4
       else{
         // Products, lamps and the reception desk show faintly behind glass.
         const m=lobby(x,h-1),alpha=night?.48:.16
         c=(((m>>16)*alpha+(c>>16)*(1-alpha))<<16)
           |(((m>>8&255)*alpha+(c>>8&255)*(1-alpha))<<8)
           |((m&255)*alpha+(c&255)*(1-alpha))
       }
       if(h===11&&b%5<3)c=night?0xffc87b:0x98c8cf
       if(b>=3&&b<=5&&h>=10&&h<=24)c=b===5||h===10?dark:b===3?0xfff1c9:0xe7aa63
     }
     art[(u+half+2)*(hi-lo+1)+h]=lit?color(c):shade(color(c),mood,0)
   }
 }
 doorArt.set(key,art)
 return art
}
function drawDoor(d,open,t){
 const {a,b,s,kind}=d,office=kind==='office',theatre=kind==='theatre'
 const half=office?26:theatre?23:17,gap=round(half*open),lo=office?6:4,hi=office?55:59
 const X=round(a-b)-L,Y=(a+b)*.5-T,sign=s?-1:1
 if(!visible(X,Y,68,86))return
 const art=doorElevation(kind,s,half,lo,hi,gap,d.name)
 const sensor=color(gap?sin(t*8)>.2?0xb8fff4:0x66fbc4:0xffae53)
 for(let u=max(-X,-half-2);u<min(W-X,half+2);u++){
   const x=X+u,y=round(Y+sign*u*.5),r=u<0?-u-1:u
   const start=max(lo,y-H+1),end=min(hi,y),i=(u+half+2)*(hi-lo+1)-lo
   for(let z=start,p=(y-z)*W+x;z<=end;z++,p-=W){
     // A lamp, awning, canopy or street tree closer to the viewer must
     // still mask both the sliding glass and people inside the vestibule.
     const dz=heights[p]-z
     if(dz< -1||dz>(office?2:0))continue
     pixels[p]=r>=half&&z>=15&&z<=18?z===15||z===18?color(0x182437):sensor:art[i+z]
     if(r<gap&&z>lo&&z<hi-7)depth[p]=max(8,z-34)
   }
 }
 if(!gap||!mood)return
 // Light spills out only through the uncovered part of the door. Recover
 // each paving pixel's distance from the threshold from its elevation.
 const strength=(mood===2?1:.45)*min(1,gap/5),arcade=d.name==='ARCADE'
 const red=office?45:arcade?89:122,green=office?83:arcade?46:71,blue=office?110:arcade?151:24
 for(let y=max(0,round(Y)-22);y<min(H,Y+30);y++){
   for(let x=max(0,X-58);x<min(W,X+59);x++){
     const p=y*W+x,z=heights[p]
     if(z>6)continue
     const u=(x-X)*sign,n=y+z-Y-u*.5
     if(n<0||n>31)continue
     const v=(1-n/31)*clamp((gap+n*.22-abs(u+n))*.33,0,1)*strength
     if(v<=0)continue
     const c=pixels[p]
     pixels[p]=rgba((c&255)+v*red,(c>>8&255)+v*green,(c>>16&255)+v*blue)
   }
 }
}

// A visit straddles two sidewalk trips. Change clothes only after the
// second return, when the customer is well behind the closed glass.
const visitorLooks=[1,3,4,6,7,8,11,12,13,14,15,17,20,21,22,25,26,28,29,30,32,33,34,37,38]
function visitAt(d,t){
 const seed=(Math.imul(round(d.a),73856093)^Math.imul(round(d.b),19349663))>>>0
 const speed=32+seed%7,reach=customerReach.get(d)??d.reach,run=min(d.run,speed*5.8-reach)
 const hide=52,r=min(21,reach*.44,run*.33),straight=hide+reach-r
 const arc=r*PI/2,length=straight+arc+run-r
 const wait=2.3+(seed%13)*.09,pause=1.6+(seed%9)*.12,brake=.42
 const leg=length/speed+brake/2,period=2*leg+pause+wait
 const cue=d.cue??(-seed*.0001)
 const clock=t-cue-hide/speed-wait/2
 const trip=floor(clock/period)+1,visit=floor(trip/2),age=mod(clock,period)
 const after=mod(trip,2)===1,back=age>period*.5
 const elapsed=clamp(min(age,period-age)-wait/2,0,leg)
 const ease=max(0,elapsed-leg+brake)
 const along=speed*(elapsed-ease*ease/(2*brake))
 // Tangent circular bend between the doorway and the pavement.
 const turn=clamp((along-straight)/arc,0,1),angle=turn*PI/2
 const dist=min(along,straight)-hide+r*sin(angle)
 const side=d.dir*(r*(1-cos(angle))+max(0,along-straight-arc))
 const a=d.a+(d.s?dist:side),b=d.b+(d.s?side:dist)
 const out=d.s?1:7,bend=d.dir*(d.s?-2:2)
 const idle=age-leg-wait/2,stop=idle>=0&&idle<=pause
 // Pause facing the window, then turn to walk back towards the entrance.
 const pivot=clamp(idle/.36,0,1)+clamp((idle-pause+.36)/.36,0,1)
 const row=mod(out+round(bend*(turn+pivot)),8)
 const id=visitorLooks[mod(seed+visit*7,visitorLooks.length)]
 const step=mod(floor((back?2*length-along:along)*12/31.6+id*6),12)
 let prop=null
 if(d.kind==='office')prop='badge'
 else if(after){
   if(d.prop)prop=d.prop
   else if(/^(VINYL|RECORDS|BOOKS|BLOOM)$/.test(d.name))prop=d.name==='BOOKS'?'book':d.name==='BLOOM'?'bouquet':'record'
   else if(d.kind==='theatre'||d.name==='CINEMA')prop='popcorn'
   else if(d.name==='BOBA')prop='boba'
   else prop=/^(COFFEE|CAFE|BEAN)$/.test(d.name)?'coffee':'bag'
 }
 const action=stop&&idle>.33&&idle<pause-.33?(prop==='coffee'?0:prop==='badge'?3:null):null
 const p={a,b,action,z:d.z??4,id,row,step,stop,inside:dist<0,dist,back,prop,hand:d.s?1:-1,key:'visit:'+d.id}
 // Sensor follows the path, so a passerby at the end of a narrow forecourt
 // can't hold the door open. Keep the panels clear through both crossings.
 const u=clamp(min((along-6)/23,(hide+39-along)/23),0,1)
 return {open:u*u*(3-2*u),actors:[p],period,phase:age}
}

// Resolve props on the painted wrist, including the one-pixel idle breath.
function handAt(x,y,id,row,step,stop,hand=1){
 const pose=People.posture.at(mod(id,citizenCount),row,step,stop)
 const {dx,back,profile}=pose,s=(back?1:-1)*hand
 const {fx,fy}=pose.arm(s)
 const l=round(x)-32,t=round(y)-58-(stop&&mod(time+id*.33,3.7)<1.6?1:0)
 return {X:l+pose.X,Y:t+pose.Y,fx:l+fx,fy:t+fy,s,dx,back,profile}
}
function drawErrandProp(p,x,y,z,warm){
 if(!p.prop)return
 const {X,Y,fx,fy,s,dx,back,profile}=handAt(x,y,p.id,p.row,p.step,p.stop,p.hand)
 if(p.prop==='badge'&&(back||profile))return
 // The far hand passes behind the torso.
 const far=p.prop!=='badge'&&dx&&s!==(back?dx:-dx)
 function rect(x0,y0,w,h,ink){
   const rgb=color(ink),base=shade(rgb,mood,0)
   const c=warm?rgba((base&255)+(rgb&255)*warm,(base>>8&255)+(rgb>>8&255)*warm*.68,(base>>16&255)+(rgb>>16&255)*warm*.38):base
   for(let j=max(0,y0);j<min(H,y0+h);j++){
     const level=z+max(3,y-j)-(far?1:0)
     for(let i=max(0,x0);i<min(W,x0+w);i++){
       const n=j*W+i
       if(depth[n]<=level){depth[n]=level;pixels[n]=c}
     }
   }
 }
 const ink=0x32273e
 if(p.prop==='badge'){
   const u=X+dx*3,v=Y+22
   for(let i=0;i<6;i++){
     const w=3-floor(i/2)
     rect(u-w,v+i,1,1,0x145771);rect(u+w,v+i,1,1,0x145771)
   }
   rect(u-2,v+6,5,6,ink);rect(u-2,v+6,4,5,0xfff4d4)
   rect(u-2,v+6,4,2,0x19a7ba);rect(u-1,v+9,2,1,0x8e6b66)
   return
 }
 if(p.prop==='can'){
   rect(fx-2,fy-5,6,10,ink);rect(fx-1,fy-4,4,8,0x079fc2)
   rect(fx-1,fy-4,4,1,0xfffdea);rect(fx-1,fy-1,4,2,0xf8eece)
 }else if(p.prop==='record'||p.prop==='book'){
   const record=p.prop==='record',u=fx+s*3,v=fy+2
   rect(u-6,v,13,14,ink);rect(u-5,v+1,11,12,record?0xffbf40:0x177996)
   if(record){
     rect(u-3,v+3,7,8,0x262038);rect(u-4,v+4,9,6,0x262038)
     rect(u-1,v+6,3,3,0xf95e52);rect(u-2,v+4,2,1,0x9599b5)
   }else{
     rect(u-5,v+2,2,10,0x69c7d0);rect(u-2,v+3,6,1,0xfbf2ca)
     rect(u-2,v+5,4,1,0xfbf2ca);rect(u-5,v+12,10,1,0xfff5da)
   }
 }else if(p.prop==='bouquet'){
   const u=fx+5*s
   for(let j=0;j<10;j++)rect(u-5+floor(j*.4),fy-6+j,11-floor(.4*j)*2,1,0xf8dda7)
   for(let j of [-1,1,0]){
     const v=fy-11+3*abs(j)
     rect(u+4*j-3,v,6,6,0x29624b);rect(u+4*j-2,v-1,5,5,j===0?0xffd441:0xf74777)
     rect(u+4*j-1,v,2,2,0xffefb3)
   }
   rect(u-2,fy,4,1,0xc13a57)
 }else if(p.prop==='popcorn'){
   // Striped theatre carton, wider at the rim.
   const u=fx+s*3,v=fy-6
   rect(u-4,v,9,8,ink);rect(u-3,v+8,7,2,ink)
   rect(u-3,v,7,5,0xfff0ce);rect(u-2,v+5,5,4,0xfff0ce)
   rect(u-3,v+1,2,4,0xc84b41);rect(u,v+1,1,8,0xc84b41);rect(u+2,v+1,2,4,0xc84b41)
   rect(u-3,v-2,7,3,0xffbf55);rect(u-2,v-3,3,3,0xfff3ad);rect(u+2,v-2,2,2,0xfff3ad)
 }else if(p.prop==='coffee'||p.prop==='boba'){
   const u=fx+s*3,v=fy-6,milk=p.prop==='boba'
   rect(u,v-4,2,5,ink);rect(u,v-4,1,4,0xfc725d)
   rect(u-4,v-1,9,3,ink);rect(u-3,v,7,1,0xfff5de)
   rect(u-3,v+2,7,8,ink);rect(u-2,v+2,5,7,milk?0xf9b8af:0xffe6b4)
   rect(u-2,v+2,1,5,0xfff6de)
   if(milk){
     rect(u-2,v+7,2,2,ink);rect(u+1,v+6,2,2,ink);rect(u,v+5,1,1,ink)
   }else{
     rect(u-2,v+4,5,3,0x106f6d);rect(u,v+4,1,2,0xabebbb)
   }
 }else{
   for(let i=0;i<3;i++){
     rect(fx-i-1,fy+i+2,2,1,ink);rect(fx+i,fy+i+2,2,1,ink)
   }
   rect(fx-6,fy+5,13,11,ink);rect(fx-5,fy+6,11,9,0xce7142)
   rect(fx-5,fy+6,8,8,0xffca7d);rect(fx-5,fy+6,10,1,0xffedb5)
   rect(fx-3,fy+9,4,3,0x187774);rect(fx-2,fy+8,2,5,0x187774)
 }
}

// A tap keeps a sensor active for a moment. Repeated taps prolong the hold
// without snapping a closing panel back to the beginning of its animation.
const doorTouches=new Map()
function slide(f){
 f=clamp(f,0,1)
 return f*f*(3-2*f)
}
function opening(d,t,auto){
 const tap=doorTouches.get(d.id)
 if(!tap)return auto
 const age=t-tap.t
 if(age<0||age>=2.6)return auto
 const motion=min(tap.from+(1-tap.from)*slide(age/.58),slide((2.6-age)/.64))
 return max(auto,motion)
}
function touchDoor(d,t){
 const from=opening(d,t,visitAt(d,t).open)
 doorTouches.set(d.id,{t,from})
}
function entrances(t){
 for(const d of CITY.doors){
   const {a,b,id,kind}=d
   if(!visible(a-b-L,(a+b)*.5-T,380,270))continue
   const {actors,open}=visitAt(d,t),gap=opening(d,t,open)
   drawDoor(d,gap,t)
   if(gap>0&&gap<1){
     const prev=opening(d,t-.025,visitAt(d,t-.025).open)
     const sound=gap<prev?'glide':kind==='office'?'reader':'entry'
     emit(sound,a,b,25,1,id)
   }
   for(const p of actors){
     let walker=null
     if(!offline){
       // Follow the same person through a purchase. The camera stays on
       // the threshold while the visitor is out of sight behind the wall.
       const x=p.inside?a-b:p.a-p.b,y=(p.inside?a+b:p.a+p.b)*.5-p.z-30
       const u=round(x-L),v=round(y-T)
       const clear=u>15&&u<W-15&&v>26&&v<H-25&&heights[(v-10)*W+u]<p.z+43
       walker={id:p.id,key:p.key,x,y,row:p.row,step:p.step,stop:p.stop,open:!p.inside&&clear,
         inside:p.inside?d.name:null,predict:dt=>{
           const q=visitAt(d,t+dt).actors[0]
           return {x:q.a,y:q.b,z:q.z,row:q.row,stop:q.stop||q.inside}
         }}
       walkers.push(walker)
     }
     if(p.dist<=-35)continue
     if(!p.stop&&!p.inside)emit('foot',p.a,p.b,p.z,.66,20000+id)
     p.light=gap*clamp(1-max(0,p.dist)/48,0,1)
     if(p.action!==null)person(p.a,p.b,p.z,p.id,11,p.action,d.dir<0,true,walker)
     else person(p.a,p.b,p.z,p.id,p.row,p.step,false,p.stop,walker,p)
   }
 }
}

// A coach has two 26-unit leaves-and-frame assemblies. Their axes are the
// centres of the red panels in tools/fleet.js, 41 and 201 from the west end.
function rally(t){
 for(const [a,b,id] of CITY.courts){
   if(!visible(a-b+100-L,(a+b+244)*.5-T,330))continue
   let k=(t+id*.711)/(1.45+(id%5)*.04),n=floor(k),f=k-n,rev=n%2
   const aim=i=>b+67+30*sin(1.72*i+id)
   let start=aim(n),end=aim(n+1)
   let u=a+47+242*(rev?1-f:f),v=start+(end-start)*f
   let h=f<.75?34*(1-f/.75)+66*sin(f/.75*PI):34*(f-.75)*4+9*sin((f-.75)*4*PI)
   for(let j=0;j<2;j++){
     let active=j===rev,q=active?f:1-f
     let target=active?start:end
     let g=active?aim(n+2):aim(n-1)
     let pos=target+(g-target)*.5*(1-cos(PI*clamp((q-.14)/.73,0,1)))
     let dir=j?-1:1,x=a+(j?303:33),y=pos+dir*9
     const step=mod(floor((pos-b)*.42),12)
     person(x,y,5,(id+j*9)%citizenCount,j?5:1,step,false,q<.14||q>.87)
     actor(x,y,5,(xx,yy,z)=>{
       let swing=sin(min(1,q*3.8)*PI/2)
       const rx=xx+dir*(22-8*swing),ry=yy-30-14*swing
       const c=color(j?0xff723b:0x183855)
       for(let i=0;i<16;i++){
         let p=i/15
         pixel(xx+dir*6+(rx-xx-dir*6)*p,yy-19+(ry-yy+19)*p,z+46,c,2,2)
       }
       for(let i=0;i<28;i++)pixel(rx+cos(i*TAU/28)*6,ry+sin(i*TAU/28)*9,z+50,c,2,2)
       for(let i=-3;i<4;i+=3)for(let j=-5;j<=5;j+=2)pixel(rx+i,ry+j,z+50,color(0xfff9d2))
     },66,6)
   }
   actor(u,v,5,(x,y,z)=>{
     blob(x,y,5,4,2)
     pixel(x-2,y-h-2,h+12,color(0x607637),6,6)
     pixel(x-1,y-h-2,h+13,color(0xfff642),4,5)
     pixel(x-1,y-h-2,h+14,whiteBall,2,2)
   },120,42)
   if(f<.26)emit('tennis',u,v,10,.86,id)
 }
}
const whiteBall=color(0xffffdf)
const fauna=Wildlife
function leaves(t){
 for(let [x,y] of CITY.blossoms){
   x-=L;y-=T
   if(!visible(x,y,205))continue
   for(let j=0;j<6;j++){
     let f=mod(t*.16+j*.237+(x+L)*.021,1)
     let v=round(118*(1-f)),u=sin(j*8.5+f*TAU)*16+j*13-40+f*45
     const col=mood===2?0xebb3bc:mood===1?0xffb387:0xffc8c6
     pixel(x+u,y-v+sin(j)*7,v+19,color(col),j%2+2,1+floor(1.8*abs(cos(f*TAU*2))))
   }
 }
}
// Koi and ducks follow separate orbit lanes. On each new splash, start
// from the actual current positions, even if someone taps twice in a row.
const feedings=new Map()
const ripples=new Map()
const surfaceTaps=[]
function rippleAt(x,y,t){
 if(surfaceTaps.length&&t-surfaceTaps[surfaceTaps.length-1].t<.12)return
 surfaceTaps.push({x,y,t})
 if(surfaceTaps.length>12)surfaceTaps.shift()
}
function paddle(lake,a,b,t){
 const events=(ripples.get(lake)||[]).filter(e=>t>=e.t&&t-e.t<5)
 // Coalesce touch bursts without dropping an earlier, still-active wake.
 if(events.length&&t-events[events.length-1].t<.2)return
 events.push({a,b,t})
 ripples.set(lake,events)
}
function drawDuck(x,y,z,type,left,dip,dx,dy,t,id){
 const young=type==='young',size=young?7:13
 const sprite=fauna.duck(type,dip)
 const glint=color(mood===2?0x5b8da9:mood===1?0xffd69b:0xddfff6)
 const d=max(.3,hypot(dx,dy*2)),vx=dx/d,vy=dy/d
 // A pair of broken ripples trails the actual swimming direction.
 for(let i=0;i<12;i++){
   const f=mod(t*.65+i/12+id*.17,1),r=2+f*size*1.63,w=size*(.57+f*.73)
   for(let s of [-1,1]){
     const u=x-vx*r+vy*w*2*s,v=y-vy*r-vx*w*s/2
     if(f<.78&&i%4)water.stroke(pixels,waterFrame.mask,round(u),round(v),young?2:3,W,H,glint,198*(1-f))
   }
 }
 blob(x,y+1,z,size,young?2:3,.29)
 blit(sprite,x,y+round(sin(t*3+id)*.54),z,left)
 pixel(x-size*.55,y+1,z,glint,size)
 pixel(x+size*(left?-.95:.6),y,z,glint,4)
}
function lakeLife(lake,t){
 const [a,b,r,h]=lake
 if(!visible(a-b-L,(a+b)/2-T,r+h+180))return
 const events=ripples.get(lake)||[]
 for(const e of events){
   const age=t-e.t
   if(age<0||age>2.25)continue
   if(age<.55)emit('splash',e.a,e.b,3,.68,round(e.t*1000))
   const x=e.a-e.b-L,y=(e.a+e.b)*.5-T-3
   water.ripple(waterFrame,x,y,age,mood,86)
 }
 const birds=fauna.waterfowl(lake,t,events)
 birds.forEach(({a,b,type,left,dip,dx,dy},i)=>drawDuck(a-b-L,(a+b)*.5-T-3,3,type,left,dip,dx,dy,t,i))
}
function isLakeSurface(x,y){
 const u=round(x-CITY.L),v=round(y-CITY.T),tile=tiles.get(floor(u/TS)+'_'+floor(v/TS))
 const i=(v%TS)*TS+u%TS
 return !!tile?.light&&tile.z[i]===3&&(tile.light[i]&7)===4
}
function shoal(r,t,food){
 const age=food?t-food.t:Infinity
 if(age===0)return food.start
 const group=[]
 for(let i=0;i<7;i++){
   const duck=i>=4,j=duck?i-4:i
   const v=duck?t*.17+j*.45:t*.25+j*1.7
   let x=duck?(r-29)*sin(v):(r-55)*cos(v)
   let y=duck?(r-33)*cos(v)*.44:(r*.22-4)*sin(v)
   let left=duck?cos(v)<0:sin(v)>0
   if(age>=0&&age<9){
     const q=food.start[i]
     // Give fish room to face inward. Ducks collect farther out, on
     // the surface, and bob their heads while the koi circle below.
     const spacing=min(1,r/178)
     const dx=[49,-36,-52,37,-16,14,88][i]
     const dy=[8,17,-12,-21,-35,34,11][i]
     const px=food.x+spacing*(dx+sin(2*t+i)*6),py=food.y+spacing*(dy+cos(3*t+i)*3)
     const scale=min(1,(r-29)/max(1,hypot(px,2*py)))
     const tx=px*scale,ty=py*scale
     const delay=j*.14+(duck?.36:0)
     const travel=.75+hypot(tx-q.x,2*(ty-q.y))/(duck?88:123)
     const k=slide((age-delay)/travel),out=slide((age-5)/4)
     const u=q.x+k*(tx-q.x),w=q.y+k*(ty-q.y)
     left=age<delay?q.left:age<delay+travel?tx<q.x:age<5?food.x<tx:age<8.65?x<tx:left
     x=u+(x-u)*out;y=w+(y-w)*out
   }
   group.push({x,y,left})
 }
 return group
}
function feedPond(pond,dx,dy,t){
 const [_,a,b,r]=pond,old=pondEvent(pond,t)
 feedings.set(a,{x:dx,y:dy,t,start:shoal(r,t,old)})
}
function pondEvent(pond,t){
 const [,a,,r]=pond,tap=feedings.get(a)
 if(tap&&t>=tap.t&&t-tap.t<9)return tap
 if(pond[4]!=='garden')return null
 // The visitor on the garden bridge scatters fish food every so often.
 const start=t-mod(t-1.6,16)
 if(tap&&t>=tap.t&&start<tap.t+9)return null
 const [x,y]=CITY.garden.food
 return {x,y,t:start,start:shoal(r,start,null)}
}
// Downsample each frame independently to keep tails out of adjacent frames.
function koiStrip(){
 if(sprites.smallKoi)return sprites.smallKoi
 const src=sprites.koi,w=37*16,h=17,data=new Uint32Array(w*h)
 for(let f=0;f<16;f++)for(let y=0;y<h;y++)for(let x=0;x<37;x++){
   data[y*w+f*37+x]=src.data[round(y*25/16)*src.w+f*57+round(x*56/36)]
 }
 return sprites.smallKoi={w,h,data}
}
function pondLife(pond,x,y,t){
 const [,a,b,r]=pond,food=pondEvent(pond,t)
 if(pond[4]==='garden'){
   const toss=mod(t-.56,16)
   const recent=t-feedings.get(a)?.t<9
   const throwing=toss>.13&&toss<.8&&!recent
   const [u,v,z]=CITY.garden.bridge
   person(u,v,z,33,throwing?11:7,throwing?2:0,throwing,true)
   if(toss>.32&&toss<1.04&&!recent){
     const f=(toss-.32)/.72
     const [fx,fy]=CITY.garden.food,sx=u-v-L-12,sy=(u+v)*.5-T-z-46
     for(let i=-2;i<=2;i++)pixel(sx+(x+fx-sx+i*5)*f,sy+(y+fy-5-sy+i*2)*f*f,84,shade(color(0xffc45d),mood,0),3,2)
   }
 }
 const age=food?t-food.t:Infinity
 if(age<5){
   const u=x+food.x,v=y-5+food.y
   if(age<.7)emit('splash',a+food.y+food.x*.5,b+food.y-food.x*.5,5,1,round(food.t*1000))
   water.ripple(waterFrame,u,v,age,mood,43)
   for(let j=0;j<11;j++)if(age<2.8+j*.2){
     const d=min(1,age*2.7)*(8+j*1.66)
     const xx=u+d*cos(j*2.4),yy=v+d*.5*sin(j*2.4)+sin(t*4+j)
     pixel(xx,yy,6,shade(color(0xab572c),mood,0),3,3)
     pixel(xx,yy,6,shade(color(0xffdc73),mood,1),2,2)
   }
 }
 const group=shoal(r,t,food)
 const previous=shoal(r,max(t-.12,food?.t??-Infinity),food)
 for(let i=0;i<7;i++){
   const {x:dx,y:dy,left}=group[i],u=x+dx,k=y+dy-5
   if(i<4){
     blit(koiStrip(),u,k,5,!left,floor(12*t+i*3)%16*37,0,37,17,18,8)
     continue
   }
   const dip=age>3&&age<5?round(3*clamp(sin(t*6+i),0,1)):0
   const prev=previous[i]
   drawDuck(u,k,5,i===4?'drake':'hen',left,dip,dx-prev.x,dy-prev.y,t,i)
 }
}

function outdoors(t){
 const white=mood===2?0xffffca68:color(0xedffff)
 Object.assign(waterFrame,{dst:pixels,src:background,w:W,h:H,l:L,top:T})
 water.paint(waterFrame,t,mood,CITY)
 for(let i=surfaceTaps.length-1;i>=0;i--){
   const e=surfaceTaps[i],age=t-e.t
   if(age>2.25||age<0){surfaceTaps.splice(i,1);continue}
   if(!visible(e.x-L,e.y-T,140))continue
   if(age<.55)emit('splash',e.y+e.x/2,e.y-e.x/2,0,.64,round(e.t*1000))
   water.ripple(waterFrame,e.x-L,e.y-T,age,mood,118)
 }
 for(const lake of CITY.lakes||[])lakeLife(lake,t)
 for(const pond of CITY.water){
   const [type,a,b,R]=pond
   let x=round(a-b)-L,y=round((a+b)*.5)-T
   if(!visible(x,y,R+60))continue
   if(type==='jet'){
    for(let k=0;k<10;k++){
      let v=k*TAU/10
      for(let j=0;j<2;j++){
       let f=mod(t*.93+k*.53+j*.5,1),d=f*(R-20),h=90+45*sin(f*PI)-72*f*f
       pixel(x+cos(v)*d,y+sin(v)*d*.5-h,h+7,white,3,4)
       let q=mod(t*2+k*.17,1)
       pixel(x+cos(v)*(R-19)+q*8,y+sin(v)*(R-19)*.5-18-9*sin(q*PI),33,white,3,3)
      }
    }
   }else if(type==='pond')pondLife(pond,x,y,t)
 }
 for(let [a,b,h] of CITY.smoke){
   let x=a-b-L,y=(a+b)/2-T-h
   if(!visible(x,y,130))continue
   for(let i=0;i<4;i++){
     let f=mod(t*.26+i*.25+a,1)
     for(let k=0;k<7;k++)if(f<.92){
       let X=round(x+f*f*38+sin(k*2+i)*9*f),Y=round(y-f*65-cos(k*2+i)*6),p=Y*W+X
       if(X>3&&Y>3&&X<W-6&&Y<H-6&&heights[p]<h+80){
        const c=pixels[p],v=.38*(1-f)
        let shade=rgba((c&255)*(1-v)+v*243,(c>>8&255)*(1-v)+v*230,(c>>16&255)*(1-v)+v*215)
        pixel(X,Y,h+68,shade,4,4)
       }
     }
   }
 }
}
function birds(t){
 if(mood===2)return
 // Fly in loose groups over the full world, passing behind higher roofs.
 for(let i=0;i<15;i++){
   const sign=i%3?1:-1,pace=77+i%4*8
   const x=CITY.L+mod(t*pace*sign+i*3983,CITY.W)-L
   const y=CITY.T+mod(i*2297,CITY.H)-T+sin(t*.45+i)*74
   if(!visible(x,y,200))continue
   for(let j=0;j<2+i%3;j++){
     const dx=sign*(j*51+sin(t*.96+j*2)*8),dy=(j%2?17:-11)*j+cos(t*.81+j)*11
     blit(fauna.gull(t,i*4+j),x-dx,y+dy,285+j*12,sign<0)
   }
 }
 if(!CITY.cruise)return
 // A second group banks above the wake. Each gull follows a slightly
 // earlier hull position and circles independently while the boat docks.
 const stops=CITY.cruise.stops
 function flight(clock,j){
   const s=harbor.pose(stops,clock-.95-j*.61)
   const f=clock*.83+j*2.34
   const x=s.a-s.b+cos(f)*(145-j*23)
   const y=(s.a+s.b)*.5+sin(f)*81
   const h=129+j*23+sin(f*.62+j)*33
   return [x-L,y-T,h]
 }
 for(let j=0;j<3;j++){
   const [x,y,h]=flight(t,j)
   if(!visible(x,y,248))continue
   const left=x<flight(t-.22,j)[0]
   blob(x+12,y+6,0,11,3,.17)
   blit(fauna.gull(t,j),x,y-h,h,left)
 }
}
const harbor=Harbor
// Record only the ship faces that pass the depth test. The pier gate uses
// the same rasterizer but stays on shore. Zero means no ship at this pixel.
let ferryDepth=null
function shipFace(points,c,kind,light){
 hullFace(points,c,kind,light,ferryDepth)
}
function hullFace(points,c,kind=0,light=1,pick=null){
 const q=points.map(([a,b,z])=>[a-b-L,(a+b)*.5-z-T,z])
 const tint=rgba((c>>16)*light,(c>>8&255)*light,(c&255)*light)
 const col=mood?shade(tint,mood,kind):tint
 let top=H,bot=0
 for(let v of q){top=min(top,v[1]);bot=max(bot,v[1])}
 for(let y=max(0,Math.ceil(top));y<min(H,bot);y++){
   let l=1e7,r=-1e7,lz=0,rz=0
   for(let j=0;j<q.length;j++){
     const a=q[j],b=q[(j+1)%q.length]
     if((a[1]>y)===(b[1]>y))continue
     const f=(y-a[1])/(b[1]-a[1]),x=a[0]+f*(b[0]-a[0]),z=a[2]+f*(b[2]-a[2])
     if(x<l){l=x;lz=z}
     if(x>r){r=x;rz=z}
   }
   const x0=max(0,Math.ceil(l)),end=min(W,Math.ceil(r))
   for(let x=x0,i=W*y+x0;x<end;x++,i++){
     const z=round(lz+(rz-lz)*(x-l)/(r-l))
     if(depth[i]<=z){
       depth[i]=z;pixels[i]=col
       if(pick)pick[i]=z+1
     }
   }
 }
}
// A ticket follows the same visitor through the short walk inside the
// cabin. The boarding queue and observation deck never draw a second copy.
function ferryRider(p){
 if(offline)return null
 const {a,b,z,id,row,step,waiting,inside}=p
 const x=a-b,y=(a+b)/2-z-29,u=round(x-L),v=round(y-T)
 const open=!inside&&u>=12&&u<W-12&&v>=29&&v<H-24&&heights[v*W+u]<z+32
 const walker={key:'ferry:'+id,id,x,y,open,row,step,stop:waiting||p.stop,seated:p.sit>=.75,inside:inside?'Ferry cabin':null}
 walkers.push(walker)
 return walker
}
function upperDeck(stops,s,t){
 const party=harbor.deckParty(s)
 for(const p of party){
   const {a,b,z,id,row,step,sit}=p
   const walker=ferryRider(p)
   const light={dist:18*p.stairs,light:.39,inside:p.inside}
   if(sit>=.75){
     // The local seat is 13 pixels above the deck. Match the 45px hip
     // anchor in the directional atlas to the cushion as the hull turns.
     // Glances are staggered and turn outward over the rail. Keep both
     // feet planted even when the ferry rotates through a sprite heading.
     const glance=mod(t+id*1.17,6.7)<1.86&&sit===1
     const blink=!glance&&mod(t+id*.43,3.9)<.13
     const view=glance?(p.j===0?13:12):(blink?12:8)+(row>>2)
     person(a,b,z-1,id,view,glance?row:8+(row&3),false,false,walker,light)
   }else if(sit>.14){
     person(a,b,z-1,id,10,7+min(row,8-row),row>4,false,walker,light)
   }else person(a,b,z,id,row,step,false,p.stop,walker,light)
 }
 // A passenger disappears behind the cabin wall before climbing the
 // stairs. Keep a camera target inside until the same person reappears.
 if(!offline&&following?.startsWith('ferry:')&&!walkers.some(w=>w.key===following)){
   const id=Number(following.slice(6))
   const group=harbor.groups.findIndex(g=>g.includes(id)),outbound=mod(s.i+1,stops.length)===group
   if(outbound||s.i===group&&s.dt<5){
     ferryRider({id,a:s.a,b:s.b,z:52,inside:true,waiting:true,row:1,step:0})
   }
 }
}
function harborLife(t){
 const {stops}=CITY.cruise,s=harbor.pose(stops,t)
 for(const stop of stops){
   let [a,b]=stop
   if(visible(a-b-L,(a+b)/2-T,260))harbor.gangway(stop===s.stop?s:{stop,ramp:0,gate:0},hullFace)
 }
 for(let p of harbor.passengers(stops,t)){
   const walker=ferryRider(p)
   person(p.a,p.b,p.z,p.id,p.row,p.step,false,p.waiting,walker,p)
   if(!p.waiting&&!p.inside)emit('foot',p.a,p.b,p.z,.57,p.id+8000)
 }
 const {a,b,speed}=s,x=a-b-L,y=(a+b)*.5-T
 emit('diesel',a,b,14,.3+min(1.5,speed/129),917)
 if(s.horn)emit('horn',a,b,58,s.horn,917)
 if(s.ramp>0&&s.ramp<1)emit('gangway',s.stop[0],b-62,27,.75,917)
 if(!visible(x,y,380))ferryDepth=null
 if(!visible(x,y,1024))return
 if(!s.moored||s.dt<water.wakeSeconds)water.wake(waterFrame,clock=>harbor.pose(stops,clock),t,mood)
 if(!visible(x,y,380))return
 if(ferryDepth?.length===depth.length)ferryDepth.fill(0)
 else ferryDepth=new Uint16Array(depth.length)
 harbor.model(s,shipFace)
 water.hull(waterFrame,depth,heights,x,y,t,mood,min(1,speed/132))
 // A work light over the open door reaches the deck and gangway. Recover
 // deck coordinates from depth so it cannot spill onto the water below.
 if(mood&&s.gate){
   const [px,py]=s.stop,ox=px-py-L,oy=(px+py)*.5-T
   for(let v=max(0,floor(oy-95));v<min(H,oy+8);v++){
     for(let u=max(0,floor(ox-66));u<min(W,ox+132);u++){
       const i=v*W+u,z=depth[i]
       if(z<19||z>26)continue
       const a=v+z-oy+(u-ox)*.5,b=v+z-oy-(u-ox)*.5
       const d=((a+4)/48)**2+((b+36)/83)**2
       if(d>=1)continue
       const f=(1-d)**2*s.gate*(mood===2?1:.38),c=pixels[i]
       pixels[i]=rgba((c&255)+100*f,(c>>8&255)+76*f,(c>>16&255)+36*f)
     }
   }
 }
 upperDeck(stops,s,t)
}
function paint(){
 if(dirty)terrain()
 if(!ready||!loaded)return
 if(tracking)tracking.length=0
 pixels.set(background)
 // Depth is compared at each covered pixel, including between moving sprites.
 // A long bus can pass behind a cyclist even when its centre is closer.
 if(!depth||depth.length!==heights.length)depth=new Uint16Array(heights.length)
 depth.set(heights)
 crowd.length=0
 if(mood===2)groundLights=CITY.lights.filter(l=>(l[3]===2||l[3]===3)&&visible(l[0]-L,l[1]-T,220))
 queue=[];emitters=[]

 outdoors(time);rally(time);people(time);entrances(time)
 traffic(time);bikes(time)
 if(CITY.cruise)harborLife(time)
 animateCity(time,byId,{routeWalker,vehicle,person,actor,hullFace,emit,strideAt,pixel,color,blob,blit,sprites,signalPhase})
 queue.sort((a,b)=>a[0]-b[0])
 for(let [,x,y,z,draw] of queue)draw(x,y,z)
 leaves(time);birds(time)
 if(g){g.putImageData(screen,0,0)}
}
