// Escobarium 1.0 • map symbols and community catalogue
const poi=(()=>{
 const icons={
 pin:['Markierung|Метка|Pin|Repère|Marca','#78f7d8','M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z M9 9a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
 star:['Besonderer Ort|Особое место|Landmark|Site remarquable|Lugar especial','#ffda7c','M12 2l3 7 7 .3-5.3 5.2 1.6 7-6.3-3.7-6.3 3.7 1.6-7L2 9.3 9 9Z'],
 ore:['Bergbau|Добыча|Mining|Extraction|Minería','#67f2bb','M2 9l5-6h10l5 6-10 12Z M2 9h20M12 21 8 9l3-6m1 18 4-12-3-6'],
 cave:['Höhle|Пещера|Cave|Grotte|Cueva','#f5c074','M1 20 7 5l6-3 5 5 5 13h-7l-2-8-3-1-3 9Z'],
 onyx:['Onyx|Оникс|Onyx|Onyx|Onyx','#d5a5ff','M12 1 22 7v11l-10 5-10-5V7Z M2 7l10 6 10-6 M12 13v10 M7 4l10 6'],
 lab:['Drogenlabor|Нарколаборатория|Drug lab|Labo clandestin|Laboratorio de drogas','#ff94ba','M8 2h8M10 2v7L3 20q0 2 3 2h12q3 0 3-2L14 9V2M7 14h10'],
 stash:['Versteck|Тайник|Stash house|Cache|Escondite','#f59ada','M3 8h18v13H3Z M6 8V4h12v4M3 13h18M10 13v3h4v-3'],
 river:['Fluss|Река|River|Rivière|Río','#7ecfff','M2 6q3-4 7 0t7 0t6 0M2 12q3-4 7 0t7 0t6 0M2 18q3-4 7 0t7 0t6 0'],
 wreck:['Wrack|Обломки|Wreck|Épave|Pecio','#ff997e','M2 14l10-10 10 10-4 3-6-4-6 4Z M3 21l5-1m4 0 3 1m4-1h2'],
 ruin:['Ruine / Bunker|Руины / бункер|Ruin / bunker|Ruines / bunker|Ruinas / búnker','#ffc779','M2 20V9l4-4h12l4 4v11ZM8 20v-8h8v8M6 9h12'],
 site:['Station / Ort|База / точка|Location|Lieu|Lugar','#bfe4ef','M12 2 22 12 12 22 2 12Z M9 12h6M12 9v6'],
 alert:['Gefahr|Опасность|Hazard|Danger|Peligro','#ff7975','M12 2 23 21H1Z M12 8v6m0 3v1']
 }
 const statuses={qt:'QT-Marker|QT-маяк|QT marker|Balise QT|Baliza QT',manual:'Ohne QT|Без QT|No QT|Sans QT|Sin QT',mixed:'QT widersprüchlich|Данные QT расходятся|Conflicting QT data|Données QT contradictoires|Datos QT contradictorios',unknown:'QT unbekannt|QT неизвестно|QT unknown|QT inconnu|QT desconocido'}
 const mark={qt:'◆',manual:'⊘',mixed:'!',unknown:'?'}
 const colors={qt:'#74f7db',manual:'#fbc278',mixed:'#ff9c99',unknown:'#b4c6cf'}
 const extra={cave:'höhle hoehle cave пещера grotte cueva',onyx:'onyx asd facility onix оникс',river:'fluss fluß flüsse fluesse river flusslauf река río rivière',wreck:'wrack schiffswrack wreck crash обломки',lab:'narco narkolabor narcolabor narcolaboratorien drogenlabor drug lab нарколаборатория',stash:'stash versteck lager',ruin:'ruine bunker',ore:'mine mining bergbau erz',star:'besonderer ort community'}
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/ß/g,'ss').replace(/[^\p{L}\p{N}]/gu,'')
 const paths={}
 for(let k in icons)paths[k]=new Path2D(icons[k][2])
 const all=[]
 for(let b in sites){
  sites[b].forEach((a,i)=>{
   let [symbol,status,featured,fauna]=markerData[b][i]
   const aliases=a[0]==='Crashed Javelin'?'UEES Flyssa Javelin Crash Jevelin Javellin':a[0]==='Jumptown'?'JT':a[0]==="Whistler's Crypt"?'Whistlers Crypt':''
   a.meta={symbol,status,featured,fauna,world:b,keys:norm([a[0],aliases,b,a[3],extra[symbol]||'',featured?'community highlight':'',fauna?'fauna tiere':''].join(' '))}
   all.push(a)
  })
 }
 function name(k){return L(icons[k]?.[0]||icons.pin[0])}
 function state(k){return mark[k]+' '+L(statuses[k])}
 function glyph(k){
  const [title,color,d]=icons[k]||icons.pin
  return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="'+color+'" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
 }
 function draw(c,x,y,k,status,focus,mine){
  const size=focus?14:mine?13:11,col=icons[k]?.[1]||icons.pin[1]
  c.save();c.translate(x,y)
  c.beginPath();c.arc(0,0,size,0,Math.PI*2);c.fillStyle='#061521f5';c.fill()
  c.lineWidth=focus?2:1.2;c.strokeStyle=focus?'#ffcd79':mine?'#68ffdc':col+'a6';c.stroke()
  c.save();c.scale(size/16,size/16);c.translate(-12,-12);c.strokeStyle=col;c.lineWidth=2.2;c.lineJoin=c.lineCap='round';c.stroke(paths[k]||paths.pin);c.restore()
  if(status&&status!=='unknown'){
   c.translate(size*.78,-size*.78)
   c.fillStyle='#05131e';c.strokeStyle=colors[status];c.lineWidth=1.6
   if(status==='qt'){c.fillStyle=colors.qt;c.beginPath();c.moveTo(0,-5);c.lineTo(5,0);c.lineTo(0,5);c.lineTo(-5,0);c.closePath();c.fill();c.strokeStyle='#071720';c.stroke()}
   else {c.beginPath();c.arc(0,0,4.6,0,Math.PI*2);c.fill();c.stroke();c.beginPath()
    if(status==='manual'){c.moveTo(-3,3);c.lineTo(3,-3)}
    else{c.moveTo(0,-2);c.lineTo(0,0);c.moveTo(0,2);c.lineTo(0,2.2)}
    c.stroke()}
  }
  c.restore()
 }
 function distance(b,x,y,a){
  const rad=Math.PI/180
  return 2*worlds[b].r*Math.asin(Math.min(1,Math.hypot(Math.sin((y-a[2])*rad/2),Math.sqrt(Math.max(0,Math.cos(y*rad)*Math.cos(a[2]*rad)))*Math.sin((x-a[1])*rad/2))))
 }
 function nearest(b,x,y){
  let best=null,dd=Infinity
  for(const a of sites[b]){
   if(a.meta.status!=='qt')continue
   const d=distance(b,x,y,a)
   if(d<dd){best=a;dd=d}
  }
  return best?[best[0],dd]:null
 }
 function init(){
   const select=(id,labels)=>{
    const x=$(id),v=x.value
    x.replaceChildren(...Object.entries(labels).map(([k,val])=>new Option(val,k)))
    if(Object.hasOwn(labels,v))x.value=v
   }
   const opts=Object.fromEntries(Object.keys(icons).map(k=>[k,name(k)])),routes=Object.fromEntries(Object.keys(statuses).map(k=>[k,state(k)]))
   select('symbol',opts)
   select('access',{unknown:routes.unknown,manual:routes.manual,qt:routes.qt,mixed:routes.mixed})
   delete opts.pin;delete opts.alert
   select('poiKind',{'':L('Alle Kategorien|Все категории|All categories|Toutes catégories|Todas las categorías'),special:'★ Community',fauna:L('Höhlen mit Fauna|Пещеры с фауной|Wildlife caves|Grottes avec faune|Cuevas con fauna'),...opts})
   select('poiAccess',{'':L('Alle Anflugarten|Все способы|All approaches|Tous les accès|Todos los accesos'),...routes})
   $('symbol').onchange=()=>$('pinGlyph').innerHTML=glyph($('symbol').value)
   $('symbol').onchange()
 }
 return {name,state,glyph,draw,colors,all,norm,distance,nearest,init}
})()
