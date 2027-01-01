const spillLight=(()=>{
const {min,max,round}=Math,data=Street.data,wstate=Pixel.wstate
let halo
function spill(){
 const {W,H,pic,Z,L,T}=wstate,w=W/8,h=H/8
 let a=new Float32Array(w*h)
 for(let y=0;y<H;y++)for(let x=0,p=y*W;x<W;x++,p++){
   let m=pic[p]>>24
   if(m>0&&m<4)a[(y>>3)*w+(x>>3)]+=m===2?2:1
 }
 for(let j=0;j<4;j++){
   let b=new Float32Array(a.length)
   for(let i=w+1;i<a.length-w-1;i++)b[i]=(a[i-1]+a[i+1]+a[i-w]+a[i+w]+a[i]*2)/6
   a=b
 }
 halo=a
 data.lights=data.lights.filter(([x,y,r,k,z])=>{
  let p=(y-T)*W+x-L
  return Z[p]<=z+(k===1?105:24)
 })
}
return ()=>{spill();const a=halo;halo=null;return a}
})()
