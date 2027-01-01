const drawTree=(()=>{
// Small-scale tree portraits. A private stream at each planting point lets us
// change twig density without changing the streets, characters or traffic.
const {plot,shade,wstate}=Pixel
const {sin,cos,PI,sqrt,ceil,round,max,min,abs,floor}=Math
function paint(a,b,type,variant,h,size=1,base=0){
 const x=round(a-b),ground=round((a+b)/2)-base
 const {W,H,L,T}=wstate
 if(x<L-120||x>L+W+120||ground<T-10||ground>T+H+320)return
 let seed=Math.imul(round(a*12),73856093)^Math.imul(round(b*12),19349663)^0x72f53
 const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
 const range=(lo,hi)=>lo+random()*(hi-lo)
 // Local y is height above pavement. All silhouettes use one consistent
 // depth plane so a passer-by can cross either in front or behind a tree.
 function mark(u,v,c){plot(x+u,ground-v,base+max(4,round(v)+2),c)}
 function dab(u,v,w,c){for(let j=0;j<w;j++)for(let i=0;i<w;i++)mark(u+i,v+j,c)}
 function stroke(u,v,U,V,w,c){
   const n=max(1,ceil(max(abs(U-u),abs(V-v))))
   for(let i=0;i<=n;i++)dab(u+(U-u)*i/n,v+(V-v)*i/n,w,c)
 }
 const bark=[0x30273a,0x543843,0x745046,0x9a6e53,0xc89161,0xe8b876]
 const green=[
   [0x172e38,0x1e423c,0x295c43,0x38754a,0x629350,0x90b84f,0xb9d95f,0xe4ed8d],
   [0x152f3f,0x1b4147,0x185950,0x287964,0x429771,0x73b665,0xa1d374,0xdee88b],
   [0x1c3140,0x2e4b43,0x415f3e,0x5d8044,0x85a040,0xadc746,0xd9d552,0xffed8a]]
 const bloom=[
   [0x402e46,0x603753,0x854263,0xac5978,0xd77b92,0xf69daa,0xffc8bd,0xffeada],
   [0x252e50,0x413674,0x564486,0x7459a3,0x9075c5,0xb698ea,0xdbc1ff,0xfce7ff],
   [0x422438,0x6f2936,0x913831,0xb53429,0xd8582d,0xef7d37,0xffa744,0xffda86]]
 const trunkWidth=type===4?6:type===3?3:type===0?8:5
 shade(x+3,ground+2,trunkWidth*2+4,trunkWidth+1,85)
 shade(x,ground,trunkWidth+3,4,138)
 // Trunk flares, short exposed roots and a contact shadow.
 for(let i=-2;i<=2;i++){
   const d=i*trunkWidth*.94,y=range(-1,3)
   stroke(d,y,d*.32,11,2,bark[0])
   stroke(d,y+1,d*.32,11,1,bark[i<0?3:1])
 }
 function limb(u,v,U,V,r,R){
   const n=max(1,ceil(max(abs(U-u),abs(V-v))))
   for(let j=0;j<=n;j++){
     const t=j/n,l=round(r+(R-r)*t),dx=u+(U-u)*t,dy=v+(V-v)*t
     for(let k=-l;k<=l;k++){
       const m=k/(l||1)
       const key=abs(k)===l?0:m>.4?1:m>=-.22?2:m<-.5?4:3
       mark(dx+k,dy,bark[key])
       if(abs(U-u)>abs(V-v))mark(dx,dy+k,bark[k>0?3:1])
     }
   }
 }
 if(type===4){
   // Ring scars on a slender, tapering Washingtonia trunk.
   const lean=variant*.55,fan=random()<.34,cx=round(lean)
   const axis=t=>round(lean*t+sin(t*PI)*lean*.3)
   for(let i=1;i<h;i++){
     const t=i/h,w=round((fan?4.1:5.5)+max(0,4-i*.17)+max(0,6-(h-i)*.25))
     for(let j=-w;j<=w;j++){
       const m=j/w,scar=floor(i+m*m*1.6-m*.7)%7
       let k=abs(j)===w?0:m>.48?1:m>-.05?2:m<-.68?4:3
       if(scar===1&&k>1)k--
       if(!scar&&k>2)k++
       mark(axis(t)+j,i,bark[k])
     }
   }
   for(let i=0;i<32;i++){
     const u=cx+range(-11,11)
     stroke(cx+(u-cx)*.4,h-4,u,h-range(9,23),2,bark[i%3+1])
   }
   const leaf=fan?[0x183342,0x1a4646,0x266151,0x358162,0x5e9c60,0x8bb851,0xbcd56a,0xe3e88d]:green[1]
   const leaves=[]
   for(let layer=0;layer<3;layer++){
     const count=(fan?[7,9,6]:[9,11,7])[layer],phase=range(0,PI)
     for(let j=0;j<count;j++){
       const t=j*2*PI/count+phase+range(-.14,.14)
       leaves.push({vx:cos(t),vy:sin(t),layer})
     }
   }
   if(fan)for(let j=0;j<7;j++){
     const t=j*2*PI/7
     leaves.push({vx:.47*cos(t),vy:.48*sin(t),layer:1})
   }
   leaves.sort((a,b)=>a.vy-b.vy)
   for(const {vx,vy,layer} of leaves){
     const front=vy>.3,light=min(5,max(1,round(2.8+layer*1.13-vx-.31*vy+range(-.4,.4))))
     const l=[48,62,35][layer]*size*range(.79,1.14)
     const U=vx*l,V=([-.53,.03,1.14][layer]-.50*vy)*l,arch=[12,22,11][layer]*size
     const px=t=>cx+U*t,py=t=>h+V*t+arch*sin(t*PI)
     if(fan){
       // Open blades spring from an arching stem. Cut into the tips so the
       // fan reads as an individual leaf even against a neighbouring crown.
       const reach=range(.55,.73),p=px(reach),q=py(reach)
       const angle=Math.atan2(V*.62-arch*.48,U*.56)+range(-.15,.15)
       const r=(layer===1?28:23)*size*range(.72,1.1),bend=range(3,9)*size
       for(let i=0;i<10;i++){
         const s=i*reach/10,e=(i+1)*reach/10
         stroke(px(s),py(s),px(e),py(e),2,leaf[1])
         stroke(px(s),py(s)+1,px(e),py(e)+1,1,leaf[light+1])
       }
       for(let j=-12;j<=12;j++){
         const theta=angle+j*.055,d=r*(1-.00165*j*j)*range(.89,1.08)
         const a=cos(theta)*d,b=sin(theta)*d*.91
         const tone=max(1,min(6,light+(j>2?1:0)-(j<-3?1:0)))
         stroke(p,q,p+a*.73,q+b*.73-bend*.53,2,leaf[tone-1])
         const tip=j%3===0?.75:1
         stroke(p+a*.68,q+b*.68-bend*.46,p+a*tip,q+b*tip-bend*tip*tip,1,leaf[tone])
         if(j%3!==0)stroke(p,q,p+a*.8,q+b*.8-bend*.64,1,leaf[tone+(j%2===0?1:0)])
       }
     }else{
       for(let j=2;j<28;j++){
         const t=j/28,u=px(t),v=py(t)
         const w=sin(PI*t)**.68*size*range(9,16)
         for(let s of [-1,1]){
           const dx=U*.053-vy*w*s,dy=(V+arch*cos(t*PI)*PI)*.05+vx*w*s*.62-w*.6
           const k=max(1,light+(s===1?-1:0))
           stroke(u,v,u+dx,v+dy,2,leaf[k-1])
           stroke(u,v+1,u+dx,v+dy+range(1,3),1,leaf[k+(j%3===0?1:0)])
         }
       }
       for(let j=0;j<14;j++)stroke(px(j/14),py(j/14),px((j+1)/14),py((j+1)/14),1,leaf[light+(front?1:2)])
     }
   }
   return
 }
 // A crown consists of lit branch masses, each built from small, connected
 // clusters. Isolated glints belong on the sunward side, never uniform noise.
 const palette=type===2?bloom[variant]:green[variant]
 function clump(u,v,w,d,level){
   const rx=type===3?3:5
   for(let j=-d;j<d;j+=rx*.74){
     const q=j/d,extent=sqrt(1-q*q)*w
     for(let i=-extent;i<extent;i+=rx*.86){
       let U=round(u+i+range(-2,2)),V=round(v-j+range(-2.9,2.9))
       const tone=round(level+(.08-q*.7-i/w*.52-.26*(i*i/(w*w)+q*q))*2.1+range(-.89,.83))
       const k=max(1,min(6,tone)),s=round(rx*range(.68,1.18))
       for(let m=-s;m<=s;m++){
         const length=round(sqrt(s*s-m*m))+((m+U)%4===1?1:0)
         for(let n=-length;n<=length;n++)mark(U+n,V+m,palette[m>s*.67&&n<0?k+1:m<-.68*s||n>s*.76?k-1:k])
       }
       if(random()<.63){dab(U-2,V+s,2,palette[k+1]);dab(U-1,V+s+1,2,palette[k+1]);dab(U+2,V+s+1,1,palette[k])}
       if(random()<.34)dab(U-4,V+s-2,1,palette[k+1])
     }
   }
 }
 const tall=type===1,young=type===3,flower=type===2
 const Ht=h??(young?112:tall?196:flower?168:193)*range(.88,1.06)
 const width=size*(young?31:tall?32:flower?72:84)*range(.84,1.05)
 const fork=Ht*(tall?.18:young?.44:.32),lean=range(-.09,.09)*fork
 limb(0,0,lean,fork,trunkWidth,max(2,trunkWidth*.73))
 limb(lean,fork,0,Ht*.87,trunkWidth*.68,1)
 const boughs=[]
 for(let j=0;j<(tall?8:3);j++){
   for(let s of [-1,1]){
     const reach=width*(tall?.54-j*.041:.71-j*.19)
     const U=s*reach*range(.8,1.12),V=tall?Ht*(.29+j*.084):Ht*(.53+j*.15)+range(-.04,.04)*Ht
     const bend=V-(V-fork)*range(.31,.60)
     limb(lean,fork,U*.57,bend,trunkWidth*.43,2)
     limb(U*.57,bend,U,V,2,1)
     limb(U*.57,bend,U*.46,V,1,0)
     boughs.push([U,V,width*(tall?.52-j*.036:range(.31,.46)),Ht*(tall?.11:range(.10,.163)),3.1-s*.28+j*.18])
   }
 }
 for(let mass of boughs)clump(...mass)
 clump(width*range(-.1,.1),Ht*.87,width*(tall?.31:.39),Ht*.1,4.65)
 for(let j=0;j<(tall?6:4);j++){
   const s=j%2?1:-1
   clump(width*s*range(.03,.39),Ht*(tall?.29+j*.104:.5+j*.093),width*(tall?.43-j*.035:.33),Ht*.098,3.49+j*.21)
 }
}
return paint
})()
