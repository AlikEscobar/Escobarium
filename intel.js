'use strict'
const intel=(()=>{
 const db=fieldData
 function section(box,label){const d=el('details'),s=el('summary',label),area=el('div');d.className='intel';d.append(s,area);box.append(d);return area}
 function link(area,n,href){const a=el('a',n+' ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';area.append(a)}
 function grid(area,head,rows){
  const table=el('table')
  for(const [i,row] of [head,...rows].entries()){
   const r=table.insertRow()
   for(const v of row){const cell=el(i?'td':'th');cell.append(v??'—');r.append(cell)}
  }
  area.append(table)
 }
 function update(box,n,mode,provider,render){
  const b=el('button',provider+'  ·  '+L('Online abrufen|Запросить онлайн|Fetch online|Actualiser|Actualizar')+'  ↻'),msg=el('small')
  b.onclick=async()=>{
   b.disabled=true;msg.textContent='…'
   try{
    const reply=await api({intel:mode,name:n})
    if(reply.error||!Object.keys(reply).length)throw Error()
    render(reply);msg.textContent=L('Abgerufen|Загружено|Fetched|Reçu|Recibido')+' · '+new Date().toLocaleTimeString(locale())
   }catch{msg.textContent=L('Keine neuen Daten. Vorige Angaben bleiben stehen.|Нет новых данных. Прежние данные сохранены.|No new data. Previous values kept.|Pas de mise à jour. Données conservées.|Sin datos nuevos. Se conservan los anteriores.')}
   finally{b.disabled=false}
  }
  box.append(b,msg)
 }
 const price=v=>v==null?'—':fmt(v,0)+' aUEC'
 function market(n,box){
  const m=db.market[n]
  if(!m)return
  const root=section(box,'SC Market   ·   '+L('Angebotspreise pro Stück|Цена за единицу|Asking price per unit|Prix par unité|Precio por unidad')),a=el('div')
  root.append(a)
  function show(data){
   a.replaceChildren(el('small',data.date+'   /   '+m.kind),el('b',L('Günstigstes Angebot|Мин. цена|Lowest ask|Prix minimum|Precio mínimo')+'   ·   '+price(data.price)))
   const points=data.trend||[],numbers=points.map(t=>t[1]).filter(Number.isFinite)
   if(numbers.length>1){
    const c=el('canvas'),low=Math.min(...numbers),high=Math.max(...numbers),ctx=c.getContext('2d')
    c.width=860;c.height=102;ctx.strokeStyle=ctx.fillStyle='#87e6ef';ctx.lineWidth=3
    let prev=null
    points.forEach(([date,v],i)=>{
     if(v==null){prev=null;return}
     const x=6+848*i/(points.length-1),y=high===low?51:95-(v-low)/(high-low)*88
     if(prev){ctx.beginPath();ctx.moveTo(...prev);ctx.lineTo(x,y);ctx.stroke()}
     ctx.beginPath();ctx.arc(x,y,3.8,0,Math.PI*2);ctx.fill();prev=[x,y]
    })
    a.append(c,el('small',points[0][0]+' – '+points.at(-1)[0]+'   ·   '+fmt(low,0)+' – '+price(high)))
   }
  }
  show(m);update(root,n,'market','SC Market',show)
  link(root,'Data: SC Market (sc-market.space)','https://sc-market.space/market/aggregate/'+m.slug)
  link(root,'CC BY 4.0','https://creativecommons.org/licenses/by/4.0/')
 }
 const via='Daten via UEX Corp, SC Trade Tools, scunpacked & Star Citizen Wiki'
 function ore(n,box){
  const field=section(box,L('Abbaumethoden & Fundorte|Способы добычи и места|Mining methods & locations|Extraction et sites|Extracción y lugares')+'  ·  SCDB')
  field.append(el('small',db.patch+'   /   '+db.date))
  const rows=db.rock[n]||[]
  for(const [method,title] of [['ship',L('Schiff|Корабль|Ship|Vaisseau|Nave')],['roc','ROC'],['fps','FPS']]){
   const list=rows.filter(v=>v[1]===method).sort((a,b)=>(b[2]??-1)-(a[2]??-1))
   if(!list.length)continue
   field.append(el('b',title))
   for(const [b,,rate] of list){
    const btn=el('button',worlds[b].name+'  ·  '+(rate==null?'—':fmt(rate,1)+' %')+' ↗')
    btn.onclick=()=>{atlas.choose(b);page(0)}
    field.append(btn)
   }
  }
  field.append(el('p',rows.length?L('Anteil innerhalb der Erzgruppe. Die Chance pro Scan ist unbekannt. „—“ bedeutet, dass ein Anteil fehlt.|Доля в группе руд. Шанс за скан неизвестен. «—» означает отсутствие данных.|Share within the ore group. Per-scan chance unknown. A dash means no share data.|Part du groupe de minerai. Probabilité par scan inconnue. Tiret si inconnue.|Proporción del grupo. Probabilidad por escaneo desconocida. Guion sin datos.'):tr('Keine Treffer.')))
  link(field,'SCDB','https://api.sc-db.fr/mining/bodies')
  const root=section(box,L('Raffinerien & Qualität|Переработка и качество|Refineries & quality|Raffineries et qualité|Refinerías y calidad')+'  ·  CitizenHQ')
  const prices=el('div'),stations=el('div')
  const display=data=>{
   const [min,max,raw,ref]=data.hq
   prices.replaceChildren(el('small',data.date||'CitizenHQ'),el('b',tr('Qualität')+'   ·   '+(min==null||max==null?'—':'Q'+min+'–'+max)),el('p',tr('Rohware')+'   '+price(raw)+'   /   '+(commodities[n]?.gem?L('Verkauf|Продажа|Sell|Vente|Venta'):tr('Raffinierte Ware'))+'   '+price(ref)+'  ·  '+L('Richtwerte pro SCU|Ориентир за SCU|Estimates per SCU|Estimation par SCU|Referencia por SCU')))
   if(data.stations){
    stations.replaceChildren(el('small',(data.date?'UEX  ·  '+data.date:'CitizenHQ / UEX')+'   /   '+L('Stationsbonus|Бонус станции|Station bonus|Bonus de station|Bonificación de estación')))
    const s=[...data.stations].sort((a,b)=>b[2]-a[2])
    if(s.length)grid(stations,['Terminal',tr('System'),'Δ'],s.map(([v,k,t])=>[v.replace(/^Refinement (Center|Processing) - /,''),k,(t>0?'+':'')+fmt(t,1)+' %']))
    else stations.append(el('p',L('Keine Stationswerte.|Нет данных о станциях.|No station data.|Aucune donnée de station.|Sin datos de estación.')))
   }
  }
  root.append(prices)
  display({date:db.date,hq:db.hq[n]||[],stations:db.stations[n]||[]})
  update(root,n,'ore','CitizenHQ',display)
  root.append(el('small',L('Skala von 1 bis 3. Höhere Kosten sind teurer.|От 1 до 3. Чем выше затраты, тем дороже.|Scale 1–3. Higher cost means more expensive.|Échelle de 1 à 3. Coût élevé = plus cher.|Escala 1–3. Coste alto = más caro.')+'  ·  '+db.date))
  grid(root,[L('Verfahren|Метод|Method|Méthode|Método'),L('Ausbeute|Выход|Yield|Rendement|Rendimiento'),tr('Tempo'),L('Kosten|Цена|Cost|Coût|Coste')],db.methods)
  root.append(stations);link(root,'CitizenHQ','https://citizenhq.space/');root.append(el('small',via))
  market(n,box)
 }
 function part(n,box){
  const item=parts.find(x=>x[0]===n)
  const list=parts.filter(x=>x[0]!==n&&x[1]===item[1]&&x[2]===item[2])
  if(list.length){
   const compare=section(box,L('Gleiche Größe vergleichen|Сравнить тот же размер|Compare same size|Comparer à taille égale|Comparar mismo tamaño')),sel=el('select'),out=el('div')
   for(const row of list)sel.add(new Option(row[0],row[0]))
   if(n==='Helix II Mining Laser')sel.value='Hofstede-S2 Mining Laser'
   sel.setAttribute('aria-label',compare.previousSibling.textContent)
   sel.onchange=()=>{
    const second=list.find(a=>a[0]===sel.value)
    const stats=[['Klasse',3],['Grad',4],['Hersteller',5],['kg',6]].map(([key,i])=>[tr(key),item[i],second[i]])
    if(gear[n]?.length===5&&gear[second[0]]?.length===5)['Leistung','Reichweite','Modulplätze','Extraktor'].forEach((k,i)=>stats.push([tr(k),gear[n][i],gear[second[0]][i]]))
    out.replaceChildren();grid(out,['',n,second[0]],stats)
   }
   compare.append(sel,out);sel.onchange()
  }
  const root=section(box,L('Bauplan & Materialien|Чертёж и материалы|Blueprint & materials|Plan et matériaux|Plano y materiales')+'  ·  Star Citizen Wiki'),a=el('div')
  root.append(a)
  function show(data){
   a.replaceChildren(el('small','Wiki  ·  '+data.version+'  /  '+tr('Komponenten')+' 5.0'))
   if(data.ingredients?.length){
    grid(a,[L('Material|Материал|Material|Matériau|Material'),'SCU','×'],data.ingredients.map(([name,vol,q])=>{
     const x=el('button',name+' ↗')
     x.onclick=()=>{lookup.filter('');$('oreTerm').value=name;page(2)}
     return [ores[name]?x:name,vol==null?'—':fmt(vol,3),q]
    }))
    if(data.seconds)a.append(el('b',fmt(data.seconds/60,1)+' min'))
   }else a.append(el('p',L('Kein eindeutiges Rezept.|Нет точного рецепта.|No confirmed recipe.|Aucune recette confirmée.|Sin receta confirmada.')))
   link(a,'Wiki','https://api.star-citizen.wiki/items/'+encodeURIComponent(data.slug))
  }
  if(db.wiki[n])show(db.wiki[n])
  update(root,n,'wiki','Wiki',show);market(n,box)
 }
 return {ore,part}
})()
