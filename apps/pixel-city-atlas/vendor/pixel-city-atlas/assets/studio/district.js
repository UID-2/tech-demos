// Reusable secondary fabric. Keep major landmarks in the city's own scene.
const District=(()=>{
 const {S,edge,pavement,tree,grass,signal,hydrant,bed,lamp,walk,bench,mailbox}=Street
 const {box,flat,wall,face,line,dark,lit,seed,r,int,pick,sprite,bulb}=Pixel
 const {building,office}=Buildings
 function block(i,j,paint){
   const a=i*S,b=j*S
   seed((PLAN.seed??237)+i*9311+j*32707)
   edge(i,j);edge(i,j+1);edge(i,j,1);edge(i+1,j,1)
   pavement(a,b)
   paint(a,b)
   for(let side=0;side<=1;side++){
     const here=(x,y)=>[a+(side?y:x),b+(side?x:y)]
     walk(...here(166,602),...here(564,602),4,4,12)
     walk(...here(159,116),...here(545,116),2,4,9)
     lamp(...here(163,639))
     if(!side)signal(...here(636,636),side)
     for(const x of [229,482])if(r()>.25)tree(...here(x,639),pick([0,1,1,2,3]))
     if(!side)hydrant(...here(549,639))
     else mailbox(...here(369,642))
   }
 }
 const walls=[0xd57145,0xffcf88,0xe18a6c,0xeab385,0xe98150,0xf0dca3,0xdd9562]
 const trims=[0x208480,0xbb423b,0x304d74,0x258079,0xc65d36]
 function row(a,b,names,style=0){
   const gap=pick([8,15,22]),split=pick([188,215,243])
   if(style===2)office(a+165,b+128,403,204,5,pick(trims),'',1)
   else {
     grass(a+153,b+149,416,176)
     for(let i=0;i<5;i++)tree(a+182+i*87,b+187,int(0,3))
     if(style===0)office(a+224,b+158,344,160,3,pick(trims),'',0)
     else bed(a+190,b+271,340,46)
   }
   const x=a+138+split+gap
   building(a+138,b+349,split,225,int(1,3),pick(walls),pick(trims),names[0],style===1?2:1)
   building(x,b+352,a+574-x,222,style===0?3:1,pick(walls),pick(trims),names[1],style===2?1:style===1?0:2,names[2]||'')
   sprite('flowerbox_s',a+160,b+584,3)
   sprite('pot_green',a+550,b+584,3)
   bench(a+120,b+325,1)
   tree(a+113,b+218,2)
   tree(a+115,b+465,3)
 }
 // From road edge (11) to pier (22), thence to the hinged ramp.
 function pier(x,y,length){
  const {cyl,disk,label}=Pixel,{min}=Math
  const cream=0xffe5bc,steel=0x405160
  const end=y-81,start=end-length
  const iron=0x273a4b,silver=0x899ba0,amber=0xffbd55,paint=0xffefca
  // The pile row supports the outer edge. Keep the middle clear for the
  // folding ramp and leave a full-height opening in the handrail.
  const pile=(u,v,r)=>{
    cyl(u,v,1,r,25,0x725039,0x704737,0x49353a)
    cyl(u,v,7,r+.4,4,iron)
    cyl(u,v,26,r-.5,11,0x825c48,0x9d7158,0x754e3f)
    cyl(u,v,34,r+.5,2,iron)
    cyl(u,v,37,r,3,cream,0xc2a486,0xa08379)
    disk(u,v,40,r*.66,0xe2cdb1)
    disk(u,v,40,1.3,steel)
  }
  const post=(u,v)=>{
    box(u-1,v-1,22,3,3,24,silver,0x556877,iron)
    box(u-2,v-2,22,5,5,4,steel)
    box(u-2,v-2,43,5,5,2,paint)
  }
  const rail=(a,b,u,v)=>{
    for(let [h,c,n] of [[31,silver,1],[42,iron,3],[44,0xe1cfac,2]])line([a,b,h],[u,v,h],c,n)
  }
  box(x-44,start,6,88,length,15,steel,0x6b473e,0x734e44)
  for(let j=0;j<length;j+=6){
    const v=start+j
    flat(x-44,v,88,min(6,length-j),22,j%12?0xbd9875:0xd1ab89)
    flat(x-44,v,88,1,22,0x987459)
    for(let i of [-38,38])flat(x+i,v+2,2,1,22,steel)
    // Stagger the plank ends and small bright streaks along the grain.
    flat(x-27+(j*11)%53,v,1,min(5,length-j),22,0x956e56)
    flat(x-36+(j*19)%48,v+3,8+(j*5)%15,1,22,0xe4c39a)
    if(j%30===0&&v<end-58)flat(x-1,v,2,14,22,paint)
  }
  for(let s of [-1,1]){
    const u=x+s*42
    for(let j=0;j<length-46;j+=27)post(u,start+j)
    for(let j=46;j<length-35;j+=90)pile(x+s*45,start+j,5)
    rail(u,start,u,end-44);post(u,end-44)
    flat(x+s*36-1,start,2,length-44,22,amber)
  }
  box(x-151,end-44,3,302,47,18,0x936b50,0x674337,iron)
  for(let k=-150;k<150;k+=6){
    flat(x+k,end-44,5,47,22,k%12?0xd9b28d:0xd4a77e)
    flat(x+k+1,end-39+(k+150)%14,1,14,22,0xe6c6a2)
    for(let side of [1,4])flat(x+k+side,end-6,1,1,22,steel)
  }
  flat(x-150,end-3,300,4,22,amber)
  wall(0,x-150,end+3,12,300,4,iron)
  for(let s of [-1,1]){
    for(let d of [28,60,92,124,146])post(x+d*s,end-1)
    rail(x+28*s,end-1,x+146*s,end-1)
    rail(x+146*s,end-1,x+146*s,end-42)
    rail(x+43*s,end-43,x+146*s,end-43)
    for(let d of [70,111,146])post(x+d*s,end-43)
    for(let d of [48,102,144])pile(x+d*s,end+2,7)
    const u=x+100*s
    // Two short bollards and a dedicated lamp on a raised pedestal.
    for(let k of [-8,8]){
      cyl(u+k,end-12,22,4,7,iron)
      cyl(u+k,end-12,27,6,2,silver)
    }
    const l=x+137*s
    box(l-4,end-33,22,8,8,8,steel)
    box(l-2,end-31,28,4,4,39,steel)
    box(l-5,end-34,65,10,10,11,0xffd778|bulb,0xffcc6b|bulb,0xff975a|bulb)
    Street.glow(l,end-29,68,78,2)
    box(u-39,end-44,32,78,4,32,iron,0x174456,steel)
    wall(0,u-37,end-40,33,74,29,paint)
    wall(0,u-36,end-40,34,72,27,0x14606c)
    label(0,u-34,end-40,40,68,s===1?'BOARD':'EXIT',2,paint)
    for(let d of [-32,32])box(u+d-1,end-43,22,3,3,14,steel)
    // A pair of arrows separates people leaving from those about to board.
    const v=end-64,a=x+s*19
    flat(a-2,v-9,4,18,22,paint)
    for(let j=0;j<8;j++)flat(a-j,v+s*(11-j),2*j+1,1,22,paint)
    flat(x+s*22-1,end-25,3,25,22,amber)
  }
  // The promenade starts at z=11. Ten shallow risers meet the boards
  // without a gap. Continue the handrails down the full approach.
  for(let k=0;k<10;k++)box(x-44,start-40+k*4,7,88,4,4+Math.round(k*11/9),cream)
  for(let s of [-1,1]){
    const a=x+42*s
    for(let k of [11,34])line([a,start-40,k],[a,start,k+11],steel,3)
    line([a,start-40,11],[a,start-40,35],steel,3)
  }
 }
 return {row,block,pier}
})()
