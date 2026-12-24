'use strict'
const $=id=>document.getElementById(id),txt=(id,s)=>$(id).textContent=s,fmt=(v,n=1)=>v==null?'—':Number(v).toLocaleString(locale(),{minimumFractionDigits:n,maximumFractionDigits:n}),el=(tag,s='')=>{let x=document.createElement(tag);x.textContent=s;return x},secs=[...document.querySelectorAll('main > section[data-name]')],nav=document.querySelector('nav')
const L=s=>s.split('|')[lang]||s.split('|')[0]
const iconPaths={
 compass:'M12 2 A10 10 0 1 0 12.01 2 M16.5 7.5 14 14 7.5 16.5 10 10 Z',
 pin:'M12 22S4.5 14.5 4.5 9.5a7.5 7.5 0 1 1 15 0C19.5 14.5 12 22 12 22Z M9.5 9.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
 gem:'M2 9l5-6h10l5 6-10 12Z M2 9h20M12 21 8 9l4-6 4 6-4 12',
 chip:'M5 5h14v14H5Z M9 9h6v6H9Z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 info:'M12 2a10 10 0 1 1-.01 0M12 11v6 M12 7v.5',
 follow:'M3 12h4m10 0h4M12 3v4m0 10v4M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 down:'M6 9l6 6 6-6',plus:'M4 12h16M12 4v16',minus:'M4 12h16',full:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
 globe:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 layers:'M2 7l10-5 10 5-10 5Z M2 12l10 5 10-5M2 17l10 5 10-5',
 search:'M3 10a7 7 0 1 0 14 0 7 7 0 0 0-14 0M15 15l6 6',
 track:'M4 7a2 2 0 1 0 .1 0 M18 14a2 2 0 1 0 .1 0M6 9h10a3 3 0 0 0 0-6h-5M18 18H9a3 3 0 0 1 0-6h4',
 dots:'M4 12h1m6.5 0h1m6.5 0h1',play:'M6 4l13 8-13 8Z',signal:'M5 19v-3m5 3V12m5 7V8m5 11V4',
 list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',x:'M5 5l14 14M19 5 5 19'
}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='dots'?3:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+iconPaths[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(x=>{x.innerHTML=icon(x.dataset.icon);if(x.title&&!x.hasAttribute('aria-label'))x.setAttribute('aria-label',x.title)})
function notify(s){$('notice').querySelector('p').textContent=s;if(!$('notice').open)$('notice').showModal()}
document.querySelectorAll('.x').forEach(b=>b.onclick=()=>b.closest('dialog').close())
let rows=[],rev=-1,stop=false,demo=false,latest={},waitLive=false,uid='',book={points:[],selected:''},folderID='',editing='',changing=false,gCheck=null
const pageIcons=['compass','pin','gem','chip']
function page(i){
 secs.forEach((s,j)=>{s.hidden=i!==j;nav.children[j]?.classList.toggle('active',i===j)})
 $('status').classList.toggle('active',i===4)
 if(i===1)showPoints()
 if(i===0){atlas.markDirty();if(latest.status)render(latest)}
 if(i===2)lookup.openOre()
 if(i===3)lookup.openPart()
 window.scrollTo(0,0)
}
secs.slice(0,4).forEach((s,i)=>{const b=el('button');b.innerHTML=icon(pageIcons[i]);b.append(el('span',tr(s.dataset.name)));b.onclick=()=>page(i);nav.append(b)})
function ctx(id){let c=$(id),r=Math.min(2,devicePixelRatio);let w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}let g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);return [g,w,h]}
const metric=v=>v==null?'—':v>=1000?fmt(v/1000,v>=100000||v%1000===0?0:1)+' km':fmt(v,0)+' m'
function line(a,b){let l=el('div');l.className='line';l.append(el('span',a),b instanceof Node?b:el('strong',b));return l}
async function api(a){let res=await fetch(location.pathname,{method:'POST',body:JSON.stringify(a)});if(!res.ok)throw Error();return res.json()}

