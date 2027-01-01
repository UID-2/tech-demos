// Preserve world-space resolution until the final display transform.
const byId=new Map(PLAN.places.map(p=>[p.id,p]))
const CITY=Street.data
const [left,topY,width,height]=PLAN.bounds
Object.assign(CITY,{L:left,T:topY,W:width,H:height,size:512,places:PLAN.places.map(p=>{
 const [a,b,z]=p.at,[dx,dy]=p.aim||[0,0]
 return [p.id,p.name,a-b+dx,(a+b)/2-z+dy]
})})
function bake(){
 Pixel.init(width,height,left,topY)
 Pixel.seed(PLAN.seed??237)
 paintCity(byId)
 const state=Pixel.wstate
 CITY.doors=linkDoors(CITY,state)
 Pixel.shadeMap()
 const light=spillLight()
 tintWater(state,CITY)
 const {pic,Z}=state,n=CITY.size
 for(let v=0;v<height;v+=n)for(let u=0;u<width;u+=n){
   const key=u/n+'_'+v/n,tile={key,data:new Uint32Array(n*n),z:new Uint16Array(n*n),light:new Uint8Array(n*n)}
   for(let j=0;j<n;j++){
     const row=(v+j)*width+u
     tile.z.set(Z.subarray(row,row+n),j*n)
     for(let i=0;i<n;i++){
       const c=pic[row+i],p=j*n+i,m=((v+j)>>3)*(width/8)+((u+i)>>3)
       const fx=i%8/8,fy=j%8/8,l=width/8
       const heat=(light[m]*(1-fx)+light[m+1]*fx)*(1-fy)+(light[m+l]*(1-fx)+light[m+l+1]*fx)*fy
       tile.data[p]=color(c)
       tile.light[p]=(c>>>24&7)===4?c>>>24:(c>>>24)|Math.min(31,Math.round(heat*.53))<<3
     }
   }
   tiles.set(key,tile)
 }
 Pixel.init(1,1,0,0)
 cols=CITY.cols;rows=CITY.rows
 outfits=dressNeighborhoods()
}
