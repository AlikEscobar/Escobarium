'use strict'
phrases.Reiseführer=['Reiseführer','Путеводитель','Travel guide','Guide de voyage','Guía de viaje']
const travel=(()=>{
 const cats={onyx:'Forschungsanlagen|Исследовательские базы|Research sites|Centres de recherche|Centros de investigación',wreck:'Wracks|Обломки|Wrecks|Épaves|Pecios',town:'Siedlungen|Поселения|Settlements|Colonies|Asentamientos',city:'Städte|Города|Cities|Villes|Ciudades',nature:'Natur & Höhlen|Природа и пещеры|Nature & caves|Nature et grottes|Naturaleza y cuevas',lab:'Drogenlabore|Нарколаборатории|Drug labs|Laboratoires|Laboratorios',ruin:'Ruinen|Руины|Ruins|Ruines|Ruinas',fort:'Festungen|Крепости|Strongholds|Forteresses|Fortalezas'}
 let system='Stanton',trip=null,uid='',busy=false,stamp=''
 const sys=t=>worlds[t.b].system
 const name=t=>worlds[t.b].name
 const valid=t=>sites[t.b]?.[t.i]?.[0]===t.n
 const link=(label,href)=>{const a=el('a',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
 const button=(label,fn)=>{const x=el('button',label);x.onclick=fn;return x}
 const category=t=>L(cats[t.cat])
 const picture=t=>{
  const f=el('figure'),i=el('img')
  f.append(i)
  if(t.pic){
   i.src='/maps/'+t.pic
   i.alt=t.n
   f.append(link('© '+t.credit,t.file))
  }else{
   const [,lon,lat]=sites[t.b][t.i]
   i.src='/maps/'+worlds[t.b].key+'.webp'
   i.alt=name(t)+' · '+t.n
   f.className='tripLocation'
   const pin=el('i')
   pin.style.left=((180+lon)/3.6)+'%'
   pin.style.top=((90-lat)/1.8)+'%'
   const imageLabel=t.example?L('Beispielbild|Пример пейзажа|Illustrative photo|Illustration|Imagen ilustrativa'):L('Foto|Фото|Photo|Photo|Foto')
   f.append(pin,el('span',fmt(lat,2)+'°  /  '+fmt(lon,2)+'°'),link(imageLabel+' ↗',t.file))
  }
  return f
 }
 function path(t){
  if(!valid(t))return {}
  const a=sites[t.b][t.i],direct=a.meta.status==='qt'
  const options=sites[t.b].filter(b=>b!==a&&b.meta.status==='qt').map(b=>[b[0],poi.distance(t.b,a[1],a[2],b)]).sort((a,b)=>a[1]-b[1])
  const [other,second]=options
  return {a,direct,other,alt:direct?other:second,qt:direct?t.n:other?.[0]}
 }
 const jump=r=>r.direct?L('Direkter QT, falls sichtbar|Прямой QT, если маяк виден|Direct QT if visible|QT direct si visible|QT directo si es visible'):r.qt?'QT  ·  '+r.qt+'  →  '+metric(r.other[1]):L('Kein bestätigter QT|Нет подтверждённого QT|No confirmed QT|Aucun QT confirmé|Sin QT confirmado')
 function open(){
  const tabs=$('systems');tabs.replaceChildren()
  for(let key of ['Stanton','Pyro','Nyx']){
   const tab=button(key,()=>{system=key;$('tripSearch').value='';$('bodyFilter').value=$('catFilter').value='';open()})
   tab.setAttribute('aria-pressed',String(system===key));tabs.append(tab)
  }
  txt('travelTitle',tr('Reiseführer'))
  const list=tours.filter(t=>sys(t)===system)
  function options(id,caption,keys,label){
   const sel=$(id),prev=sel.value;sel.replaceChildren(new Option(L(caption),''))
   sel.setAttribute('aria-label',L(caption))
   for(let k of new Set(keys))sel.add(new Option(label(k),k))
   if(keys.includes(prev))sel.value=prev
   sel.onchange=draw
  }
  options('bodyFilter','Alle Planeten & Monde|Все планеты и луны|All planets & moons|Planètes et lunes|Planetas y lunas',list.map(t=>t.b),b=>[worlds[b].parent===system?'':worlds[b].parent,worlds[b].name].filter(Boolean).join(' / '))
  options('catFilter','Alle Sehenswürdigkeiten|Все достопримечательности|All attractions|Tous les sites|Todos los lugares',list.map(t=>t.cat),k=>L(cats[k]))
  const q=$('tripSearch');q.placeholder=L('Ort oder Stichwort|Место или слово|Place or keyword|Lieu ou mot-clé|Lugar o palabra');q.setAttribute('aria-label',q.placeholder);q.oninput=draw
  draw()
 }
 function draw(){
  const root=$('postcards'),b=$('bodyFilter').value,c=$('catFilter').value,q=poi.norm($('tripSearch').value)
  root.replaceChildren()
  const list=tours.filter(t=>sys(t)===system&&(!b||t.b===b)&&(!c||t.cat===c)&&poi.norm([t.n,t.b,t.desc,category(t),sites[t.b]?.[t.i]?.meta?.keys].join(' ')).includes(q))
  txt('tripCount',list.length+'  '+tr('Ziele'))
  if(!list.length)root.append(el('p',tr('Keine Treffer.')))
  for(const t of list){
   const r=path(t),card=el('article'),copy=el('div'),footer=el('div')
   const go=button(L('Kurs setzen|Проложить курс|Set course|Tracer la route|Fijar rumbo')+'   ↗',()=>start(t,go))
   go.className='accent';go.disabled=!r.a;go.setAttribute('aria-label',go.textContent+' · '+t.n)
   const source=link('Wiki ↗',t.src)
   const where=el('small',name(t)+'   /   '+category(t))
   footer.append(source,go)
   copy.append(where,el('h2',t.n),el('p',L(t.desc)),el('strong',jump(r)),footer)
   card.append(picture(t),copy);root.append(card)
  }
  $('trips').scrollTop=0
 }
 async function start(t,btn){
  if(busy||!valid(t))return
  busy=true;btn.disabled=true
  try{
   const a=sites[t.b][t.i],map={lon:+a[1].toFixed(7),lat:+a[2].toFixed(7)}
   const p=book.points.find(x=>x.body===t.b&&x.name===t.n&&x.map&&Math.abs(x.map.lon-map.lon)<1e-6&&Math.abs(x.map.lat-map.lat)<1e-6)
   const ok=p?await dest('select',{id:p.id}):await dest('map',{body:t.b,map,name:t.n,choose:true,icon:a.meta.symbol,access:a.meta.status})
   if(!ok)return notify(tr('Abruf oder Speichern fehlgeschlagen.'))
   demo=false;approach.close();trip=null;uid=book.selected;stamp=''
   page(0);trip=t;atlas.goPoint(book.points.find(x=>x.id===uid));panel()
   await overlay.navigate()
  }finally{busy=false;btn.disabled=false}
 }
 function panel(){
  const t=trip,r=path(t),box=$('journey')
  box.hidden=false;box.replaceChildren();box.scrollTop=0
  const head=el('div'),hide=button('×',()=>{trip=null;box.hidden=true;atlas.markDirty()})
  hide.title=tr('Schließen');head.append(button('‹  '+tr('Reiseführer'),()=>page(5)),hide)
  const steps=el('ol')
  const add=(title,note)=>{const row=el('li');row.append(el('b',title),el('p',note));steps.append(row);return row}
  add([...new Set([sys(t),worlds[t.b].parent,name(t)].filter(Boolean))].join('  /  '),L('Im Spiel zur Zielwelt springen.|Прыгни к цели в игре.|Jump to this world in game.|Sautez vers ce monde en jeu.|Salta a este mundo en el juego.'))
  const alt=r.alt?' · '+L('Alternativ|Или|Or|Ou|O bien')+' '+r.alt[0]+' → '+metric(r.alt[1]):''
  add('Quantum  /  '+(r.qt||'—'),(r.direct?jump(r):r.qt?L('Restflug am Boden|По поверхности|Surface distance|Distance au sol|Distancia en superficie')+' ≈ '+metric(r.other[1]):jump(r))+alt)
  const fix=add('/showlocation',L('Bodennah im Spielchat eingeben. Nach jedem Sprung wiederholen.|Введи в чате у поверхности. Повтори после прыжка.|Enter in game chat near the surface. Repeat after each jump.|Saisir dans le chat près du sol après chaque saut.|Escribe en el chat cerca del suelo tras cada salto.'))
  const cal=el('div');cal.id='tripCal'
  cal.append(el('p',L('Einmalig direkt am bekannten Marker landen, messen und den tatsächlichen Ort zuordnen.|Сначала сядь у известного маяка, сделай замер и укажи место.|First land at a known marker, measure and select the actual site.|Atterrir au repère connu, mesurer et identifier le lieu.|Aterriza en la baliza conocida, mide y selecciona el lugar real.')))
  const set=button(tr('Ort zuordnen'),()=>{if(atlas.view()!==t.b)atlas.choose(t.b);$('calTrigger').click();if($('calibration').open&&r.qt){$('calText').value=r.qt;$('calText').dispatchEvent(new Event('input'))}})
  cal.append(set);fix.append(cal)
  const last=add(tr('Sollkurs'),'');last.id='tripLive'
  const ore=button(tr('Erze vor Ort')+' ↗',()=>{lookup.filter(t.b);page(2)})
  box.append(head,el('h2',t.n),steps,ore);atlas.markDirty();stamp=''
  sync(latest,latest.live||{},latest.nav||{},demo)
 }
 function sync(s,d,g,sim){
  if(!trip)return
  const box=$('journey')
  if(uid!==book.selected){trip=null;box.hidden=true;atlas.markDirty();return}
  box.hidden=sim
  if(sim||$('cockpit').hidden)return
  const b=trip.b,cal=!worlds[b].known&&!Number.isFinite(s.mapPrefs?.[b])
  const same=g.selected===uid&&g.geo?.name===b&&!d.qt&&!g.issue&&s.status==='Live'&&s.age<=1000
  const ok=same&&!cal&&Number.isFinite(g.distance)
  const near=(d.world||g.geo?.name||g.marker?.name)===b
  const state=ok?3:near&&!d.qt?2:d.qt?1:0
  const title=ok?[(g.bearing==null?'—':fmt(g.bearing,0)+'°'),metric(g.distance)].join('   ·   '):tr('Sollkurs')+'   —'
  const hint=ok?message(g.hint):cal?tr('Ort zuordnen'):s.status!=='Live'||s.age>1000?L('Telemetrie verbinden und als Pilot einsteigen.|Подключи телеметрию и займи место пилота.|Connect telemetry and take the pilot seat.|Connectez la télémétrie et prenez les commandes.|Conecta la telemetría y ponte a los mandos.'):tr('Im Spiel /showlocation eingeben.')
  const age=ok?g.age:0,band=age>=900?3:age>=600?2:age>=300?1:0
  const key=JSON.stringify([cal,title,hint,state,lang,band])
  if(key===stamp)return
  stamp=key;$('tripCal').hidden=!cal;$('tripLive').dataset.band=String(band)
  box.querySelectorAll('li').forEach((li,i)=>li.classList.toggle('now',i===state))
  $('tripLive').firstChild.textContent=title;$('tripLive').lastChild.textContent=hint
 }
 function translate(){if(!$('trips').hidden)open();if(trip)panel()}
 return {open,sync,translate}
})()
