const Vehicles=(()=>{
// Body stations run from the tail to the nose. Keep both the front and
// rear views in world coordinates, so lighting and depth stay consistent.
const {face,line,dark,lit,neon,ink,box,wall}=Pixel
const {sin,cos,PI}=Math
const rubber=0x202035,chrome=0xdbe6ec
// Roofline, belt height, rear and front glazing, roof length and pillars.
const profiles={
  sedan:[39,24,-37,25,-20,9,-4],
  sport:[35,22,-41,23,-20,5,-7],
  hatch:[41,25,-45,27,-33,10,-4],
  suv:[46,28,-46,26,-37,11,-4],
  van:[54,28,-47,32,-43,20,0],
  pickup:[45,28,-14,22,-11,9,1]
}
const models=['suv','sport','sedan','hatch','pickup','van','sedan','suv','hatch','sport','sedan','van']
function car(c,reverse,id){
 const model=models[id]
 const [roof,belt,rear,front,back,top,post]=profiles[model]
 const suv=model==='suv',van=model==='van',truck=model==='pickup',sport=model==='sport'
 const tall=van||truck||suv,sgn=reverse?-1:1,wt=van?17:15
 const nose=belt-(tall?4:6),tail=belt-2,rock=tall?8:6
 const paint=dark(c,.12),shade=dark(c,.32),litEdge=lit(c,.48)
 const P=([x,y,z])=>[x*sgn,y,z],F=(verts,t)=>face(verts.map(P),t)
 const L=(a,b,t,w=1)=>line(P(a),P(b),t,w)
 const panel=(l,r,b,t,y,k)=>F([[l,y,b],[r,y,b],[r,y,t],[l,y,t]],k)
 // Cross-sections give the bumpers a tapered footprint and separate the
 // bright character line, the doors, the lower sill and the bevelled hood.
 const sections=[[-50,15,tail],[-47,20,tail+1],[-40,21,belt],[-24,21,belt],[20,21,belt],[32,21,belt-1],[43,20,nose+2],[49,17,nose],[50,13,nose-1]]
 const section=([x,w,h])=>[[x,w-2,rock],[x,w,rock+2],[x,w,h-7],[x,w,h-3],[x,w-1,h-1],[x,w-4,h],[x,0,h+1]]
 const far=([x,y,z])=>[x,-y,z]
 for(let i=1;i<sections.length;i++){
   const a=section(sections[i-1]),b=section(sections[i])
   const colors=[rubber,shade,paint,c,lit(c,.33),lit(c,.18)]
   for(let j=0;j<colors.length;j++){
     const points=[a[j],b[j],b[j+1],a[j+1]]
     const col=colors[j]
     F(points,i===1||i===8?dark(col,.23):col)
     F(points.map(far),j===5?lit(c,.26):dark(col,.23))
   }
 }
 for(const i of [0,sections.length-1]){
   const end=section(sections[i])
   F([...end,...end.slice().reverse().map(far)],shade)
 }
 // Underside and the far tires seen below the bumper.
 for(const x of [-32,31]){
   for(const y of [-16,19])wheel(x*sgn,y,tall?9:8,false)
 }
 panel(-37,37,5,10,13,rubber)
 for(let s of [-1,1]){
   L([front,s*12,belt+1],[44,s*11,nose+3],litEdge)
   L([front,s*13,belt+1],[44,s*12,nose+3],dark(c,.1))
 }
 // The bed of a pickup sits below its two raised side rails.
 if(truck){
   F([[-46,-17,29],[-13,-17,29],[-13,17,29],[-46,17,29]],rubber)
   for(let y=-13;y<14;y+=5)L([-43,y,29],[-14,y,29],0x494856,2)
   for(const s of [-1,1])L([-46,17*s,30],[-13,17*s,30],litEdge,2)
 }
 // Windows. Interpolate both sill width and roof rake on the sloping panes.
 const glass=0x214363,sky=0x578ba9
 for(const end of [0,1]){
   const lo=end?front:rear,hi=end?top:back
   const pos=(s,t)=>[lo+(hi-lo)*t,s*(19+(wt-19)*t),belt+(roof-belt)*t]
   const band=(a,b,t,u,col)=>F([pos(a,t),pos(b,t),pos(b,u),pos(a,u)],col)
   band(-1,1,0,1,c)
   band(-.94,.94,.02,.98,rubber)
   band(-.86,.86,.12,.91,end?0x325d7b:glass)
   band(-.86,.86,.58,.91,end?sky:0x366681)
   for(let s of [-.54,-.30,.55]){
     const w=s===-.54?.16:.05
     F([pos(s,.13),pos(s+w,.13),pos(s+.23+w,.9),pos(s+.23,.9)],end?0x93c6d8:0x5e91a9)
   }
   if(end)L(pos(-.73,.15),pos(.24,.15),0x253750)
   if(!end&&(suv||van))L(pos(-.54,.2),pos(.15,.24),0x1e2d41,2)
 }
 // Side glass, individual door frames, swept A and C pillars.
 const side=(x,t)=>[x,19.6+(wt-19.6)*t,belt+(roof-belt)*t]
 const pane=(a,b,d,e,t,u,k)=>{
   const A=v=>side(a+(d-a)*v,v),B=v=>side(b+(e-b)*v,v)
   F([A(t),B(t),B(u),A(u)],k)
 }
 pane(rear,front,back,top,0,1,c)
 pane(rear+3,front-2,back+2,top-2,.04,.96,rubber)
 const left=rear+5,lTop=back+4,right=front-4,rTop=top-3
 for(const [a,b,d,e] of [[left,post-2,lTop,post-2],[post+1,right,post+1,rTop]]){
   pane(a,b,d,e,.14,.86,glass)
   pane(a,b,d,e,.58,.86,0x397190)
   pane(a,b,d,e,.77,.86,sky)
   pane(a+1,a+4,d+5,d+8,.16,.83,0x5087a1)
 }
 if(van||suv)L(side(-25,.08),side(-25,.9),rubber,2)
 L(side(back,.98),side(top,.98),litEdge)
 L([rear,20,belt-1],[front,20,belt-1],litEdge)
 for(let x of [post,19,...(truck?[-13]:[-23])]){
   panel(x,x+1,rock+2,belt-1,21.5,shade)
 }
 panel(-19,19,rock+2,rock+4,21.25,tall?ink:shade)
 for(const x of (sport||truck?[post+3]:[post+3,-22])){
   panel(x,x+5,belt-6,belt-4,21.4,dark(c,.56))
   L([x,22,belt-4],[x+4,22,belt-4],chrome)
 }
 // Crown and panoramic glass, or fluted van roof.
 F([[back,-wt,roof],[top,-wt,roof],[top,wt,roof],[back,wt,roof]],lit(c,.29))
 F([[back+3,-wt+2,roof+1],[top-2,-wt+2,roof+1],[top-2,wt-2,roof+1],[back+3,wt-2,roof+1]],lit(c,.18))
 if(suv||sport||id===6){
   F([[back+5,-12,roof+2],[top-2,-12,roof+2],[top-2,12,roof+2],[back+5,12,roof+2]],rubber)
   F([[back+6,-11,roof+2],[top-4,-11,roof+2],[top-4,11,roof+2],[back+6,11,roof+2]],0x30506b)
   L([back+7,10,roof+2],[top-5,-4,roof+2],0x54728a,2)
 }
 if(suv)for(let y of [-14,14]){
   L([back+4,y,roof+2],[top-5,y,roof+2],rubber,2)
   L([back+5,y,roof+3],[top-6,y,roof+3],chrome)
 }
 if(van)for(let y of [-12,-6,0,6,12])L([back+5,y,roof+2],[top-8,y,roof+2],litEdge)
 for(const s of [-1,1]){
   L([front-8,16*s,belt+1],[front-6,24*s,belt+5],ink,2)
   box((front-6)*sgn-3,23*s-2,belt+3,6,4,4,lit(c,.4),paint,reverse?sky:shade)
 }
 // Bumper, license plate recess, lights wrapping around both corners.
 const h=reverse?tail:nose
 const trim=(l,r,z,w,col,x=50.35)=>wall(1,x,-l,z,r-l,w,col)
 trim(-16,16,rock,3,0x28293a)
 trim(-12,12,rock+3,3,rubber)
 if(!reverse){
   trim(-9,9,h-6,5,ink)
   trim(-8,8,h-5,1,0x738493)
   trim(-2,2,h-5,3,chrome)
 }else{
   trim(-12,12,h-5,2,dark(c,.57))
   trim(-2,2,h-3,2,chrome)
 }
 for(let d of [-1,1]){
   // The visible fascia already faces the camera, independent of travel.
   const at=(x,y,z)=>[x,d*y,z]
   const lamp=reverse?0xe52526:0xfdf8cf
   const cover=(lo,hi,z,t,k)=>{
     face([at(51,lo,z),at(49,hi,z),at(49,hi,t),at(51,lo,t)],k)
     if(d>0)face([at(49,hi,z),at(44,20,z+2),at(44,20,t+2),at(49,hi,t)],k)
   }
   cover(8,18,h-7,h,rubber)
   cover(9,18,h-6,h-1,lamp|neon)
   cover(9,18,h-3,h-2,(reverse?0xff9f77:0xffffff)|neon)
   if(!reverse&&d>0)face([at(47,20,h-5),at(44,21,h-4),at(44,21,h),at(47,20,h-1)],neon|0xffb23c)
 }
 trim(-5,5,rock+3,4,0xe3e5dc,51)
 trim(-3,3,rock+4,1,0x607486,51)
 // Separate arches and machined wheel faces.
 for(const x of [-32,31])wheel(x*sgn,21.4,tall?9:8,true,paint)
}
function wheel(x,y,r,near,paint){
 const h=r*1.17
 function oval(rx,ry,delta,c,top=false){
   const p=[]
   for(let k=0;k<(top?13:24);k++)p.push([x+rx*cos(k*PI/12),y+delta,h+ry*sin(k*PI/12)])
   face(p,c)
 }
 if(!near){oval(r,h,0,rubber);return}
 oval(r+2.4,h+2.4,0,dark(paint,.45),true)
 oval(r+1.5,h+1.5,.5,rubber,true)
 oval(r,h,1,0x303143)
 oval(r-1,h-1,1.2,0x1d1e2c)
 oval(r-2.6,h-3,1.6,0xaabac4)
 oval(r-3.6,h-4,1.8,0x465062)
 for(let k=0;k<5;k++){
   let t=2*PI*k/5
   line([x,y+2,h],[x+(r-3)*cos(t),y+2,h+(h-3)*sin(t)],chrome)
 }
 oval(2.1,2.4,2.2,0xc5d0d9)
}
return {car,models}
})()

