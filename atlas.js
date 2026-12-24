// Longitude is stored in the body's frame. Manual calibration is a display transform only.
const atlas=(()=>{
 const e=id=>document.getElementById(id),canvas=e('chart'),we=e('widthM')
 const rad=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=x=>((x+180)%360+360)%360-180
 const norm=x=>x.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu,'')
 let world='Terminus',auto=true,locked=false,cx=172,cy=-4,span=157,dirty=false,drag=null,mode='browse',current='',wasDemo=false,mem=null
 let st={},live={},g={},activeFix=null,offset=0,local=false,cal=null,timer,chosen=null,hover=[],texture=null,broken=false
 let past=[],generation=-1,last=0,dist=0,pending=false,revision=0,frame=null
 let demoState=null,demoZoomed=false
 const paintSoon=()=>{if(!dirty){dirty=true;requestAnimationFrame(()=>{dirty=false;paint()})}}
 const on=k=>e(k).checked
 const width=()=>clamp(+we.value||0,0,50000)
 function relabel(){
  const m=worlds[world]
  refreshFilters()
  txt('world',m.name)
  const parent=m.parent&&m.parent!==m.system?m.parent:null
  txt('worldInfo',m.system+'   /   '+(m.mode==='gas'?tr('Gasriese'):parent?tr('Mond')+' · '+parent:tr('Planet')))
  txt('lore',lore[world][lang])
  e('credit').dataset.tip=m.mode!=='gas'&&!wasDemo?L('Rechtsklick für Punkt  ·|ПКМ для метки  ·|Right-click to mark  ·|Clic droit pour marquer  ·|Clic derecho para marcar  ·'):''
  txt('credit',m.mode==='cities'?tr('Stadtkarte'):m.mode==='gas'?tr('Gasriese'):world==='Vuur'?tr('Relief')+' · '+tr('vorläufig'):tr('Relief'))
  e('pick').title=tr('Planeten & Monde')
  e('calTrigger').disabled=m.mode==='gas'||wasDemo
  e('localOnly').disabled=m.mode==='gas'||wasDemo
  paintSoon()
 }
 function brief(show=true){
  clearTimeout(timer);e('lore').hidden=!show
  e('showLore').setAttribute('aria-expanded',String(show))
  if(show)timer=setTimeout(()=>brief(false),13500)
  paintSoon()
 }
 function center(x,y,deg){cx=wrap(x);cy=clamp(y,-89.999,89.999);span=clamp(deg,.014,360);paintSoon()}
 function initial(){
  locked=false
  if(world==='Terminus')center(172,-4,150)
  else if(world==='Nyx I')center(12,26,179)
  else if(worlds[world].mode==='gas')center(0,0,360)
  else center(0,0,360)
 }
 function switchTo(n,force=false){
  if(!Object.hasOwn(worlds,n)||(!force&&world===n))return
  const changed=world!==n
  world=n;chosen=null;past=[];last=0;generation=-1;dist=0;revision++;pending=false
  e('placeQuery').value='';e('suggest').hidden=true;e('localOnly').checked=false;e('infoPoint').hidden=true
  e('searchbar').hidden=false;resetFilters()
  if(e('calibration').open)e('calibration').close()
  texture=null;broken=false
  if(worlds[n].mode==='relief'){
   const pic=new Image()
   pic.onload=()=>{if(world===n){texture=pic;paintSoon()}}
   pic.onerror=()=>{if(world===n){broken=true;paintSoon()}}
   pic.src='/maps/'+worlds[n].key+'.webp'
  }
  initial();relabel();if(changed||force)brief()
  sync()
 }
 function setAuto(v){auto=v;e('autoWorld').classList.toggle('active',v);e('autoWorld').setAttribute('aria-pressed',String(v))}
 function choose(n){
  if(wasDemo){demo=false;render(latest)}
  setAuto(false);switchTo(n);initial();brief();paintSoon()
 }
 function picker(){
  let list=e('worldList');list.replaceChildren()
  for(let sys of ['Stanton','Pyro','Nyx']){
   let col=el('div'),h=el('small',sys);col.append(h);list.append(col)
   let listN=Object.keys(worlds).filter(n=>worlds[n].system===sys)
   listN.sort((a,b)=>worlds[a].code.localeCompare(worlds[b].code,'en',{numeric:true}))
   for(let n of listN){
    const meta=worlds[n],b=el('button'),kind=meta.mode==='gas'?'gas':meta.parent===meta.system?'planet':'moon'
    b.className=kind+(n===world?' active':'')
    const dot=el('i');if(meta.mode==='relief')dot.style.backgroundImage='url(/maps/'+meta.key+'.webp)'
    b.append(dot,el('span',meta.name));if(st.history?.[n]?.[2])b.append(el('em',metric(st.history[n][3])))
    b.onclick=()=>{e('picker').close();choose(n)}
    col.append(b)
   }
  }
  e('picker').showModal()
 }
 function sync(){
  if(pending||wasDemo||!st.history?.[world]||st.storageError)return
  const [v,id]=st.history[world]
  if(v===generation&&last===id)return
  const serial=revision
  pending=true
  api({trail:'read',world,after:last,generation}).then(b=>{
    if(serial!==revision||b.world!==world||b.error)return
    if(b.after===0)past=[]
    for(let pt of b.points)past.push(pt)
    generation=b.generation;last=b.last;dist=b.meta[3];paintSoon()
  }).catch(()=>{}).finally(()=>{if(serial===revision)pending=false})
 }
 function basis(){
  const delta=st.mapPrefs?.[world]
  const aligned=worlds[world].known||Number.isFinite(delta)
  local=on('localOnly')&&!wasDemo
  offset=!local&&!wasDemo&&Number.isFinite(delta)?delta:0
  activeFix=g.geo?.name===world?g.geo:null
  return aligned||local||wasDemo
 }
 function update(s,d,nav,sim){
  st=s;live=d;g=nav
  const detected=nav.geo?.name||d.world||''
  if(wasDemo&&!sim){
   wasDemo=false;demoState=null;setAuto(mem.auto);switchTo(mem.world,true)
   center(mem.cx,mem.cy,mem.span);e('localOnly').checked=mem.local;locked=mem.locked;current=''
  }
  if(sim&&!wasDemo){
   mem={world,auto,cx,cy,span,locked,local:on('localOnly')};wasDemo=true;setAuto(true)
   switchTo('Terminus',true);center(133.5,-8,39);demoZoomed=false
  }
  if(!sim&&auto&&detected&&worlds[detected]&&detected!==world)switchTo(detected)
  if(detected!==current&&detected===world&&auto&&!sim)brief()
  current=detected
  const prev=activeFix,old=offset
  const aligned=basis()
  if(!sim&&auto&&activeFix&&(!prev||prev.name!==activeFix.name||old!==offset)&&aligned){
   locked=true;span=clamp(150000/worlds[world].r/rad,6,36)
  }
  if(locked&&activeFix&&aligned){cx=wrap(activeFix.lon+offset);cy=activeFix.lat}
  e('dropPin').disabled=local||sim||worlds[world].mode==='gas'
  e('follow').disabled=!activeFix
  e('follow').classList.toggle('active',!!activeFix&&locked)
  e('autoWorld').disabled=sim;e('trackOpts').disabled=sim
  const m=worlds[world],warn=e('mapMessage')
  let notice=''
  if(broken)notice=tr('Kartendatei fehlt')
  else if(m.mode==='gas')notice=tr('Keine feste Oberfläche')
  else if(!aligned)notice=tr('Position kalibrieren')+' · '+tr('Ort zuordnen')+' ↗'
  else if(local)notice=tr('Relativansicht')+' · '+tr('Ohne Kartenbezug')
  else if(!auto&&current&&current!==world)notice=tr('Vorschau')+' · '+tr('Live')+' '+(worlds[current]?.name||current)
  if(notice!==warn.textContent)warn.textContent=notice
  warn.hidden=!notice;warn.classList.toggle('action',!aligned&&m.mode!=='gas'||local)
  warn.onclick=!aligned&&m.mode!=='gas'?calibrate:local?()=>{e('localOnly').checked=false;locked=false;initial();update(st,live,g,wasDemo)}:null
  warn.disabled=!warn.onclick
  e('autoWorld').querySelector('span').textContent=auto?tr('Auto'):tr('Auto aus')
  if(!sim)sync()
  if(e('calibration').open)calState()
  let key=[world,d.kurs,activeFix?.lat,activeFix?.lon,offset,local,sim,current,st.status,g.selected,aligned,!!st.watch].join(',')
  if(frame!==key||sim){frame=key;paintSoon()}
 }
 function demoStart(){
  const x=132.8,y=-7.6,pts=[],r=worlds.Terminus.r*rad
  for(let j=0;j<4;j++){
   let x1=j%2?x:x-9.5,x2=j%2?x-9.5:x,y0=y+5.1-j*1.7
   pts.push([x1,y0,j===0?3:0,0],[x2,y0,0,0])
   if(j<3)for(let k=1;k<=14;k++){
    const a=k*Math.PI/14
    pts.push([x2+(j%2?-1:1)*.85*Math.sin(a),y0-.85+.85*Math.cos(a),0,0])
   }
  }
  pts.push([x-9.7,y-.34,0,0],[x-9.1,y-.96,0,0],[x-1.6,y-.96,0,0])
  const length=pts.reduce((acc,p,i)=>i?acc+r*Math.hypot((p[0]-pts[i-1][0])*Math.cos(p[1]*rad),p[1]-pts[i-1][1]):0,0)
  demoState={pts,x:x-1.6,y:y-.96,dist:length,last:performance.now()}
  e('slider').value=105
 }
 function demoFrame(){
  if(!demoState)demoStart()
  let m=demoState,t=performance.now(),dt=Math.min(.5,(t-m.last)/1000),h=+e('slider').value,r=worlds.Terminus.r,k=172/r/rad
  m.last=t;m.y=clamp(m.y+dt*k*Math.cos(h*rad),-89.99,89.99);m.x=wrap(m.x+dt*k*Math.sin(h*rad)/Math.cos(m.y*rad));m.dist+=172*dt
  if(t-(m.tick||0)>500){m.tick=t;m.pts.push([m.x,m.y,0,0]);if(m.pts.length>20000)m.pts.splice(0,10)}
  let [,lon,lat]=sites.Terminus[0],A=m.y*rad,B=lat*rad,U=(lon-m.x)*rad
  let east=Math.cos(B)*Math.sin(U),north=Math.cos(A)*Math.sin(B)-Math.sin(A)*Math.cos(B)*Math.cos(U)
  let bearing=(Math.atan2(east,north)/rad+360)%360,distance=r*Math.acos(clamp(Math.sin(A)*Math.sin(B)+Math.cos(A)*Math.cos(B)*Math.cos(U),-1,1))
  return {live:{world:'Terminus',schiff:'ARGO MOLE',kurs:h,tempo:172,radar:846},nav:{bearing,turn:wrap(bearing-h),distance,age:12,height:-846,geo:{name:'Terminus',lon:m.x,lat:m.y}}}
 }
 const at=n=>Math.cos(n*rad)
 function transform(w,h){
  const co=Math.max(.04,at(cy)),z=w/span
  // Scale east-west using the central parallel, blend to plate carrée for full maps.
  let zy=z/(co+(1-co)*clamp((span-8)/110,0,1))
  if(span>=359){cx=0;cy=0;zy=Math.min(h/180,z);return [zy,zy]}
  return [z,zy]
 }
 function paint(){
  if(e('cockpit').hidden)return
  const [c,w,h]=ctx('chart')
  if(!w||!h)return
  const m=worlds[world],aligned=basis(),pts=wasDemo?demoState.pts:past
  const [sx,sy]=transform(w,h),wide=sx*360,tall=sy*180
  const X=x=>w/2+wrap(x-cx)*sx,Y=y=>h/2+(cy-y)*sy
  const xy=p=>[X(p.lon+offset),Y(p.lat)],ppm=sy/(m.r*rad)
  c.fillStyle='#071219';c.fillRect(0,0,w,h)
  const left=w/2-(180+cx)*sx,top=Y(90)
  c.save()
  const full=span>=359
  c.beginPath();c.rect(full?left:0,top,full?wide:w,tall);c.clip()
  c.fillStyle='#0c2430';c.fillRect(0,0,w,h)
  if(texture&&!local){
   c.globalAlpha=.87;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium'
   for(let i=full?0:-1;i<=(full?0:1);i++){
    let start=left+i*wide;if(start>w||start+wide<0)continue
    c.drawImage(texture,start,top,wide+.3,tall)
   }
   c.globalAlpha=1
  }else if(!local){
   const grad=c.createLinearGradient(0,0,w,h)
   grad.addColorStop(0,'#1c3443');grad.addColorStop(.52,'#284955');grad.addColorStop(1,'#0e2332');c.fillStyle=grad;c.fillRect(0,0,w,h)
  }
  function gradStep(z){return [.001,.002,.005,.01,.02,.05,.1,.2,.5,1,2,5,10,15,30,45,60,90].find(k=>z*k>=81)||90}
  if(on('grid')){
    c.font='11px Consolas, monospace';c.lineWidth=1;c.strokeStyle='#d2eeff22';c.fillStyle='#dfedf89c'
    let ax=gradStep(sx),ay=gradStep(sy)
    c.beginPath()
    for(let l=Math.ceil((cx-span/2)/ax)*ax;l<cx+span/2;l+=ax){
     let x=w/2+(l-cx)*sx;c.moveTo(x,0);c.lineTo(x,h)
     if(x>75&&x<w-65)c.fillText(+wrap(l).toFixed(3)+'°',x+5,Math.min(h-47,top+tall-8))
    }
    for(let l=Math.ceil(Math.max(-90,cy-h/2/sy)/ay)*ay;l<=Math.min(90,cy+h/2/sy);l+=ay){
     let y=Y(l);c.moveTo(0,y);c.lineTo(w,y)
     if(y>158&&y<h-52)c.fillText(+l.toFixed(3)+'°',Math.max(9,full?left+6:0),y-6)
    }
    c.stroke()
  }
  if(aligned&&on('tracks')&&pts.length){
   c.save();let prev=null;c.beginPath();c.lineJoin='round';c.lineCap='round'
   for(let p of pts){
    let x=X(p[0]+offset),y=Y(p[1])
    if(!prev||(p[2]&2))c.moveTo(x,y)
    else if(Math.abs(x-prev[0])>wide/2){
     const delta=x<prev[0]?wide:-wide
     c.lineTo(x+delta,y);c.moveTo(prev[0]-delta,prev[1]);c.lineTo(x,y)
    }else c.lineTo(x,y)
    prev=[x,y]
   }
   // Extend only from the latest point in this segment, never across an async map reload.
   if(prev&&activeFix&&Math.abs(prev[0]-xy(activeFix)[0])<wide/2){
    let tail=pts.at(-1),near=Math.hypot(wrap(tail[0]-activeFix.lon)*at(activeFix.lat),tail[1]-activeFix.lat)*m.r*rad
    if(wasDemo||(last===st.history?.[world]?.[1]&&generation===st.history?.[world]?.[0]&&near<200))c.lineTo(...xy(activeFix))
   }
   if(width()>0){c.strokeStyle='#56e9c833';c.lineWidth=Math.max(1,width()*ppm);c.stroke()}
   c.strokeStyle='#092627c2';c.lineWidth=4;c.stroke()
   c.strokeStyle='#62f5d6';c.lineWidth=2;c.stroke()
   for(let p of pts)if(p[2]&1){const x=X(p[0]+offset),y=Y(p[1]);c.fillStyle='#d8fff6';c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill()}
   c.restore()
  }
  let points=[],occupied=[]
  hover=[]
  if(on('myPoints')&&!wasDemo)for(let p of book.points){
    if(p.body!==world||(p.map?local:!aligned))continue
    points.push([p.name,p.geo.lon+(p.map?0:offset),p.geo.lat,'saved',p.id===book.selected,p,{symbol:p.icon||'pin',status:p.access||'unknown'}])
  }
  points.sort((a,b)=>Number(b[4])-Number(a[4]))
  if(chosen&&!local)points.unshift([...chosen,true,null,chosen.meta])
  if(wasDemo)points.push([...sites.Terminus[0],true,null,sites.Terminus[0].meta])
  if(!local&&on('labels')){
   let sorted=[[],[],[],[]]
   for(let a of sites[world]){
    const t=a.meta
    if(!allowed(a)||chosen===a)continue
    if(!filtered()&&span>75&&/^(Unmarked|Shipwreck|Research Station |Construction Site |Campsite |Probe Site )/i.test(a[0])&&sites[world].length>24)continue
    const bucket=t.featured?0:t.status==='qt'?1:t.symbol==='cave'&&!t.fauna?3:2
    sorted[bucket].push(a)
   }
   for(let group of sorted)points.push(...group)
  }
  c.textBaseline='middle'
  for(let a of points){
   const [label,x0,y0,kind,focus,p,md]=a,x=X(x0),y=Y(y0),meta=a.meta||md
   if(x<6||x>w-7||y<7||y>h-9)continue
   const mine=kind==='saved',major=mine||focus||['City','Town','Trading Post','Mining Hub','Mining Outpost','Prison','Depot'].includes(kind)
   if(!focus&&(!e('infoPoint').hidden&&x>w-410&&y<302||x>w-70&&Math.abs(y-h/2)<162||x<346&&y<(e('lore').hidden?98:165)||x>w-268&&y<78||y>h-54))continue
   c.font=(major?'600 13':'500 12')+'px "Segoe UI", Arial, sans-serif'
   const l=c.measureText(label).width+14,tx=x+l+20>w?x-l-17:x+17
   if(!focus&&occupied.some(([u,v,f,s])=>Math.abs(v-y)<29&&tx<u+f+10&&tx+l+10>u||Math.hypot(s-x,v-y)<30))continue
   if(occupied.length>Math.floor(w*h/21000)+7&&!mine)continue
   occupied.push([tx,y,l,x]);hover.push({t:tx,y,w:l,x,a})
   const color=focus?'#ffcd79':mine?'#6df5d9':major?'#f5d79f':'#bddee5'
   poi.draw(c,x,y,meta.symbol,meta.status,focus,mine)
   c.fillStyle=focus?'#54341beb':'#08131dbd'
   c.beginPath();c.roundRect(tx,y-11,l,22,4);c.fill()
   c.fillStyle=focus?color:major?'#fff5dc':'#d6e5e9';c.fillText(label,tx+7,y+.4)
  }
  if(activeFix&&aligned){
    const [x,y]=xy(activeFix),head=live.kurs
    c.save();c.translate(x,y)
    if(head!=null){
      c.rotate(Math.atan2(Math.sin(head*rad)*sx/Math.max(.001,at(activeFix.lat)),Math.cos(head*rad)*sy))
      c.strokeStyle='#c9fff4c4';c.lineWidth=1.5;c.setLineDash([6,6])
      c.beginPath();c.moveTo(0,-24);c.lineTo(0,-92);c.stroke();c.setLineDash([])
    }
    c.fillStyle='#66f2d924';c.strokeStyle='#94ffebaa';c.lineWidth=1;c.beginPath();c.arc(0,0,20,0,7);c.fill();c.stroke()
    c.fillStyle='#7dffe7';c.strokeStyle='#042824';c.lineWidth=2;c.beginPath()
    if(head!=null){c.moveTo(0,-16);c.lineTo(10,11);c.lineTo(0,6);c.lineTo(-10,11);c.closePath()}else c.arc(0,0,6,0,7)
    c.fill();c.stroke();c.restore()
  }
  c.restore()
  const unit=Math.max(.001,95/ppm),factor=10**Math.floor(Math.log10(unit)),meters=factor*([1,2,5,10].find(i=>unit/factor<=i)||10)
  e('scale').style.width=clamp(meters*ppm,30,200)+'px'
  e('scale').dataset.scale=metric(meters)
  const coord=(d,i)=>fmt(Math.abs(d),3)+'° '+compassLabels[lang][d<0?i+2:i]
  txt('coordinates',activeFix&&aligned?(local?'Δ ':'≈ ')+coord(activeFix.lat,0)+'   '+coord(wrap(activeFix.lon+offset),1):tr('Kartenzentrum')+'   '+coord(cy,0)+'   '+coord(cx,1))
  txt('mileage',metric(wasDemo?demoState.dist:dist))
  e('trailFit').disabled=!pts.length
  e('exportTrack').disabled=!past.length
  e('erase').disabled=!past.length
  e('whole').classList.toggle('active',span>=359)
 }

 function filtered(){return !!(e('poiKind').value||e('poiAccess').value)}
 function allowed(a){
  const k=e('poiKind').value,u=e('poiAccess').value,t=a.meta
  if(u&&t.status!==u)return false
  if(k==='special')return t.featured
  if(k==='fauna')return t.fauna
  if(k)return k===t.symbol
  return t.symbol!=='cave'||on('caves')
 }
 function refreshFilters(){
  const k=e('poiKind'),u=e('poiAccess'),pill=e('filterPill')
  pill.hidden=!filtered()
  let count=sites[world].filter(allowed).length
  txt('filterCount',count+' / '+sites[world].length+'   ·   '+worlds[world].name)
  pill.textContent=[k,u].filter(v=>v.value).map(v=>v.selectedOptions[0].textContent).join(' · ')+'   ×'
  e('layers').classList.toggle('active',filtered())
  e('listPOI').disabled=count===0
 }
 function resetFilters(){
  e('poiKind').value='';e('poiAccess').value=''
  refreshFilters();paintSoon()
 }
 function stored(n){
  if(n!==world)return
  e('myPoints').checked=true;e('infoPoint').hidden=true
  chosen=null;paintSoon()
 }
 function locate(a){
  if(a.meta.world!==world)choose(a.meta.world)
  if(e('layersPanel'))e('layersPanel').hidden=true
  chosen=a;locked=false;e('localOnly').checked=false;e('suggest').hidden=true
  e('placeQuery').value='';center(a[1],a[2],Math.min(span,a.meta.featured?113:58))
  const card=e('infoPoint'),t=a.meta
  card.hidden=false
  const head=el('div'),icon=el('i'),close=el('button','×')
  icon.innerHTML=poi.glyph(t.symbol);head.className='pinTitle'
  close.title=tr('Schließen');close.onclick=()=>{chosen=null;e('infoPoint').hidden=true;paintSoon()}
  head.append(icon,el('strong',a[0]),close)
  const info=el('span',poi.name(t.symbol)+'   ·   '+poi.state(t.status))
  info.style.color=poi.colors[t.status]
  card.replaceChildren(head,info,el('span',fmt(a[2],4)+'°   '+fmt(a[1],4)+'°'))
  if(basis()&&activeFix&&!local&&!wasDemo)card.append(el('span',tr('Entfernung')+' ≈ '+metric(poi.distance(world,activeFix.lon+offset,activeFix.lat,a))))
  if(t.fauna)card.append(el('span',L('Fauna verzeichnet|Отмечена фауна|Wildlife reported|Faune signalée|Fauna registrada')))
  if(t.featured)card.append(el('small',a[0]==='Crashed Javelin'?'UEES Flyssa   /   2862':'★ Community'))
  if(t.status!=='qt'){
    const near=poi.nearest(world,a[1],a[2])
    if(near)card.append(el('span',L('QT in der Nähe|Ближний QT|Nearby QT|QT proche|QT cercano')+' · '+near[0]+' · '+metric(near[1])))
  }
  if(worlds[world].mode!=='gas'&&!wasDemo){
    const btn=el('button',tr('Als Ziel speichern'))
    btn.id='keepSite';btn.onclick=()=>addAt(a[1],a[2],a)
    card.append(btn)
  }
 }
 function search(){
  let h=e('suggest'),q=e('placeQuery').value.trim().split(/\s+/).map(poi.norm).filter(Boolean)
  h.replaceChildren();e('infoPoint').hidden=true
  const results=q.length?poi.all.filter(a=>q.every(word=>a.meta.keys.includes(word))).sort((a,b)=>
    Number(b.meta.world===world)-Number(a.meta.world===world)||b.meta.featured-a.meta.featured):sites[world].filter(allowed)
  const distances=new Map()
  if(basis()&&activeFix&&!local&&!wasDemo){
    for(let a of results)if(a.meta.world===world)distances.set(a,poi.distance(world,activeFix.lon+offset,activeFix.lat,a))
    results.sort((a,b)=>(distances.get(a)??Infinity)-(distances.get(b)??Infinity))
  }
  if(!results.length)h.append(el('div',tr('Keine Treffer.')))
  const limit=q.length||!filtered()?120:results.length
  for(let a of results.slice(0,limit)){
    const t=a.meta,b=el('button'),v=el('div'),ic=el('i')
    ic.innerHTML=poi.glyph(t.symbol)
    v.append(el('strong',a[0]),el('small',worlds[t.world].name+'  ·  '+poi.state(t.status)+(distances.has(a)?'  ·  ≈ '+metric(distances.get(a)):'')+(t.fauna?'  ·  Fauna':'')))
    b.append(ic,v);b.onclick=()=>locate(a);h.append(b)
  }
  if(results.length>limit)h.append(el('div',limit+' / '+results.length+' · '+tr('Suche eingrenzen')))
  h.hidden=false;h.scrollTop=0
 }
 function addAt(lon,lat,a){
  if(wasDemo||on('localOnly')||worlds[world].mode==='gas')return notify(tr('Bitte eine Bodenkarte außerhalb der Demo wählen.'))
  closeMenus()
  const t=a?.meta
  editor(null,{body:world,map:{lon:+wrap(lon).toFixed(7),lat:+lat.toFixed(7)},name:a?.[0]||'',icon:t?.symbol||'pin',access:t?.status||'unknown',note:a?('Escobarium 1.0 · '+a[0]+(a[0]==='Crashed Javelin'?' · UEES Flyssa':'')):''})
 }
 function bindPlaces(){
  e('listPOI').onclick=()=>{closeMenus();e('placeQuery').value='';e('placeQuery').focus();search()}
  e('filterPill').onclick=resetFilters
  for(let id of ['poiKind','poiAccess'])e(id).onchange=()=>{
   chosen=null;e('infoPoint').hidden=true;e('labels').checked=true;e('localOnly').checked=false
   if(['fauna','cave'].includes(e('poiKind').value))e('caves').checked=true
   refreshFilters();paintSoon()
  }
  e('caves').addEventListener('change',()=>{if(!on('caves')&&['fauna','cave'].includes(e('poiKind').value))e('poiKind').value='';refreshFilters()})
  e('dropPin').onclick=()=>addAt(cx,cy)
  canvas.oncontextmenu=v=>{
   v.preventDefault();drag=null
   const x=v.offsetX,y=v.offsetY,w=canvas.clientWidth,h=canvas.clientHeight
   const a=hit(x,y)?.a
   if(a?.[5])return editor(a[5])
   if(a)return addAt(a[1],a[2],a.meta?a:chosen)
   const [sx,sy]=transform(w,h),lat=cy+(h/2-y)/sy
   if(Math.abs(lat)>90||(span>=359&&Math.abs(x-w/2)>180*sx))return notify(tr('Außerhalb der Karte.'))
   addAt(cx+(x-w/2)/sx,lat)
  }
 }

 function calibrate(){
  if(wasDemo||worlds[world].mode==='gas')return
  const fix=g.anchor?.name===world?g.anchor:null
  cal={name:world,fix,uid:rows[0]?.uid}
  txt('calTitle',worlds[world].name+' · '+tr('Ort zuordnen'))
  txt('calHint',L('Stehe direkt an einem bekannten Ort und gib /showlocation ein. Wähle genau diesen Ort. Δ zeigt nur den Nord-Süd-Abstand. Die Korrektur gilt für alle Bahnen dieser Welt.|Встань в известном месте и введи /showlocation. Выбери именно это место. Δ — разница только по широте. Поправка сдвигает все треки мира.|Enter /showlocation at a known landmark. Select that exact site. Δ is north-south distance only. The correction applies to all tracks on this world.|Saisissez /showlocation sur un site connu et sélectionnez-le. Δ est la distance nord-sud. Le réglage décale tous les tracés de ce monde.|Escribe /showlocation en un lugar conocido y elígelo. Δ es solo la distancia norte-sur. El ajuste desplaza todas las rutas de este mundo.'))
  e('calText').value='';e('calibration').showModal();fillCal()
 }
 const diff=a=>cal?.fix&&a?Math.abs(a[2]-cal.fix.lat)*rad*worlds[world].r:Infinity
 function fillCal(){
   const q=norm(e('calText').value),select=e('calList')
   select.replaceChildren()
   let a=sites[world].map((p,i)=>[i,p,diff(p)]).filter(([i,p])=>norm(p[0]).includes(q))
   if(cal.fix)a.sort((p,q)=>p[2]-q[2])
   for(let [i,p,d] of a.slice(0,120))select.add(new Option(p[0]+(cal.fix?' · Δ '+metric(d):''),i))
   select.selectedIndex=-1;calState()
 }
 function calState(){
   const fresh=cal?.fix&&cal.name===world&&cal.uid===rows[0]?.uid&&g.anchor&&g.age<90
   const sel=e('calList'),a=sel.selectedIndex<0?null:sites[world][+sel.value]
   e('calOK').disabled=!fresh||!a||diff(a)>2500
   e('calUndo').disabled=!Number.isFinite(st.mapPrefs?.[world])
   txt('calState',!fresh?tr('Neue Messung mit /showlocation erforderlich.'):a?'Δ '+metric(diff(a))+'   ·   max. 2,5 km':tr('Ort suchen'))
 }
 async function saveCal(reset){
   if(!reset&&e('calOK').disabled)return
   const value=reset?null:wrap(sites[world][+e('calList').value][1]-cal.fix.lon)
   try{
    if(!(await api({mapSetting:world,value,uid:cal.uid})).ok)throw Error()
    e('calibration').close();e('localOnly').checked=false;locked=!reset;setAuto(true);await call();paintSoon()
   }catch{notify(tr('Abruf oder Speichern fehlgeschlagen.'))}
 }
 function fitTrail(){
  const pts=wasDemo?demoState.pts:past
  if(!pts.length)return
  if(!basis()){e('localOnly').checked=true;basis()}
  e('tracks').checked=true;locked=false
  const x=pts[0][0];let mn=0,mx=0,lo=90,hi=-90
  for(let a of pts){let dx=wrap(a[0]-x);mn=Math.min(dx,mn);mx=Math.max(dx,mx);lo=Math.min(a[1],lo);hi=Math.max(a[1],hi)}
  let mid=(hi+lo)/2,f=Math.max(.06,at(mid))
  let v=Math.max(.26/f,(mx-mn)*1.5,(hi-lo)*canvas.clientWidth/canvas.clientHeight*1.6/f)
  center(x+(mn+mx)/2+offset,mid,v);update(st,live,g,wasDemo)
 }
 function flyTo(p){
  if(!p?.geo)return
  setAuto(false);switchTo(p.body);stored(p.body)
  e('localOnly').checked=false
  if(!basis()&&!p.map){e('localOnly').checked=true;basis()}
  locked=false;center(p.geo.lon+(p.map?0:offset),p.geo.lat,7)
 }
 function zoom(f,x,y){
  let w=canvas.clientWidth,h=canvas.clientHeight,[s,z]=transform(w,h)
  const next=clamp(span*f,.014,360)
  if(x!=null){locked=false;cx=wrap(cx+(x-w/2)*(1-next/span)/s);cy=clamp(cy-(y-h/2)*(1-next/span)/z,-89,89)}
  span=next;paintSoon()
 }
 function hit(x,y){return hover.find(p=>Math.abs(p.y-y)<13&&(Math.abs(p.x-x)<15||x>=p.t&&x<=p.t+p.w))}
 canvas.onwheel=ev=>{ev.preventDefault();zoom(ev.deltaY>0?1.26:1/1.26,ev.offsetX,ev.offsetY)}
 canvas.onpointerdown=v=>{if(v.button!==0)return;canvas.setPointerCapture(v.pointerId);drag=[v.clientX,v.clientY,cx,cy,...transform(canvas.clientWidth,canvas.clientHeight)]}
 canvas.onpointermove=v=>{
  if(!drag){canvas.style.cursor=hit(v.offsetX,v.offsetY)?'pointer':'grab';return}
  if(Math.hypot(v.clientX-drag[0],v.clientY-drag[1])>4){
   drag.moved=true;locked=false
   if(span>359)span=340
   center(drag[2]-(v.clientX-drag[0])/drag[4],drag[3]+(v.clientY-drag[1])/drag[5],span)
  }
 }
 canvas.onpointerup=v=>{
  if(v.button!==0)return
  if(drag&&!drag.moved){
   const p=hit(v.offsetX,v.offsetY)?.a
   if(p?.[5]&&!wasDemo)dest('select',{id:p[5].id})
   else if(p?.meta)locate(p)
   else if(p&&chosen)locate(chosen)
   else {e('infoPoint').hidden=true;chosen=null;paintSoon()}
  }drag=null
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.onkeydown=ev=>{
  if(['+','=','-','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(ev.key)){
   ev.preventDefault();locked=false
   if(ev.key.length===1)zoom(ev.key==='-'?1.4:1/1.4)
   else center(cx+(ev.key==='ArrowRight'?1:ev.key==='ArrowLeft'?-1:0)*span*.09,cy+(ev.key==='ArrowUp'?1:ev.key==='ArrowDown'?-1:0)*span*.05,Math.min(span,330))
  }
 }
 function closeMenus(ev){
   for(let [id,trigger] of [['layersPanel','layers'],['trackMenu','trackOpts'],['suggest','searchbar']])
     if(!ev||(!e(id).contains(ev.target)&&!e(trigger).contains(ev.target)))e(id).hidden=true
 }
 document.addEventListener('pointerdown',closeMenus)
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape')closeMenus()})
 function bind(){
  e('pick').onclick=picker;e('showLore').onclick=()=>brief(e('lore').hidden)
  e('plus').onclick=()=>zoom(.65);e('minus').onclick=()=>zoom(1/.65)
  e('layers').onclick=()=>{e('infoPoint').hidden=true;e('layersPanel').hidden=!e('layersPanel').hidden;refreshFilters()}
  e('trackOpts').onclick=()=>e('trackMenu').hidden=!e('trackMenu').hidden
  e('trailFit').onclick=fitTrail
  bindPlaces()
  e('placeQuery').oninput=e('placeQuery').onfocus=search
  e('placeQuery').onkeydown=ev=>{if(ev.key==='Enter')e('suggest').querySelector('button')?.click()}
  e('autoWorld').onclick=()=>{
   setAuto(!auto);if(auto&&current&&worlds[current])switchTo(current)
   update(st,live,g,wasDemo);paintSoon()
  }
  e('follow').onclick=()=>{
   if(!activeFix)return
   if(!basis()){e('localOnly').checked=true;basis()}
   if(!wasDemo)setAuto(true)
   locked=true;center(activeFix.lon+offset,activeFix.lat,clamp(85000/(worlds[world].r*rad*Math.max(.1,at(activeFix.lat))),2,45));update(st,live,g,wasDemo)
  }
  e('whole').onclick=()=>{locked=false;center(0,0,360)}
  for(let k of ['labels','caves','grid','tracks','myPoints','localOnly'])e(k).onchange=()=>{
   if(k==='caves'&&on(k))e('labels').checked=true
   if(k==='localOnly'){e('infoPoint').hidden=true;initial();if(on(k)&&past.length)fitTrail()}
   update(st,live,g,wasDemo);paintSoon()
  }
  e('calTrigger').onclick=()=>{closeMenus();calibrate()}
  e('calText').oninput=fillCal;e('calList').onchange=calState
  e('calOK').onclick=()=>saveCal(false);e('calUndo').onclick=()=>saveCal(true)
  we.oninput=paintSoon;we.onchange=()=>we.value=width()
  e('oreHere').onclick=()=>{lookup.filter(world);page(2)}
  e('importTrack').onclick=()=>{closeMenus();e('loadTrack').click()}
  e('loadTrack').onchange=loadFile
  e('exportTrack').onclick=saveFile
  e('erase').onclick=clear
  new ResizeObserver(paintSoon).observe(canvas)
  switchTo(world,true);setAuto(true)
 }
 function saveFile(){
  closeMenus()
  if(!past.length||wasDemo)return
  if(last!==st.history?.[world]?.[1])return notify(tr('Spuren werden geladen.'))
  const a=el('a')
  let data={format:'Strudel-LL-2',world,points:past,width:width(),offset:st.mapPrefs?.[world]??null}
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='Strudel-'+world+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 function legacy(a){
  const o=a.geo
  if(!o||!Object.hasOwn(worlds,o.name)||![o.r,o.lat,o.lon,o.x,o.y].every(Number.isFinite)||Math.abs(o.r-worlds[o.name].r)>1||Math.abs(o.lat)>90||Math.abs(o.lon)>180)throw Error()
  let prev=null
  return {world:o.name,points:a.points.map(p=>{
    if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw Error()
    const x=p[0]-o.x,y=p[1]-o.y,r=Math.hypot(x,y),alpha=r/o.r,phi=o.lat*rad
    if(alpha>Math.PI)throw Error()
    const s=Math.sin(phi),c=Math.cos(phi),f=r?Math.sin(alpha)/r:0,b=Math.cos(alpha)
    const lat=Math.asin(clamp(b*s+y*f*c,-1,1))/rad,lon=wrap(o.lon+Math.atan2(x*f,b*c-y*f*s)/rad)
    let d=(!prev||p[2]&2)?0:Math.hypot(p[0]-prev[0],p[1]-prev[1])
    prev=p;return [lon,lat,p[2],d]
  })}
 }
 async function loadFile(ev){
  const file=ev.target.files[0];ev.target.value=''
  if(!file||wasDemo)return
  try{
   if(file.size>15*1024*1024)throw Error()
   let a=JSON.parse(await file.text())
   if(a.demo||!Array.isArray(a.points)||!a.points.length||a.points.length>250000)throw Error()
   if(a.format==='Strudel-EN-1')a=legacy(a)
   else if(a.format!=='Strudel-LL-2')throw Error()
   if(!Object.hasOwn(worlds,a.world)||worlds[a.world].mode==='gas')throw Error()
   if(!confirm(worlds[a.world].name+' · '+a.points.length+'  —  '+tr('Spur hinzufügen?')))return
   const reply=await api({trail:'import',world:a.world,points:a.points})
   if(reply.error==='active')return notify(tr('Erfassung zuerst ausschalten.'))
   if(reply.error)throw Error()
   if(Number.isFinite(a.width)&&a.width>=0&&a.width<=50000)we.value=a.width
   choose(a.world);await call()
   const toFit=a.world
   function fitWhenReady(){if(world!==toFit||wasDemo)return;if(last&&last===st.history?.[world]?.[1])fitTrail();else if(pending)setTimeout(fitWhenReady,100)}
   setTimeout(fitWhenReady,150)
  }catch{notify(tr('Spurdatei ungültig.'))}
 }
 async function clear(){
  closeMenus();if(wasDemo||!past.length)return
  if(activeFix)return notify(tr('Erfassung zuerst ausschalten.'))
  if(!confirm(worlds[world].name+' · '+tr('Flugbahnen löschen')+'?'))return
  try{
   const n=world,r=await api({trail:'clear',world,rev:[generation,last]})
   if(r.error)throw Error()
   if(n===world){past=[];dist=0;generation=r.generation;last=0;revision++;pending=false;paintSoon()}
   await call()
  }catch{notify(tr('Abruf oder Speichern fehlgeschlagen.'))}
 }
 window.addEventListener('DOMContentLoaded',bind)
 return {stored,update,markDirty:paintSoon,relabel,goPoint:flyTo,startDemo:demoStart,demo:demoFrame,choose,view:()=>world}
})()