function dial(h,turn){
 let [g,w]=ctx('ring');if(!w)return;g.translate(w/2,w/2);g.scale(w/500,w/500)
 function arc(r,a,b,c,l){g.beginPath();g.arc(0,0,r,a,b);g.strokeStyle=c;g.lineWidth=l;g.stroke()}
 let v=g.createRadialGradient(-46,-100,0,0,0,238);v.addColorStop(0,'#172832');v.addColorStop(.74,'#0e1c25');v.addColorStop(.94,'#10212a');v.addColorStop(1,'#1b3947')
 g.fillStyle=v;g.beginPath();g.arc(0,0,236,0,7);g.fill()
 arc(242,0,7,'#8dccf655',1);arc(236,0,7,'#b3d5eb88',1);arc(164,0,7,'#88c3e747',1)
 arc(156,0,7,'#030911',7);arc(156,0,7,'#3a5973',1)
 if(h==null)h=0
 g.textAlign='center';g.textBaseline='middle'
 for(let i=0;i<360;i+=2){g.save();let t=(i-(h||0))*Math.PI/180;g.rotate(t);g.fillStyle=i%10?'#60809d':'#d7efff';g.fillRect(-.85,-226,1.7,i%10?7:17)
 if(!(i%30)){g.translate(0,-188);g.rotate(-t);g.font=i%90?'15px Arial':'bold 22px Arial';g.fillStyle=i%90?'#acc5da':'#b4f7e9';g.fillText(compassLabels[lang][i/90]||i,0,0)}g.restore()}
 g.shadowColor='#56dfc2';g.shadowBlur=15;arc(237,-1.85,-1.29,'#59e0c3',3);g.fillStyle='#b8f5ff';g.beginPath();g.moveTo(-9,-238);g.lineTo(9,-238);g.lineTo(0,-211);g.fill()
 if(turn!=null){
    let a=turn*Math.PI/180
    g.shadowColor='#ffc579';g.shadowBlur=10;g.strokeStyle='#ffca81';g.lineWidth=4
    g.beginPath();g.arc(0,0,234,-Math.PI/2,a-Math.PI/2,turn<0);g.stroke()
    g.rotate(a);g.fillStyle='#ffca81';g.beginPath();g.moveTo(0,-248);g.lineTo(11,-230);g.lineTo(0,-209);g.lineTo(-11,-230);g.closePath();g.fill()
 }
}
function table(){
 txt('note',rows.length+tr(' Messungen · neueste 100 angezeigt'))
 let body=document.querySelector('tbody');body.replaceChildren()
 for(let r of rows.slice(0,100)){let rowEl=body.insertRow();for(let x of [new Date(r.zeit).toLocaleTimeString(locale()),r.body||'—',tr(r.quelle),fmt(r.kurs),r.x,r.y,r.z])rowEl.insertCell().textContent=x}
}
$('watch').onchange=e=>call({watch:e.target.checked})
$('exit').onclick=()=>{if(confirm(tr('Dienst beenden und Messungen im Speicher löschen?'))){stop=true;call({stop:true});document.body.textContent=tr('Dienst beendet. Fenster schließen.')}}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('clear').onclick=()=>{if(confirm(tr('Alle Messungen löschen?')))call({clear:true})}
$('add').onclick=async()=>{if(await call({point:$('point').value}))$('point').value='';else alert(tr('Bitte die vollständige Coordinates-Zeile einfügen.'))}
$('save').onclick=()=>{
 if(!rows.length)return alert(tr('Noch keine Messungen.'))
 let cols='zeit quelle x y z delta ort schiff frame utc_ms alter_ms kurs tempo hoehe radar vertikal body'.split(' ')
 let csv=[cols.join(';'),...rows.slice().reverse().map(r=>cols.map(k=>{
 let v=r[k]??'';if(typeof v=='number'||['x','y','z'].includes(k))return String(v).replace('.',',')
 return '"'+v.replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'}).join(';'))].join('\r\n')
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='Strudel-'+Date.now()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}

$('more').onclick=()=>$('measure').showModal()
$('close').onclick=()=>$('measure').close()
$('cancel').onclick=()=>$('savePlace').close()
async function dest(op='read',extra={}){
 let data
 changing=true
 try{data=await api({dest:op,...extra})}catch{return false}finally{changing=false}
 if(data.error){alert(tr(data.error));return false}
 book=data
 atlas.markDirty();let choices=$('target'),saved=$('saved')
 choices.replaceChildren(new Option(tr('Ziel auswählen'),''));saved.replaceChildren()
 for(let p of book.points){
    choices.add(new Option((p.folder?pathFor(p.folder)+' / ':'')+p.name+' · '+p.body,p.id))
 }
 choices.value=data.selected
 showPoints()
 return true
}
function showPoints(){
 drawFolders()
 let q=$('search').value.toLowerCase(),saved=$('saved');saved.replaceChildren()
 for(let p of book.points.filter(p=>q?([p.name,p.body,p.system,p.note,pathFor(p.folder)].join(' ').toLowerCase().includes(q)):(p.folder||'')===folderID)){
 let entry=el('article',''),title=el('strong',p.name),buttons=el('div','');buttons.className='row'
 let select=el('button',book.selected===p.id?tr('Aktives Ziel'):tr('Anfliegen'));select.className='accent'
 select.onclick=async()=>{if(await dest('select',{id:p.id})){demo=false;render(latest);atlas.goPoint(p);page(0)}}
 let edit=el('button',tr('Bearbeiten'));edit.onclick=()=>editor(p)
 let del=el('button',tr('Löschen'));del.onclick=()=>{if(confirm('„'+p.name+tr('“ löschen?')))dest('remove',{id:p.id})}
 buttons.append(select,edit,del)
 let desc=el('div',''),symbol=el('i');symbol.innerHTML=poi.glyph(p.icon||'pin');title.prepend(symbol);title.className='pinTitle'
 desc.append(title,el('small',p.system+' / '+p.body+' · '+new Date(p.zeit).toLocaleString(locale())),el('code',p.map?tr('Kartenpunkt')+'   '+fmt(p.map.lat,5)+'°  '+fmt(p.map.lon,5)+'°':'X '+p.x+'   Y '+p.y+'   Z '+p.z),el('em',poi.name(p.icon||'pin')+' · '+poi.state(p.access||'unknown')))
 if(p.note)desc.append(el('p',p.note));if(q)desc.append(el('small',pathFor(p.folder)));entry.className='line';entry.append(desc,buttons);saved.append(entry)
 }
 if(!saved.children.length)txt('saved',q?tr('Keine Treffer.'):tr('Noch keine Punkte in diesem Ordner. Im Cockpit /showlocation erfassen und Punkt speichern.'))
}
$('search').oninput=showPoints
$('backup').onclick=()=>{let a=el('a','');a.href=URL.createObjectURL(new Blob([JSON.stringify({...book,points:book.points.map(({geo,...r})=>r)},null,2)],{type:'application/json'}));a.download='Ziele.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('target').onchange=async()=>{if(!await dest('select',{id:$('target').value}))$('target').value=book.selected;else atlas.markDirty()}
$('pin').onclick=()=>{
 if(!rows[0]||!latest.nav?.geo||latest.nav?.issue||latest.nav?.age>60)return alert(message(latest.nav?.issue)||tr('Neue Messung mit /showlocation erforderlich.'))
 uid=rows[0].uid;txt('placeInfo',rows[0].body+'  ·  '+new Date(rows[0].zeit).toLocaleString(locale())+' · XYZ in m   '+[rows[0].x,rows[0].y,rows[0].z].join('  ·  '))
 editor(null)
}
function pathFor(id){
 let a=[],seen=new Set()
 while(id&&!seen.has(id)){seen.add(id);let x=(book.folders||[]).find(f=>f.id==id);if(!x)break;a.unshift(x.name);id=x.parent}
 return a.join(' / ')||tr('Meine Punkte')
}
function ordered(){
 return [{id:'',name:tr('Meine Punkte')},...(book.folders||[]).slice().sort((a,b)=>pathFor(a.id).localeCompare(pathFor(b.id),locale()))]
}
function drawFolders(){
 $('folders').replaceChildren()
 for(let f of ordered()){
  let b=el('button',(f.id?'▸ ':'')+f.name+'  ·  '+book.points.filter(p=>(p.folder||'')===f.id).length)
  b.title=pathFor(f.id);b.style.paddingLeft=(9+(f.id?pathFor(f.id).split(' / ').length*15:0))+'px'
  if(f.id===folderID)b.className='active'
  b.onclick=()=>{folderID=f.id;$('search').value='';showPoints()}
  $('folders').append(b)
 }
 txt('path',$('search').value?tr('Alle Suchergebnisse'):pathFor(folderID))
 $('renameDir').hidden=$('removeDir').hidden=!folderID
}
function picker(id){$('folder').replaceChildren(...ordered().map(f=>new Option(pathFor(f.id),f.id)));$('folder').value=id}
let mapDraft=null
function editor(p,m=null){
 mapDraft=m
 $('saveOnly').hidden=!!p
 $('symbol').value=p?.icon||m?.icon||'pin'
 $('access').value=p?.access||m?.access||'unknown'
 $('symbol').onchange()
 $('mapRef').hidden=!m
 if(m){
   const b=m.body,l=m.map,near=poi.nearest(b,l.lon,l.lat)
   txt('mapRef',worlds[b].name+'   ·   '+fmt(l.lat,5)+'°   '+fmt(l.lon,5)+'°'+(near&&near[1]>50?'\n'+L('QT in der Nähe|Ближний QT|Nearby QT|QT proche|QT cercano')+'  ·  '+near[0]+'  ·  '+metric(near[1]):''))
 }
 editing=p?.id||''
 document.querySelector('#form h2').textContent=p?tr('Punkt bearbeiten'):tr('Punkt speichern')
 document.querySelector('#form small').textContent=m?'Escobarium 1.0  /  '+tr('Kartenpunkt'):p?tr('Punktedatenbank'):tr('Letzte Messung')
 $('placeInfo').hidden=$('groundOnly').hidden=!!p||!!m
 $('mark').value=p?.name||m?.name||'';$('annotation').value=p?.note||m?.note||'';picker(p?p.folder||'':folderID)
 txt('commit',p?tr('Änderungen speichern'):tr('Speichern und auswählen'))
 $('savePlace').showModal();$('mark').focus()
}
async function createFolder(inForm){
 let folder=inForm?$('folder').value:folderID
 let name=prompt(tr('Neuer Ordner unter „')+pathFor(folder)+'“')
 if(!name?.trim())return
 if(await dest('folder',{name,folder})){
  let id=book.folders.at(-1).id
  if(inForm)picker(id)
  else{folderID=id;$('search').value='';showPoints()}
 }
}
$('newsub').onclick=()=>createFolder(true);$('newFolder').onclick=()=>createFolder(false)
$('renameDir').onclick=()=>{let name=prompt(tr('Neuer Ordnername'),book.folders.find(f=>f.id===folderID).name);if(name)dest('relabel',{id:folderID,name})}
$('removeDir').onclick=async()=>{let f=book.folders.find(x=>x.id===folderID);if(confirm(tr('Leeren Ordner löschen?'))&&await dest('drop',{id:folderID})){folderID=f.parent;showPoints()}}
$('form').onsubmit=async e=>{
 e.preventDefault()
 let folder=$('folder').value
 if(await dest(editing?'rename':mapDraft?'map':'save',{...mapDraft,id:editing,uid,name:$('mark').value,note:$('annotation').value,folder,icon:$('symbol').value,access:$('access').value,choose:e.submitter!==$('saveOnly')})){
 if(mapDraft)atlas.stored(mapDraft.body)
 folderID=folder;$('search').value='';showPoints();$('savePlace').close()
 }
}

let sent=0,rendered=0
async function call(a={}){
 const id=++sent
 try{
  let s=await api({rev,...a})
  if(!s.status)throw Error()
  if(!stop&&id>rendered){
    rendered=id;render(s)
    if(waitLive&&s.status==='Live'){waitLive=false;page(0)}
  }
  return s.ok
 }catch(err){if(stop)return false;if(id>=rendered){demo=false;render({status:'Offline',live:{}})}return false}
}
$('link').onclick=async()=>{let pw=$('pw').value.trim();$('pw').value='';if(pw){waitLive=true;demo=false;await call({pw})}else $('pw').focus()}
$('pw').onkeydown=ev=>{if(ev.key==='Enter')$('link').click()}
$('status').onclick=()=>page($('system').hidden?4:0)
$('preview').onclick=()=>{demo=true;atlas.startDemo();page(0)}
$('off').onclick=()=>{demo=false;waitLive=false;call({pw:''})}
$('back').onclick=()=>{demo=false;render(latest)}
$('match').onclick=()=>{$('slider').value=Math.round(atlas.demo().nav.bearing)%360;render(latest)}
$('slider').oninput=()=>render(latest)
function render(s){
 latest=s
 if(s.status==='Live'||s.watch)demo=false
 const stale=s.status==='Live'&&s.age>1000
 const sim=demo?atlas.demo():null
 const d=sim?.live||(stale?{}:s.live||{}),g=sim?.nav||s.nav||{}
 const stat=stale?tr('Veraltet'):tr(s.status)
 $('cockpit').classList.toggle('demo',demo)
 $('status').classList.toggle('connected',s.status==='Live'&&!stale)
 txt('status',s.status==='Live'&&!stale?'Live':s.status==='Getrennt'?tr('Verbinden'):tr('System'))
 txt('message',stat);txt('debug',JSON.stringify(s.live,null,2))
 $('watch').checked=!!s.watch
 if(s.rows){rows=s.rows;rev=s.rev;table()}
 if(!s.nav&&s.status==='Offline')rev=-1
 if(!demo&&g.selected!=null&&g.selected!==$('target').value){
    if(!changing&&gCheck!==g.selected){gCheck=g.selected;dest()}
 }else gCheck=null
 atlas.update(s,d,g,demo)
 if(secs[0].hidden)return
 $('target').hidden=demo;$('sampleName').hidden=!demo;$('tools').hidden=demo;$('demoTools').hidden=!demo
 $('preview').hidden=!!s.watch||s.status==='Live';$('pin').disabled=demo||!g.geo||g.age>60
 txt('source',demo?'DEMO':s.status==='Getrennt'?tr('Flugmonitor'):stat+(d.frame!=null?'  ·  '+s.age+' ms':''))
 txt('ship',d.schiff||L('Kein Schiff|Нет корабля|No ship|Aucun vaisseau|Sin nave'))
 txt('speed',fmt(d.tempo,0));txt('agl',fmt(d.radar,0));txt('course',d.kurs==null?'—':String(Math.round((d.kurs%360+360)%360)%360).padStart(3,'0')+'°')
 const turn=g.turn!=null&&d.kurs!=null
 txt('direction',turn?(Math.abs(g.turn)<.75?tr('Kurs halten'):(g.turn>0?'↷ ':'↶ ')+fmt(Math.abs(g.turn),0)+'° '+(g.turn>0?tr('rechts'):tr('links'))):(d.kurs==null?tr('Kein Kurs'):[tr('Nord'),tr('Nordost'),tr('Ost'),tr('Südost'),tr('Süd'),tr('Südwest'),tr('West'),tr('Nordwest')][(Math.round(d.kurs/45)+8)%8]))
 $('direction').classList.toggle('go',turn);dial(d.kurs,turn?g.turn:null)
 txt('range',metric(g.distance));txt('goal',g.bearing==null?'—':fmt(g.bearing)+'°')
 txt('diff',g.height==null?'—':(g.height>0?'+':'')+fmt(g.height,0)+' m')
 txt('age',g.age==null?'—':elapsed(Math.floor(g.age)))
 let advice=message(g.hint)||L('Geschätzt aus dem Vorwärtsflug. Mit /showlocation korrigieren.|Оценка по курсу. Уточни через /showlocation.|Estimated from forward flight. Refresh with /showlocation.|Estimation en vol avant. Actualisez avec /showlocation.|Estimación en vuelo frontal. Actualiza con /showlocation.')
 if(demo)advice=L('Simulation auf Terminus. Die goldene Raute zeigt zum Ziel.|Демо на Терминусе. Золотой ромб указывает цель.|Terminus simulation. The gold diamond points to the target.|Simulation sur Terminus. Le losange doré indique la cible.|Simulación en Terminus. El rombo dorado indica el destino.')
 else if(!s.nav)advice=tr('Lokaler Dienst nicht erreichbar.')
 else if(s.status!=='Live'||stale)advice=L('Verbinde Star Citizen für die automatische Kartenwahl.|Подключи Star Citizen для автовыбора карты.|Connect Star Citizen to switch maps automatically.|Connectez Star Citizen pour changer de carte automatiquement.|Conecta Star Citizen para cambiar de mapa automáticamente.')
 else if(d.qt)advice=L('Quantumsprung · Aufzeichnung pausiert|Квантовый прыжок · запись приостановлена|Quantum travel · tracking paused|Saut quantique · tracé suspendu|Salto cuántico · registro pausado')
 else if(!s.watch)advice=L('Aktiviere die Erfassung und gib am Boden /showlocation ein.|Включи запись и введи /showlocation у поверхности.|Enable capture and enter /showlocation near the ground.|Activez la capture et saisissez /showlocation au sol.|Activa la captura e introduce /showlocation cerca del suelo.')
 else if(g.mismatch)advice='XYZ ≠ '+tr('Telemetrie')+' · /showlocation'
 else if(g.issue&&rows[0])advice=message(g.issue)
 else if(g.geo&&g.age>=150)advice=L('Bitte erneut /showlocation eingeben. Die Schätzung endet in|Повтори /showlocation. Расчёт остановится через|Repeat /showlocation. Tracking pauses in|Relancez /showlocation. Pause du tracé dans|Repite /showlocation. La estimación se pausa en')+' '+Math.ceil(180-g.age)+' s'
 if(s.storageError)advice=L('Speicherfehler. Schreibrechte und lokale Dateien prüfen.|Ошибка записи. Проверь права и файлы.|Storage error. Check permissions and local files.|Erreur de stockage. Vérifiez les fichiers locaux.|Error de almacenamiento. Revisa los archivos.')
 $('advice').classList.toggle('warn',!!s.storageError||!!g.mismatch||!!(g.geo&&g.age>=150))
 txt('advice',advice)
}
function refreshLang(){
 secs.slice(0,4).forEach((s,j)=>nav.children[j].querySelector('span').textContent=tr(s.dataset.name))
 if($('target').options.length)$('target').options[0].textContent=tr('Ziel auswählen')
 txt('connHelp',L('Die Karte folgt der Ortsmeldung. Für Flugbahnen nach dem Verbinden die Erfassung aktivieren und im Spielchat /showlocation eingeben. Die Flugbahnen bleiben lokal gespeichert.|Карта следует за местоположением. Включи запись и введи /showlocation в чате. Треки сохраняются на ПК.|The map follows location data. Enable capture and enter /showlocation in chat. Tracks are saved locally.|La carte suit votre position. Activez la capture et saisissez /showlocation. Les tracés restent sur le PC.|El mapa sigue la ubicación. Activa la captura y escribe /showlocation. Las rutas se guardan en el PC.'))
 poi.init();atlas.relabel();lookup.refresh();showPoints();table();if(latest.status)render(latest)
}
window.addEventListener('DOMContentLoaded',()=>{
 refreshLang();page(0);dest()
 ;(async function poll(){if(!stop){await call();setTimeout(poll,document.hidden?550:225)}})()
})

