// Use the same actors for non-grid streets, staircases and custom schedules.
// Nodes are [seconds,a,b,z]. Repeat a position for a wait, close the loop at
// the last node, or call only during the visible portion of an open route.
function sampleRoute(nodes,clock){
 const t=mod(clock,nodes[nodes.length-1][0])
 let meters=0,last=1
 for(let i=1;i<nodes.length;i++){
   const [start,a,b,z]=nodes[i-1],[end,u,v,h]=nodes[i]
   const d=hypot(u-a,v-b)
   if(end<=start)throw Error('Route times must increase')
   if(d)last=mod(1+round(-Math.atan2(v-b,u-a)*4/PI),8)
   if(end>t){
     const k=(t-start)/(end-start)
     return {a:a+(u-a)*k,b:b+(v-b)*k,z:z+(h-z)*k,row:last,step:mod(floor((meters+d*k)*12/32),12),stop:d===0}
   }
   meters+=d
 }
}
function routeWalker(key,id,nodes,t,action=null){
 const p=sampleRoute(nodes,t)
 const {a,b,z,row,step,stop}=p,x=a-b,y=(a+b)/2-z-30
 const xx=round(x-L),yy=round(y-T)
 const walker={id,key:'route:'+key,x,y,row,step,stop,open:xx>=0&&yy>15&&xx<W&&yy<H&&heights[(yy-14)*W+xx]<z+45}
 walkers.push(walker)
 if(stop&&action!==null)person(a,b,z,id,11,action,false,true,walker)
 else person(a,b,z,id,row,step,false,stop,walker)
 if(!stop)emit('foot',a,b,z,.74,id)
 return p
}
function vehicle(a,b,z,id,axis=0,reverse=false,braking=false,type='car'){
 const bus=type==='bus',rev=Number(!!reverse)
 const s=sprites[bus?'b'+rev:type==='taxi'?'taxi'+rev:'c'+(mod(id,12)+12*rev)]
 actor(a,b,z,(x,y,h)=>{
   carShadow(x,y,axis,bus)
   if(mood===2)roadLights(x,y,axis,rev,bus,braking)
   const im=braking&&reverse?brakeSkin(s):s
   blit(im,x,y,h,!!axis)
   probe(bus?'bus':'car',im,x,y,im.x,im.y,!!axis)
 },175)
}
