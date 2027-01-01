// LUNA, a fictional contemporary street with a surviving Art Deco picture house.
function medallion(f,x,z,r,c,e=3){
 for(let y=-r;y<=r;y++){
  const w=Math.round(Math.sqrt(r*r-y*y))
  f.panel(x-w,z+y,2*w+1,1,c,e)
 }
}
function pictureHouse(a,b){
 const {box,flat,bulb,neon,line,sprite,lit,dark}=Pixel
 const {facade,glass,roof}=Buildings
 const {glow,bench,tree}=Street
 const red=0xb52736,wine=0x642338,cream=0xffdea1,gold=0xf7ac45,light=0xffec9d|bulb,ice=0x84fbe5|neon,blue=0x15334b
 const f=facade(0,a,b),side=facade(1,a+416,b)
 box(a,b-334,1,416,334,219,cream,0xe29a61,0xad5750)
 roof(a,b-334,220,416,334,0)
 for(const [s,len] of [[side,334],[f,416]]){
  s.slab(0,3,len,16,5,wine)
  for(const h of [78,86,206,218])s.slab(0,h,len,6,8,cream)
  for(let x=8;x<len-18;x+=34){
   s.slab(x,95,20,108,3,wine)
   s.panel(x+3,102,14,98,blue,4)
   s.panel(x+7,110,5,87,ice,5)
   s.slab(x+21,94,7,117,6,cream)
  }
 }
 // A film strip mural with a skyline, moon and perforations.
 side.slab(28,42,267,139,10,blue,blue,blue)
 for(let i=0;i<25;i++)for(const h of [48,169])side.panel(33+i*10.4,h,6,6,cream,11)
 side.panel(38,58,247,107,0x166076,11)
 medallion(side,225,125,33,light,12)
 for(let i=0;i<16;i++){
  let h=16+i*i*3%52
  side.panel(38+i*15,59,15,h,blue,13)
  for(let y=0;y<h-6;y+=8)side.panel(43+i*15,60+y,3,4,gold|bulb,14)
 }
 side.text(44,135,142,'MIDNIGHT',3,light,15)
 glow(a+430,b-145,120,105,1)
 // Ruby tower, fluted wings and moon logo.
 for(let k=0;k<4;k++){
  let w=216-k*42,h=260+k*49
  box(a+208-w/2,b-91,128,w,99,h-128,cream,red,wine)
  box(a+205-w/2,b-94,h,w+6,105,7,cream,gold,red)
  for(const u of [208-w/2+4,208+w/2-12]){
   f.slab(u,130,8,h-130,14,cream)
   f.panel(u+2,140,4,h-142,light,15)
  }
 }
 f.slab(168,134,80,268,14,wine,wine)
 for(let i=0;i<4;i++)f.text(168,290-i*47,80,'LUNA'[i],6,light,15)
 medallion(f,208,368,30,ice,16)
 medallion(f,219,375,25,wine,17)
 f.text(208,365,28,'*',3,light,18)
 glow(a+208,b+22,314,120,1)
 // The four doors share the normal sensor/visitor clock and popcorn props.
 f.panel(0,4,416,73,wine,1)
 for(let i=0;i<4;i++){
  let x=88+i*80
  f.slab(x-27,2,54,64,2,gold)
  f.panel(x-24,4,48,57,blue,3)
  f.text(x-24,66,48,'0'+(i+1),1,light,4)
  Street.data.doors.push({kind:'theatre',a:a+x,b:b+3,s:0,name:'LUNA '+(i+1),landing:[50+20*(i===1||i===2),i<2?-1:1,i===1||i===2?110:76],cue:-5.75+i*.68})
  glow(a+x,b+30,49,80,2)
 }
 for(const x of [7,360]){
  f.slab(x,7,48,61,4,gold)
  f.panel(x+3,10,42,55,blue,5)
  medallion(f,x+24,44,13,light,6)
  f.text(x,15,48,'FILM',1,ice,6)
  sprite('pot_flowers',a+x+22,b+14,3)
 }
 f.slab(23,99,370,44,30,red,red,wine)
 for(let z of [101,135])for(let i=0;i<46;i++)f.panel(26+8*i,z,4,4,light,31)
 f.panel(31,108,354,24,light,31)
 f.text(31,110,354,'* LUNA CINEMA   1936 *', 2,wine,32)
 for(let u of [37,354])f.text(u,110,24,'*',3,red|neon,32)
 for(let u of [24,389])line(f.point(u,142,30),f.point(u,183,0),gold,3)
 for(let i=0;i<4;i++){
  flat(a+54+i*80,b+5,68,79,2,0xdab797)
  for(const j of [56,117])flat(a+j+i*80,b+5,3,78,3,0xc78257)
 }
 bench(a+440,b-52,1,true,3)
 tree(a-34,b-210,2)
 tree(a+467,b-270,1)
 Street.pair(a+435,b+64,4)
}
function recordShop(a,b){
 const {facade,building,frontGable}=Buildings
 building(a,b-202,238,202,1,0xefa45d,0x136259,'VINYL',1)
 frontGable(a-4,b-202,171,246,208,88,0x226864,0x1d5557,0xffd587)
 const f=facade(0,a,b+6)
 medallion(f,119,205,28,0x201e35)
 for(let i=26;i>12;i-=4){
  medallion(f,119,205,i,0x394461)
  medallion(f,119,205,i-1,0x241933)
 }
 medallion(f,119,205,10,0xffba53|Pixel.bulb)
 medallion(f,119,205,3,0x402124)
 building(a+251,b-198,137,198,1,0xddd8a0,0xc94c43,'SODA',2,'BEANS')
 Street.tree(a+51,b-290,2)
 Street.bench(a+170,b-268)
}
function paintCity(sites){
 const {flat,pick}=Pixel
 const {S,walk,tree,bench}=Street
 const [x,y]=sites.get('luna').at,[u,v]=sites.get('vinyl').at
 Street.data.wardrobe={5:{role:'camera',coat:0x3c6095},23:{hair:'bun',coat:0xe57445}}
 flat(-2600,-2600,9000,9000,0,0xa79d84)
 const names=[['PLUM','BUNS','DELI'],['IVY','RICE','SILK'],['TEA','BAKE','SOAP'],['FIG','MUSE','HATS'],['ROSE','BOOKS','INK'],['SUN','TART','PIE']]
 for(let i=-2;i<=6;i++)for(let j=-2;j<=6;j++){
  if(Math.abs(i-j)>4||i+j<0||i+j>10)continue
  const here=(x,y)=>Math.floor(x/S)===i&&Math.floor(y/S)===j
  if(here(x,y)){
   const a=i*S,b=j*S
   Street.edge(i,j);Street.edge(i,j,1);Street.edge(i+1,j,1);Street.edge(i,j+1)
   Street.pavement(a,b)
   pictureHouse(x-208,y)
   walk(a+151,b+612,a+563,b+612,5,4,9)
   walk(a+607,b+144,a+607,b+513,4,4,9)
   for(let k of [161,562])Street.lamp(a+k,b+640)
   Street.signal(a+636,b+636,0)
  }else District.block(i,j,(a,b)=>{
   if(here(u,v))recordShop(u-119,v)
   else District.row(a,b,names[(i*7+j*2+36)%6],1)
  })
 }
}
function animateCity(t,sites,{person,routeWalker}){
 const [a,b]=sites.get('luna').at
 person(a-219,b+76,4,5,11,t%8<2?0:t%8<4?1:2,false,true)
 person(a+152,b+130,4,23,11,t%5<2?11:10,true,true)
 routeWalker('poster',16,[[0,a+272,b-266,4],[4,a+272,b-122,4],[8,a+272,b-122,4],[12,a+272,b-266,4]],t,1)
}
