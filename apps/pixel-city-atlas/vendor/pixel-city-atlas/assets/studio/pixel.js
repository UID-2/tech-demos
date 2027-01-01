const Pixel=(()=>{
const {sin,cos,PI,abs,min,max,floor,round,ceil,sqrt}=Math, tau=PI*2
let state=1074
function seed(n){state=n|0}
function r(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
const int=(a,b)=>floor(a+(b-a+1)*r()), pick=a=>a[floor(r()*a.length)]
const clamp=n=>n<=0?0:n>=255?255:n|0
const rgb=(a,b,c)=>(clamp(a)<<16)|(clamp(b)<<8)|clamp(c)
const mix=(a,b,t)=>rgb((a>>16&255)*(1-t)+(b>>16&255)*t,(a>>8&255)*(1-t)+(b>>8&255)*t,(a&255)*(1-t)+(b&255)*t)
const dark=(c,t=.26)=>mix(c,0x222245,t),lit=(c,t=.24)=>mix(c,0xfff7ce,t)
const bulb=0x1000000, neon=0x2000000, cold=0x3000000, wave=0x4000000, ink=0x313550
const wstate={}
let W,H,L,T,pic,Z,shadow
function init(w,h,l,t){
 W=w;H=h;L=l;T=t
 pic=new Uint32Array(w*h); Z=new Uint16Array(w*h);shadow=new Uint8Array(w*h)
 Object.assign(wstate,{W,H,L,T,pic,Z,shadow})
}
function plot(x,y,z,c){
 x=round(x)-L;y=round(y)-T;z=round(z)
 if(x<0||x>=W||y<0||y>=H)return
 let p=x+y*W
 if(z>=Z[p]){Z[p]=z;pic[p]=c}
}
const proj=(a,b,z=0)=>[a-b,(a+b)/2-z,z]
function dot(a,b,z,c,size=1){for(let j=0;j<size;j++)for(let i=0;i<size;i++)plot(a-b+i,(a+b)/2-z+j,z,c)}
function poly(P,c){
 let lo=1e8,hi=-1e8
 for(const p of P){lo=min(lo,p[1]);hi=max(hi,p[1])}
 let a=0,b=0,x=0,y=0,z=0,k=0
 const n=P.length
 for(let j=max(T,ceil(lo));j<min(H+T,ceil(hi));j++){
   let left=1e8,right=-1e8,lz=0,rz=0
   for(let i=0;i<n;i++){
    const p=P[i],q=P[i===0?n-1:i-1]
    if((p[1]>j)===(q[1]>j))continue
    k=(j-p[1])/(q[1]-p[1])
    x=p[0]+(q[0]-p[0])*k
    z=p[2]+(q[2]-p[2])*k
    if(x<left){left=x;lz=z}
    if(x>right){right=x;rz=z}
   }
   if(right<L||left>=L+W||right===left)continue
   a=max(L,ceil(left-.00001));b=min(L+W,ceil(right-.00001))
   let i=(j-T)*W+a-L,step=(rz-lz)/(right-left)
   z=lz+(a-left)*step+.501
   for(x=a;x<b;x++,i++,z+=step)if((z|0)>=Z[i]){Z[i]=z;pic[i]=c}
 }
}
function face(P,c){poly(P.map(p=>proj(...p)),c)}
function line(p,q,c,size=1){
 let x=p[0]-p[1],y=(p[0]+p[1])*.5-p[2],dx=q[0]-q[1]-x,dy=(q[0]+q[1])*.5-q[2]-y,dz=q[2]-p[2]
 let n=max(1,ceil(max(abs(dx),abs(dy))))
 for(let i=0;i<=n;i++){
 let k=i/n,xx=round(x+k*dx),yy=round(y+k*dy),zz=round(p[2]+k*dz)
 for(let h=0;h<size;h++)for(let w=0;w<size;w++)plot(xx+w,yy+h,zz,c)
 }
}
function flat(a,b,w,d,z,c){face([[a,b,z],[a+w,b,z],[a+w,b+d,z],[a,b+d,z]],c)}
// side 0 is the sunny facade, 1 the cool one. Units go left to right for both.
function wall(s,a,b,z,w,h,c){
 const x=a-b,y=(a+b)*.5-z,k=s?-.5:.5
 poly([[x,y,z],[x+w,y+k*w,z],[x+w,y+k*w-h,z+h],[x,y-h,z+h]],c)
}
function box(a,b,z,w,d,h,c,l=dark(c,.12),r=dark(c,.34)){
 wall(0,a,b+d,z,w,h,l);wall(1,a+w,b+d,z,d,h,r)
 flat(a,b,w,d,z+h,c)
}
function ellipse(x,y,rx,ry,z,c,vertical=false){
 if(x+rx<L||x-rx>=L+W||y+ry<T||y-ry>=T+H)return
 for(let j=ceil(-ry);j<=ry;j++){
   let dx=round(rx*sqrt(max(0,1-j*j/(ry*ry))))
   let dep=vertical?max(0,round(z-j)):round(z)
   for(let i=-dx;i<=dx;i++)plot(x+i,y+j,dep,c)
 }
}
function disk(a,b,z,r,c){ellipse(a-b,(a+b)*.5-z,r,r*.5,z,c)}
function cyl(a,b,z,r,h,c,l=dark(c,.15),right=dark(c,.42),n=48){
 for(let i=0;i<n;i++){
  let t=i*PI/n,t2=(i+1)*PI/n
  let p=a-b+cos(t)*r,q=a-b+cos(t2)*r,y=(a+b)/2-z+sin(t)*r*.5,v=(a+b)/2-z+sin(t2)*r*.5
  poly([[p,y,z],[q,v,z],[q,v-h,z+h],[p,y-h,z+h]],i>n*.55?l:i<n*.32?right:mix(l,right,.48)|(l&0xf000000))
 }
 disk(a,b,z+h,r,c)
}
function shade(x,y,rx,ry,v=85){
 for(let j=ceil(max(-ry,T-y));j<=min(ry,T+H-y-1);j++){
  let dx=round(rx*sqrt(max(0,1-j*j/(ry*ry)))),ix=max(0,round(x)-L-dx),ex=min(W,round(x)-L+dx),a=(round(y)+j-T)*W
  for(let i=ix;i<ex;i++)if(shadow[a+i]<v)shadow[a+i]=v
 }
}
function sprite(name,a,b,z=1,variant=0){
 const meta=Props[name],im=meta
 let x=round(a-b-meta.anchor[0]),y=round((a+b)/2-z-meta.anchor[1]),w=im.width,h=im.height,arr=im.data
 if(x+w<L||x>=L+W||y+h<T||y>=T+H)return
 const plant=/tree|bush|sapling/.test(name)
 if(z<=4)shade(a-b+2,(a+b)/2+2,plant&&h>70?18:w*.5,plant&&h>70?9:w*.22,95)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let p=(j*w+i)*4
   if(arr[p+3]<128)continue
   let R=arr[p],G=arr[p+1],B=arr[p+2],c=rgb(R,G,B)
   if(plant){
     if(G>R*1.09){
       const s=max(0,G-45)
       c=rgb(20+s*(variant===1?.46:variant===2?1.58:1.08),46+s*1.31,58+s*(variant===1?.67:variant===2?.06:.28))
     }else if(name==='tree_pink'&&j<h*.72)c=variant?rgb(R*.75,G*.95,B*1.28):rgb(R*1.1,G*1.12,B*1.05)
   }else if(name==='street_lamp'&&R>148)c|=bulb
   else if(name==='parasol_table'&&R>G*1.35&&j<h*.55&&variant)c=variant===1?rgb(R,G*.7+67,B*.5):rgb(G*.75,R*.82,R*.88)
   const depth=max(z,round(meta.anchor[1]-j+z))
   plot(x+i,y+j,depth,c)
 }
}
// Compact 5 x 7 sign painter. Lettering is drawn on the facade, not in the ground texture.
const fonts={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101311110f',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
 0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01010e','-':'0000001f000000','+':'0004041f040400','&':'0c120c0d12150a','.':'00000000000606','/':'01010204081010','*':'04150e1f0e1504'
}
function letters(str,paint){
 for(let i=0;i<str.length;i++){
 let f=fonts[str[i]];if(!f)continue
 for(let j=0;j<7;j++){let bits=parseInt(f.slice(j*2,j*2+2),16)
 for(let k=0;k<5;k++)if(bits&(16>>k))paint(i*6+k,j)}
 }
}
function label(s,a,b,z,w,str,m,c){
 const step=(w-(str.length*6-1)*m)/2
 letters(str,(x,y)=>{let k=step+x*m;wall(s,a+(s?0:k),b-(s?k:0),z+(6-y)*m,m,m,c)})
}
function shadeMap(){
 let {W,H,Z,shadow,pic}=wstate
 for(let y=1;y<H-2;y++)for(let x=1,i=y*W+1;x<W-2;x++,i++){
  const z=Z[i];if(z<8)continue
  let u=x+round(z*.84),v=y+round(z*1.14)
  if(u+2>=W||v+2>=H)continue
  const p=v*W+u
  shadow[p]=max(shadow[p],78);shadow[p+1]=max(shadow[p+1],78)
  shadow[p+W]=max(shadow[p+W],78);shadow[p+W+1]=max(shadow[p+W+1],78)
 }
 for(let y=1;y<H-1;y++)for(let x=1,i=y*W+1;x<W-1;x++,i++){
   let c=pic[i],z=Z[i],edge=z-min(Z[i+1],Z[i-1],Z[i-W],Z[i+W])
   if(z<=6&&shadow[i])c=mix(c,0x251f53,shadow[i]/226)|(c&0xf000000)
   if(edge>=8&&z>6)c=mix(c,0x18213f,edge>18?.72:.5)|(c&0xf000000)
   if(z<=3&&(Z[i+2]>4||Z[i+W]>4||Z[i-2]>4||Z[i-W]>4))c=mix(c,0x342943,.29)|(c&0xf000000)
   pic[i]=c
 }
}
function move(l,t){ L=l; T=t; wstate.L=l; wstate.T=t }
return {sprite,move,seed,r,int,pick,clamp,rgb,mix,dark,lit,bulb,neon,cold,wave,ink,wstate,init,plot,proj,dot,poly,face,line,flat,wall,box,ellipse,disk,cyl,shade,letters,label,tau,shadeMap}
})()
