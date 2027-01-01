'use strict'
// Wildlife shares the city's simulation clock. A pose never depends on
// whether the camera has visited a patch of water.
const Wildlife=(()=>{
 const {cos,sin,PI,round,floor,max,min,hypot,abs}=Math
 const clamp=t=>max(0,min(1,t)),tau=2*PI
 const smooth=t=>clamp(t)**2*(3-2*clamp(t))
 const cache=new Map()
 // Pixel runs in local coordinates relative to the waterline or wing root.
 function stamp(key,w,h,x,y,draw){
   if(cache.has(key))return cache.get(key)
   const data=new Uint32Array(w*h)
   const span=(u,v,n,c,rows=1)=>{
     const col=(255<<24)|(c>>16)|(c&0xff00)|((c&255)<<16)
     for(let j=v;j<v+rows;j++){
       const p=(y+j)*w+x+u
       data.fill(col,p,p+n)
     }
   }
   draw(span)
   const art={w,h,x,y,data}
   cache.set(key,art)
   return art
 }
 function duck(type,dip=0){
   const chick=type==='young',male=type==='drake'
   const stroke=0x3a363a,cream=0xffefc7
   return stamp(type+dip,40,24,19,21,run=>{
     if(chick){
       run(-7,-5,12,stroke,4);run(-5,-2,9,stroke,3)
       run(-8,-6,4,stroke,2);run(-6,-5,10,0xf3ad37,4)
       run(-6,-5,6,cream);run(-3,-3,4,0x93522d)
       run(0,-10+dip,6,stroke,7);run(1,-11+dip,4,stroke)
       run(1,-10+dip,4,0xffdf68,7);run(0,-8+dip,4,0xffdf68,3)
       run(1,-10+dip,3,0xa56534);run(4,-8+dip,1,stroke)
       run(5,-6+dip,3,0xf28124,2)
       return
     }
     // Displace a small amount of water at the breast. Feet stay submerged.
     run(-13,-7,24,stroke,6);run(-10,-4,20,stroke,5)
     run(-11,-9,20,stroke,4);run(-7,-10,14,stroke)
     run(-16,-10,4,stroke,2);run(-15,-8,5,stroke,3)
     run(-12,-7,22,male?0xccd1be:0xb78047,5)
     run(-10,-4,19,male?0x92968c:0x976542,4)
     run(-10,-8,17,male?0xe7e5c9:0xe1ad66,4)
     run(-8,-9,12,cream);run(-12,-7,14,0x6d5344,3)
     run(-9,-8,12,male?0xacaba0:0x876037,2)
     run(-10,-5,8,0x363d78,2);run(-9,-3,7,cream)
     for(let j=0;j<3;j++)run(-6+j*3,-7+j,2,male?0x767575:0xe1ad66)
     run(4,-9,6,male?0x9b5235:0xdfae69,6)
     const h=-19+dip*2,u=4+dip
     run(5,-12,6,stroke,6);run(6,-11,4,male?0x234940:0xe6bb78,6)
     if(male)run(5,-10+min(dip,2),6,cream)
     run(u+1,h-1,6,stroke);run(u,h,9,stroke,8);run(u+1,h+8,7,stroke)
     run(u+1,h,6,male?0x208375:0xb77b3f,7)
     run(u+1,h+1,7,male?0x175853:0xe5b778,6)
     run(u+2,h,4,male?0x48ac90:0xf6c983)
     if(!male)run(u,h+3,6,0x784732)
     run(u+6,h+2,2,stroke,2);run(u+6,h+2,1,cream)
     run(u+8,h+5,5,stroke,2)
     run(u+8,h+4,4,male?0xffd046:0xff9638,2)
     run(u+12,h+5,1,0xf48e37)
   })
 }
 // Sample one common route at successive delays. A disturbance offsets
 // the current trajectory locally. It decays to zero even after repeated taps.
 function waterfowl(lake,t,events=[]){
   const [a,b,rx,ry]=lake,group=[]
   const period=rx>200?44:34
   function at(i,time){
     const q=(time-[0,1.76,3.14,4.5,12][i])*tau/period
     const inner=i===4?.81:1
     let u=a+rx*inner*cos(q),v=b+ry*inner*sin(q)
     if(i>0&&i<4){
       const offset=(i%2?6:-6)+2*sin(i+time*2)
       u+=offset*cos(q);v+=offset*sin(q)
     }
     let du=0,dv=0
     for(const e of events){
       const f=time-e.t
       if(f<0||f>5)continue
       const dx=u-e.a,dy=v-e.b,d=hypot(dx,dy)
       const push=smooth(f/.95)*smooth((5-f)/3.7)*smooth(1-d/206)
       du+=push*(dx+4*sin(i))*39/max(26,d)
       dv+=push*(dy+4*cos(i))*30/max(26,d)
     }
     const k=min(1,33/max(1,hypot(du,dv)))
     return [u+du*k,v+dv*k]
   }
   for(let i=0;i<5;i++){
     const [u,v]=at(i,t),[x,y]=at(i,t-.12)
     const type=i===0?'hen':i===4?'drake':'young'
     const dip=round((type==='young'?1:3)*clamp((cos(t*1.17+i*2.61)-.87)/.13))
     group.push({a:u,b:v,left:u-x<v-y,dx:u-x-v+y,dy:(u-x+v-y)/2,type,dip})
   }
   return group
 }
 // Two jointed wings and alternating periods of flapping and gliding.
 function gull(t,id){
   const q=t*8.5+id*2.1
   const lift=round((sin(q)*.94+.06)*5*clamp(1.4+sin(t*1.3+id)*1.65))
   const bank=round(2*sin(t*1.87+id*3.7))
   return stamp('g'+lift+'/'+bank,46,34,23,16,run=>{
     const dark=0x374355,mantle=0xb9cfdb,white=0xfff8e4
     for(let side of [-1,1]){
       const length=side<0?20:14
       for(let j=0;j<=length;j++){
         const f=j/length,elbow=min(1,f*2),tip=max(0,f*2-1)
         const y=round(-elbow*5+tip*4-lift*(elbow*.46+tip*1.18)+side*bank*f)
         const width=round(6-4*tip-2*elbow)
         const u=side*j
         run(u,y+1,1,dark,2+width)
         run(u,y,1,f>.79?dark:side<0?white:mantle,width+1)
         if(f<.85)run(u,y,1,white)
       }
     }
     run(-8,2,13,dark,3);run(-7,1,12,white,3)
     run(-7,3,9,mantle,2);run(-9,0,4,white,2)
     run(3,-1,5,dark,5);run(3,-2,4,white,5);run(6,-1,1,dark)
     run(7,1,3,0xe59b34)
   })
 }
 return {duck,gull,waterfowl}
})()
