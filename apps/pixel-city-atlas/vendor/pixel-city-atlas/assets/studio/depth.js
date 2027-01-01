const tintWater=(()=>{
'use strict'
// Work on the continuous world before cutting it into streaming tiles. A ray
// from a point at height z meets its reflection 2*(z-waterLevel) rows below.
const {palettes:[day]}=Water
const {sin,cos,round,max,min}=Math
const wet=c=>(c>>>24&7)===4
const mix=(c,d,k)=>(((c>>16&255)*(1-k)+(d>>16&255)*k)<<16)|
 (((c>>8&255)*(1-k)+(d>>8&255)*k)<<8)|((c&255)*(1-k)+(d&255)*k)|0
return ({W,H,L,T,pic,Z,shadow},scene)=>{
 // The directional shadow pass has finished. Reuse its storage for a
 // distance transform in isometric pixels, doubling the vertical cost.
 const dist=shadow
 for(let i=0;i<pic.length;i++){
   if(wet(pic[i])){
     if(shadow[i]>30)pic[i]|=8<<24
     dist[i]=255
   }else dist[i]=Z[i]>8?255:0
 }
 for(let y=1;y<H;y++)for(let j=y*W+1,end=j+W-2;j<end;j++){
   if(dist[j])dist[j]=min(dist[j],dist[j-1]+1,dist[j-W]+2,dist[j-W-1]+2,dist[j-W+1]+2)
 }
 for(let y=H-2;y>=0;y--)for(let j=y*W+W-2,end=y*W;j>end;j--){
   if(dist[j])dist[j]=min(dist[j],dist[j+1]+1,dist[j+W]+2,dist[j+W+1]+2,dist[j+W-1]+2)
 }
 const levels=(d,steps)=>Uint8Array.from({length:d},(_,i)=>steps.find(([limit])=>i<=limit)[1])
 const sea=levels(256,[[3,8],[8,7],[16,6],[28,5],[48,4],[82,3],[137,2],[211,1],[255,0]])
 const lake=levels(256,[[3,16],[8,15],[14,14],[23,13],[43,12],[73,11],[255,10]])
 const bay=levels(256,[[6,25],[16,24],[30,23],[60,22],[94,21],[160,20],[215,19],[255,18]])
 // Keep the tidal salt ponds' distinct mineral colours.
 const salt=new Set([0x75b8a4,0xce8878,0x69b8a2,0xefad7a,0x77c7bb,0xb78b73])
 const urban=!!scene.urban
 const wobble=Int16Array.from({length:W},(_,x)=>round(sin(x*.032)*6+sin(x*.073)*4+sin(x*.113)*2))
 const shift=Int16Array.from({length:H},(_,y)=>round(sin(y*.27)*3+sin(y*.061)*7+sin(y*.99)*1.6))
 // Reproject visible solids into a sliding strip with a small overlap for
 // lateral refraction. This avoids another full-resolution city-sized buffer.
 const span=384,pad=24,cols=span+2*pad
 const mirror=new Uint32Array(cols*H)
 for(let left=0;left<W;left+=span){
   const right=min(W,left+span),u0=max(0,left-pad),u1=min(W,right+pad)
   let hasWater=false
   for(let i=left;!hasWater&&i<pic.length;i+=W)for(let x=i;x<i+right-left;x+=8)if(wet(pic[x])){hasWater=true;break}
   if(!hasWater)continue
   mirror.fill(0)
   for(let y=0;y<H-1;y++){
     for(let x=u0,p=y*W+x;x<u1;x++,p++){
       const z=Z[p]
       if(z<5||wet(pic[p])||z>1280)continue
       const reflected=y+z*2
       if(reflected>=H)continue
       const q=reflected*cols+x-left+pad
       const c=pic[p],kind=c>>>24
       // Only the leading surfaces survive the reflection depth test.
       const k=kind===1||kind===2?28:kind===3?29:kind===5?30:1
       const value=(k<<24)|(c&0xffffff)
       mirror[q]=value
       if(!mirror[q-cols])mirror[q-cols]=value
     }
   }
   for(let y=0;y<H;y++){
     const wy=T+y
     const noise=6*sin(wy*.16)+4*cos(wy*.073)+3*sin(wy*.45)
     for(let x=left,p=y*W+x;x<right;x++,p++){
       const original=pic[p]
       if(!wet(original))continue
       const level=Z[p],wx=L+x,d=dist[p]
       const shadowed=(original>>>24&8)!==0
       // Warped isobaths are narrow at the bank and broader in open water.
       const depth=min(255,max(0,d+round((wobble[x]+noise)*min(2.25,d/25))))
       let id
       if(level>6)id=27
       else if(level===3||level===4)id=shadowed?17:lake[depth]
       else if(urban)id=shadowed?9:sea[depth]
       else if(level<2)id=shadowed?9:bay[depth]
       else if(salt.has(original&0xffffff))id=31
       else if(level===4&&wx>6600)id=shadowed?17:depth<12?16:26
       else id=shadowed?17:lake[depth]
       let c=id===31?original&0xffffff:day[id]
       if(level<=5){
         const offset=round(shift[y]*min(1,.25+d/80))
         const my=y+level*2
         const ref=my<H?mirror[my*cols+x-left+pad+offset]:0
         if(ref){
           const kind=ref>>>24
           const strength=(level===4?.37:urban&&level===0?.57:.51)*(1-min(d,210)/520)
           const reflected=mix(ref,0x143952,.28)
           c=mix(c,reflected,strength)
           if(kind>1)id=kind
           // Coarsen underwater detail to keep the water quieter than land.
           c=(c&0xf8f8f8)|0x030303
         }
       }
       pic[p]=c|((4+(id<<3))<<24)
     }
   }
 }
}

})()