const Riders=(()=>{
// Four commuters, each seen approaching and receding. Keep color, lamp mask
// and depth on identical grids so the wheels roll behind foreground objects.
const {portrait}=People
const {dark,lit,neon,tau,mix}=Pixel
const {sin,cos,round,floor,ceil,abs,max,min,sqrt,hypot}=Math
const ink=0x130e15,rubber=0x29283b,slate=0x3b475d,steel=0x78879b,silver=0xbeced3,white=0xfff4db
const kits=[
 // frame, jacket, helmet, skin, hair, pants, kit bag
 [0xf04d27,0xffaa25,0xf64435,0xffc491,0x381d1a,0x173456,0x105783],
 [0x42d1bb,0x007564,0xffcd46,0xb36241,0x1e1516,0x241b24,0xe57e42],
 [0x3076e4,0x1259a2,0xffeacc,0xeba570,0x211b24,0x151931,0xff5d43],
 [0xeec079,0xb92441,0x3dbdb1,0xf7cdab,0x72361a,0x21355e,0xbc7540]
]
const W=64,H=88,X=32,Y=72
function draw(kind,rev,index){
 const [paint,coat,helm,skin,hair,pants,pack]=kits[kind]
 const dir=rev?-1:1,cell=new Uint32Array(W*H)
 // The first 16 cells are a complete crank revolution. Ease off the
 // saddle in four steps, look up at the light, then rise to push off.
 const riding=index<16,launch=index>=23
 const rest=riding?0:launch?(27-index)/5:min(1,(index-15)/5)
 const glance=index===21,blink=index===22
 const angle=riding?index*tau/16:(launch?1:-1)*(1-rest)**2*tau/16
 const roll=angle*1.5
 const pos=([x,h,k=0])=>[round(dir*x-k),round((dir*x+k)/2-h)]
 function rect(x,y,w,h,c){
   x=round(x)+X;y=round(y)+Y
   if(x<0||y<0||x+w>W||y+h>H)throw Error('Rider cell overflow')
   for(let j=0;j<h;j++)cell.fill(c,x+(y+j)*W,x+w+(y+j)*W)
 }
 function oval(x,y,rx,ry,c){
   for(let j=-ry;j<=ry;j++){
     const r=floor((rx+.34)*sqrt(1-(j/(ry+.24))**2))
     rect(x-r,y+j,2*r+1,1,c)
   }
 }
 function line(x,y,u,v,r,c){
   const n=max(1,ceil(max(abs(x-u),abs(y-v))))
   for(let j=0;j<=n;j++){
     const a=x+(u-x)*j/n,b=y+(v-y)*j/n
     if(r)oval(a,b,r,r,c)
     else rect(a,b,1,1,c)
   }
 }
 const dot=(p,r,c)=>oval(...pos(p),r,r,c)
 const stroke=(p,q,r,c)=>line(...pos(p),...pos(q),r,c)
 function tube(p,q,r,c){
   const [x,y]=pos(p),[u,v]=pos(q)
   line(x,y,u,v,r,ink)
   line(x,y,u,v,r-1,dark(c,.22))
   if(r>1)line(x-.75,y-.75,u-.75,v-.75,r-2,c)
   if(r>=3)line(x-1,y-1,u-1,v-1,r-3,lit(c,.28))
 }
 function wheel(x){
   const at=(t,r=1)=>[x+9.6*r*cos(t),11+11*r*sin(t)]
   const center=[x,11]
   for(let i=0;i<6;i++)stroke(center,at(tau*i/6-roll,.86),0,i%2?steel:0x97a8b7)
   for(let i=0;i<96;i++){
     const t=i*tau/96
     dot(at(t,.94),1,ink)
   }
   for(let i=0;i<96;i++){
     const t=i*tau/96
     dot(at(t,.80),0,i>43&&i<78?silver:steel)
     if(i>9&&i<39)dot(at(t),0,slate)
   }
   // Twin wheel reflectors repeat every half turn. The tire travels one
   // circumference per revolution at the game's 736-unit block length.
   for(const a of [0,Math.PI]){
     const p=at(a-roll,.71)
     dot(p,1,0xd37922);dot(p,0,0xffdf80)
   }
   dot(center,2,ink);dot(center,1,silver);dot(center,0,slate)
   if(kind===1||kind===3)for(let i=0;i<33;i++){
     const p=at(.55+i*.07,1.06)
     dot(p,0,lit(paint))
   }
 }
 const seat=[-5,26],crank=[0,10],stem=[11,24],fork=[13,18],rear=[-15,11],front=[15,11]
 const hip=[-4+rest*3,28-rest*2]
 const sway=riding?sin(angle)*.72:rest
 const rise=riding?cos(2*angle)*.57:launch?(1-rest)*1.4:0
 const shoulder=[(kind===2?6:kind===3?1:3)-rest*2,42+rise+rest*2+(kind===3?1:kind===2?-1:0),sway]
 const bars=[13,kind===3?33:31]
 function leg(side){
   const near=side>0,lower=near?rest:0
   const cloth=near?pants:dark(pants,.37),k=side*3
   const pedal=[-side*sin(angle)*4.7,10-side*cos(angle)*5,k]
   const ankle=[pedal[0]-1.5+lower*1.5,pedal[1]+2.2-lower*4.75,k+lower*5]
   const h=[...hip,k*.83],dx=ankle[0]-h[0],dh=ankle[1]-h[1],d=hypot(dx,dh)
   // Two equal leg segments share a flexible knee. Keep it forward of
   // the crank and rotate the thigh as the planted foot takes the weight.
   const bend=sqrt(max(0,12.5**2-d*d*.25))/d
   const knee=[h[0]+dx*.5-dh*bend,h[1]+dh*.5+dx*bend,k+lower*2]
   const toe=[ankle[0]+4,ankle[1]-1,ankle[2]]
   stroke(crank,pedal,1,slate);stroke(crank,pedal,0,silver)
   stroke([pedal[0]-2,pedal[1],k],[pedal[0]+2,pedal[1],k],1,rubber)
   tube(h,knee,3,cloth)
   tube(knee,ankle,2,kind===2?skin:cloth)
   stroke([ankle[0],ankle[1]+1,ankle[2]],[ankle[0],ankle[1]+3,ankle[2]],1,near?white:steel)
   tube(ankle,toe,2,kind===1?0x95553a:near?white:silver)
   const [x,y]=pos(ankle)
   rect(x-1,y,2,1,paint)
 }
 function arm(side){
   const near=side>0,shirt=near?coat:dark(coat,.34)
   const p=[shoulder[0],shoulder[1],shoulder[2]+side*5]
   const q=[bars[0],bars[1]+.7,side*7]
   const elbow=[p[0]+(q[0]-p[0])*.33,p[1]+(q[1]-p[1])*.67,side*6]
   tube(p,elbow,3,shirt)
   tube(elbow,q,2,kind===2||kind===0?skin:shirt)
   const [a,b]=pos(elbow)
   rect(a-2,b-2,4,1,kind===2?0xff9870:near?white:silver)
   dot(q,2,rubber);dot(q,1,near?slate:0x393d53)
   dot([q[0]+1,q[1],q[2]],0,near?lit(skin):skin)
 }
 function head(){
   const [x,y]=pos([shoulder[0]+2,shoulder[1]+10,shoulder[2]])
   const R=(a,b,w,h,c)=>rect(x+a,y+b,w,h,c)
   const O=(a,b,w,h,c)=>oval(x+a,y+b,w,h,c)
   // Use the walking portrait at the same scale. The cyclist looks
   // towards the crossing just before setting off, under the fixed helmet.
   const layer=new Uint32Array(32*32)
   const face=(u,v,w,h,c)=>{
     for(let j=v;j<v+h;j++)layer.fill(c,j*32+u,j*32+u+w)
   }
   const heading=rev?(glance?6:5):(glance?0:1)
   portrait({R:face,x:16,y:16,heading,kind:['fringe','crop','part','tail'][kind],
     id:kind,skin,hair,blink,accent:helm,sway:round(sway),tint:mix,beard:kind===1})
   for(let v=1;v<31;v++)for(let u=1;u<31;u++){
     const i=v*32+u
     if(layer[i])R(u-16,v-16,1,1,layer[i])
     else if(layer[i-1]||layer[i+1]||layer[i-32]||layer[i+32])R(u-16,v-16,1,1,ink)
   }
   if(!rev){
     line(x-5,y,x-5,y+4,0,rubber)
     line(x-5,y+4,x-1,y+8,0,rubber)
     R(-5,4,2,1,steel)
     if(glance)line(x+6,y,x+6,y+4,0,rubber)
   }else if(glance)line(x+2,y,x+1,y+6,0,rubber)
   // Vented shell, sunlit crown, visor and a small rear reflector.
   O(0,-6,9,6,ink);O(0,-6,8,5,dark(helm,.28));O(-1,-7,7,4,helm)
   R(-5,-10,7,2,lit(helm,.47));R(-5,-10,3,1,white)
   R(-6,-9,2,2,white);R(-7,-7,1,1,lit(helm,.75))
   R(5,-8,2,1,lit(helm,.32));R(6,-7,2,2,dark(helm,.22))
   if(kind===0||kind===2){
     for(let i of [-4,1]){R(i,-7,3,1,ink);R(i+1,-8,2,1,dark(helm,.48))}
     R(-8,-3,17,1,kind===2?0x2760aa:white)
   }else{
     R(-8,-5,16,2,lit(helm,.6));R(-8,-3,16,1,helm)
     R(-5,-8,2,1,dark(helm,.47));R(-2,-8,2,1,dark(helm,.47))
   }
   R(-7,-2,15,1,rubber);R(-3,-1,4,1,hair);R(3,-1,2,1,hair)
   if(rev){R(2,-4,5,2,white);R(3,-4,3,1,0xe14d3e)}
   else {R(7,-3,4,2,ink);R(7,-3,3,1,helm)}
   if(kind===2&&(!rev||glance)){
     const a=rev?-7:glance?-6:-3
     const end=rev?3:glance?6:5
     for(let i=a;i<=end;i++){
       const j=round((end-i)*(glance?0:.17))
       R(i,j,1,4,ink)
       if(i>a&&i<end)R(i,j+1,1,2,i%4===0?0x86ddef:0x275e81)
     }
   }
 }
 wheel(-15);wheel(15);leg(-1)
 stroke([-15,9],[0,7],0,slate);stroke([-15,13],[0,13],0,silver)
 for(const [p,q] of [[rear,seat],[rear,crank],[crank,seat],[crank,fork],[stem,front],[kind===3?[-2,15]:seat,stem]]){
   tube(p,q,1,paint);stroke(p,q,0,paint)
 }
 tube(seat,[-6,28],1,steel);stroke([-9,27],[-2,27],1,rubber)
 dot(crank,3,ink);dot(crank,2,silver);dot(crank,1,slate)
 if(kind===1){
   tube([-14,11],[-20,24],1,steel)
   stroke([-23,24],[-8,24],1,slate)
   for(let i=-5;i<=5;i++){
     const [x,y]=pos([-16+i,24,4])
     rect(x,y-2,1,12,ink)
     if(abs(i)===5)continue
     rect(x,y-1,1,10,dark(pack))
     rect(x,y-1,1,4,pack);rect(x,y-1,1,1,lit(pack))
     if(abs(i)<3)rect(x,y+2,1,1,white)
     if(abs(i)===3)rect(x,y+2,1,4,rubber)
   }
 }
 stroke(stem,bars,1,slate);stroke(stem,bars,0,silver)
 stroke([...bars,-8],[...bars,8],1,ink)
 stroke([...bars,-5],[...bars,5],0,silver)
 stroke([10,21,2],[13,bars[1],4],0,steel)
 if(kind===3){
   const [x,y]=pos([18,27])
   rect(x-6,y-4,13,9,ink);rect(x-5,y-3,11,7,dark(pack))
   for(let i of [-3,-1,1,3])rect(x+i,y-3,1,6,pack)
   rect(x-6,y-4,13,2,lit(pack,.35))
   for(let i of [-4,-1,2,4]){
     oval(x+i,y-6+abs(i)%2,2,2,0x366049)
     oval(x+i,y-7+abs(i)%2,1,1,i<0?0xff9869:0xffcf61)
   }
 }
 dot([15,26],2,ink);dot([15,26],1,neon|0xffe99d)
 dot([-10,25],1,neon|0xf53641)
 arm(-1)
 tube(hip,shoulder,7,coat)
 const [cx,cy]=pos(shoulder),[hx,hy]=pos(hip)
 // A turned collar sits over the neck seam, with a contrasting
 // shoulder panel, hip pocket and reflective band on the commuter kit.
 line(cx+dir*3,cy-1,hx+dir*3,hy-2,0,lit(coat,.48))
 if(kind===1||kind===3){
   if(rev){
     line(cx-3,cy+1,cx+4,cy+3,1,kind===1?white:0xf2ba59)
     line(cx-3,cy+3,cx+4,cy+5,0,dark(coat,.37))
   }else line(cx+dir*2,cy+1,hx+dir*2,hy-4,1,kind===1?0xffdc72:0xffead9)
   line(cx+dir*2,cy+1,hx+dir*2,hy-4,0,dark(coat,.32))
   rect(hx-3,hy-6,5,1,lit(coat,.39))
 }
 line(hx-5,hy-3,hx+4,hy-2,1,dark(coat,.34))
 leg(1)
 stroke(shoulder,[shoulder[0]+1,shoulder[1]+6,shoulder[2]],3,dark(skin,.24))
 line(cx-3,cy-3,cx+4,cy-1,1,dark(coat,.34))
 line(cx-3,cy-3,cx+4,cy-1,0,kind===1||kind===2?white:lit(coat,.44))
 if(kind===0||kind===2){
   const px=cx-dir*8,py=cy+3-dir*3
   if(kind===2){
     for(let i=-9;i<=9;i++){
       const z=round(abs(i)*.5),x=px+i,y=py-z
       rect(x,y+2*z-12,1,23-2*z,ink)
       if(abs(i)===9)continue
       rect(x,y+2*z-11,1,10-2*z,lit(pack,.35))
       rect(x,y-1,1,11,i<0?pack:dark(pack,.33))
       rect(x,y-1,1,1,lit(pack,.08));rect(x,y+7,1,1,white)
     }
     rect(px-6,py,4,2,white);rect(px-5,py+2,2,2,white)
   }else{
     line(px+dir,py-4,px-dir*2,py+5,6,ink)
     line(px+dir,py-4,px-dir*2,py+5,5,dark(pack,.36))
     line(px+dir-1,py-5,px-dir*2-1,py+4,4,pack)
     rect(px-4,py-7,5,1,lit(pack));rect(px-3,py-2,6,1,rubber)
     rect(px-3-dir*2,py+2,7,3,dark(pack,.42))
     rect(px-2-dir*2,py+3,5,1,white)
   }
   if(!rev)line(cx-5,cy-3,hx,hy-4,1,rubber)
 }
 arm(1)
 head()
 return cell
}
const cache=new Map()
function get(kind,rev,index){
 const key=(2*kind+rev)*27+index
 if(cache.has(key))return cache.get(key)
 const data=draw(kind,rev,index),map=new Uint16Array(data.length)
 for(let i=0;i<data.length;i++){
   const c=data[i]
   if(!c)continue
   const x=i%W,y=floor(i/W)
   map[i]=max(0,round(Y-y+(x-X)/2))|((c>>>24)<<8)
   data[i]=color(c)
 }
 const sprite={data,map,x:X,y:Y,w:W,h:H}
 cache.set(key,sprite)
 return sprite
}
return {get}
})()
const Fleet=(()=>{
const {seed,r,int,pick,clamp,rgb,mix,dark,lit,bulb,neon,cold,wave,ink,wstate,init,plot,proj,dot,poly,face,line,flat,wall,box,ellipse,disk,cyl,shade,sprite,letters,label,tau}=Pixel
const {sin,cos,PI,abs,min,max,floor,round,ceil,sqrt}=Math
const {facade}=Buildings
const reds=0xe43e39, white=0xfff6dd
function tire(x,y,c=0x242337){
 for(let [w,h,k] of [[11,12,c],[7,8,0xa7b6c1],[4,5,0x51627a],[2,2,0xf6f2dd]]){
 for(let i=-w;i<=w;i++){
   let m=round(h*sqrt(1-i*i/(w*w)))
   wall(0,x+i,y,12-m,1,m*2+1,k)
 }}
}
const {car}=Vehicles
function transit(train,reverse,coach=false){
 let len=train?244:179,a=-len/2,d=train?52:49,b=-d/2,h=train?115:79
 const f=facade(0,a,-b),g=facade(1,-a,-b)
 let red=train?reds:0x158f9c,base=train?0xe5ded5:0xf9edd4
 box(a+4,b+1,5,len-8,d-2,13,ink)
 box(a,b,12,len,d,h-14,base,base,dark(base,.2))
 f.panel(0,13,len,11,red);f.panel(0,14,len,3,train?0xaa2738:0x1969a2)
 for(let k of train?[22,len-27]:[27,len-42])tire(a+k,-b+1)
 let top=train?[39,78]:[32]
 for(let z of top){
   f.panel(0,z,len,26,ink)
   for(let i=4;i<len-14;i+=20){
    f.panel(i,z+3,16,19,pick([0x336382,0x224870,0x24496a])|bulb)
    f.panel(i+2,z+16,10,4,0x6893a8|bulb)
    f.panel(i+12,z+3,1,14,0x43849e)
   }
 }
 for(let i of train?[28,len-56]:reverse?[]:[67,len-29]){
   f.panel(i,14,26,h-21,red)
   f.panel(i+2,19,22,44,ink)
   for(let j of [3,14]){
    f.panel(i+j,20,10,42,dark(red,.09));f.panel(i+j+1,36,8,22,bulb|0x1c4359)
   }
 }
 if(train){
  f.panel(69,47,100,28,0xe6e3d9)
  f.panel(68,49,104,24,reds)
  f.text(68,54,104,PLAN.railLabel||'',2,white)
 }else{f.panel(0,24,len,4,0x3b75bf);if(PLAN.busLabel)f.text(reverse?47:94,60,56,PLAN.busLabel,2,0x2e6189)}
 box(a-1,b,h-3,len+2,d,4,0xf3ede0,red,red)
 for(let i of [27,len-69])box(a+i,b+10,h+1,42,24,6,0xbec3c4,0x8e9398)
 if(train)for(let i=0;i<12;i++)flat(a+31+i*3,b+12,2,20,h+7,0x6d7583)
 g.panel(0,14,d,h-17,red)
 g.panel(3,32,d-6,h-41,0x233047)
 g.panel(6,36,d-12,h-56,0x305273)
 g.panel(9,h-18,d-18,5,neon|0xffb735)
 g.panel(14,19,d-28,3,white)
 for(let k of [4,d-10])g.panel(k,22,7,4,neon|(reverse?reds:0xfff19f))
 if(!train){
   // A bus has a shaded windshield and mirrors at one end, the engine
   // grille and tail lamps at the other. The doors are on the curb side.
   const P=g.panel
   P(0,10,d,4,ink)
   P(1,13,d-2,2,0x607180)
   P(16,16,d-32,5,0xe3e5d9)
   P(18,18,d-36,1,0x758091)
   for(const i of [27,len-69]){
     for(let x=0;x<7;x++)flat(a+i+3+5*x,b+13,2,18,h+7,0x798491)
     flat(a+i+3,b+13,35,2,h+7,0xe6e7de)
   }
   if(reverse){
     P(1,27,d-2,h-31,0xdadccd)
     P(4,29,d-8,22,0x2e495a)
     for(let j=0;j<5;j++)P(6,31+4*j,d-12,2,0x64808a)
     P(5,54,d-10,18,ink)
     P(14,57,d-28,12,0x142839)
     g.text(15,60,19,PLAN.busLine||'',1,neon|0xffc45a)
     for(const u of [3,d-8]){
       P(u,15,5,13,ink)
       P(u+1,16,3,4,neon|0xff473b)
       P(u+1,22,3,4,neon|0xff9b3f)
     }
     for(let k=0;k<5;k++)f.panel(len-21,57+k*3,17,1,0x607b86)
   }else{
     P(2,26,d-4,48,0x1d2a40)
     P(4,29,d-8,31,0x386387)
     P(4,51,d-8,9,0x507e9b)
     P(24,29,1,31,ink)
     for(let j of [7,28]){
       line(g.point(j,32,1),g.point(j+10,41,1),ink,2)
       line(g.point(j+5,52,1),g.point(j+8,57,1),0x82adc0)
     }
     g.text(5,64,d-10,PLAN.busLine||'',1,neon|0xffc34c)
     for(let i of [4,d-12])P(i,18,8,5,neon|0xfff19f)
     for(let side of [0,d]){
       const y=side?d+4:-4
       line(g.point(side,59),g.point(y,59,3),ink,2)
       g.slab(y-2,47,4,13,4,ink)
     }
   }
 }
 if(coach)g.panel(0,4,d,h-2,ink)
}
function generate(all){
 function save(name,fn){
  const W=370,H=270,X=W/2,Y=185
  init(W,H,-X,-Y);fn()
  let {pic,Z}=wstate,l=W,t=H,w=0,h=0
  for(let i=0;i<pic.length;i++)if(pic[i]){l=min(l,i%W);w=max(w,i%W);t=min(t,floor(i/W));h=max(h,floor(i/W))}
  const width=w-l+1,height=h-t+1
  const data=new Uint32Array(width*height),map=new Uint16Array(data.length)
  for(let y=t;y<=h;y++)for(let x=l;x<=w;x++){
    const i=x+y*W,p=(y-t)*width+x-l
    if(!pic[i])continue
    data[p]=color(!pic[i+1]||!pic[i-1]||!pic[i+W]||!pic[i-W]?0x252940:pic[i])
    map[p]=Z[i]|((pic[i]>>>24)<<8)
  }
  all[name]={x:X-l,y:Y-t,w:width,h:height,data,map}
 }
 const colors=[0xf8f3e5,0xef443e,0x3683d2,0xfcb536,0x227a80,0x504d68,0xf9eede,0xbcced6,0xa5d0c8,0xfe7c42,0x354976,0xe8e3e0]
 for(let rev of [0,1]){
  colors.forEach((c,i)=>save('c'+(i+12*rev),()=>car(c,rev,i)))
  save('b'+rev,()=>transit(false,rev))
  save('taxi'+rev,()=>{
    car(PLAN.taxiColor??0xffb716,rev,2)
    box(-10,-5,39,20,10,8,0xffcc52,0x212336,ink)
    label(0,-10,5,39,20,'TAXI',1,bulb|white)
  })
 }
}
return {generate,transit}
})()
