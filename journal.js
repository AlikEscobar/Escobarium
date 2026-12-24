const journal=(()=>{
 const options=[
 ['all','Gesamt|Всё время|All time|Tout|Todo'],
 ['1','Heute|Сегодня|Today|Aujourd’hui|Hoy'],
 ['7','7 Tage|7 дней|7 days|7 jours|7 días'],
 ['30','30 Tage|30 дней|30 days|30 jours|30 días'],
 ['90','90 Tage|90 дней|90 days|90 jours|90 días'],
 ['custom','Zeitraum|Период|Date range|Période|Intervalo'],
 ['old','Ohne Datum|Без даты|Undated|Sans date|Sin fecha']]
 let range='all',start='',end='',worker,cache,openWorld='',fog=false
 const box=el('dialog');box.id='journal';document.body.append(box)
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 const desc=()=>L(options.find(o=>o[0]===range)[1])
 function filter(points){
  const now=new Date(),date=iso(now),k=[range,start,end,date].join('/')
  if(cache?.p===points&&cache.k===k&&cache.size===points.length)return cache.value
  let from=-Infinity,to=Infinity
  if(range==='custom'){
    from=+new Date(start+'T00:00:00')/1000
    const dt=new Date(end+'T00:00:00');dt.setDate(dt.getDate()+1);to=+dt/1000
  }else if(Number(range)>0){
    from=+new Date(now.getFullYear(),now.getMonth(),now.getDate()+1-Number(range))/1000
    to=+new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)/1000
  }
  const pts=range==='all'?points:[]
  let split=true,dist=0,last=0,old=0
  for(const p of points){
   const t=p[4]
   if(t==null)old++
   if(range!=='all'&&(range==='old'?t!=null:t==null||t<from||t>=to)){split=true;continue}
   const part=split||!!(p[2]&2)
   if(range!=='all')pts.push(part?[p[0],p[1],p[2]|2,0,t,p[5]]:p)
   if(!part)dist+=p[3]
   last=Math.max(last,t||0);split=false
  }
  const value={pts,dist,last,old,tail:!!pts.length&&!split}
  cache={p:points,k,size:points.length,value}
  return value
 }
 function label(){
  $('timeFilter').replaceChildren(el('span',L('Verlauf|История|History|Historique|Historial')+' · '),document.createTextNode(desc()+' ▾'))
  $('timeFilter').classList.toggle('active',range!=='all'||fog)
  $('timeFilter').title=L('Flugverlauf und Erkundung|История полётов и разведка|History and exploration|Historique de vol|Historial y exploración')
 }
 function change(v){
  range=v;label();$('tracks').checked=true;atlas.markDirty();show()
 }
 function show(){
  worker?.terminate()
  const {world,points,width,offset,aligned,sim,loading}=atlas.report()
  const {pts,dist,last,old}=filter(points),r=worlds[world].r
  openWorld=world
  const button=(s,fn)=>{const b=el('button',s);b.onclick=fn;return b}
  const section=(cls,...nodes)=>{const v=el('div');v.className=cls;v.append(...nodes);box.append(v);return v}
  box.replaceChildren()
  section('row',el('h2',worlds[world].name+' · '+L('Erkundung|Исследование|Exploration|Exploration|Exploración')),button('×',()=>box.close()))
  if(sim)box.append(el('small',L('Demo · simulierte Flüge, keine Speicherung|Демо · тестовые маршруты без сохранения|Demo · simulated flights, not saved|Démo · trajets simulés non enregistrés|Demo · rutas simuladas sin guardar')))
  const choices=section('ranges')
  for(const [id,text] of options){
    const b=button(L(text),()=>{if(id==='custom'&&!start)start=end=iso(new Date());change(id)})
    b.dataset.range=id;b.classList.toggle('active',id===range);choices.append(b)
  }
  if(range==='custom'){
    const a=el('input'),b=el('input');a.type=b.type='date';a.value=start;b.value=end;a.max=end;b.min=start;a.required=b.required=true
    a.id='fromDay';b.id='toDay'
    section('row',a,el('span','–'),b,button('✓ '+L('Anwenden|Применить|Apply|Appliquer|Aplicar'),()=>{if(a.reportValidity()&&b.reportValidity()){start=a.value;end=b.value;change('custom')}}))
    a.oninput=()=>b.min=a.value;b.oninput=()=>a.max=b.value
  }
  const bands=section('qLegend',el('b',L('Alter der Messung|Возраст замера|Fix age|Âge du relevé|Edad de la medición')))
  const labels=['<5 min','5–10 min','10–15 min','≥15 min',L('Altbestand|Архив|Legacy|Archives|Archivo')]
  labels.forEach((v,i)=>{const a=el('span',v);a.style.borderColor=flightAge.colors[i];if(i===3)a.style.borderTopStyle='dashed';bands.append(a)})
  const grid=section('reports')
  function cell(name,val){
   const div=el('div'),b=el('b',val);div.append(el('small',L(name)),b);grid.append(div);return b
  }
  cell('Flugstrecke|Пройдено|Distance|Distance|Distancia',metric(dist))
  const area=cell('Abdeckung ≈|Покрытие ≈|Coverage ≈|Couverture ≈|Cobertura ≈',pts.length?'…':'0 %')
  const visit=cell('Orte innerhalb 1 km|Места в радиусе 1 км|Sites within 1 km|Lieux à moins de 1 km|Lugares a 1 km','—')
  cell('Letzter Flug|Последний полёт|Last flight|Dernier vol|Último vuelo',last?new Date(last*1000).toLocaleDateString(locale()):'—')
  cell('Gespeicherte Ziele · gesamt|Все сохранённые цели|All saved points|Tous les repères|Todos los puntos',book.points.filter(p=>p.body===world).length)
  cell('Suchbreite|Ширина поиска|Swath width|Largeur|Ancho',metric(width))
  const toggle=el('input');toggle.type='checkbox';toggle.id='fog';toggle.checked=fog
  const tag=el('label');tag.append(toggle,L('Unerkundete Gebiete abdunkeln|Затемнить неизученные области|Dim unexplored areas|Assombrir les zones inexplorées|Oscurecer zonas sin explorar'))
  toggle.onchange=()=>{fog=toggle.checked;$('tracks').checked=true;label();atlas.markDirty()}
  box.append(tag,el('p',L('Schätzung aus den Flugspuren und der aktuellen Suchbreite. Überlappungen zählen einmal. Die Beleuchtung folgt der Kartendarstellung. Ein Überflug bestätigt keinen Scan.|Оценка по трекам и текущей ширине поиска. Перекрытия учтены один раз. Пролёт не гарантирует сканирование.|Estimated from tracks and current width. Overlaps count once. Flying over a site does not confirm a scan.|Estimation selon les tracés et la largeur actuelle. Les recouvrements comptent une fois. Survoler ne garantit pas un scan.|Estimación según trayectos y ancho actual. Las zonas superpuestas cuentan una vez. Sobrevolar no confirma un escaneo.')))
  if(old&&!sim)box.append(el('p',fmt(old,0)+' '+L('Punkte ohne Datum · nur unter Gesamt und Ohne Datum|точек без даты · только за всё время или без даты|undated points · All time and Undated only|points sans date · Tout ou Sans date|puntos sin fecha · Todo o Sin fecha')))
  if(loading&&!sim)box.append(el('p',tr('Spuren werden geladen.')))
  const fit=button(tr('Flugbahnen')+' ↗',()=>{box.close();$('trailFit').click()})
  fit.disabled=!pts.length
  section('row',fit,button(L('Zur Karte|К карте|Back to map|Carte|Mapa'),()=>box.close())).lastChild.className='accent'
  if(!box.open)box.showModal()
  if(!pts.length)return
  worker=new Worker('/coverage.js')
  worker.onmessage=({data})=>{
   const percent=100*data.area/(4*Math.PI*r*r)
   area.textContent=data.area==null?'—':percent&&percent<.0001?'< 0.0001 %':fmt(percent,percent<1?4:2)+' %'
   if(data.area!=null)area.textContent+=' · '+fmt(data.area/1e6,data.area<1e6?3:1)+' km²'
   visit.textContent=aligned&&data.visited!=null?data.visited+' / '+sites[world].length:'—'
  }
  worker.onerror=()=>area.textContent='—'
  worker.postMessage({r,width,points:pts,offset,locations:aligned?sites[world].map((a,i)=>[i,a[1],a[2]]):[]})
 }
 box.onclose=()=>worker?.terminate()
 function shade(c,w,h,path,pixels){
  if(!fog)return
  const layer=document.createElement('canvas');layer.width=w;layer.height=h
  const m=layer.getContext('2d')
  m.fillStyle='#020912aa';m.fillRect(0,0,w,h)
  if(path&&pixels>0){m.globalCompositeOperation='destination-out';m.lineJoin=m.lineCap='round';m.lineWidth=Math.max(3,pixels);m.stroke(path)}
  c.drawImage(layer,0,0)
 }
 function reset(){range='all';label()}
 function tick(n){
  if(box.open&&openWorld!==n)box.close()
  if(cache&&cache.k.split('/').at(-1)!==iso(new Date())){cache=null;atlas.markDirty()}
 }
 let backup=null
 function enterDemo(){backup=[range,start,end,fog];fog=false;reset()}
 function leaveDemo(){if(backup){[range,start,end,fog]=backup;backup=null;label();if(box.open)box.close()}}
 return {enterDemo,leaveDemo,filter,label,show,shade,tick,reset,active:()=>range!=='all'}
})()
