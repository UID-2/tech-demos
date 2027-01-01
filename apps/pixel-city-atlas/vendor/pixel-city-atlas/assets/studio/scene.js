// Fictional calibration only. Replace the street pattern, buildings and stories.
function market(a,b){
 const {box,wall,line,dot,lit,dark,bulb,sprite,face,cyl}=Pixel
 const {building,frontGable,facade,windows,glass}=Buildings
 const {tree,grass,walk,bed,glow,bench}=Street
 const stone=0xf3bd76,cream=0xffefbe,tile=0x188785,red=0xc54c35
 grass(a+134,b+157,421,139)
 for(let i=0;i<6;i++)tree(a+154+i*78,b+180,i%4)
 bed(a+220,b+266,337,30)
 building(a+143,b+319,235,255,1,stone,red,'MARKET',1)
 building(a+390,b+342,184,232,1,0xffe4a8,tile,'CAFE',2,'BAKERY')
 const [x,y]=[a+208,b+453]
 for(const [z,h,e,c] of [[169,102,0,stone],[264,8,5,cream],[272,78,0,red],[345,7,5,cream],[352,7,8,tile]]){
   box(x-e,y-e,z,106+2*e,106+2*e,h,c)
 }
 for(const side of [0,1]){
   const f=facade(side,x+106*side,y+106)
   for(let i=0;i<3;i++)glass(f,12+i*30,194,22,53,side,0,true)
   for(let u of [2,94])f.slab(u,178,10,167,3,cream)
   for(let v=-32;v<=32;v++){
     const n=Math.round(Math.sqrt(1024-v*v))
     f.panel(53-n,310+v,2*n+1,1,0x254253,1)
     if(n>10)f.panel(57-n,310+v,2*n-7,1,cream|bulb,2)
   }
   const tip=(r,t)=>f.point(53+Math.sin(t)*r,310+Math.cos(t)*r,3)
   for(let i=0;i<12;i++)line(tip(22,i*Math.PI/6),tip(25,i*Math.PI/6),0x543235,2)
   line(tip(0,0),tip(19,-1.22),0x352843,4)
   line(tip(0,0),tip(22,.87),0x352843,3)
   dot(...tip(0,0),0xcb322e,4)
 }
 const cap=[[x-6,y-6,359],[x+112,y-6,359],[x+112,y+112,359],[x-6,y+112,359]]
 const apex=[x+53,y+53,465]
 for(const i of [1,2]){
   const p=cap[i],q=cap[i+1]
   face([p,q,apex],i===1?0x155462:tile)
   for(let j=0;j<=12;j++)line(p.map((v,k)=>v+(q[k]-v)*j/12),apex,i===1?0x256471:0x49aa91,2)
 }
 cyl(x+53,y+53,464,7,10,0xffc437)
 glow(x+53,y+106,310,88,1)
 bench(a+157,b+270)
 tree(a+128,b+425,1)
 sprite('crate_apples',a+164,b+585,4)
 sprite('pot_flowers',a+412,b+583,4)
 const d=Street.data.doors.find(v=>v.name==='MARKET')
 d.cue=2
}
function plaza(a,b){
 const {grass,tree,bench,fountain,bed,walk,pair}=Street
 const {sprite}=Pixel
 for(let i of [0,1])for(let j of [0,1]){
   let x=a+147+253*i,y=b+150+259*j
   grass(x,y,169,161,2,1)
   for(let k=0;k<3;k++)tree(x+27+54*k,y+(j?115:40),(i+j+k)%4)
   bed(x+9,y+(j?20:110),150,32)
   bench(x+80,y+(j?2:152))
 }
 fountain(a+368,b+369,94)
 walk(a+154,b+360,a+290,b+360,1)
 walk(a+366,b+470,a+366,b+590,1)
 pair(a+437,b+433,4)
 sprite('cart',a+230,b+175,4)
}
function paintCity(sites){
 const {S,data,walk,tree,bench,glow}=Street
 const {flat,wave,box,sprite,pick,seed}=Pixel
 const {block,row,pier}=District
 data.wardrobe={5:{role:'camera',coat:0x265594},23:{hair:'bun',coat:0xe5723e}}
 data.sunX=-1120
 flat(-3500,-3500,10300,5910,0,0x85b76d)
 flat(-3500,2410,10300,3800,0,wave|0x37adbb)
 const shops=[['FLOWERS','VINYL','BOOKS'],['PIZZA','FISH','PORT'],['FLORA','BREAD','TEA'],['BLOOM','POST','INK'],['NOODLES','COFFEE','BEANS'],['TILES','OILS','PAINT'],['RECORDS','CREAM','PIES']]
 for(let j=-2;j<3;j++)for(let i=-2;i<7;i++){
   if(Math.abs((i-j)*S)>3250||(i+j)*S/2>3400||(i+j+2)*S/2<0)continue
   const names=shops[(i*3+j+21)%shops.length]
   const is=(id)=>{const [a,b]=sites.get(id).at;return Math.floor(a/S)===i&&Math.floor(b/S)===j}
   block(i,j,is('exchange')?market:is('garden')?plaza:
     (a,b)=>row(a,b,is('press')?['BOOKS','PAPER','PRINT']:i===1&&j===2?['FRESH','PANTRY','DELI']:names,(i+j*2+9)%3))
 }
 const stops=['landing','dock'].map(k=>[...sites.get(k).at.slice(0,2),242])
 data.cruise={stops}
 box(-1200,2291,0,6500,119,10,0xc78b55,0x945337,0x613e3d)
 for(let b=2291;b<2409;b+=7)flat(-1200,b,6500,6,11,pick([0xe9b972,0xf6cf89,0xefbd76]))
 for(let k=-1;k<7;k++){
   walk(k*S+20,2321,k*S+688,2321,5,11,11)
   for(let n=0;n<3;n++){
     const a=k*S+100+n*218
     if(stops.some(([u])=>Math.abs(u-a)<78))continue
     sprite('street_lamp',a,2392,11)
     glow(a,2392,68,86,2)
     bench(a+48,2379,0,true,11)
     if(n%2===0)tree(a-48,2388,4)
   }
 }
 for(let i=-1200;i<5300;i+=30){
   if(stops.some(([a])=>Math.abs(a-i)<55))continue
   box(i,2403,0,5,6,37,0xffdf95)
   Pixel.line([i,2407,36],[i+30,2407,36],0x80513a,3)
 }
 for(const stop of stops)pier(...stop)
}
function animateCity(t,sites,{person,routeWalker}){
 const [a,b]=sites.get('garden').at
 const f=t%7
 // The east path keeps the camera and waving hand clear of the trees.
 const wave=f>=5
 person(a+143,b-96,4,5,wave?14:11,wave?wavePose((f-5)/2):f<2?3:f<3?0:f<4.5?1:0,false,true)
 const [g,h]=sites.get('exchange').at
 routeWalker('errands',18,[[0,g+304,h-388,4],[8,g+304,h-112,4],[10,g+304,h-112,4],[16,g+304,h-320,4],[18,g+304,h-388,4]],t,3)
 const [u,v]=sites.get('dock').at
 person(u-119,v-360,11,23,11,(t+2)%6<1.35?11:10,true,true)
}
