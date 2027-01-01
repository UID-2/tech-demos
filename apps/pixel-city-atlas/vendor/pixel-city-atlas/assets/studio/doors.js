// Choose the pavement serving each facade, never a path through the block.
// Rerun against the final elevation plate: scenery can obscure a whole entrance.
function linkDoors({doors,S,walk},{Z,W,L,T}){
 const active=[]
 for(const d of doors){
   const {a,b,s,kind}=d,x=(a%S+S)%S,y=(b%S+S)%S,u=s?y:x,v=s?x:y
   let reach,dir=u>368?-1:1,run=160,z=4
   if(d.landing)[reach,dir,run]=d.landing
   else if(kind==='theatre'){reach=46;run=87}
   else if(v>=565&&v<=581){
     reach=Math.max(20,597-v)
     // The two street faces meet at a busy corner. Turn away from it.
     run=Math.min(198,dir===1?564-u:u-167)
   }else continue
   // Visibility sample on the plane of the opening, beneath the canopy.
   let exposed=0
   for(let dx=-12;dx<=12;dx+=3)for(let h=8;h<=43;h+=5){
     const col=a-b+dx-L,row=Math.round((a+b+(s?-dx:dx))*.5)-h-T
     if(Z[row*W+col]<=h+3)exposed++
   }
   if(exposed<25||run<50)continue
   active.push({...d,reach,dir,run,z,id:active.length})
 }
 // Reserve the inner part of the sidewalk for customers. Keep the
 // through lanes outside the terraces, with a margin at the curb.
 for(const d of active){
   const {a,b,s}=d,x=Math.floor(a/S)*S,y=Math.floor(b/S)*S
   if(d.landing||(s?a-x:b-y)<550)continue
   const lane=walk.find(p=>p[0]===x+(s?602:166)&&p[1]===y+(s?166:602))
   if(lane){
     const axis=s?0:1
     lane[axis]+=13;lane[axis+2]+=13;lane[7]=8
     lane[4]=Math.min(3,lane[4])
   }
   const along=s?b:a
   for(const n of active){
     if(d===n||n.s!==s||Math.abs((s?n.a:n.b)-(s?a:b))>30)continue
     const dist=((s?n.b:n.a)-along)*d.dir
     if(dist>0&&dist<360)d.run=Math.min(d.run,Math.floor((dist-26)/2))
   }
 }
 return active
}
