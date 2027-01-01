const People=(()=>{
// One set of measurements for the painted frames and the hands that
// carry a shop purchase or hold a dog's lead in the live scene.
const posture=(()=>{
 const {abs,cos,sin,round,PI,max}=Math
 // Shoulder half-width, height adjustment, waist, reach and swing. The ground
 // and seat anchors are fixed even when the rest of the figure varies.
 const sizes=[
   [6,0,5,19,5], [6,2,6,17,4.6], [7,1,8,18,3.75],
   [5,0,4,19,5.5], [6,2,6,18,4], [5,5,4,16,5.25]
 ]
 const builds=[
   3,0,2,1,0,3,1,2,5,0, 0,4,2,3,0,1,3,4,3,2,
   0,1,0,4,0,1,2,0,3,3, 0,3,2,1,5,0,2,4,3,0
 ]
 function at(id,row,step,stop){
   const body=builds[id], [shoulder,drop,waist,reach,swing]=sizes[body]
   const dx=[0,1,1,1,0,-1,-1,-1][row],profile=row===2||row===6
   const back=row>=3&&row<=5
   const phase=step*PI/6,walk=stop?0:cos(phase)
   const weight=stop?0:sin(phase)
   const X=32+round(weight*(profile?.3:.79))
   const Y=drop-round(weight*weight*1.12)
   const near=dx?(back?dx:-dx):-1
   const wide=profile?Math.max(5,waist):shoulder
   // Project each shoulder, then let the forearm swing ahead of the elbow.
   function arm(s){
     const forward=-s*walk
     const lift=dx&&s===near?1:dx?-2:0
     const x=X+s*(profile?1:wide)+round(dx*forward)
     const y=Y+22+lift-round(abs(walk)*.55)
     // Leave space for the far cuff beyond a broad waist.
     const spread=profile?1:wide+(dx?2:1)+(body===2?(s===near&&dx?1:2):0)
     // The torso starts to turn before the hand follows through.
     // Keep the outside arm close to the rib cage in projection.
     const arc=-s*(walk*.97+weight*.23)*swing*(profile?1.55:1)
     const inward=stop||profile?0:round(max(0,arc*dx*s)*.32)
     const fx=X+s*(spread-inward)+round(dx*(arc+(stop?.45:.8)))
     const fy=Y+20+reach+lift-round(forward*forward*(body===2?1.1:1.8)+
        max(0,forward)*(profile?1.5:dx?1:2))
     return {x,y,fx,fy}
   }
   return {body,X,Y,near,wide,waist,dx,back,profile,walk,arm}
 }
 return {at}
})()

// The local horizontal axis runs from nape to nose. Each plate defines
// the silhouette from the crown down to the jaw, one scanline at a time.
const plates={
  front:[[-3,3],[-5,5],[-6,6],[-7,7],[-7,7],[-8,8],[-8,8],[-8,8],[-8,8],[-8,8],[-7,7],[-7,7],[-7,7],[-7,7],[-6,6],[-5,5],[-4,4],[-3,3]],
  quarter:[[-4,3],[-5,4],[-6,5],[-7,6],[-7,7],[-8,7],[-8,7],[-8,7],[-8,7],[-8,6],[-8,6],[-8,6],[-7,6],[-7,6],[-6,6],[-5,5],[-3,5],[-1,4]],
  profile:[[-4,3],[-6,4],[-7,5],[-7,6],[-8,7],[-8,7],[-8,7],[-8,7],[-8,7],[-8,6],[-8,6],[-8,6],[-7,6],[-7,6],[-6,6],[-5,5],[-2,5],[1,4]],
  back:[[-4,3],[-5,5],[-6,6],[-7,6],[-8,7],[-8,7],[-8,7],[-8,7],[-8,7],[-8,7],[-8,7],[-8,7],[-7,6],[-7,6],[-6,5],[-5,4],[-3,3],[-2,2]]
}
// Front, three-quarter and profile share the eye line but each has its own
// cheek and chin. The ends of each row are measured from the head pivot.
// Forehead starts at y=-5. Keep the highlights inside the face outline.
const faces={
 front:[[-4,4],[-5,5],[-6,6],[-6,6],[-6,6],[-6,6],[-6,6],[-6,6],[-6,6],[-6,6],[-6,6],[-5,5],[-4,4],[-3,3]],
 quarter:[[-2,4],[-3,5],[-4,6],[-4,6],[-4,6],[-4,6],[-4,6],[-4,6],[-4,6],[-4,6],[-4,6],[-3,6],[-2,5],[-1,4]],
 profile:[[3,5],[2,6],[1,6],[1,6],[1,6],[1,6],[0,6],[0,6],[0,6],[0,6],[0,6],[1,6],[2,5],[3,4]]
}
// Position of each lock's tip above the eyes, from the visible ear across.
const bangs={
  fringe:[3,1,-1,-2,-2,-1,-1,0,-2,-2,-3,-2,-3,-4],
  crop:[2,0,-3,-4,-4,-5,-5,-5,-5,-5,-5,-4,-4,-4],
  part:[3,1,0,-1,-2,-2,-3,-4,-5,-6,-5,-4,-3,-2],
  bob:[3,2,0,-1,-1,-1,-1,-2,-2,-3,-2,-2,-3,-1],
  wave:[3,2,1,0,-1,-2,-3,-4,-4,-3,-3,-2,-1,-2],
  swept:[3,1,-1,-2,-3,-4,-4,-4,-4,-5,-4,-4,-3,-2]
}
// On the front view, start from the centre part and work out towards
// the temples. Preserve an unbroken patch of forehead above each eye.
const hairlines={
  bob:[0,-1,-1,0,-1,-1,2],fringe:[0,-1,0,-1,-1,0,2],
  crop:[-5,-5,-5,-4,-4,-3,1],part:[-4,-4,-3,-2,-2,-1,2],
  wave:[-4,-3,-3,-2,-1,0,2],swept:[-4,-4,-4,-3,-3,-2,1]
}
function portrait({R,heading,x,y,kind,role,id,hair,skin,accent,blink,sway,beard,tint,greeting}){
 const dir=[0,1,1,1,0,-1,-1,-1][heading],d=dir||1
 const back=heading>=3&&heading<=5,profile=heading===2||heading===6
 const front=!dir&&!back,side=!!dir
 const long=kind==='bob'||kind==='wave',coils=kind==='curl'||kind==='afro'
 const cropped=kind==='crop',cap=kind==='cap'||kind==='brim'
 const sweep=kind==='part'||kind==='wave'
 const shade=(c,t)=>tint(c,0x0a0710,t),light=(c,t)=>tint(c,0xfff5e2,t)
 const edge=shade(hair,.71),deep=shade(hair,.4),lit=light(hair,.10)
 const sheen=light(hair,.27),shine=light(hair,.63)
 const warm=tint(skin,0xb95137,.32),rim=tint(skin,0x571e16,.64)
 function fill(u,v,w,h,c){R(x+(d>0?u:1-u-w),y+v,w,h,c)}
 function line(a,b,v,c){if(b>=a)fill(a,v,b-a+1,1,c)}
 function dot(u,v,c){fill(u,v,1,1,c)}
 function tuft(u,v,widths,c=hair){
   for(let j=0;j<widths.length;j++){
     const w=widths[j]
     line(u-w,u+w,v+j,shade(c,.55))
     if(j===widths.length-1)continue
     line(u-w+(d<0),u+w-(d>0),v+j,c)
     if(j<widths.length*.45)line(u-w+(d<0?2:0),u+w-(d>0?2:0),v+j,light(c,.11))
   }
 }
 function tail(u){
   if(kind==='tail'){
     const k=u+sway-(back?0:2)
     tuft(k,0,[1,2,3,3,3,3,3,2,2,1,1,0])
     tuft(u,-5,[1,3,3,3,3,2,2])
     line(u-2,u+2,-1,accent);dot(u-2,-1,0xffd08c)
     fill(k-1,2,1,4,lit);dot(k-1,2,sheen);dot(k+1,10,deep)
   }
   if(kind==='plait'){
     for(let i=0;i<5;i++){
       const k=u+(i&1)+(i>=2?sway:0)
       tuft(k,3*i,[1,2,2,1]);line(k-1,k,1+i*3,lit)
     }
     line(u+sway-1,u+sway+2,14,accent);line(u+sway,u+sway+1,15,deep)
   }
 }
 if(!back)tail(side?-8:-7)
 if(kind==='bun'){
   const u=back?(side?-4:0):side?-7:-5
   tuft(u,-9,[2,3,4,4,4,3,2,1]);line(u-2,u,-8,sheen)
   dot(u-3,-7,lit);line(u-4,u-2,-4,accent)
 }
 // The back layer of a bob ends at the jaw. Longer cuts taper over
 // the far shoulder, preserving a gap above the collar in profile.
 if(long){
   const end=kind==='wave'?15:8
   for(let v=-3;v<=end;v++){
     const k=v>8?sway:0
     const trim=v===end?2:v===end-1?1:0
     const a=-8+k+trim
     const b=side&&!back?(v>6?-4:-2):8+k-trim
     line(a,b,v,edge);line(a+1,b-1,v,deep)
     line(a+1,a+2,v,hair)
     if(v>=3&&v<end-2)dot(a+1,v,lit)
   }
 }
 // Reserve extra forehead on the far side of the turn. The cheek and
 // ear sit below the crown, not in the center of a front-facing disc.
 const view=back?'back':front?'front':profile?'profile':'quarter'
 const plate=plates[view]
 for(let i=0;i<plate.length;i++){
   const v=i-9,[a,b]=plate[i],l=a+(cropped&&a<-6?1:0)
   line(l,b,v,edge)
   const u=l+(d<0?2:0),r=b-(d>0?2:0)
   if(v<6){
     line(l+(d<0?1:0),b-(d>0?1:0),v,deep)
     line(u,r,v,v<-1?hair:deep)
     if(v<-4)line(u+1,r-1,v,lit)
   }
 }
 if(back){
   // A layered nape, with just the far edge of the cheek still visible.
   for(let u=-5;u<=4;u++){
     const n=6-Math.floor(Math.abs(u+1)*.42)
     fill(u,0,1,n,tint(hair,deep,.45))
     fill(u,n-2,1,2,u%3?deep:hair)
     dot(u,n,edge)
   }
   if(side&&!long){
     line(5,6,1,warm);line(5,6,2,skin);line(5,6,3,warm);dot(5,4,rim)
   }
   if(long){
     for(const m of [-6,-3,2,5]){
       fill(m,2,1,6,tint(hair,deep,.18));dot(m,1,lit);dot(m+1,5,hair)
     }
   }
 }else{
   const glasses=role==='glasses'
   const cheek=tint(skin,0xe85245,.42),peach=light(skin,.20)
   const face=faces[view]
   const cut=kind in bangs?kind:(coils||cap?'fringe':'swept')
   const brow=front?hairlines[cut]:bangs[cut]
   for(let i=0;i<face.length;i++){
     const v=i-5,[a,b]=face[i]
     for(let u=a;u<=b;u++){
       const temple=profile?u<=1:u===-4
       const fringe=front?brow[Math.abs(u)]:temple?1:brow[u+6]
       if(v<=fringe)continue
       const shadow=u===a||u===b||v===8
       const c=shadow?warm:v===fringe+1?tint(skin,warm,.46):v>=6?light(skin,.12):peach
       dot(u,v,c)
     }
   }
   // The ear tucks into the hairline, leaving the jaw clear on both sides.
   if(!long||side)for(const u of front?[-7,7]:[profile?-1:-5]){
     const inward=u<0?1:-1
     fill(u,3,1,3,warm);dot(u,3,skin);dot(u+inward,4,skin)
     if(kind==='bun'||kind==='tail')dot(u,6,0xffe39a)
   }
   const mouth=front?0:profile?5:2
   if(!profile)line(front?-5:-3,front?-4:-2,5,cheek)
   if(front)line(4,5,5,cheek)
   else dot(5,5,cheek)

   // No vertical parallax within a pair. At this scale one row of offset
   // is one third of an eye. Turn by moving the features horizontally.
   const eyes=front?[-3,3]:profile?[4]:[-1,5]
   const pupil=0x281521,iris=0x593128
   if(glasses){
     // Round off the corners and draw the bridge on the same scanline.
     const metal=0x392939,wire=tint(skin,0x482635,.55)
     const lens=tint(peach,0xd0eff6,.27)
     if(!front)line(profile?0:-5,eyes[0]-2,2,metal)
     if(!profile)line(eyes[0]+2,eyes[1]-2,2,metal)
     for(const u of eyes){
       line(u-1,u+1,0,metal)
       fill(u-2,1,1,4,metal);fill(u+2,1,1,4,metal)
       fill(u-1,1,3,4,lens);line(u-1,u+1,5,wire)
       dot(u-1,1,0xfffbf3)
       if(blink)line(u-1,u+1,3,iris)
       else fill(u,2,1,2,pupil)
     }
   }else{
     const mature=cropped||beard||kind==='part'||kind==='fringe'||kind==='cap'
     for(const u of eyes){
       const center=front||u===-1?u:u-1
       if(blink){
         line(center-1,center+1,3,pupil)
         if(greeting)dot(center,2,pupil)
       }else if(mature){
         fill(center,2,1,3,pupil);dot(center,4,iris)
         const glint=center+(front?Math.sign(u):1)
         dot(glint,2,light(peach,.72))
         dot(glint,3,tint(peach,iris,.36))
         dot(center,1,warm)
       }else{
         const left=front&&u<0?u-1:center
         fill(left,2,2,3,pupil)
         dot(left+1,4,iris)
         dot(left,2,0xfff5e4)
         dot(left,4,tint(iris,skin,.24))
       }
     }
   }
   if(greeting){
     line(mouth-1,mouth+1,6,0xa4343d)
     dot(mouth,7,0xef7462)
   }else if(!beard&&(glasses||long||kind==='tail')){
     dot(mouth,6,tint(skin,0x8f2e25,.42))
     if(glasses&&!profile)dot(mouth+1,6,tint(skin,0x8f2e25,.35))
   }
   if(beard){
     const color=tint(hair,skin,.21)
     for(let v=5;v<=8;v++){
       const [a,b]=face[v+5]
       const w=v<7?1:v===7?2:b-a+1
       line(a,a+w-1,v,color)
       if(front)line(b-w+1,b,v,color)
     }
   }
 }
 if(coils){
   const r=kind==='afro'?3:2
   for(let [u,v] of [[-7,-1],[-6,-4],[-3,-6],[1,-6],[4,-5],[6,-4],[6,-2]]){
     if(profile&&u===6&&v===-2)continue
     tuft(u,v-2,[1,r-1,r,r,r-1])
     line(u-1,u,v-1,lit);dot(u-1,v-1,sheen)
   }
   if(!back){line(-4,-2,-1,deep);dot(2,-1,hair)}
 }else if(cap){
   const brim=kind==='brim',c=brim?0xe0a035:accent
   tuft(0,-9,[3,5,6,7,8,8,8,8],c)
   line(-5,-3,-7,light(c,.47));dot(-6,-6,light(c,.5))
   if(brim){
     fill(-8,-4,16,2,0x9a431e)
     for(let u=-10;u<=10;u++){
       const v=-2-Math.round(u*dir*.14*d)
       dot(u,v+1,0x743a18);dot(u,v,light(c,.23))
     }
   }else if(back){
     fill(-3,-5,7,3,deep);line(-3,3,-2,c);dot(-2,-2,0xffeeaa)
     if(side)line(7,10,-3,c)
   }else{
     const u=profile?6:side?4:0
     line(u-2,u,-6,0xfff8e2);dot(u-1,-5,0xfff8e2)
     for(let m=-7;m<=6;m++){
       const v=-2-Math.round(m*(side?.18:0))
       dot(u+m,v,c);dot(u+m,v+1,shade(c,.53))
     }
     line(u-1,u+2,-2,light(c,.28))
   }
 }else{
   // Broken arcs of specular light, lifted up on the far temple.
   const h=cropped?-6:-3
   line(-6,-4,h,lit);line(-5,-4,h+1,sheen)
   dot(-3,h+1,shine);dot(-2,h,lit);dot(-1,h+1,sheen)
   if(!cropped){
     line(0,2,h,lit);line(2,3,h-1,sheen);dot(2,h,shine)
     dot(5,h-2,lit);dot(6,h-2,sheen)
   }
   if(sweep){
     dot(0,-7,deep);line(-2,0,-6,hair);line(-4,-3,-5,sheen)
     line(-5,-4,-4,lit);line(3,4,-6,lit)
   }
   if(!back){
     if(!cropped&&side){dot(-5,0,deep);dot(-5,1,edge)}
     if(kind==='fringe'||kind==='headset'){dot(1,-2,shine);dot(0,-2,sheen);dot(1,-1,deep);dot(3,-3,sheen)}
     if(side&&!cropped){dot(6,-3,sheen);dot(5,-2,lit)}
   }
   if(long){
     for(const i of [-1,1]){
       if(i>0&&side&&!back)continue
       const u=i*7
       fill(i<0?u-1:u,-3,2,8,hair);fill(u,-3,1,6,lit)
       line(u-1,u,-2,sheen);dot(u,-1,shine)
       if(kind==='wave')tuft(u+sway,5,[1,2,2,2,2,1,1])
       else fill(u,5,1,2,deep)
     }
     if(!back&&kind==='bob'&&id%2===0){line(-7,-5,0,accent);dot(-7,1,0xffeda2)}
   }
   if(kind==='headset'){
     for(let i=-7;i<=7;i++)fill(i,-Math.round(Math.sqrt(49-i*i))-1,1,2,0x0d1420)
     for(let i of side?[-1]:[-1,1]){
       const center=i*(front?9:7)
       tuft(center,-2,[1,2,3,3,3,3,2,1],0x273a56)
       fill(center-1,0,3,4,0x5c91ae);line(center-1,center,0,0xcdfbff)
     }
   }
 }
 if(back)tail(side?-4:0)
}

// Pixel puppets. Screen-space silhouettes with a projected foot rig. Each
// side has its own lighting, so travelling west never mirrors sunlight.
const {min,max,abs,round,floor,sin,cos,PI,sqrt}=Math
const ink=0x100d12,ivory=0xfff5de,teal=0x008262
function tint(a,b,t){
 let x=0
 for(let k of [0,8,16])x|=round((a>>k&255)*(1-t)+(b>>k&255)*t)<<k
 return x
}
const dark=(a,t=.34)=>tint(a,0x0d0b15,t),hi=(a,t=.36)=>tint(a,0xfff3df,t)
const skin=[0xffbe87,0xc77441,0xffcea1,0xa65f36,0xe99a60,0xc06e37]
const hair=[0x221b20,0x733723,0x1c181e,0x50281b,0x562427,0x2d1e1c,0xd98a2e,0x99918c,0x161a21]
const shirts=[
  0x149d94,0xb71b23,0x1763bd,0xfff5e1,0x152431,0xd12028,0xffce52,0xa37853,
  0xe4b063,0x171820,0xf9f5e3,0xb71d29,0xf4f5f4,0x107b87,0xe45529,0xe76371,
  0x1e252c,0x2f8972,0xfff0d4,0x095841,0x1665c6,0xf4a114,0x057c78,0xba3353,
  0xe6e3d1,0xfffaff,0x344258,0xf9f5eb,0x087876,0xefe8d0,0x20354d,0x9f231a,
  0x9ec8ee,0x36435b,0x3378b5,0xe3892b,0x1f5a4a,0x235aa7,0xf6d954,0x0c8174
]
const pants=[0x124387,0x17181e,0x262228,0x221b23,0x172138,0x204a83,0x5b3423,0x30282a,0x333041,0x214479,0x171920,0x151620]
const heads=['tail','cap','crop','bob','part','bun','bob','crop','plait','part','cap','afro','crop','wave','curl','bob','tail','headset','wave','bun','headset','brim','curl','brim','cap','fringe','part','afro','tail','wave','headset','bun','crop','brim','plait','part','afro','cap','wave','bob']
const colors=[0,2,2,3,0,1,0,7,4,2,3,0,7,6,3,0,2,2,6,3,8,4,0,2,3,2,5,3,3,6,2,4,7,0,4,8,0,6,5,1]
const roles=['pack','hood','polo','tee','glasses','camera','tee','glasses','skirt','pack','bag','zip','tee','stripe','zip','skirt','pack','tee','bag','apron','hood','skirt','jersey','camera','apron','scarf','glasses','tee','hood','vest','zip','bag','glasses','stripe','hood','camera','bag','jersey','skirt','pack']
const count=heads.length,frames=12
function pose(id,row,frame,look){
 const p=new Uint32Array(4096)
 // Two extra rows support seated passengers. Keep the knees and
 // hands in their original seat while rotating the head or blinking.
 const seatedView=row===12||row===13,blink=seatedView&&frame>=8
 const turn=!seatedView||blink?0:row===12?-1:1
 if(seatedView){
   const dir=blink?(row-12)*4+frame-8:frame
   row=8+(dir>>2);frame=8+(dir&3)
 }
 // A dedicated wave row leaves all twelve existing action cells available.
 const waveStep=row===14?frame:-1
 if(waveStep>=0){row=11;frame=look?.portrait?7:2}
 // Reuse spare cells for passengers. Idle rows 8/9, columns 8–11
 // hold seated views 0–3/4–7. Row 10, columns 7–11 hold the
 // corresponding crouch on the way to the seat, mirrored for views 5–7.
 const seat=(row===8||row===9)&&frame>=8
 const lower=row===10&&frame>=7,counter=row===10&&frame>=3&&!lower
 const still=row>=8,sit=row===10||seat,act=row===11
 const dir=seat?(row-8)*4+frame-8:lower?frame-7:counter?3:act&&frame>=4?[5,5,5,0,3,3,3,1][frame-4]:still?(sit||act?1:frame):row,dir8=dir%8
 const phase=frame*PI/6,rig=posture.at(id,dir8,frame,still)
 const {dx,back,profile,walk,body,near,wide,waist}=rig,far=-near,side=abs(dx)
 const sailor=id===25&&!look
 const kind=look?.hair??heads[id],role=look?.role??roles[id]
 const sk=skin[look?.tone??(sailor?0:[0,4,3,2,1,0,4,0,1,4,2,3,1,4,2,0,4,1,2,3,1,4,3,0][id%24])]
 const hc=hair[look?.dye??colors[id]]
 const shirt=look?.coat??shirts[id]
 const leg=look?.leg??(sailor?0x111933:id===27?0x182b59:pants[id%12])
 const accent=look?.trim??[0xdf4938,0xe65436,0xffbf30,0x208588,0xe4be70,0x25858d,0xf47b51,0x4471aa][id%8]
 const shoe=look?.shoe??(sailor||look?.tie?0x26181b:id%4===1?0xa95730:id%3===0?0x374c71:0xffefc6)
 const R=(x,y,w,d,c)=>{
   x=round(x);y=round(y)
   for(let j=max(0,y);j<min(y+d,64);j++)for(let i=max(0,x);i<min(x+w,64);i++)p[i+64*j]=c
 }
 const dot=(x,y,c)=>R(x,y,1,1,c)
 function disk(x,y,w,d,c){
  x=round(x);y=round(y)
  for(let j=-d;j<=d;j++){let v=floor((w+.36)*sqrt(1-j*j/(d+.37)**2));R(x-v,y+j,2*v+1,1,c)}
 }
 function ball(x,y,w,d,c){
   disk(x,y,w,d,dark(c,.53));disk(x-1,y-1,w-1,d-1,c)
   if(w>3&&d>3){disk(x-2,y-2,w-3,d-3,hi(c,.21));R(x-w+2,y-d+2,min(4,w-1),1,hi(c,.45))}
 }
 function bar(x,y,a,b,w,c){
   let n=max(1,abs(round(x-a)),abs(round(y-b)))
   for(let i=0;i<=n;i++)disk(x+(a-x)*i/n,y+(b-y)*i/n,w,w,c)
 }
 function limb(x,y,a,b,w,c){
    bar(x,y,a,b,w,dark(c,.56));bar(x-.6,y-.6,a-.6,b-.6,w-1,c)
    if(w>2)bar(x-w*.39,y-1,a-w*.39,b-1,0,hi(c,.34))
 }
 function patch(x,y,w,d,c){
   R(x+1,y,w-2,d,c);R(x,y+1,w,d-2,c)
 }
 // The torso rises once per support step. Project feet separately so that
 // each planted foot travels backwards linearly through the camera plane.
 const sway=still?0:round(cos(phase-.65))
 const X=lower?32+dx*3:rig.X,Y=lower?3:sit?6:act&&frame===9?8:rig.Y
 // Lay the highlight along the upper-left of the form, narrowing at
 // the ankle and wrist. Never outline an internal joint all the way round.
 function fabric(x,y,u,v,a,b,c){
   const count=max(1,abs(round(v-y)),abs(round(u-x)))
   const shadow=dark(c,.4),mid=dark(c,.17),sun=hi(c,.085)
   for(let i=0;i<=count;i++){
     const t=i/count,l=x+(u-x)*t,k=round(y+(v-y)*t),w=a+(b-a)*t
     const left=round(l-w),right=round(l+w)
     R(left,k,right-left+1,1,shadow)
     R(left,k,right-left,1,c)
     if(right-left>=4)dot(right-1,k,mid)
     if(t<.65)dot(left,k,sun)
   }
 }
 // Project the leg on the ground first. Over the loaded half of each
 // stride the sole must move backwards at a constant rate. On the return
 // stroke it rolls off the toe, tucks under the knee and extends again.
 const lateral=profile?0:side?(body===2?3.65:2.95):body===2?4:3
 const along=profile?11:side?8:0
 const slope=profile?0:back?-1:1
 const crouch=act&&frame===9
 function legAt(s){
   const load=side?s===near:s===-1, swing=still?0:max(0,-sin(phase)*s)
   const stride=swing>0?s*walk:Math.asin(s*walk)*2/PI
   const lift=round((profile?5:4)*swing*(1-stride*.26))
   const hip=32+s*lateral,hy=seat?42:lower?38:crouch?40:Y+34
   const feet=seat?11:lower?6:sit?8:0
   const advance=feet?feet:stride*along
   const foot=round(hip+dx*(advance+(profile&&still&&!sit?s*1.25:0))+(sit&&!side?s*2:0))
   const ground=57+(side?(load?1:-1):0)+(seat&&back&&!side?1:0)
   const fy=round(ground+(sit?slope*(seat?3:1):stride*slope*(side?3:5)-lift))
   const bend=sit?(lower?5:3):crouch?6:still?0:.5+swing*3.6
   const knee=round(sit?foot+dx*bend+(!side?s:0):(foot+hip)*.5+dx*bend)
   const ky=round(sit?hy+3+slope*(seat?2:1):(hy+fy)*.5-swing*2)
   const c=load?leg:tint(leg,0x080613,.53)
   const short=role==='skirt'||role==='jersey',calf=short?(load?sk:dark(sk,.24)):c
   const loose=sailor||look?.tie||body===2
   const kneeWidth=loose?2.96:body===3?2.14:2.43
   if(sit)limb(hip,hy,knee,ky,3,c)
   else fabric(hip,hy,knee,ky,body===2?3.91:loose?3.15:2.96,kneeWidth,c)
   fabric(knee,ky,foot,fy-2,kneeWidth,short?1.23:loose?2.44:1.86,calf)
   if(!short){
     if(swing>.36||sit){
       R(knee-2,ky-1,3,1,hi(c,.11));R(knee-1,ky+1,2,1,dark(c,.33))
     }
     // Keep the cuff distinct from the shoe at rest. The inside crease
     // runs under the knee and disappears when the foot lifts.
     if(load&&swing<.36&&!sit){
       for(let j=0;j<fy-ky-4;j++){
         const u=round(knee+(foot-knee)*j/(fy-ky))
         if(j<4)dot(u+near,ky+j,hi(c,j<2?.09:.045))
         if(!profile)dot(u-near*2,ky+j,dark(c,.48))
       }
     }
     R(foot-2,fy-3,4,1,dark(c,.24))
     if(load){R(foot-2,fy-4,3,1,hi(c,.105));dot(foot+1,fy-5,dark(c,.3))}
   }else if(role==='jersey'||look?.portrait){
     R(foot-1,fy-5,3,4,load?ivory:0xcac4bd)
     if(role==='jersey')R(foot-1,fy-4,3,1,shirt)
   }
   // A low shoe is only two to three painted rows at this pitch.
   // The toe stays down while the heel rolls away from the pavement.
   const d=dx||s,toe=side?4:2
   const leather=load?shoe:dark(shoe,.28)
   const tilt=round(swing*(1-stride)*1.45)
   const trim=look?.tie||sailor?0x171018:dark(leather,.52)
   for(let j=-2;j<=toe;j++){
     const u=foot+j*d,v=fy+round(tilt*max(0,j)/toe)
     dot(u,v,trim)
     dot(u,v-1,j<0?dark(leather,.3):leather)
     if(j>=-1&&j<2)dot(u,v-2,dark(leather,.19))
   }
   const glint=hi(leather,load?.58:.32)
   R(foot-1,fy-2,2,1,glint)
   if(!back)dot(foot+(toe-1)*d,fy-1+round(tilt*.68),glint)
 }
 // On the viewfinder side, the forearm should be visible between the
 // camera and the backpack through all three phases of the lift.
 const takingPhoto=act&&frame>=4&&frame<=6
 const cameraX=X-12,cameraY=Y+28-(frame-4)*6
 // The collar and anything hanging from the chest follow the shoulders.
 const twist=profile?0:round(walk*(back?-1:1)*.8)
 const cx=X+dx*(profile?4:side?2:0)+twist
 const ty=Y+20
 const tee=['tee','polo','jersey','apron','bag','camera'].includes(role)||[3,10,16,24,33,36].includes(id)
 const shortSleeve=sailor||!look?.tie&&!look?.coatLength&&tee
 const jacket=['zip','vest'].includes(role)
 function arm(s){
   const neutral=rig.arm(s)
   const x=X+neutral.x-rig.X,y=Y+neutral.y-rig.Y
   let fx=X+neutral.fx-rig.X,fy=Y+neutral.fy-rig.Y
   if(sit){
     fx=seat||lower?X+dx*6+s*(profile?2:back&&!side?7:5):X+6+s*5
     fy=ty+12+(seat?slope:0)
   }
   if(counter&&s===1){
     fx=X+[13,12,10,12][frame-3];fy=Y+[27,22,17,21][frame-3]
   }
   if((act&&frame===0||sit&&frame===1)&&s===-1){fx=X+5;fy=Y+21}
   if(sit&&frame===0&&s===-1){fx=X-2;fy=Y+30}
   if(sit&&frame===2){fx=X+7*s;fy=Y+32}
   if(act&&frame===1){fx=X+5+s*5;fy=Y+14}
   // Raise a camera in three steps, turn for a photo, or use a dispenser.
   if(takingPhoto){
     fx=cameraX+s*5;fy=cameraY+1
   }
   if(act&&frame>=8&&frame<=10&&s===1){
     fx=X+[14,12,11][frame-8];fy=Y+[22,43,30][frame-8]
   }
   if(act&&frame===11&&s===-1){fx=X+6;fy=Y+23}
   const wave=act&&(frame===2||frame===7)&&s===1
   if(wave){
     fx=X+(waveStep<0?13:[15,17,15,10][waveStep])
     fy=Y+(waveStep<0?8:[25,15,8,7][waveStep])
   }
   if(act&&frame===3&&s===-1){fx=X+7;fy=Y+25}
   const bend=act||sit?1.65:still?.48:1.35-s*walk*.88
   const ex=takingPhoto?X+(s===near?-9:-5):wave?X+(waveStep===0?11:13):round((x+fx)*.5-dx*bend+s*.45)
   const ey=takingPhoto?Y+32-(frame-4)*3:min(ty+12,round((y+fy)*.5+(shortSleeve?-1:1)-max(0,-walk*s)*2))
   const cloth=role==='apron'?0xfff0d6:shirt
   const shaded=side?s===far:s===1
   const c=shaded?dark(cloth,.2):cloth,fore=shortSleeve?(shaded?tint(sk,0x813a22,.23):sk):c
   disk(x,y+1,2,2,c)
   if(ey-y<5)limb(x,y+1,ex,ey,2,c)
   else fabric(x,y,ex,ey,2.05,shortSleeve?1.92:1.58,c)
   if(!shaded)R(x-1,y,2,1,hi(c,.32))
   if(fy<ey+4)limb(ex,ey,fx,fy,2,fore)
   else fabric(ex,ey,fx,fy,shortSleeve?(body===2?2:1.59):1.87,shortSleeve?1.19:1.32,fore)
   if(shortSleeve){
     if(role==='jersey'||body===2)R(ex-2,ey-1,5,1,shaded?0xcebfaf:ivory)
     R(ex-2,ey,5,1,dark(c,.39))
   }else if(fy>ey)R(fx-1,fy-1,3,1,dark(c,.5))
   const palm=shaded&&!wave?tint(sk,0x7d321a,.16):sk
   const shadow=tint(palm,0x792814,.49)
   R(fx-1,fy,3,4,shadow);R(fx-1,fy,3,3,palm)
   R(fx,fy-1,1,3,palm);R(fx-s*2,fy+1,1,2,palm)
   dot(fx-s*2,fy+2,shadow);dot(fx-1,fy,hi(palm,.2))
   dot(fx-1,fy+1,hi(palm,.33));dot(fx,fy+3,palm)
   if(wave){
     R(fx-2,fy-3,3,4,sk);R(fx-4,fy-1,2,2,sk);R(fx-1,fy-3,1,2,hi(sk))
     R(fx,fy-2,1,2,dark(sk,.21));dot(fx+1,fy-1,sk)
     if(waveStep>0){
       // A relaxed fan of fingers rolls with the moving wrist.
       const lean=waveStep===1?1:waveStep===3?-1:0
       R(fx-2+lean,fy-4,3,2,sk);R(fx-1+lean,fy-5,1,2,hi(sk,.19))
       dot(fx+1+lean,fy-3,tint(sk,0xbb4d42,.32))
     }
   }
   if(role==='bag'&&s===(back?1:-1)&&!act&&(!sit||seat||lower)){
     bar(fx-3,fy+5,fx,fy+2,0,ink);bar(fx+3,fy+5,fx,fy+2,0,ink)
     if(id===31||look?.tie){
       // A short rigid case with a flap and brass catch.
       const leather=0x384965
       patch(fx-6,fy+4,13,9,dark(leather,.55));R(fx-5,fy+5,10,7,leather)
       R(fx-5,fy+5,10,2,hi(leather,.24));R(fx-5,fy+7,10,1,dark(leather))
       R(fx-1,fy+7,2,2,0xffcb68)
     }else{
       const cloth=id===10?0xf29a49:id===18?0x368b82:0xe3c595
       patch(fx-4,fy+4,10,10,dark(cloth,.57));R(fx-4,fy+4,8,9,cloth);R(fx-3,fy+5,6,7,hi(cloth,.28))
       R(fx-4,fy+5,8,1,ivory);R(fx+4,fy+6,1,6,dark(cloth,.28));dot(fx,fy+8,ivory)
     }
   }
 }
 function pack(){
   let x=X-dx*(profile?7:back?2:6),y=ty+9
   const c=[0x173d43,0x1a2538,0x9c1721][id%3],w=profile?3:5
   ball(x,y-1,w,7,c)
   patch(x-w,y-3,2*w+1,11,dark(c,.48));patch(x-w,y-3,2*w-1,9,c)
   patch(x-w+1,y+1,2*w-2,6,dark(c,.28));R(x-w+1,y+2,2*w-3,3,hi(c,.1))
   R(x-w+1,y+1,2*w-2,1,dark(c,.67));R(x-2,y-4,4,2,0xd69b4f)
   R(x+2,y+1,1,2,0xf8ca75)
   R(x+w-1,y-1,2,5,0x34334b)
   R(x+w-1,y-1,1,3,0x73aab2)
   dot(x+w-1,y-2,ivory)
 }
 if(!sit){legAt(far);legAt(near)}
 if(role==='pack'&&!back){
   pack()
   if(side)R(X-dx*5-2,ty-2,5,6,0x4c2c3d)
 }
 arm(far)
 const base=role==='apron'?0xffeddb:shirt
 const formal=look?.tie||sailor
 const tilt=profile?0:side?dx*(back?-1:1):0
 // The belt and the hem wrap around the waist. A sloping seam across
 // the front plane gives the shirt a different angle from the sleeve.
 const hem=u=>ty+(formal?14:15)-round(tilt*u*.23)
 const belly=body===2,slouch=role==='hood'||role==='zip'
 disk(X,ty+15,waist,3,dark(leg,.2))
 for(let j=0;j<=18;j++){
   const size=j===0?3:j<3?wide-1:j<9?wide:waist
   const w=size+(slouch&&j>=8?1:0)
   const bias=belly&&j>=6&&j<15?dx:0
   const bulge=belly?min(2,max(0,j-7),max(0,16-j)):0
   const l=-w+bias-(dx<=0?bulge:0),r=w+bias+(dx>=0?bulge:0)
   for(let u=l;u<=r;u++){
     const dist=hem(u)-ty-j
     if(dist<0)continue
     const stripe=role==='stripe'&&j>3&&(dist+2)%5<=1
     const c=stripe?ivory:base
     // Broad areas of sun and a cool cast shadow under the near arm.
     let paint=c
     if(u===r||dist===0)paint=dark(c,.36)
     else if(u===r-1||j<2||u===l&&j>7)paint=dark(c,.16)
     else if(u<l+4&&j<11)paint=hi(c,.12)
     else if(dist===1&&u*dx<2)paint=dark(c,.12)
     dot(X+u,ty+j,paint)
   }
 }
 if(formal&&!sit){
   for(let u=-waist;u<=waist;u++){
     const v=hem(u)
     dot(X+u,v,0x251718);dot(X+u,v+1,0x1b1419)
   }
   if(!back)R(cx-1,hem(cx-X),2,1,0xc8ae8f)
 }
 // Curved neckline, with a short shaded neck visible between the jaw
 // and the collar even on a figure whose shoulders are raised.
 const neck=X+dx+twist
 disk(neck,ty+1,3,2,dark(base,.48))
 R(neck-2,ty-4,5,6,tint(sk,0x77391a,.58))
 if(!back)R(neck-1,ty,3,2,tint(sk,0xa94928,.4))
 if(role==='tee'||role==='polo'){
   const trim=role==='polo'?0xf2f2ed:dark(base,.22)
   if(profile)R(X+dx*2-2,ty+1,5,1,trim)
   else for(let i=-3;i<=3;i++)dot(neck+i,ty+3-round(abs(i)*.56),trim)
   if(id===27&&!back&&!profile){
     for(let j=0;j<5;j++){
       const w=3-j
       if(w>=0)R(cx-w,ty+1+j,2*w+1,1,j<2?tint(sk,0x622117,.24):sk)
       R(cx-4+j,ty+j+1,1,1,ivory);R(cx+4-j,ty+j+1,1,1,ivory)
     }
   }
   if(!back&&!profile&&role==='polo'){
     R(cx,ty+3,1,4,dark(base,.3));dot(cx,ty+4,ivory)
     for(let i=0;i<3;i++){R(cx+i-4,ty+i+1,3,1,trim);R(cx+2-i,ty+i+1,3,1,trim)}
   }
 }
 if(role==='skirt'||role==='apron'){
   const c=role==='apron'?teal:leg
   for(let j=0;j<(sit?4:9);j++){
     const w=wide+floor(j/3)
     R(X-w,ty+15+j,w*2+1,1,j===8?dark(c):c)
     for(let d of [-1,0,1])R(X+d*(w-2),ty+15+j,2,1,dark(c,.24))
   }
   if(role==='apron'){
     if(back){
       for(let i of [-1,1])bar(X+i*4,ty+2,X-i*4,ty+14,0,c)
       R(X-5,ty+14,11,2,dark(c,.3))
       R(X-2,ty+14,5,1,hi(c,.35))
     }else if(!profile){
       R(cx-4,ty+5,9,11,c)
       R(cx-3,ty+10,6,1,ivory)
       R(cx-4,ty+15,8,1,dark(c,.38))
       R(cx-4,ty+16,8,1,hi(c,.25))
       dot(cx-2,ty+6,0xffc775);dot(cx+2,ty+6,0xffc775)
       for(let i of [-1,1])bar(X+i*4,ty+2,cx+i*3,ty+6,0,c)
     }
   }else{
     const belt=dark(c,.49)
     R(X-wide,ty+14,2*wide+1,2,belt)
     R(X-wide+1,ty+14,2*wide-2,1,hi(belt,.31))
     if(!back)R(cx-1,ty+14,2,2,0xffd16b)
     if(!sit)for(let i of [-1,0,1])R(X+i*5-1,ty+19,1,3,hi(c,.19))
   }
 }
 // Rolled collar, jacket facing and open tees use the same shoulder line.
 if(!back&&!profile&&shortSleeve&&role!=='apron'&&role!=='tee'&&role!=='polo'){
   for(let i=0;i<4;i++){
     const a=cx-3+i,b=cx+3-i
     R(a,ty+1+i,2,1,dark(base,.37));R(b,ty+1+i,1,1,dark(base,.4))
     R(a,ty+i,2,1,hi(base,.49));R(b,ty+i,1,1,hi(base,.46))
   }
 }
 if(jacket&&!back&&!profile&&!look?.tie){
   const w=role==='vest'?3:role==='zip'?1:2
   R(cx-w,ty+3,w*2,12,ivory);if(role==='zip')R(cx,ty+5,1,9,dark(shirt,.45))
   for(let d of [-1,1])bar(X+d*3,ty,cx+d,ty+5,1,hi(base,.32))
   if(role==='zip'){R(cx-5,ty+7,3,2,ivory);R(cx-5,ty+7,3,1,accent)}
 }
 if(look?.tie&&!back&&!profile){
   for(let j=0;j<12;j++){
     const w=4-min(4,floor(j*.4))
     R(cx-w,ty+2+j,w*2+1,1,ivory)
     if(j>1){
       R(cx-1,ty+2+j,j===2||j===11?2:3,1,j===3?dark(accent,.45):accent)
       if(j>4)dot(cx-1,ty+2+j,hi(accent,.2))
     }
     if(j<8){dot(cx-w-1,ty+2+j,hi(shirt,.21));dot(cx+w+1,ty+2+j,dark(shirt,.26))}
   }
   R(cx-5,ty+8,3,1,hi(shirt,.6))
 }
 if(look?.coatLength){
   const len=look.coatLength
   for(let j=0;j<len;j++){
     const w=wide+1+floor(j/4)
     R(X-w,ty+15+j,w*2+1,1,j===len-1?dark(shirt,.62):dark(shirt,.21))
     R(X-w+1,ty+15+j,w+2,1,j===len-1?dark(shirt,.35):shirt)
     if(!back)dot(cx,ty+15+j,dark(shirt,.54))
   }
   if(!back)for(let j of [7,11,15])R(cx-1,ty+j,2,1,accent)
   R(X-wide,ty+12,wide*2,1,dark(shirt,.53))
   R(X-wide+1,ty+13,wide*2-3,1,hi(shirt,.2))
 }
 if(back&&role!=='pack'){
   // Shoulder yoke, central seam and the slight fold above a tucked hem.
   const edge=role==='stripe'?base:dark(base,.28)
   if(jacket||look?.tie){
     R(X-wide+1,ty+5,2*wide-2,1,edge)
     R(X-1,ty+6,2,2,dark(base,.17))
     R(X,ty+6,1,6,hi(base,.14))
   }
   if(role!=='apron'&&role!=='stripe')R(X-4,ty+14,7,1,hi(base,.14))
 }
 if(role==='jersey'){
   R(X-wide+1,ty+14,wide*2-1,1,ivory)
   if(!profile){
     const logo=back?X:cx-3
     R(logo-1,ty+5,3,1,ivory);R(logo+1,ty+6,1,2,ivory)
     R(logo,ty+8,1,2,ivory)
   }
 }
 if(role==='bag'&&!look?.tie&&!back&&!profile){
   // Short placket and a small chest pocket.
   R(cx,ty+3,1,5,dark(shirt,.36))
   dot(cx,ty+4,ivory);dot(cx,ty+7,ivory)
   R(cx-5,ty+7,3,3,dark(shirt,.18));R(cx-5,ty+7,3,1,hi(shirt,.32))
 }
 if(role==='pack'&&!back)for(let s of [-1,1]){
   bar(X+s*4,ty+1,X+s*4,ty+12,0,0x131721)
   R(X+s*4-1,ty+3,1,6,0x383337)
   R(X+s*4-1,ty+8,2,1,0xaa9680)
 }
 if(role==='camera'&&!back&&!profile&&!(act&&frame===1)){
   bar(X-4,ty,cx,ty+9,0,ink);bar(X+4,ty,cx,ty+10,0,ink)
   patch(cx-5,ty+9,10,6,ink);disk(cx+1,ty+11,2,2,0x5f94b6);dot(cx,ty+10,ivory)
 }
 if(role==='skirt'&&!back&&!profile){
   // A little folded bow on a portrait subject, a knit collar on the others.
   for(let i=0;i<3;i++){
     R(cx-4+i,ty+i+1,2,1,ivory);R(cx+3-i,ty+i+1,2,1,ivory)
   }
   if(look?.portrait){
     for(const s of [-1,1]){
       R(cx+2*s-1,ty+4,3,3,0xa12a4f)
       R(cx+2*s-1,ty+4,3,2,0xe7464e)
       R(cx+s,ty+7,1,2,0xb12546)
     }
     R(cx-1,ty+4,2,2,0xff8a55)
   }
 }
 if(sailor){
   const red=0xe91b26
   if(back){
     for(let i=0;i<6;i++)R(X-5+i,ty+i,11-i*2,1,i===0?red:dark(red,.15))
   }else if(!profile){
     for(let i=0;i<4;i++){
       R(cx+i-5,ty+i+1,2,1,0x867f7b);R(cx+3-i,ty+i,2,1,0xb0a9a1)
       R(cx+i-4,ty+i,1,1,0xfff9eb)
     }
     for(let j=0;j<7;j++){
       const x=cx-(dx||1)*floor(j*.54)
       R(x-1,ty+5+j,3,1,dark(red,.24));R(x-1,ty+5+j,2,1,red)
       if(j<5)R(cx+(dx||1)*floor(j*.56),ty+5+j,2,1,red)
     }
     R(cx-1,ty+4,3,2,0xff4934)
   }else R(cx,ty+3,2,7,red)
 }else if(role==='scarf'){
   patch(X-wide,ty-1,wide*2,5,dark(accent));R(X-wide,ty,wide*2-1,2,accent)
   R(X-wide+1,ty+1,wide,1,hi(accent,.28))
   const tip=cx-3-dx*2
   for(let j=0;j<9;j++){
     const m=tip+round((sway-dx)*j/7)
     R(m-1,ty+2+j,4,1,dark(accent,.48));R(m-1,ty+2+j,3,1,j===6?ivory:accent)
   }
 }else if(role==='hood'){
   if(back||profile){
     const u=X-dx*4
     disk(u,ty+3,6,5,dark(base,.45))
     disk(u-1,ty+2,5,4,base)
     R(u-3,ty+3,7,1,hi(base,.23));R(u-1,ty+6,5,1,dark(base,.22))
   }else{
     for(let i of [-1,1]){
       bar(X+i*4,ty+1,cx+i,ty+4,1,accent)
       R(cx+i*2,ty+4,1,4,ivory)
     }
     R(cx-3,ty+11,7,1,dark(base,.39));R(cx-3,ty+12,7,1,hi(base,.18))
   }
 }
 if(sit){
   legAt(far);legAt(near)
   if(!side){
     // From straight ahead the knees cover the seat edge. Facing away,
     // the hips occlude both upper legs before the seat back is drawn.
     if(back)patch(X-7,ty+14,15,7,dark(leg,.2))
     else{
       R(X-4,ty+17,9,2,dark(leg,.65))
     }
   }
   // Seated pleats travel along the thigh, and stay clear of the feet.
   if(role==='skirt'||role==='apron'){
     const c=role==='apron'?teal:leg
     const extent=side?seat?8:lower?6:5:0
     for(let i=-7;i<=7+extent;i++){
       const u=32+i*(dx||1),h=ty+16+round(max(0,i)*slope*.18)
       const trim=i===-7||i===7+extent?1:0
       R(u,h-1+trim,1,6-trim*2,dark(c,.42))
       R(u,h-1+trim,1,4-trim,i%5?c:dark(c,.22))
       if(i%5===1)R(u,h,1,3,hi(c,.18))
     }
   }
   if(!side&&!back)arm(far)
 }
 if(back&&role==='pack')pack()
 arm(near)
 portrait({R,heading:(dir8+turn+8)%8,x:X+(crouch?4:dx*(act||sit?1:2)),y:Y+11,
   kind,role,id,hair:hc,skin:sk,accent,sway,tint,
   blink:blink||row===9&&!seat||act&&frame===2&&waveStep===3,
   greeting:act&&(frame===2||frame===7),
   beard:!look&&[7,35,9,22].includes(id)})
 if(sit&&frame===2){
   // Rest the open book in both palms. Two distinct slopes make the
   // spine readable even when only the upper half clears a bench arm.
   patch(X-7,Y+28,18,9,0x254967)
   for(let j=-7;j<=7;j++){
     const v=Y+28+floor((7-abs(j))/3)
     R(X+1+j,v,1,5,j<0?0xe4ce9d:j>0?ivory:0xae7f59)
     if(abs(j)>1&&abs(j)<6)for(let i of [1,3])dot(X+1+j,v+i,0xad865f)
   }
   for(let i of [-1,1])R(X+7*i,Y+32,2,3,sk)
 }
 if(counter){
   // Chopsticks follow the right hand from bowl to mouth. Only a sliver
   // of the cheek and ear is visible from the street side of the counter.
   const i=frame-3,fx=X+[13,12,10,12][i],fy=Y+[27,22,17,21][i]
   const tip=[11,10,7,9][i]
   for(const q of [-1,1])bar(fx+4,fy-5+q,X+tip,fy+3+q,0,0xe0be7f)
   if(i===1||i===2){
     R(X+tip,fy+3,1,6,0xffe68d)
     R(X+tip+2,fy+4,1,3,0xe5ab58)
   }
   R(X+4,Y+12,2,4,sk)
 }
 if(sit&&frame<2||act&&frame===0){
   const raised=frame===1&&sit||act
   const u=raised?X+5:X-1,v=raised?Y+18:Y+27
   // The near wrist crosses the chest on the way to the lower lip.
   if(raised){
     const cuff=shortSleeve?sk:shirt
     limb(X-2,Y+26,X+3,Y+22,2,cuff)
     R(u-3,v+3,4,3,sk)
   }
   R(u,v,6,6,ivory);R(u+1,v+6,4,1,0xf1cf9d)
   R(u,v+2,6,3,teal);R(u+1,v+2,2,2,0x52ae8a)
   R(u+5,v,1,5,0x997254)
   R(u-1,v-1,8,2,0x553537);R(u,v-1,4,1,0xbb8770)
   R(u-1,v+4,3,2,sk);dot(u,v+4,hi(sk,.36))
 }
 if(takingPhoto){
   const ax=cameraX,ay=cameraY
   // Elbow bent, left hand supporting the body, right index on the shutter.
   limb(ax+3,ay+3,X-8,Y+31-(frame-4)*3,2,shirt)
   patch(ax-6,ay-3,13,8,ink)
   R(ax-3,ay-4,5,2,0x343549);R(ax-2,ay-4,3,1,0x9295ab)
   R(ax-5,ay-2,10,1,0x606e82)
   R(ax-4,ay,6,3,0x3d7b90);R(ax-4,ay,4,1,0xaff4ff)
   R(ax-2,ay+1,2,2,0x255073);dot(ax+3,ay,0xff6543)
   R(ax-6,ay+1,2,3,sk);R(ax-5,ay+2,2,2,sk)
   R(ax+4,ay,3,4,sk);R(ax+3,ay-2,3,2,sk)
   R(ax+3,ay-2,2,1,hi(sk));R(ax+4,ay+3,2,1,dark(sk,.27))
 }
 if(act&&frame===7){
   // Only the still portrait holds a fixed V sign. Wave fingers travel with the wrist.
   if(waveStep<0){
     R(X+11,Y+3,1,4,sk);R(X+14,Y+3,1,4,sk);R(X+11,Y+6,4,3,hi(sk,.13))
   }
 }
 if(act&&(frame===10||frame===11)){
   const sip=frame===11,u=sip?X+5:X+11,v=sip?Y+18:Y+25
   for(let j=0;j<9;j++){
     const off=sip?round(j*.68):0
     R(u-2+off,v+j,5,1,ink)
     R(u-2+off,v+j,4,1,j===0||j===8?ivory:j===3||j===4?0xe0e5c0:0x109bbc)
     if(j===1||j===2)dot(u-1+off,v+j,0x79e7e7)
   }
   R(u-2+(sip?2:0),v+5,4,2,sk)
 }
 if(act&&frame===1){
   patch(X-1,Y+10,13,8,ink);R(X+1,Y+10,9,1,0x8998af)
   disk(X+6,Y+14,3,3,0x5b85a4);disk(X+6,Y+14,2,2,0x1e354f)
   R(X+5,Y+12,2,1,ivory);dot(X+4,Y+13,0xa0e1ed)
   R(X-1,Y+14,2,3,sk);R(X+10,Y+14,2,3,sk)
 }
 if(act&&frame===3){
   patch(X+3,Y+23,6,9,ink);R(X+4,Y+24,4,6,0x83d9ea)
   R(X+4,Y+24,4,2,0x3693aa);R(X+5,Y+27,3,1,ivory)
   dot(X+6,Y+30,ivory);R(X+3,Y+27,2,2,sk)
 }
 const out=p.slice()
 for(let j=1;j<63;j++)for(let i=1;i<63;i++){
   let k=j*64+i
   if(p[k])continue
   // Pick up the adjacent material in the sunlit part of the outline.
   // Each edge is still a solid pixel with no partially covered texels.
   const inside=p[k+64]||p[k+1]||p[k-1]||p[k-64]
   if(inside)out[k]=tint(0x0d080d,inside,p[k+64]?.41:p[k+1]?.28:p[k-1]?.15:.08)
 }
 return out
}
return {pose,count,frames,portrait,posture}
})()
