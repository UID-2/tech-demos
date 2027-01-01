const Street=(()=>{
const {seed,r,int,pick,clamp,rgb,mix,dark,lit,bulb,neon,cold,wave,ink,wstate,init,plot,proj,dot,poly,face,line,flat,wall,box,ellipse,disk,cyl,shade,sprite,letters,label,tau}=Pixel
const {sin,cos,PI,abs,min,max,floor,round,ceil,sqrt}=Math
const {facade}=Buildings
const S=736
const data={S,cols:0,rows:0,doors:[],courts:[],blossoms:[],stations:{},noThrough:[-99,-99],locals:[],sound:[],walk:[],sit:[],water:[],lights:[],signals:[],flags:[],smoke:[],pairs:[],birds:[],roads:{},urban:true,glow:[]}
function edge(i,j,side=0){
 const key=[side,side?i:j,side?j:i].join(',')
 if(data.roads[key])return
 data.roads[key]=1
 road(i*S,j*S,side)
 data.cols=max(data.cols,i+1-side)
 data.rows=max(data.rows,j+side)
}
function palm(a,b,h=int(147,221),size=1){
 const lean=int(-14,14)
 // Preserve the map generator's original random stream for all later blocks.
 // Each old frond drew length, lift, drop and one width per sample.
 for(let j=0;j<17;j++){
   const length=int(47,85)*size
   r();r()
   for(let i=0;i<length;i++)r()
 }
 for(let i=0;i<10;i++)r()
 drawTree(a,b,4,lean,h,size)
}
function tree(a,b,type=0){
 if(type===4)return palm(a,b)
 if(type===2)data.blossoms.push([a-b,(a+b)*.5])
 drawTree(a,b,type,type===2?int(0,1):pick([0,0,0,1,1,2]))
}
function bed(a,b,w,d,floral=true,z=2){
 box(a,b,z,w,d,9,0xf1d9b4,0xc59272,0x89676a)
 flat(a+3,b+3,w-6,d-6,z+9,0x755240)
 for(let i=13;i<w;i+=24)for(let j=11;j<d;j+=20)sprite(floral?pick(['bush','bush_pink','bush_blue']):'bush',a+i,b+j,z+9)
}
function grass(a,b,w,d,z=2,shade=0){
 const col=[0x99c95a,0x80be59,0xa6cf59,0xbecb65][shade]
 flat(a,b,w,d,z,col)
 for(let i=0;i<w*d/72;i++){
  let x=int(a,a+w-5),y=int(b,b+d-4),c=pick([dark(col,.14),dark(col,.07),lit(col,.2),lit(col,.09)])
  flat(x,y,int(2,6),int(1,4),z,c)
  if(r()<.08){dot(x,y,z+1,0xffeb94,2);dot(x+3,y,z+1,0xffcd3f)}
 }
}
function walk(a,b,u,v,count=3,z=2,lane=13,slope){
 const path=[a,b,u,v,Math.min(count,Math.max(1,Math.floor(Math.hypot(u-a,v-b)/72))),z,int(0,10000),lane]
 if(slope)path.push(slope)
 data.walk.push(path)
}
function pair(a,b,z=2){data.pairs.push([a,b,z,int(0,98)])}
function bench(a,b,s=0,person=true,z=2){
 sprite(s?'bench_e':'bench_s',a,b,z)
 if(person)data.sit.push([a+(s?3:0),b+(s?0:3),s,z,int(0,100)])
}
function glow(a,b,z,r=82,type=0){data.lights.push([round(a-b),round((a+b)/2-z),r,type,z])}
function lamp(a,b){
 sprite('street_lamp',a,b,2)
 glow(a,b,103,48);glow(a,b,2,81,2)
}
function hydrant(a,b){
 cyl(a,b,2,6,18,0xff8a46,0xf55038,0xa32d39)
 cyl(a,b,18,7,3,0xff713d,0xf55038,0xa32d39)
 cyl(a,b,21,4,3,0xffb35f,0xf55038,0xb63a39)
 box(a+3,b+2,10,4,4,5,0xffc365,0xe14831,ink)
}
function mailbox(a,b,c=0x2c639c){
 for(let i of [-6,5])box(a+i,b,2,3,6,9,ink)
 box(a-9,b-6,9,18,13,23,lit(c),c,dark(c))
 box(a-8,b-5,32,16,11,3,lit(c,.34),c,dark(c))
 wall(0,a-7,b+7,26,14,3,ink)
 wall(0,a-3,b+7,17,6,4,0xf4ecda)
}
function signal(a,b,s){
 let z=83
 box(a-4,b-4,2,8,8,7,0x788594)
 box(a-2,b-2,9,4,4,z,0x647783,0x425866,0x273855)
 box(a-6,b-6,z-28,12,12,32,0xffc740,0x343049,0x25334a)
 for(let k of [0,1]){
   let f=facade(k,a+(k?6:-6),b+6)
   f.panel(0,z-28,2,32,0xf7b73b)
   f.panel(10,z-28,2,32,0xf7b73b)
   for(let i=0;i<3;i++){
    let [x,y,h]=f.point(6,z-22+i*10)
    ellipse(x-y,(x+y)*.5-h,3,3,h,[0x195b4c,0x68483e,0x732e38][i],true)
    data.signals.push([x-y,(x+y)*.5-h,k,i,h])
   }
 }
 box(a-17,b-1,91,34,3,10,0xf8e8ad,0x1a8171,deep)
 label(0,a-17,b+2,93,34,(s?PLAN.avenue:PLAN.street)||'',1,0xfef2b3)
}
const deep=0x29405e
function fountain(a,b,r=80){
 let x=a-b,y=(a+b)/2
 disk(a,b,2,r+16,0xb69e8b)
 cyl(a,b,2,r+11,8,0xffe2b0,0xc7976d,0x96766d)
 cyl(a,b,10,r+6,8,0xfff0cd,0xeab686,0x97786a)
 disk(a,b,18,r-3,0x327995)
 disk(a,b,18,r-8,0x45bebd|wave)
 for(let j=0;j<76;j++){
   let t=rndAngle(),d=r*sqrt(.8*random())
   let dx=round(cos(t)*d),dy=round(sin(t)*d*.5)
   for(let k=0;k<5;k++)plot(x+dx+k,y+dy-18,18,pick([0x77dbca,0x95fced,0x3d9cae]))
 }
 cyl(a,b,18,24,8,0xfee6ad)
 cyl(a,b,26,14,36,0xffcd79)
 cyl(a,b,62,34,7,0x78ead5,0xffcf8a,0xce9361)
 cyl(a,b,68,7,22,0xffbc58)
 for(let j=0;j<10;j++){
  let t=tau*j/10
  for(let i=0;i<=34;i++){
   let k=i/34,d=(r-20)*k,dep=90+45*sin(k*PI)-72*k*k
   let u=a+d*(cos(t)+sin(t))*.5,v=b+d*(sin(t)-cos(t))*.5
   dot(u,v,dep,0x9df8ea,3);dot(u+1,v+1,dep+1,0xe3ffef,2)
  }
 }
 data.water.push(['jet',a,b,r])
 glow(a,b,44,r,1)
}
const random=r,rndAngle=()=>random()*tau,pickColor=()=>pick([0x506177,0x3f4c64,0x48576f])
function road(a,b,swap,rail=false){
 function patch(x,y,w,d,c,z=0){
  if(swap)flat(a+y,b+x,d,w,z,c)
  else flat(a+x,b+y,w,d,z,c)
 }
 const local=swap?a===data.noThrough[0]*S:b===data.noThrough[1]*S
 patch(-81,-82,S+162,164,0x536078)
 for(let j=0;j<920;j++)patch(int(-81,S+79),int(-80,80),int(1,4),int(1,2),pick([0x485670,0x58677e,0x607088]))
 for(let y of [-68,68]){
   patch(85,y-12,S-170,24,0x428e87)
   patch(85,y-(y<0?-10:12),S-170,2,0xe5ecda)
   for(let k=0;k<6;k++){
     patch(86+k*16,y-10,6,20,0x536078)
     patch(S-92-k*16,y-10,6,20,0x536078)
   }
   for(let x of [216,S-216]){
     let u=a+(swap?y:x),v=b+(swap?x:y)
     for(let i of [-1,1]){
       for(let k=0;k<12;k++){
         let x0=6*i+cos(k*PI/6)*4,y0=sin(k*PI/6)*5
         patch(x+x0,y+y0,2,2,0xddf6d4)
       }
     }
     patch(x-5,y,11,2,0xe4ffed);patch(x-2,y-4,3,7,0xe4ffed)
   }
 }
 for(let y of [-4,2])patch(138,y,S-276,2,0xffc357)
 for(let x=140;x<S-130;x+=48)patch(x,-1,4,2,0xffe894)
 for(let side of [0,1]){
   let x=side?S-126:84
   for(let y=-75;y<75;y+=13)patch(x,y,42,7,0xfff3d7)
   patch(side?x-12:x+50,side?4:-53,5,49,0xf6edd9)
   for(let y of [-76,70])patch(side?x-32:x+66,y,18,5,0x384459)
 }
 if(local){
   for(let dir of [-1,1]){
    const y=dir*30
    for(let x of [303,431])patch(x,y-23,3,46,0xf2ecca)
    for(let v of [-24,23])patch(303,y+v,130,2,0xf2ecca)
   }
 }
 for(let x of [int(218,291),int(441,507)]){
  let y=pick([-27,27]),u=a+(swap?y:x),v=b+(swap?x:y)
  disk(u,v,0,11,0x343c57);disk(u,v,0,9,0x687380)
  for(let i=-4;i<=4;i+=4)line([u+i-4,v-4,0],[u+i+4,v+4,0],0x414962)
 }
}
function pavement(a,b,w=S,d=S){
 let m=82
 box(a+m,b+m,0,w-2*m,d-2*m,1,0xdbc8ac,0x9f8b84,0x897c7b)
 let l=w-2*m,u=d-2*m,step=26
 for(let i=0;i<l;i+=step)for(let j=0;j<u;j+=step){
  let c=pick([0xf9e7c4,0xf0dfc1,0xf5e4c5,0xf5e2bf,0xf5e2bf])
  flat(a+m+i+1,b+m+j+1,min(step-1,l-i-1),min(step-1,u-j-1),1,c)
 }
 for(let s of [0,1])for(let j of [0,1]){
 let k=(j?s?w:d:0)+(j?-89:82)
 for(let i=0;i<(s?d:w)-164;i+=33){
  let c=i%165===0?0xd66d55:0xffeaca,u=min(32,(s?d:w)-164-i)
  if(s)flat(a+k,b+m+i,7,u,1,c)
  else flat(a+m+i,b+k,u,7,1,c)
 }
 let x=a+(s?k:j?w-122:m+6),y=b+(s?j?d-122:m+6:k)
 flat(x,y,s?7:30,s?30:7,1,0xffb947)
 }
}
return {S,data,edge,palm,tree,bed,grass,walk,pair,bench,glow,lamp,hydrant,mailbox,signal,fountain,road,pavement}
})()
