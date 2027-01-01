'use strict'
// Fixed palette slots let one lossless daylight plate carry all three skies.
// Groups are the harbor, park lakes, tidal flats, ponds and reflected lights.
const Water=(()=>{
 const palettes=[
  [0x1e7098,0x237ca0,0x288aa6,0x2d99ad,0x35aab4,0x4ebdb9,0x72ccc0,0x418f9c,0x23647d,0x185574,
   0x238890,0x2a999a,0x33a69e,0x47b4a2,0x64c3ac,0x4b9b8d,0x317778,0x235f6b,
   0x247eac,0x2892b5,0x30a5ba,0x39babe,0x53ccc1,0x74d6c2,0x9ddfbe,0x408384,
   0x3a9387,0x58bfc5,0xe9cb86,0x8ccbd0,0x4e9b94,0x96b6a1],
  [0x41557e,0x4a6089,0x566d94,0x697998,0x8389a3,0x9b93a0,0xbd9e9c,0x79677b,0x524d69,0x323e61,
   0x526984,0x5e788f,0x6b8593,0x87969a,0xa69f96,0x827979,0x536373,0x3c5064,
   0x4c5c8d,0x596997,0x68799d,0x7d86a0,0x96919f,0xbca09e,0xe1b795,0x6b677b,
   0x65797c,0xa0908e,0xffb55e,0xa9def0,0x779494,0xaa8388],
  [0x10264c,0x122e56,0x153660,0x193f68,0x1e4971,0x255779,0x306481,0x203e61,0x122947,0x0e2040,
   0x102e50,0x12395c,0x174265,0x1c4a69,0x24586e,0x173e59,0x122e49,0x0c2036,
   0x132d59,0x163560,0x184167,0x1b4a70,0x265579,0x326488,0x437891,0x193853,
   0x153e54,0x397296,0xffb757,0x81c8ed,0x54aca7,0x334667]
 ]
 const {abs,max,min,sin,cos,PI,floor,round,imul}=Math
 const pack=c=>(255<<24)|(c>>>16)|(c&0xff00)|((c&255)<<16)
 const inks=palettes.map(a=>a.map(pack))
 function blend(c,d,k){
   // Integer coverage 0..256, in the compositor's native ABGR order.
   k|=0
   const r=c&0xff00ff,g=c&0xff00
   return 0xff000000|((r+((((d&0xff00ff)-r)*k)>>8))&0xff00ff)|((g+((((d&0xff00)-g)*k)>>8))&0xff00)
 }
 function light(c,slot,m){
   const other=inks[m][slot]
   if(slot===28||slot===29)return blend(other,inks[m][4],m===2?63:112)
   if(slot===30)return blend(inks[m][0],other,m===2?129:104)
   if(slot===31)return blend(c,other,m===2?220:138)
   const base=inks[0][slot]
   if((base|0)===(c|0))return other
   const r=c&255,g=c>>8&255,b=c>>16&255
   const k=m===1?.59:.35
   const ch=(v,n)=>min(255,max(0,(other>>n&255)+k*(v-(base>>n&255))))
   return 0xff000000|ch(r,0)|(ch(g,8)<<8)|(ch(b,16)<<16)
 }
 // A tile indexes its wet intervals once. Dry blocks have no wave cost.
 function chart(tile,size){
   if(tile.wet)return tile.wet
   const starts=new Uint32Array(size+1),edges=[]
   for(let y=0;y<size;y++){
     starts[y]=edges.length
     let start=-1,calm=0
     for(let x=0,p=y*size;x<size;x++,p++){
       const wet=(tile.light[p]&7)===4
       const slow=wet&&tile.z[p]>=3?1:0
       if(start>=0&&(!wet||slow!==calm)){
         edges.push(start,x,calm)
         start=-1
       }
       if(wet&&start<0){start=x;calm=slow}
     }
     if(start>=0)edges.push(start,size,calm)
   }
   starts[size]=edges.length
   return tile.wet={starts,edges:Uint16Array.from(edges)}
 }
 function hash(x,y){
   let n=imul(x,0x1f1f1f1f)^imul(y,0x35a3f455)
   n=imul(n^(n>>>16),0x7feb352d)
   n=imul(n^(n>>>15),0x846ca68b)
   return (n^(n>>>16))>>>0
 }
 // Two superposed currents at different scales. Tables are periodic in
 // world space, so camera motion and tile changes never reset their phases.
 const NX=1024,NY=512
 function field(octaves,seed){
   const grid=new Float32Array(NX*NY)
   for(const [w,h,weight] of octaves){
     const r=NX/w,s=NY/h,noise=new Float32Array((r+1)*(s+1))
     for(let y=0;y<=s;y++)for(let x=0;x<=r;x++)
       noise[y*(r+1)+x]=(hash(x%r+seed,y%s+seed)/2147483648-1)*weight
     for(let y=0,j=0;y<NY;y++){
       const f=(y%h)/h,q=f*f*(3-2*f),row=floor(y/h)*(r+1)
       for(let k=0;k<r;k++){
         const a=noise[row+k]*(1-q)+noise[row+r+1+k]*q
         const b=noise[row+k+1]*(1-q)+noise[row+r+2+k]*q
         for(let i=0;i<w;i++){
           const v=i/w
           grid[j++]+=a+(b-a)*v*v*(3-2*v)
         }
       }
     }
   }
   return Int8Array.from(grid,v=>round(v))
 }
 let swell,chop
 function prepare(){
   if(swell)return
   swell=field([[64,32,24],[32,8,21],[16,4,18],[8,2,12],[4,1,9]],491)
   chop=field([[32,16,14],[16,4,15],[8,2,15],[8,1,13],[4,1,13]],192)
 }
 const colorSets=[
  [0x11446d,0x70d9d8,0xaeefe5,0xfffddb,0xafe4ca],
  [0x303566,0xe2a2a2,0xffbb86,0xffefb5,0xff955d],
  [0x070f32,0x497fb0,0x74afcf,0xd6f1ff,0x6396bc]
 ].map(a=>a.map(pack))
 function stroke(dst,mask,x,y,n,w,h,c,f){
   if(y<0||y>=h||x>=w||x+n<=0)return
   for(let i=y*w+max(0,x),end=y*w+min(w,x+n);i<end;i++)
     if((mask[i]&7)===4)dst[i]=blend(dst[i],c,f)
 }
 function paint(frame,t,m,scene){
   const {dst,src,mask,spans,w,h,l,top}=frame
   if(!spans.length)return
   prepare()
   const [dark,pale,foam,spark,gold]=colorSets[m]
   const x0=scene.sunX??0
   const phase=t*.92
   const pitch=w*h>4600000?8:4
   for(let n=0;n<spans.length;n+=4){
     const y=spans[n],lo=spans[n+1],end=spans[n+2],wy=y+top
     const line=y*w,band=wy>>1,calm=spans[n+3]
     const a=phase*(calm?2.6:4.4)+2*sin(wy*.021+t*.37)
     const b=phase*(calm?1.4:2.9)+1.8*cos(wy*.039-t*.34)
     const a0=floor(a),b0=floor(b),fa=a-a0,fb=b-b0
     const i=(band&511)<<10,j=((band+39)&511)<<10
     const skew=round((sin(band*.68+phase*1.72)*4+sin(band*.26-phase*1.07)*4+sin(wy*.84+phase*2)*1.9)*(calm?.54:1))
     const sun=x0+104*sin(wy*.008)+24*sin(wy*.24+t*.9)+87*cos(wy*.003)
     for(let x=lo;x<end;){
       const X=x+l,k=X>>2,u=k+a0,v=k-b0
       const p=swell[i+(u&1023)],q=chop[j+(v&1023)]
       const f=p+(swell[i+((u+1)&1023)]-p)*fa
       const g=q+(chop[j+((v-1)&1023)]-q)*fb
       const value=f+g,off=skew+((g*.13)|0)
       const idx=line+x+off
       let c=src[(x+off>=0&&x+off<w&&(mask[idx]&7)===4)?idx:line+x]
       const amp=calm?.69:1
       if(value< -14)c=blend(c,dark,amp*(value< -49?65:value< -33?41:22))
       else if(value>10)c=blend(c,pale,amp*(value>53?70:value>35?41:value>23?25:12))
       const focal=abs(X-sun)
       if(m===1&&focal<850){
         const k=1-focal/850
         const amount=k*k*min(168,max(0,79+g*1.85+f))
         c=blend(c,gold,amount)
         if(value+56*k>66)c=blend(c,spark,min(223,(value+56*k-66)*4))
       }
       if(g>27&&value>27){
         const k=min(178,(g-27)*3+(value>52?30:0))
         c=blend(c,foam,k*amp)
       }
       const z=min(end,x+pitch-(X&(pitch-1)))
       for(let e=line+x;e<line+z;e++)dst[e]=c
       x=z
     }
   }
   // Broken wind crests. A wavelet grows sideways, briefly catches light,
   // then shrinks. The small companion crests move at the same speed.
   for(let cy=floor((top-12)/19);cy<=floor((top+h+12)/19);cy++){
     for(let cx=floor((l-56)/64);cx<=floor((l+w+56)/64);cx++){
       const s=hash(cx,cy),x=cx*64+(s&63)-l,y=cy*19+(s>>>6)%19-top
       if(y< -7||y>h+7)continue
       const tag=mask[min(h-1,max(0,y))*w+min(w-1,max(0,x))]
       if((tag&7)!==4)continue
       const kind=tag>>3,calm=kind>=10&&kind<=17||kind===26
       const k=sin(t*(.83+(s>>16&15)*.043)+(s>>>13&1023)*.043)
       if(k< -.18)continue
       const power=(k+.18)*.84
       const X=x+round(sin(t*.83+(s&1023))*9),d=2+round((6+(s>>>18&15))*power)
       const opacity=power*(calm?99:m===2?91:149)
       stroke(dst,mask,X-(d>>1),y,d,w,h,foam,opacity)
       stroke(dst,mask,X-2,y+1,d>>1,w,h,dark,opacity*.68)
       if((s&7)<4){
         stroke(dst,mask,X+(d>>1)+3,y-1,1+(d>>2),w,h,foam,opacity*.91)
         stroke(dst,mask,X-d,y+4,d>>1,w,h,pale,opacity*.8)
       }
       if((s&31)===4&&power>.57){
         const f=(power-.57)*2.32
         stroke(dst,mask,X-3,y,7,w,h,spark,233*f)
         if(f>.65&&!calm){
           for(let j=-3;j<=3;j++)stroke(dst,mask,X,y+j,2,w,h,spark,193*f)
           stroke(dst,mask,X-1,y-1,3,w,h,spark,200*f)
         }
       }
     }
   }
   if(m)lamps(frame,t,m,scene)
 }
 function lamps({dst,mask,w,h,l,top},t,m,scene){
   const gold=pack(0xff9c38),sun=pack(0xffda76),cream=pack(0xfff5bb)
   for(const lamp of scene.lights){
     const [a,b,r,type,z]=lamp
     if(type!==0||z<35)continue
     const x=round(a-l),y=round(b+2*z-top)
     if(x< -68||x>w+68||y< -145||y>h+145)continue
     const torch=scene.torch&&a===scene.torch[0]&&b===scene.torch[1]
     if(torch&&r<80)continue
     const len=torch?137:min(79,z*.86),radius=torch?26:12
     for(let j=-floor(len*.64);j<=len;j++){
       const Y=y+j
       if(Y<0||Y>=h)continue
       const f=max(0,1-abs(j<0?j*1.56:j)/len)
       const ripple=sin(j*.31+a+t*1.8)+.52*sin(j*1.07+t*2.4)
       const u=x+round(ripple*(5+(1-f)*9)+sin(j*.093-t)*6)
       const q=f*(m===1?.54:1)*(torch?1:.81)
       const half=round(radius*(.84+.27*ripple+.3*f))
       for(let i=-half;i<=half;i++){
         const X=u+i
         if(X<0||X>=w)continue
         const p=Y*w+X
         if((mask[p]&7)!==4)continue
         const k=(1-abs(i)/half)*q
         dst[p]=blend(dst[p],gold,k*(ripple>0?159:84))
       }
       if(j%3===0&&ripple>-.79){
         const n=round(half*(.43+.4*sin(j*2+t)+.48*f))
         stroke(dst,mask,u-(n>>1),Y,n,w,h,ripple>.5?cream:sun,min(253,304*q))
       }
     }
   }
 }
 // The visible bottom of each column is the contact line. Displace each
 // reflected scanline together, then split it into shorter wavelets. Near
 // the hull the reflection should still read as painted steel and glass.
 function hull({dst,mask,w,h,l,top},z,terrain,x,y,t,m,speed){
   const mid=round(y),left=max(0,round(x)-200),right=min(w,round(x)+201)
   const bottom=min(h-1,mid+103),low=max(0,mid-99)
   if(right<=left||bottom<low)return
   prepare()
   const shade=pack(m===2?0x07122b:0x0c3149)
   const edge=pack(m===2?0x77a2bc:m?0xffdb9e:0xc0fff1)
   const limits=new Int32Array(right-left)
   for(let u=left;u<right;u++){
     let v=bottom
     for(;v>=low;v--){
       const p=v*w+u
       if(z[p]>terrain[p]&&z[p]<=26)break
     }
     limits[u-left]=v<low?-1:v
   }
   for(let v=max(0,low);v<min(h,bottom+153);v++){
     const wy=v+top
     const a=sin(wy*.31+t*1.83)+.52*cos(wy*1.07-t*2.6)
     const b=sin(wy*.19-t*1.12)+.61*sin(wy*.8+t*2.5)
     for(let u=left,p=v*w+left;u<right;u++,p++){
       const foot=limits[u-left],j=v-foot
       if(foot<0||j<1||j>148||(mask[p]&7)!==4||z[p]>terrain[p])continue
       const X=u+l,n=swell[((wy&511)<<10)+((X+floor(t*5))&1023)]/45
       const q=a*.67+b*.31+n*.55,spread=.8+j*(.078+.016*speed)
       const sx=u+round(q*spread),base=limits[sx-left]
       const sy=base-j+round((b+n)*spread*.57)
       const src=sy*w+sx
       let c=dst[p]
       if(j<25)c=blend(c,shade,(1-j/25)*148)
       if(base>=0&&sy>=0&&sy<h&&z[src]>terrain[src]){
         const tone=dst[src],f=1-j/149
         const lamp=m&&((tone&255)>180||(tone>>8&255)>154)
         const strength=(lamp?211:156)*f*(.84+q*.16)
         c=blend(c,tone,strength)
       }
       if(j<3&&q>.08)c=blend(c,edge,(q-.08)*(31+speed*94))
       dst[p]=c
     }
   }
 }

 // Foam collects at the edges of neighboring bubbles. Bake the ridge
 // distances once. World coordinates and the simulation clock, rather
 // than the current screen or random numbers per frame, drive the drift.
 let cells
 function foamField(){
   const field=new Uint8Array(256*256)
   for(let v=0;v<256;v++)for(let u=0;u<256;u++){
     const x=u/8,y=v/8
     let first=10,second=10
     for(let j=floor(y)-1;j<=floor(y)+1;j++)for(let i=floor(x)-1;i<=floor(x)+1;i++){
       const n=hash(i&31,j&31)
       const a=x-i-.15-(n&255)*.00275,b=y-j-.15-(n>>>8&255)*.00275
       const d=a*a+b*b
       if(d<first){second=first;first=d}else if(d<second)second=d
     }
     field[v*256+u]=round(255*max(0,1-(Math.sqrt(second)-Math.sqrt(first))*5.2))
   }
   return field
 }
 // Rasterize a strip across the water in screen space. Carry a lateral
 // coordinate and the local energy across its cross-section. Narrow wave
 // crests use the same geometry as the broad, aerated propeller wash.
 function ribbon(frame,A,B,foam,light,wash,dark,t,jet){
   const {dst,mask,w,h,l,top}=frame
   const P=[A[0],A[1],B[1],B[0]]
   const y0=max(0,Math.ceil(min(P[0][1],P[1][1],P[2][1],P[3][1])))
   const y1=min(h,Math.ceil(max(P[0][1],P[1][1],P[2][1],P[3][1])))
   const shift=floor(t*5)
   for(let y=y0;y<y1;y++){
     let lo=Infinity,hi=-Infinity,a,b,c,d
     for(let k=0;k<4;k++){
       const p=P[k],q=P[(k+1)%4]
       if((p[1]>y)===(q[1]>y))continue
       const f=(y-p[1])/(q[1]-p[1]),x=p[0]+f*(q[0]-p[0])
       const r=p[2]+f*(q[2]-p[2]),e=p[3]+f*(q[3]-p[3])
       if(x<lo){lo=x;a=r;c=e}
       if(x>hi){hi=x;b=r;d=e}
     }
     const end=min(w,Math.ceil(hi)),Y=y+top
     const noise=(Y&511)<<10,den=1/(hi-lo)
     for(let x=max(0,Math.ceil(lo)),i=y*w+x;x<end;x++,i++){
       if((mask[i]&7)!==4)continue
       const f=(x-lo)*den,X=x+l
       const n=chop[noise+((X-shift)&1023)]*.014
       const s=swell[noise+((X+shift)&1023)]*.017
       const r=a+f*(b-a)+n*(jet?.22:.36)+s*.23
       const power=c+(d-c)*f
       if(abs(r)>=1)continue
       let col=dst[i]
       if(jet){
         const k=min(1,power*(1-r*r)*(.87+n*.34+s*.24))
         const u=round(X*.73+4*s+2*n),v=round(1.5*Y+4*n)-shift
         const lace=cells[(v&255)*256+(u&255)]
         const small=cells[((v*2+shift)&255)*256+((u*2+shift)&255)]
         const bubbles=clamp01((lace+small*.29)/212+.38*n+.21*s)
         col=blend(col,wash,121*k)
         col=blend(col,foam,min(246,k*(20+220*bubbles+58*k)))
       }else{
         const crest=max(0,1-abs(r+.17)*2.4)
         col=blend(col,r>.22?dark:light,power*(1-r*r)*(r>.22?68:90))
         col=blend(col,foam,166*crest*power*clamp01(.81+n+s*.45))
       }
       dst[i]=col
     }
   }
 }
 const wakeSeconds=3.75
 function wake(frame,pose,t,m){
   const {l,top}=frame
   const bright=pack(m===2?0xb1d7ec:m===1?0xfff1d4:0xf1fffb)
   const sea=pack(m===2?0x5b93b6:m===1?0xeac4af:0x8ddbd8)
   const wash=pack(m===2?0x3778a1:m===1?0xc5a7a0:0x46b4b5)
   const dark=pack(m===2?0x091535:0x0d4f68)
   prepare()
   if(!cells)cells=foamField()
   const previous=[]
   function strip(id,s,u,v,x,y,r,p,jet=false){
     const a=s.a+x*u-y*v,b=s.b+x*v+y*u
     const X=a-b-l,Y=(a+b)*.5-top,dx=(u+v)*r,dy=(v-u)*r*.5
     const next=[[X-dx,Y-dy,-1,p],[X+dx,Y+dy,1,p]]
     if(previous[id])ribbon(frame,previous[id],next,bright,sea,wash,dark,t,jet)
     previous[id]=next
   }
   // The bow parts the surface, feeding the two shoulder waves. Project
   // each side independently so the near face occludes the opposite one.
   const now=pose(t),U=cos(now.heading),V=sin(now.heading)
   const speed=min(1,now.speed/146)
   if(speed>.02)for(let k=0;k<=20;k++){
     const f=k/20,r=1-(1-f)**2,x=134-71*f
     for(let j of [-1,1]){
       const a=sin(t*5+j*3+k*1.71)
       strip(8+j,now,U,V,x,j*(9+39*r+a*1.5),4+6*r,speed*(.94+.12*a))
     }
   }
   // Sample old headings as well as old positions, preserving the bend
   // after a turn. Prop wash dissipates faster than the trailing crests.
   for(let j=0;j<=78;j++){
     const f=j/78,age=f*wakeSeconds,s=pose(t-age)
     if(s.speed<.1){previous.length=0;continue}
     const u=cos(s.heading),v=sin(s.heading),pace=min(1,s.speed/145)
     const power=pace*(1-f)*(1-.28*f)
     for(let k of [-1,1]){
       const roll=sin((t-age)*5+3*k)*1.8+cos((t-age)*9)*1.4
       // Two distinct propeller jets spread and mix a hull length astern.
       if(f<.86)strip(k<0?0:10,s,u,v,-118,k*(16+8*f+roll),13+47*f,power*(1-f/.86)*1.58,true)
       strip(2+k,s,u,v,63,k*(48+pace*f*215+roll),10+15*f,power*.98)
       strip(5+k,s,u,v,-100,k*(36+pace*f*183+roll),8+11*f,power*.83)
     }
   }
 }
 function clamp01(x){return max(0,min(1,x))}
 // Three receding fronts with a bright lip and a quieter trailing trough.
 // Keep the origin in world space. A wake is clipped at the real shoreline.
 function ripple({dst,mask,w,h},x,y,t,m,radius){
   if(t<0||t>2.25)return
   const [dark,,crest,spark]=colorSets[m]
   for(let n=0;n<3;n++){
     const age=(t-n*.18)/1.83
     if(age<0||age>=1)continue
     const strength=(1-age)**1.24*(1-.18*n)
     const r=3+radius*(1.45*age-.45*age*age)
     const steps=round(22+r*2.3)
     for(let j=0;j<steps;j++){
       const a=j*2*PI/steps
       const q=sin(9*a+t*2)+cos(16*a-t*3)
       if(q+1.1<age*1.85)continue
       const d=r+q*age*1.1
       const u=round(x+cos(a)*d),v=round(y+sin(a)*d*.49)
       const light=q>.6?spark:crest
       stroke(dst,mask,u-1,v+1,3,w,h,dark,93*strength)
       stroke(dst,mask,u-1,v,3,w,h,light,175*strength)
     }
   }
   if(t<.45){
     const f=t/.45
     for(let k=0;k<7;k++){
       const a=k*2.4
       const u=round(x+cos(a)*f*21),v=round(y+sin(a)*f*9-(8+k*2)*sin(PI*f))
       stroke(dst,mask,u,v,2,w,h,spark,221*(1-f))
       stroke(dst,mask,u,v+1,2,w,h,crest,148*(1-f))
     }
   }
 }
 return {palettes,light,chart,paint,blend,stroke,hull,wake,wakeSeconds,ripple}
})()
