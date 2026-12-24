// Spherical swath union. Count each cell only once, also across the date line.
// The scene and telemetry threads never wait for the coverage calculation.
self.onmessage=({data:{r,points,locations,width,offset}})=>{
 const pi=Math.PI,rad=pi/180,tau=2*pi
 const clamp=x=>Math.min(1,Math.max(-1,x))
 const ny=Math.ceil(pi*r/Math.max(1,width/3)),dy=pi/ny,h=width/(2*r)
 const seen=new Set(),visited=new Set(),bands=new Map(),poiband=1000/r
 let area=0,steps=0,complete=true
 for(const [id,x,y] of locations){
  const k=Math.floor(y*rad/poiband)
  if(!bands.has(k))bands.set(k,[])
  bands.get(k).push([id,x*rad,y*rad])
 }
 function sample(x,y){
  const sy=Math.sin(y),cy=Math.cos(y),k=Math.floor(y/poiband)
  for(let i=k-1;i<=k+1;i++)for(const [id,a,b] of bands.get(i)||[]){
   if(!visited.has(id)&&sy*Math.sin(b)+cy*Math.cos(b)*Math.cos(x-a)>=Math.cos(poiband))visited.add(id)
  }
  if(!width||!complete)return
  const lo=Math.max(0,Math.floor((y+pi/2-h)/dy)),hi=Math.min(ny-1,Math.floor((y+pi/2+h)/dy))
  for(let j=lo;j<=hi;j++){
   const lat=(j+.5)*dy-pi/2,c=Math.cos(lat),nx=Math.max(1,Math.round(tau*c/dy))
   const arc=Math.acos(clamp((Math.cos(h)-sy*Math.sin(lat))/Math.max(1e-20,cy*c)))
   if(!arc)continue
   const start=Math.ceil((x-arc)*nx/tau-.5),end=Math.floor((x+arc)*nx/tau-.5)
   for(let i=start;i<=end;i++){
    const id=j*10000000+(i%nx+nx)%nx
    if(!seen.has(id)){
     seen.add(id);area+=r*r*tau/nx*2*c*Math.sin(dy/2)
     if(seen.size>1700000){complete=false;return}
    }
   }
  }
 }
 let prev
 for(const p of points){
  const x=(p[0]+offset)*rad,y=p[1]*rad,v=[Math.cos(x)*Math.cos(y),Math.sin(x)*Math.cos(y),Math.sin(y)]
  if(prev&&!(p[2]&2)){
   const a=Math.acos(clamp(v[0]*prev[0]+v[1]*prev[1]+v[2]*prev[2]))
   const n=Math.ceil(a*r/Math.min(350,Math.max(1,width?width/3:350)))
   if((steps+=n)>2500000){postMessage({area:null,visited:null});return}
   for(let i=1;i<n;i++){
    const f=Math.sin(a*(1-i/n)),g=Math.sin(a*i/n)
    const X=f*prev[0]+g*v[0],Y=f*prev[1]+g*v[1],Z=f*prev[2]+g*v[2]
    sample(Math.atan2(Y,X),Math.atan2(Z,Math.hypot(X,Y)))
   }
  }
  sample(x,y);prev=v
 }
 postMessage({area:complete?area:null,visited:visited.size})
}
