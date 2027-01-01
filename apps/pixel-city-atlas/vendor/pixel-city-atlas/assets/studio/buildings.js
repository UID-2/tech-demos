const Buildings=(()=>{
const {seed,r,int,pick,clamp,rgb,mix,dark,lit,bulb,neon,cold,wave,ink,wstate,init,plot,proj,dot,poly,face,line,flat,wall,box,ellipse,disk,cyl,shade,sprite,letters,label,tau}=Pixel
const {sin,cos,PI,abs,min,max,floor,round,ceil,sqrt}=Math
const cream=0xffe5af, stucco=0xf4c994, aqua=0x168c91, deep=0x244062, red=0xd94b39, white=0xfff3d5
function facade(s,a,b){
 const point=(u,z,extrude=0)=>s?[a+extrude,b-u,z]:[a+u,b+extrude,z]
 function slab(u,z,w,h,e,c,l=dark(c,.14),ri=dark(c,.32)){
   if(s)box(a,b-u-w,z,e,w,h,c,l,ri);else box(a+u,b,z,w,e,h,c,l,ri)
 }
 const panel=(u,z,w,h,c,e=0)=>wall(s,...point(u,z,e),w,h,c)
 const text=(u,z,w,t,m,c,e=0)=>label(s,...point(u,z,e),w,t,m,c)
 return {point,slab,panel,text}
}
function glass(f,x,z,w,h,s,style=0,light=false){
 const {panel:P}=f
 const cool=s?[0x33547a,0x4b81a6,0x639db7,0x8dbbd0]:[0x27668a,0x4195b3,0x80cad5,0xbbebdf]
 let fill=pick(style?[1,1,2,2,2,3]:[0,0,0,1,1])
 let on=light?pick([bulb,bulb,cold]):(r()<.29?pick([bulb,bulb,cold]):0)
 if(style===2)on=0
 P(x,z,w,h,cool[fill]|on)
 P(x,z+h-6,w,6,dark(cool[fill],.3)|on)
 P(x,z,w,3,dark(cool[fill],.2)|on)
 let q=int(-h,w)
 for(let y=4;y<h-6;y++){
   let u=q+floor(y*.45)
   if(u>=0&&u<w-2)P(x+u,z+y,min(w-u,3),1,lit(cool[fill],.22)|on)
   if(u+5>=0&&u+5<w)P(x+u+5,z+y,1,1,lit(cool[fill],.23)|on)
 }
 if(!style){
   P(x,z+h-7,w,1,dark(cool[fill])|on)
   if(r()<.8)P(x+2,z+3,w/2,2,lit(cool[fill],.29)|on)
 }
}
function unit(a,b,z,w=28,d=21,h=15){
 box(a+3,b+4,z,w+5,d+3,1,0x847875)
 box(a,b,z+1,w,d,h,0xf6ebd3,0xbcaea1,0x92878a)
 for(let j=4;j<h;j+=3)wall(1,a+w,b+d,z+j,d-3,1,0x57566a)
 wall(0,a+4,b+d,z+3,w-9,h-5,0x817a7d)
 for(let j=6;j<w-6;j+=3)wall(0,a+j,b+d,z+4,1,h-7,0x524f61)
 let x=a+w/2,y=b+d/2
 disk(x,y,z+h+1,min(w,d)*.54,0x948889)
 disk(x,y,z+h+1,min(w,d)*.43,0x535363)
 for(let i=0;i<6;i++)line([x,y,z+h+2],[x+cos(i*PI/3)*7,y+sin(i*PI/3)*7,z+h+2],0xb5aaa2)
}
function solar(a,b,z,n=3,m=2){
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
 let x=a+i*31,y=b+j*24
 box(x+3,y+4,z,30,20,3,0x776969)
 box(x,y,z+3,30,23,2,0x95c0cf)
 for(let l=0;l<3;l++)for(let k=0;k<3;k++)flat(x+1+l*10,y+1+k*7,9,6,5+z,pick([0x315888,0x386496,0x2f537d,0x365987]))
 line([x+1,y+1,z+5],[x+30,y+1,z+5],0xc7edf4)
 }
}
function roof(a,b,z,w,d,kind){
 flat(a,b,w,d,z,0xb9a799)
 for(let w0=1;w0<9;w0++)flat(a+6,b+w0+5,w-11,1,z,0xab958a)
 for(let j=0;j<d;j+=16)flat(a,b+j,w,1,z,0xb3a092)
 for(let j=0;j<d*w/66;j++)flat(a+int(2,w-5),b+int(2,d-5),int(1,4),1,z,pick([0xc5b6a5,0xb29e94,0xbcaa9e]))
 for(const k of [0,1]){
   box(a,b+k*(d-6),z,w,6,11,0xffebc8,0xd7b692,0xb1998f)
   box(a+k*(w-6),b,z,6,d,11,0xffebce,0xd7b692,0xb1998f)
 }
 box(a+17,b+14,z,42,38,22,0xecd9be,0xc4a88b,0x887678)
 box(a+15,b+12,z+22,46,42,4,0xf8edda,0x958381,0x817681)
 wall(0,a+30,b+52,z,13,20,deep)
 line([a+w-36,b+38,z+1],[a+w-36,b+d-23,z+1],0x897b7b,3)
 if(kind||r()<.26)solar(a+19,b+68,z,min(4,floor((w-66)/31)),min(4,floor((d-78)/24)))
 else if(r()<.52){
  for(let j=0;j<2;j++)cyl(a+29+j*32,b+d-31,z,9,14,0xf1e4cc,0xb0a398,0x6e6872)
  box(a+33,b+d-36,z+1,61,6,4,0x918695)
  box(a+90,b+26,z+1,8,d-56,4,0xe3d6bd)
  box(a+70,b+19,z+1,52,32,6,0x716673)
  for(let i=0;i<4;i++)box(a+73+i*12,b+22,z+7,10,26,2,0x5f94a3,0x427787)
 }else{
  flat(a+13,b+62,w-72,d-76,z,0xb07b5c)
  for(let j=16;j<w-60;j+=7)flat(a+j,b+62,1,d-76,z,0xd69a65)
  for(let k=0;k<3;k++)sprite('pot_green',a+22+k*29,b+d-18,z+2)
  sprite('parasol_table',a+60,b+d-65,z+2,2)
  sprite('pot_flowers',a+89,b+41,z+2)
 }
 for(let j=0;j<min(3,floor((d-25)/42));j++)unit(a+w-48,b+18+j*42,z)
 if(r()<.48){
   line([a+34,b+34,z+25],[a+34,b+34,z+85],ink,2)
   for(let j=0;j<4;j++)line([a+26,b+30+j*4,z+77],[a+44,b+30+j*4,z+77],0x575061)
   dot(a+34,b+34,z+85,neon|0xff6d53,3)
 }
}
// A tiled hip or gable, with separate facets and glints on the barrel tiles.
function tileRoof(a,b,z,w,d,h,c=red,hip=0){
 const top=[a+w-hip,b+d*.5,z+h]
 face([[a,b,z],[a+w,b,z],top,[a+hip,b+d*.5,z+h]],dark(c,.26))
 face([[a+w,b+d,z],[a,b+d,z],[a+hip,b+d*.5,z+h],top],c)
 face([[a+w,b,z],[a+w,b+d,z],top],hip?dark(c,.29):0xf3cf9d)
 for(let i=1;i<w;i+=5){
  let dx=a+hip+i*(w-2*hip)/w
  line([a+i,b+d,z],[dx,b+d*.5,z+h],pick([lit(c,.29),lit(c,.18),lit(c,.07)]),2)
  line([a+i+2,b+d,z],[dx+2,b+d*.5,z+h],dark(c,.23))
  if(i%3===0)line([a+i,b,z],[dx,b+d*.5,z+h],dark(c,.11))
 }
 for(let i=0;i<d;i+=6){
  let t=i/d
  if(hip)line([a+w,b+i,z],[...top],dark(c,r()*.38))
  line([a+t*hip,b+d*(1-t*.5),z+h*t],[a+w-t*hip,b+d*(1-t*.5),z+h*t],dark(c,.16))
 }
 for(let side of [0,1])line([a+w,b+d*side,z],top,dark(c,.1),4)
 line([a+hip,b+d*.5,z+h],top,lit(c,.48),4)
 line([a,b+d,z],[a+w,b+d,z],dark(c,.46),3)
}
// A gable whose ridge runs back from the front wall, along the b axis.
function frontGable(a,b,z,w,d,h,roofColor,wallColor,trim){
 const m=a+w/2,y=b+d,ridge=[m,y,z+h]
 face([[a,y,z],[a+w,y,z],ridge],wallColor)
 for(let k of [0,1]){
   const edge=a+k*w,c=k?dark(roofColor,.22):roofColor
   face([[edge,b,z],[edge,y,z],ridge,[m,b,z+h]],c)
   for(let j=0;j<d;j+=4){
     line([edge,y-j,z],[m,y-j,z+h],lit(c,.13),2)
     line([edge,y-j-2,z],[m,y-j-2,z+h],dark(c,.13))
   }
   line([edge,y,z],ridge,trim,4)
 }
 line([m,b,z+h],[m,y,z+h],lit(roofColor,.21),4)
}
function awning(f,x,z,w,c,stripe=true,len=27){
 const {point:pt,panel:P}=f
 let n=Math.round(w/9)
 for(let i=0;i<n;i++){
   let u=x+i*w/n,v=x+(i+1)*w/n,co=stripe&&i%2?white:c
   face([pt(u,z,0),pt(v,z,0),pt(v,z-15,len),pt(u,z-15,len)],co)
   P(u,z-20,v-u,5,dark(co,.24),len)
   P(u+1,z-22,v-u-2,3,dark(co,.18),len)
   P(u,z-16,v-u,2,lit(co,.24),len)
   line(pt(u,z,0),pt(u,z-15,len),dark(co,.08))
 }
}
function shopfront(s,a,b,w,c,name,stripe=1){
 let f=facade(s,a,b),{panel:P,slab:B,text}=f
 P(0,1,w,90,s?0x806463:0x9b725e)
 P(0,5,w,78,s?0x423d55:0x62474a)
 let door=round(w*.52),left=door-19
 if(name&&name!=='TICKETS'){
   const [u,v]=f.point(door,0)
   Street.data.doors.push({a:u,b:v,s,kind:'shop',name})
 }
 for(let [x,len] of [[7,left-10],[left+41,w-left-48]]){
  if(len<6)continue
  P(x,10,len,53,deep)
  let count=max(1,round(len/28))
  for(let j=0;j<count;j++){
   let u=x+j*len/count
   glass(f,u+2,13,len/count-3,47,s,0,true)
   if(j%2===0){
    P(u+6,45,8,4,bulb|0xffb55a)
    P(u+4,44,12,2,bulb|cream)
    P(u+10,49,1,10,ink)
   }
  }
  P(x,13,len,4,0x795751)
  for(let k=0;k<floor(len/7);k++)P(x+2+int(0,len-7),17,int(2,5),int(3,11),pick([0xb26843,0xffb057,0x78b491,0xd95541,cream,0x4a7e6f]))
  B(x-2,6,len+4,6,4,cream)
 }
 P(left,2,38,64,ink)
 P(left+3,5,32,55,dark(c,.46))
 for(let i=0;i<2;i++){
  P(left+5+i*15,15,13,42,bulb|0x285572)
  P(left+15+i*6,23,2,12,white)
 }
 B(left-2,1,42,3,6,0xddd2bd)
 B(0,66,w,24,4,lit(c),s?dark(c):c,dark(c,.32))
 if(name){
 let m=min(3,floor((w-6)/(name.length*6-1)))
 text(0,68+(3-m)*3.5,w,name,m,neon|white,4)
 }
 if(stripe){
   // Separate awnings leave a clear sight line to the recessed glass doors.
   for(const [x,len] of [[5,door-30],[door+25,w-door-30]])
     if(len>14)awning(f,x,63,len,c,stripe===1,stripe===1?22:14)
   B(door-24,61,48,4,7,white,lit(c),dark(c))
 }
 for(let x of [1,w-6])B(x,2,5,65,3,cream,0xffdf9e,0xb09987)
}
function windows(s,a,b,w,base,h,c,t){
 const f=facade(s,a,b),{panel:P,slab:B}=f
 let n=round(w/(t===1?50:44)),gap=(w-12)/n
 for(let i=0;i<n;i++){
 let x=round(6+i*gap+5),width=round(gap-10),z=base+12
 const top=h-23
 P(x-3,z-3,width+7,top+7,dark(c,.36))
 P(x-2,z-1,width+4,top+4,t===1?0xffdb9a:cream)
 P(x,z,width,top,ink)
 glass(f,x+2,z+2,width-4,top-4,s)
 P(x+2,z+top-12,width-4,2,0x313651)
 if(t!==1||i%2===1)P(x+floor(width/2)-1,z,2,top,t?ink:0xede0bc)
 if(r()<.35)P(x+3,z+top-9,width-6,6,pick([0xe0bea2,0x89a2a3,0xe2d2ac]))
 B(x-4,z-5,width+8,5,6,s?0xd1b599:cream)
 if(t===1)B(x-3,z+top+1,width+6,5,4,0xf7bd83)
 if(t===2&&i%2===0){
    let p=f.point(x+width/2,z,6)
    sprite(s?'flowerbox_e':'flowerbox_s',...p)
 }
 }
}
function building(a,b,w,d,n,c,trim,title,type=0,side='',stripe=1){
 let h=92+n*70
 box(a,b,1,w,d,h,c,c,dark(c,.27))
 if(type===1){
 for(let i=0;i<(w+d)*n*.42;i++){
   let s=int(0,1),f=facade(s,a+(s?w:0),b+d)
   f.panel(int(1,(s?d:w)-11),int(19,floor(h/5)-1)*5,9,3,r()<.5?dark(c,s?.34:.09):s?dark(c,.2):lit(c,.15))
 }}
 for(let s=0;s<2;s++){
   let x=s?a+w:a,b0=b+d,len=s?d:w
   shopfront(s,x,b0,len,trim,s?side:title,s&&!side?0:stripe)
   for(let i=0;i<n;i++){
    windows(s,x,b0,len,94+i*70,70,s?dark(c,.25):c,type)
   }
 }
 for(let z of [90,h-4]){
   box(a-3,b-3,z,w+6,d+6,4,lit(c),cream,0xb58f77)
   box(a-5,b-5,z+4,w+10,d+10,4,white,lit(c,.33),0xd7b299)
 }
 if(type===2){
   tileRoof(a-6,b-6,h+9,w+12,d+12,min(54,d*.32),pick([0xdb5534,0xee7441,0xc64131]),w*.25)
   box(a+24,b+42,h+10,17,17,54,0xe5976b)
   box(a+21,b+39,h+64,23,23,7,0xecd8b9)
 }else roof(a,b,h+8,w,d,type===3)
}
function office(a,b,w,d,n,accent=0xf0e6cc,title='',style=0){
 let h=n*65+14
 box(a,b,2,w,d,h,0x326782,0x28536d,0x213855)
 for(let s=0;s<2;s++){
 const l=s?d:w,f=facade(s,a+(s?w:0),b+d),{panel:P,slab:B,text}=f
 const gap=l/round(l/29)
 for(let j=0;j<n;j++){
  let z=5+j*65
  for(let i=0;i<round(l/gap);i++){
    let x=i*gap
    glass(f,x+1,z,gap-2,58,s,j===0?0:1,j===0&&i%3===0)
    P(x+1,z,gap-2,4,s?0x537c9b:0x5eacc2)
    P(x+2,z+41,gap-2,2,0x335074)
    P(x+3,z+2,1,54,s?0x75b2c4:0xc7f6ec)
    if(j===0&&i%3===1)P(x+5,z+19,2,14,cream)
    if(style===2||style===1&&i%2===0)B(x-1,z,4,66,7,accent,lit(accent),dark(accent))
  }
  if(j>0){
    for(let k=0;k<3;k++){
     let start=(l*.35+86*k-z*.62+l*2)%(l+150)-60
     for(let t=0;t<46;t++)if((t+z+89*k)%12!==0){
       let u=round(start-t*.52)
       if(u>0&&u<l-10&&u%gap<gap-11)P(u,z+3+t,k===2?3:9,1,s?0x8ab2c6:0xa9dfe0)
     }
    }
  }
 }
 if(title&&n>1){
 let len=title.length*18+18
 B((l-len)/2,h-46,len,32,10,accent,dark(accent,.6),dark(accent,.65))
 text(0,h-41,l,title,3,neon|white,10)
 }
 for(let k of [0,l-6])B(k,3,6,h,4,accent,accent,dark(accent,.3))
 }
 for(let j=0;j<=n;j++){
 let z=1+j*65
 if(style!==2||!j||j===n)box(a-5,b-5,z,w+10,d+10,j===n?12:7,lit(accent,.36),accent,dark(accent,.27))
 }
 box(a-9,b-9,h,w+18,d+18,5,lit(accent,.51),accent,dark(accent,.23))
 roof(a,b,h+5,w,d,true)
 if(w>127&&d>95){
    // A recessed lobby with metal jambs, pulls and a lit glass canopy.
    const e=facade(0,a,b+d+8),m=round(w*.55)
    Street.data.doors.push({a:a+m,b:b+d+12,s:0,kind:'office',name:title||'Office'})
    e.slab(m-32,3,64,63,3,0x243849)
    for(let i of [-1,1]){
      let k=m+(i<0?-28:1)
      e.panel(k,8,27,51,cold|0x286184,4)
      e.panel(k+3,10,3,47,0x9adbe0,4)
      e.slab(k+(i<0?21:4),22,2,16,6,0xffdf99)
      e.slab(m+36*i,2,4,65,4,0xece9cd)
    }
    e.slab(m-41,63,85,4,17,0x83babb,0x305367)
    e.slab(m-36,60,77,2,16,bulb|0xffeaaa)
    e.slab(m-34,2,69,4,9,0xd4cdc6)
    Street.glow(a+m,b+d+17,45,65)
 }
}
return {frontGable,facade,glass,unit,solar,roof,tileRoof,awning,shopfront,windows,building,office}
})()
