'use strict'
// A harbor circuit in simulation seconds. Positions, ramp, passenger exchange,
// wake, sound and follow camera all sample this one clock, including on pause.
const Harbor=(()=>{
 const {sin,cos,PI,atan2,min,max,hypot,floor,round,abs}=Math
 const clamp=x=>min(1,max(0,x)),mod=(t,p)=>((t%p)+p)%p
 const dwell=18,times=[0,36,72],cycle=times[2]
 // Each trio is indexed by its destination. IDs persist through the cabin.
 const groups=[[2,5,8],[12,15,18]]
 // Two south-facing berths. The hatch must face the pier on arrival.
 function circuit(stops){
   const [[l,y],[r,z]]=stops.map(([a,b])=>[a-94,b])
   return [
     [[l,y],[l+245,y],[(l+r)/2,(y+z)/2+120],[r-200,z],[r,z]],
     [[r,z],[r+178,z],[r+318,z+35],[r+485,z+209],[r+200,z+390],[l-220,y+390],[l-360,y+175],[l-200,y],[l,y]]
   ]
 }
 // Resample the spline by distance so denser waypoints around a bend
 // don't make the boat lurch or cut across the shoreline.
 function position(route,u){
   const j=min(floor(u),route.length-2),q=u-j
   const a=route[max(0,j-1)],b=route[j],c=route[j+1],d=route[min(route.length-1,j+2)]
   const xy=[],tangent=[]
   for(let k=0;k<2;k++){
     const m=(c[k]-a[k])*.5,n=(d[k]-b[k])*.5,v=c[k]-b[k]
     xy.push(b[k]+q*(m+q*((3*v-2*m-n)+q*(m+n-2*v))))
     tangent.push(m+q*(2*(3*v-2*m-n)+q*3*(m+n-2*v)))
   }
   return {xy,tangent}
 }
 function sample(route){
   const dist=[0]
   let prev=route[0]
   for(let j=1;j<=(route.length-1)*40;j++){
     const {xy}=position(route,j/40)
     dist.push(dist[j-1]+hypot(xy[0]-prev[0],xy[1]-prev[1]))
     prev=xy
   }
   return {route,dist}
 }
 let cached,routes
 function pose(stops,t){
   if(stops!==cached){cached=stops;routes=circuit(stops).map(sample)}
   const now=mod(t,cycle),i=now<times[1]?0:1,dt=now-times[i]
   const duration=times[i+1]-times[i]-dwell
   const f=clamp((dt-dwell)/duration),{route,dist}=routes[i]
   const length=dist[dist.length-1],h=.21
   const distance=length*(f<h?f*f/(2*h):f>1-h?1-h-(1-f)**2/(2*h):f-h/2)/(1-h)
   let j=1
   while(j<dist.length-1&&dist[j]<distance)j++
   const u=(j-1+(distance-dist[j-1])/(dist[j]-dist[j-1]))/40
   const {xy,tangent}=position(route,max(0,min(route.length-1,u)))
   const speed=length*clamp(min(f,1-f)/h)/(duration*(1-h))
   const ramp=clamp(min((dt-.36)/1.12,(17.04-dt)/1.12))
   const gate=clamp(min((dt-1.5)*3,(15.86-dt)*3))
   return {a:xy[0],b:xy[1],heading:atan2(tangent[1],tangent[0]),i,dt,now,speed,ramp,gate,
     horn:clamp(min(dt-16.28,17.74-dt)*3),moored:dt<dwell,stop:stops[i],next:stops[(i+1)%2]}
 }
 // At each landing the arriving trio splits left and the waiting line
 // advances on the right. Crossing the hinged section requires a fully
 // extended ramp and a fully retracted gate.
 function passengers(stops,t){
   const list=[]
   for(let i=0;i<stops.length;i++){
     const [a,b,length]=stops[i],age=mod(t-times[i]+20,cycle)-20
     const [end,street,width]=[a+148,b-81-length-58,10]
     for(let j=0;j<3;j++)for(let boarding of [false,true]){
       const clock=boarding?13.1+j*1.12-age:age-(1.95+j*1.09)
       if(clock< -30/39)continue
       const dist=clock*39
       const side=boarding?1:-1
       const pauseAt=150+36*j
       const wait=boarding?min(5,max(0,clock-pauseAt/39)):0
       const d=dist-wait*39
       // Start well inside the cabin, line up with its center door and
       // take a quarter circle to the ramp, walking at constant speed.
       const bend=clamp((d-18)/(11*PI))*PI/2
       const travel=2+22*(1-cos(bend))+max(0,d-18-11*PI)
       const split=clamp((travel-82)/39)
       const lane=side*(15+3*clamp((travel-135)/50))
       const approach=street+side*width,radius=16
       const run=travel-(b-approach-radius),turn=clamp(run/(radius*PI/2))*PI/2
       const x=a-40+min(d,18)+22*sin(bend)+lane*split*split*(3-2*split)
          +radius*(1-cos(turn))+max(0,run-radius*PI/2)
       if(x>end)continue
       const y=b-travel+max(0,run)-radius*sin(turn)
       const z=25-3*clamp((travel-40)/41)-11*clamp((travel-81-length)/40)
       const row=1+round((bend-turn)*4/PI)-side*(split>.19&&split<.81?1:0)
       const id=groups[mod(i+(boarding?1:0),stops.length)][j]
       const threshold=d-16
       list.push({a:x,b:y,z,id,i,j,boarding,waiting:wait>0&&wait<5,
         dist:threshold,light:clamp((168-d)/100),inside:threshold<0,
         crossing:b-y>40&&b-y<81,step:floor((boarding?-d:d)*12/32+2400)%12,
         row:mod(row+(boarding?4:0),8)})
     }
   }
   return list
 }
 // Passengers take the stairs in boarding order, then reverse the route
 // before the next stop. The clock also works backwards when seeking.
 function deckParty(ship){
   const duration=times[ship.i+1]-times[ship.i],party=[]
   const bearing=angle=>mod(round(1-(ship.heading+angle)*4/PI),8)
   for(let j=0;j<3;j++){
     const id=groups[mod(ship.i+1,groups.length)][j]
     const up=ship.dt-(15.7+j*2.06),down=duration-2.55-(2-j)*2.06-ship.dt
     const q=min(up,down),leaving=down<up
     // The upper landing has one aisle. Fill the aft seats first, then
     // seat the last arrival by the wheelhouse. Keep the forward path clear.
     const [seat,side]=deckSeats[[0,2,3][j]]
     if(q<0)continue
     const stairs=clamp(q/1.36),along=-seat-23-5,run=max(0,q-1.36)*38
     const turn=clamp((run-along)/abs(side)),sit=clamp((run-along-abs(side)-3)/17)
     const x=-3-20*stairs-min(along,run)-5*sit
     const y=side*turn,z=39+56*stairs
     // Anticipate corners, then turn to face the bow before sitting.
     const corner=clamp((run-along+5)/10),atSeat=clamp((run-along-abs(side)+5)/8)
     const angle=Math.sign(side)*PI*(1-(corner+atSeat)/2)
     const row=bearing(angle-(leaving?Math.sign(side)*PI*(1-atSeat):0))
     const [a,b]=local(ship,x,y,z)
     const phase=stairs*48+min(run,along+abs(side))
     party.push({a,b,z,id,j,row,step:mod(floor((leaving?-phase:phase)*12/32),12),
       sit,leaving,stairs,inside:stairs<.52,stop:turn===1})
   }
   return party
 }
 // Coordinates in a rotating hull frame. The center of the forward
 // boarding platform is 94 units from the center of the hull.
 function local(ship,x,y,z){
   const c=cos(ship.heading),s=sin(ship.heading)
   return [ship.a+x*c-y*s,ship.b+x*s+y*c,z]
 }
 // Keep each seat, its passenger and the stair opening in the same moving frame.
 const deckSeats=[[-66,-23],[-35,-23],[-66,23],[-35,23]]
 // The low transom, rubber rubbing strake and flared bow share this outline.
 // Waterline sections stay inside the swept clearance tested by tests/harbor.
 const sheer=[[-131,-21],[-124,-29],[-112,-43],[89,-43],[107,-37],[125,-28],[136,-11],[142,0],
              [136,11],[125,28],[107,37],[89,43],[-112,43],[-124,29],[-131,21]]
 function model(ship,quad){
   const cs=cos(ship.heading),sn=sin(ship.heading),time=ship.now
   const P=(x,y,z)=>[ship.a+x*cs-y*sn,ship.b+x*sn+y*cs,z]
   // Local camera direction and incidence of a fixed, world-space key light.
   const eyeX=cs+sn,eyeY=cs-sn,sunX=.38*cs+.92*sn,sunY=.92*cs-.38*sn
   const iron=0x263245,navy=0x193354,blue=0x1a6686,ice=0x8edbe2,white=0xfffae8,
     cream=0xebe4d0,silver=0xbec9ce,red=0xe74732,gold=0xffb750,black=0x1c2030
   const flat=(x,y,z,w,d,c,k=0)=>quad([P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z)],c,k)
   const wall=(x,y,u,v,z,h,c,k=0,light=1)=>quad([P(x,y,z),P(u,v,z),P(u,v,z+h),P(x,y,z+h)],c,k,light)
   const box=(x,y,z,w,d,h,c,k=0)=>{
     const a=x+(eyeX>0?w:0),b=y+(eyeY>0?d:0)
     wall(x,b,x+w,b,z,h,c,k,.789+(eyeY>0?sunY:-sunY)*.13)
     wall(a,y,a,y+d,z,h,c,k,.789+(eyeX>0?sunX:-sunX)*.13)
     flat(x,y,z+h,w,d,c,k)
   }
   // A band between two rings. Widen the hull toward the sheer.
   // Normals shade each turn of the section.
   function band(outline,z,h,c,lo=1,hi=1){
     for(let i=0;i<outline.length;i++){
       const [x,y]=outline[i],[u,v]=outline[(i+1)%outline.length],a=v-y,b=x-u
       const light=.795+.146*(a*sunX+b*sunY)/hypot(a,b)
       quad([P(x*lo,y*lo,z),P(u*lo,v*lo,z),P(u*hi,v*hi,z+h),P(x*hi,y*hi,z+h)],c,0,light)
     }
   }
   const plate=(outline,z,c,r=1)=>quad(outline.map(([x,y])=>P(x*r,y*r,z)),c)
   // Face-on life rings, with four bands of reflective tape and a clear center.
   function ring(x,y,z,side,r=9,tire=false){
     const pt=(a,b)=>P(x+(side?a:0),y+(side?0:a),z+b)
     const at=(i,u)=>pt(cos(i*PI/8)*u,sin(i*PI/8)*u)
     for(let i=0;i<16;i++){
       const c=tire?(i<6?0x546073:black):i%4===0?white:i<8?0xff7638:0xcf2c22
       if(!tire)quad([at(i,r+1),at(i+1,r+1),at(i+1,r*.45),at(i,r*.45)],i<8?0xb34224:0x882331)
       quad([at(i,r),at(i+1,r),at(i+1,r*.56),at(i,r*.56)],c)
     }
   }
   const post=(x,y,z,h)=>{
     // Keep each slim post legible even when its rail is seen end-on.
     const p=P(x,y,z)
     quad([[p[0]-.84,p[1]+.84,z],[p[0]+.84,p[1]-.84,z],[p[0]+.84,p[1]-.84,z+h],[p[0]-.84,p[1]+.84,z+h]],iron)
   }
   function rail(x,y,u,v,z,h){
     const n=Math.ceil(hypot(x-u,y-v)/17)
     for(let i=0;i<n;i++)post(x+(u-x)*i/n,y+(v-y)*i/n,z,h)
     wall(x,y,u,v,z+h*.5,1.6,silver)
     wall(x,y,u,v,z+h-2,2,iron)
     wall(x,y,u,v,z+h,2,white)
   }
   // Hull paint and the thin amber stripe are continuous across every facet.
   band(sheer,1,3,0x733b39,.92,.94)
   band(sheer,4,10,navy,.94,.98)
   band(sheer,14,2,blue,.98,.987)
   band(sheer,16,4,black,.987,1)
   band(sheer,20,3,gold)
   band(sheer,23,2,white)
   plate(sheer,25,0xb38f6b)
   plate(sheer,25,0xdbc09b,.964)
   for(let y=-32;y<=32;y+=8){
     const limit=Math.abs(y)>24?116:123
     flat(-limit,y,25,2*limit,.9,0xc09d76)
   }
   flat(-82,-38,25,157,76,0x9f886e)
   for(let s of [-1,1]){
     for(const end of [-1,1]){
       box(end*116-4,s*16-3,25,8,6,3,iron)
       box(end*116-2,s*16-2,28,4,4,5,navy)
       box(end*116-6,s*16-2,33,12,4,2,0x667580)
     }
     // The two city berths use the bow, Liberty Island uses the stern.
     // Slide the ship rail clear of the pier-side gangway as its gate opens.
     const slide=ship.moored&&s*cs<0?ship.gate*36:0
     const aft=s>0?slide:0,fwd=s<0?slide:0
     rail(-112+aft,s*42,-76+aft,s*42,25,21)
     rail(-76,s*42,76,s*42,25,21)
     rail(76-fwd,s*42,112-fwd,s*(35+7*fwd/36),25,21)
     rail(112,s*35,125,s*28,25,21)
     rail(125,s*28,136,s*11,25,21)
     rail(136,s*11,142,0,25,21)
     rail(-112,s*42,-131,s*21,25,21)
     if(s*eyeY>0)for(let x of [-91,-29,32,85]){
       wall(x-1,s*44,x+1,s*44,13,12,black)
       ring(x,s*44,12,true,8,true)
     }
   }
   post(142,0,25,21)
   rail(-131,-21,-131,21,25,21)
   post(-131,21,25,21)
   if(eyeX<0)for(let y of [-12,12])ring(-132,y,36,false)
   box(115,-6,25,13,12,5,navy)
   box(117,-4,30,9,8,4,silver)
   box(130,-1,25,2,2,28,iron)
   box(129,-2,53,4,4,3,cream,2)
   // Curved salon ends keep both doorways clear of the outer rails.
   const cabin=[[-78,-17],[-67,-34],[55,-34],[69,-17],[69,17],[55,34],[-67,34],[-78,17]]
   band(cabin,25,9,navy)
   band(cabin,34,6,blue)
   band(cabin,40,2,gold)
   band(cabin,42,40,cream)
   band(cabin,82,5,navy)
   band(cabin,87,3,white)
   // Broad ocean-facing windows, inset mullions and reflected sky.
   for(const s of [-1,1]){
     if(s*eyeY>0){
       const pane=(x,z,w,h,c,k=0)=>wall(x,s*34.5,x+w,s*34.5,z,h,c,k)
       pane(-67,42,122,37,navy)
       for(let j=0;j<6;j++){
         const x=-65+j*20,lit=[1,1,3,1,3,1][j]
         pane(x,45,17,31,0x29445b)
         pane(x+1,46,15,28,0x46738a,lit)
         pane(x+1,46,15,6,0x244057)
         pane(x+1,52,15,3,0x275977,lit)
         if((j+(s>0?0:1))%3!==1){
           // Seatbacks and silhouettes seen through the lower salon.
           const face=x+5+((j+2)%3),cap=j%2?0x213549:0x564759
           pane(face,56,6,9,0x926c62)
           pane(face-1,61,8,5,cap)
           pane(face,66,5,1,cap)
           pane(face-3,48,11,7,0x25445d)
           pane(face-1,53,7,4,j%2?0x325777:0x285763)
         }
         pane(x+1,46,15,2,0x6090a3)
         pane(x+1,72,15,2,0x6ba8b2)
         pane(x+1,60,2,12,0x83b4bc)
         pane(x+17,42,3,37,white)
         // Reflected diagonal streaks taper toward the darker lower glass.
         if(j%3!==1)quad([P(x+5,s*34.5,72),P(x+10,s*34.5,72),P(x+6,s*34.5,60),P(x+3,s*34.5,60)],0x6197aa)
       }
       pane(-67,78,122,3,silver)
       // Louvered vent panels and small boarding lamps on the angled ends.
       for(let end of [-1,1]){
         const x=end>0?55:-67,run=end>0?14:-11
         const a=P(x+.15*run,s*32,49),b=P(x+.8*run,s*21,49)
         const louver=(z,h,c,k=0)=>quad([[a[0],a[1],z],[b[0],b[1],z],[b[0],b[1],z+h],[a[0],a[1],z+h]],c,k)
         louver(47,16,0x8294a1)
         for(let z=48;z<63;z+=4)louver(z,2,silver)
         louver(73,6,navy)
         louver(75,3,cream,1)
       }
     }
     // Sliding vestibules at opposite ends, aligned with passenger thresholds.
     const door=s>0?69:-78,open=ship.moored&&s*cs>0?ship.gate:0
     const jamb=(dx,y,z,w,h,c,k=0)=>wall(door+s*dx,y,door+s*dx,y+w,z,h,c,k)
     jamb(1,-16,25,32,60,iron)
     jamb(1,-14,26,28,57,0x162632)
     if(open){
       // Through the doorway, a recessed corridor with brass hand rails.
       jamb(1,-12,30,24,49,0x32424b)
       jamb(1,-8,34,16,40,0x223141)
       jamb(1,-7,35,13,4,0x536275)
       jamb(1,-5,70,10,2,cream,1)
       for(const j of [-1,1])jamb(1,j*10-1,33,2,18,0xbe945e)
       jamb(1,-14,26,28,3,0xa79885)
       jamb(1,-11,30,22,2,0x776c65)
     }
     for(let j of [-1,1]){
       const start=(j<0?-14:0)+j*open*14
       jamb(2,start,26,14,57,white)
       jamb(3,start+1,37,12,42,navy)
       jamb(4,start+2,39,10,38,0x38637d,3)
       jamb(4,start+2,67,10,4,0x649bb1)
       jamb(5,start+(j<0?10:3),44,1.5,14,cream)
       jamb(3,start+1,29,12,4,blue)
     }
     jamb(2,-15,83,30,3,open>.98?0x56e0ab:navy,open>.98?2:0)
   }
   // The roof is a stern observation deck with a central companionway.
   const roof=[[-105,-32],[-97,-41],[65,-41],[79,-30],[79,30],[65,41],[-97,41],[-105,32]]
   band(roof,87,4,navy)
   band(roof,91,3,white)
   plate(roof,94,0x858288)
   plate(roof,94,0xd6c7af,.965)
   flat(-98,-12,94,102,24,0xc5b9a5)
   for(let x=-95;x<0;x+=9)flat(x,-36,94,.8,72,0xab9c91)
   for(let s of [-1,1]){
     for(const x of [-76,73]){
       box(x-1,s*29-1,25,3,3,62,silver)
       box(x-2,s*29-2,25,5,5,6,navy)
     }
     rail(-97,s*40,65,s*40,94,23)
     rail(-105,s*32,-97,s*40,94,23)
     rail(65,s*40,79,s*30,94,23)
     if(s*eyeY>0)for(const x of [-84,47])ring(x,s*41,106,true,10)
     rail(-23,s*12,3,s*12,94,16)
     post(3,s*12,94,16)
   }
   rail(-105,-32,-105,32,94,23)
   rail(79,-30,79,30,94,23)
   for(let s of [-1,1])post(79,s*30,94,23)
   flat(-23,-11,94,25,22,black)
   for(let i=0;i<5;i++)flat(-23+i*4,-10,94,3,20,[0x9c9190,0x68616a,0x514d57,0x3a3d4a,0x272c39][i])
   flat(-24,-11,94,2,22,gold)
   for(let [x,y] of deckSeats){
     flat(x-12,y-10,94,21,21,0x897e76)
     box(x-7,y-7,94,12,14,10,iron)
     box(x-9,y-9,104,17,18,3,0x326cac)
     box(x-11,y-9,105,4,18,16,0x256396)
     box(x-11,y-9,119,4,18,2,gold)
     for(let s of [-1,1])box(x-8,y+s*8-1,107,12,2,4,0x20466b)
   }
   // Pilothouse windows under a projecting visor.
   box(2,-27,94,62,54,13,white)
   box(2,-27,107,62,54,4,blue)
   box(2,-27,111,62,54,26,navy)
   for(let s of [-1,1]){
     if(s*eyeY>0){
       const hull=(x,z,w,h,c)=>wall(x,27*s,x+w,27*s,z,h,c)
       hull(8,96,49,2,silver)
       hull(39,99,18,4,blue)
       hull(29,99,7,4,gold)
       hull(21,99,5,4,red)
     }
     if(s*eyeY>0)for(let i=0;i<4;i++){
       const x=4+i*15
       wall(x,27*s,x+13,27*s,113,22,0x285676,i===1?1:3)
       wall(x,27*s,x+13,27*s,114,5,0x24415b)
       wall(x+1,27*s,x+3,27*s,119,14,0x609fa8)
     }
     if(s*eyeX>0){
       const x=s>0?64:2
       for(let j=-2;j<2;j++){
         const y=13*j+1
         wall(x,y,x,y+11,113,22,0x487a92,3)
         wall(x,y,x,y+11,114,6,0x1c394f)
         wall(x,y+1,x,y+3,119,14,ice)
         if(s>0&&j===0){
           // The skipper is visible through the forward windscreen.
           wall(x,y+3,x,y+9,121,8,0x8f7068)
           wall(x,y+2,x,y+10,127,3,navy)
           wall(x,y+2,x,y+10,130,2,white)
           wall(x,y+1,x,y+10,117,5,iron)
         }
       }
       if(s<0){
         wall(1,-11,1,11,94,30,iron)
         wall(1,-9,1,9,94,26,black)
         wall(1,-5,1,5,116,2,cream,1)
       }
     }
   }
   box(-1,-30,136,68,60,3,blue)
   box(-2,-30,139,70,60,3,white)
   // Roof fittings. Pair of red canisters with pale straps, cooling fans,
   // navigation lights and a slow rotating radar antenna.
   for(let s of [-1,1]){
     let y=s*15
     flat(4,y-7,142,33,15,0x8a8791)
     box(5,y-4,142,29,8,5,0xb3302c)
     box(7,y-6,143,25,12,5,0xb63832)
     box(8,y-5,147,23,10,2,red)
     flat(10,y-4,149,20,2,0xff9856)
     for(let x of [13,25])box(x,y-6.5,143,2.5,13,7,cream)
     box(40,y-7,142,16,14,4,silver)
     flat(43,y-5,146,10,10,iron)
     for(let x=44;x<53;x+=3)flat(x,y-5,146,1,10,0x8598a9)
     box(58,y*1.7-2,142,5,4,3,navy)
     box(58,y*1.7-2,145,5,4,3,s===1?0x00e391:0xef4134,2)
   }
   box(30,-3,142,7,6,7,navy)
   box(32,-1,149,3,2,34,iron)
   box(31,-2,183,5,4,3,white,2)
   box(55,-2,142,5,4,5,0x7a868d)
   post(57,0,147,21)
   const sweep=time*2.4,c=cos(sweep)*15,s=sin(sweep)*15
   wall(33-c,-s,33+c,s,154,2,0x798e9e)
   wall(33-c,-s,33+c,s,156,3,white)
   // A tiny ensign stays attached to its halyard, even when paused or seeking.
   for(let i=0;i<5;i++){
     const corner=(j,z)=>P(33-j*5,sin(j*1.2-time*7)*j*.9,z-j*.5)
     for(let k=0;k<7;k++){
       const z=165+k*2
       quad([corner(i,z),corner(i+1,z),corner(i+1,z+2),corner(i,z+2)],k<2?navy:k<5?white:0x14948e)
     }
   }
 }
 // A hinged gangway and two sliding leaves at the pier entrance.
 function gangway(ship,quad){
   const [a,b]=ship.stop,angle=(1-ship.ramp)*PI/2
   const cs=cos(angle),sn=sin(angle)
   // Carry the stringers, tread plates and rail standards through the
   // hinge rotation together. The gate is fixed to the pier.
   const pt=(x,y,z)=>[a+x,b-81+y*cs-z*sn,22+z*cs+y*(sn+.073*cs)]
   const top=(l,r,u,v,h,c)=>quad([pt(l,u,h),pt(r,u,h),pt(r,v,h),pt(l,v,h)],c)
   const edge=(x,y0,z0,y1,z1,h,c)=>quad([pt(x,y0,z0),pt(x,y1,z1),pt(x,y1,z1+h),pt(x,y0,z0+h)],c)
   const plate=(l,r,y,z,h,c,k=0)=>quad([[a+l,b-83+y,z],[a+r,b-83+y,z],[a+r,b-83+y,z+h],[a+l,b-83+y,z+h]],c,k)
   top(-18,18,0,44,-3,0x273849)
   // The deck folds up with its underside facing the river.
   for(let x of [-17,-5,5,17])top(x-1,x+1,0,44,-4,0x657987)
   for(let y of [2,20,39])top(-18,18,y,y+3,-4,0x8f9fa7)
   top(-18,18,42,44,-4,0xfbc05a)
   for(let x=-16;x<18;x+=7)top(x,x+3,42,44,-4,0x302739)
   top(-18,18,0,44,0,0x66737f)
   for(let y=0;y<44;y+=5){
     top(-16,16,y,y+3,0,0xa1aeb5)
     top(-16,16,y,y+1,0,0xcad3cd)
   }
   top(-16,16,42,44,0,0xf5bf59)
   for(let s of [-1,1]){
     const u=s*17
     top(u-1,u+1,0,44,1,0xffbd49)
     edge(18*s,0,-3,44,-3,4,0x394960)
     edge(u,1,10,43,10,1.5,0xc5d4d1)
     edge(u,1,19,43,19,2,0x2c4154)
     top(u-1,u+1,1,43,21,0xffffe1)
     for(let y of [1,21,41])edge(u,y,0,y+2,0,20,0x5a6f7b)
     const x=s*(18+ship.gate*18),ready=ship.gate>.95
     plate(x,x-s*18,0,23,14,0x263750)
     plate(x,x-s*18,.5,36,4,ready?0x378577:0xb83633)
     for(let i=0;i<3;i++)plate(x-s*(i*6+1),x-s*(i*6+4),1,36,4,0xffeabd)
     plate(s*18,s*23,1,20,25,0x364357)
     plate(s*19,s*22,2,40,5,ready?0x41efa7:0xf0522f,2)
   }
 }
 return {rim:sheer,pose,passengers,deckParty,groups,cycle,dwell,times,local,model,gangway,deckSeats}
})()
