const lookup=(()=>{
 const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/quantainium/g,'quantanium').replace(/[^\p{L}\p{N}]/gu,'')
 const types={'Power Plant':'Kraftwerk','Shield Generator':'Schildgenerator','Cooler':'Kühler','Quantum Drive':'Quantenantrieb','Mining Laser':'Bergbaulaser','Mining Module (Active)':'Bergbaumodul (aktiv)','Mining Module (Passive)':'Bergbaumodul (passiv)','Flight Controller':'Flugsteuerung','Jump Module':'Sprungmodul','Tractor Beam':'Traktorstrahl','Life Support':'Lebenserhaltung','Mining Gadget':'Bergbauwerkzeug','Mining Module':'Bergbaumodul','Battery':'Batterie','Shield':'Schild','Module':'Modul','Relay':'Relais'}
 const type=n=>lang===2?n:tr(types[n]||n)
 const extra={Iron:'Eisen железо',Copper:'Kupfer медь',Tungsten:'Wolfram вольфрам',Tin:'Zinn олово',Silicon:'Silizium кремний',Titanium:'Titan титан',Ice:'Eis Raw Ice Pressurized Ice лёд лед',Quartz:'Quarz кварц',Aluminum:'Aluminium алюминий',Stileron:'стилерон',Ouratite:'оуратит',Gold:'золото',Savrilium:'Savrillium',Quantanium:'Quantainium'}
 let ore='Stileron',component='Helix II Mining Laser'
 let marketTime=0,volume='1',quality='',exact=false,automatic=false,activeReport=null
 const cacheUEX=new Map()
 setInterval(()=>activeReport?.(),15000)
 const url=(label,href)=>{const a=el('a',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
 function filter(key){$('where').value=key;$('oreTerm').value=''}
 function setOptions(id,values,cap,fn=v=>v){
   const f=$(id),prev=f.value;f.replaceChildren(new Option(cap,''))
   for(let v of values)f.add(new Option(fn(v),v))
   if(values.map(String).includes(prev))f.value=prev
 }
 function refresh(){
   const unique=i=>[...new Set(parts.map(p=>p[i]).filter(x=>x!=null))].sort()
   setOptions('where',[...Object.keys(worlds), 'Aaron Halo','Glaciem Ring','Keeger Belt'],tr('Alle Orte'),v=>worlds[v]?.name||v)
   setOptions('kind',unique(1),tr('Alle Typen'),type)
   setOptions('size',unique(2),tr('Größe'),v=>'S'+v)
   setOptions('grade',unique(4),tr('Grad'),v=>tr('Grad')+' '+v)
   if(!$('minerals').hidden)openOre()
   if(!$('components').hidden)openPart()
 }
 function hits(who,list,selected,detail){
   const hits=$(who+'Hits'),box=$(who+'Info')
   hits.replaceChildren(el('small',list.length+tr(' Treffer')))
   if(!list.length){box.replaceChildren(el('p',tr('Keine Treffer.')));return}
   for(let [n,cap] of list){
     let b=el('button',n)
     b.append(el('small',cap));hits.append(b)
     if(n===selected)b.className='active'
     b.onclick=()=>{hits.querySelector('.active')?.classList.remove('active');b.className='active';box.replaceChildren();box.scrollTop=0;detail(n,box)}
   }
   const b=hits.querySelector('.active')||hits.querySelector('button');b.click()
   hits.scrollTop=Math.max(0,b.offsetTop-hits.offsetTop-hits.clientHeight*.35)
 }
 function openOre(){
  const q=norm($('oreTerm').value),w=$('where').value
  const list=[]
  for(let n in ores){
    const v=ores[n],places=Object.keys(v.places)
    if(w&&!places.includes(w))continue
    let sig=[...new Set((w?v.places[w]:Object.values(v.places).flat()).map(x=>x[1]))]
    if(q&&!norm([n,extra[n]].join(' ')).includes(q)&&!sig.some(t=>String(t).includes(q)||q===String(t*2)))continue
    let detail=(w?worlds[w]?.name||w:places.length+' '+tr('Orte'))+(sig.length?'    ·    RS '+sig.slice(0,3).join(' / '):'')
    const best=Math.max(0,...prices.filter(a=>a[0]===n).map(a=>a[3]))
    list.push([n,detail+(best?' · NPC max. '+fmt(best,0)+' aUEC/SCU':'')])
  }
  hits('ore',list.sort((a,b)=>a[0].localeCompare(b[0])),ore,oreDetails)
 }
 function oreDetails(n,box){
  ore=n;let v=ores[n],vplace=Object.keys(v.places),w=$('where').value
  box.append(el('small','STAR CITIZEN 5.0   /   '+v.grade),el('h2',n==='Ice'?'Raw Ice':n))
  if(n==='Stileron'||n==='Ouratite')box.append(el('p',L('Wikelo · Clipper Fight Now · Test #146 benötigt je 1 SCU Stileron und Ouratite, raffiniert und mindestens Q700.|Wikelo · Clipper Fight Now · Для #146 нужен 1 SCU Stileron и 1 SCU Ouratite после очистки, оба от Q700.|Wikelo · Clipper Fight Now · Test #146 requires 1 refined SCU each of Stileron and Ouratite, both Q700 or higher.|Wikelo · Clipper Fight Now · Test #146 demande 1 SCU de Stileron et 1 SCU d’Ouratite raffinés, Q700 minimum.|Wikelo · Clipper Fight Now · La prueba #146 requiere 1 SCU de Stileron y 1 SCU de Ouratite refinados de Q700 o superior.')))
  const jump=el('button',tr('Fundorte')+' ↓');jump.className='jumpFind'
  jump.onclick=()=>group.scrollIntoView({block:'center'})
  box.querySelector('h2').append(jump)
  intel.ore(n,box)
  const area=el('div');area.id='result';box.append(area);market(n)
  const group=el('div');group.className='places'
  for(let k of vplace.sort((a,b)=>(b===w)-(a===w))){
   const p=worlds[k],r=v.places[k],b=el(p?'button':'div')
   b.append(el('strong',p?p.name+' ↗':k),el('span',r.length?r.map(([rock,s])=>(rock===n?'':rock+' · ')+'RS '+s).join('  /  '):'RS —'))
   if(w===k)b.className='active'
   if(p)b.onclick=()=>{atlas.choose(k);page(0)}
   group.append(b)
  }
  box.append(el('h3',tr('Fundorte')),group,el('p',L('RS pro Felsen. Mehrere Felsen können ein gemeinsames Signal ergeben. Orte sind mögliche Vorkommen, keine Live-Funde.|RS на камень. Сигналы группы могут складываться. Показаны возможные места добычи.|RS per rock. Signals can combine in a cluster. Locations show potential deposits, not live scans.|RS par roche. Les signaux peuvent se cumuler. Les sites indiquent des gisements possibles.|RS por roca. Un grupo puede sumar señales. Son ubicaciones posibles, no lecturas en vivo.')),url('Motherlode · '+n+' ↗',v.url))

 }
 function openPart(){
   let q=norm($('partTerm').value),f=$('kind').value,s=$('size').value,k=$('grade').value
   let list=parts.filter(([n,t,z,c,g,m])=>(!f||t===f)&&(!s||s===String(z))&&(!k||k===g)&&(!q||norm([n,t,type(t),z==null?'':'S'+z,c,g,m].join(' ')).includes(q)))
   list.sort((a,b)=>Number(norm(b[0])===q)-Number(norm(a[0])===q)||a[0].localeCompare(b[0]))
   hits('part',list.map(([n,t,z,c,g])=>[n,[type(t),z==null?'':'S'+z,g].filter(Boolean).join('    ·    ')]),component,partDetails)
 }
 function partDetails(n,box){
   component=n
   const [,t,z,c,g,m,mass]=parts.find(p=>p[0]===n)
   box.append(el('small','STAR CITIZEN 5.0   /   '+type(t)),el('h2',n))
   for(let [label,val] of [['Typ',type(t)],['Größe',z==null?null:'S'+z],['Klasse',c],['Grad',g],['Hersteller',m]])box.append(line(tr(label),val||'—'))
   if(gear[n]){
    const a=gear[n],names=a.length===5?['Leistung','Reichweite','Modulplätze','Extraktor']:['Modus','Einsätze','Dauer']
    box.append(el('h3',tr('Bergbau')))
    names.forEach((v,i)=>box.append(line(tr(v),tr(a[i]))))
    let terms=a.at(-1).split('|')
    for(let i=0;i<terms.length-1;i+=2)box.append(line(tr(terms[i]),terms[i+1]))
   }
   intel.part(n,box)
   box.append(el('p',L('Ein Strich bedeutet, dass im Katalog keine Angabe vorliegt.|Прочерк означает отсутствие данных.|A dash indicates missing catalog data.|Un tiret indique une valeur inconnue.|El guion indica un dato desconocido.')),url('Motherlode · '+type(t)+' ↗',gear[n]?'https://cryon.rocks/data/gear':'https://cryon.rocks/data/items'))
 }
 $('oreTerm').oninput=$('where').onchange=openOre
 $('partTerm').oninput=$('kind').onchange=$('size').onchange=$('grade').onchange=openPart
 return {openOre,openPart,filter,refresh}

function market(name){
 const r=$('result'), item=commodities[name],raw=tr('Rohware'),ref=tr('Raffinierte Ware')
 const bid=L('Spieler suchen|Спрос игроков|Player bids|Achats joueurs|Compras de jugadores')
 const ask=L('Spieler bieten an|Продажа игроками|Player asks|Ventes joueurs|Ventas de jugadores')
 const make=(tag,cls,t)=>{const a=el(tag,t);a.className=cls;return a}
 const field=(title,x)=>{const l=el('label',title);l.append(x);return l}
 const stamp=t=>t?new Date(t*1000).toLocaleString(locale(),{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—'
 const money=n=>fmt(n,0)+' aUEC'
 const form=el('select'),amount=el('input'),q=el('input'),auto=el('input')
 const options=[item.raw||prices.some(a=>a[0]==name&&!a[1]),item.ref||prices.some(a=>a[0]==name&&a[1])]
 if(options[1])form.add(new Option(ref,'ref'))
 if(options[0])form.add(new Option(raw,'raw'))
 form.id='materialForm'
 amount.id='quantity';amount.type='number';amount.min='0.001';amount.max='1000000';amount.step='any';amount.value=volume
 q.id='minQ';q.type='number';q.min='0';q.max='1000';q.step=1;q.placeholder='0 – 1000';q.value=quality
 auto.type='checkbox';auto.checked=automatic
 const btn=make('button','accent',L('Preise abrufen|Обновить цены|Fetch prices|Actualiser|Actualizar')),tools=make('div','tradeTools')
 btn.id='livePrices'
 const eq=el('select');eq.id='qMode'
 eq.add(new Option('Q ≥','min'));eq.add(new Option('Q =','exact'));eq.value=exact?'exact':'min'
 eq.setAttribute('aria-label',L('Qualitätsfilter|Фильтр качества|Quality filter|Qualité|Calidad'))
 const qualityGroup=make('div','qualityGroup');qualityGroup.append(eq,q)
 tools.append(field(L('Ware|Товар|Material|Produit|Producto'),form),field(tr('Menge in SCU'),amount),field(L('Spieler · Qualität|Игроки · качество|Players · quality|Joueurs · qualité|Jugadores · calidad'),qualityGroup),btn)
 const bands=make('div','bands'),msg=make('div','uexStatus'),note=make('div','subtle'),out=el('div'),line1=make('div','tradeSource')
 const ticker=field('Auto · 5 min',auto);ticker.className='ticker'
 line1.append(url('UEX Marketplace ↗','https://uexcorp.space/marketplace/'),ticker)
 r.append(tools,bands,line1,msg,note,out)
 let busy=false,failure='',next=0,expiry=Infinity
 const listingUrl=a=>'https://uexcorp.space/marketplace/item/info/'+(a.slug?a.slug+'/':'?id='+a.id)
 function panel(head,rows,price,description,hot){
  const block=make('div','priceBand'+(hot?' best':''))
  block.append(el('small',head),el('b',price?money(price):'—'),el('span',description))
  if(price&&amount.valueAsNumber>0&&amount.validity.valid)block.append(el('strong','Σ '+money(price*amount.valueAsNumber)))
  if(!hot&&rows.length){
   const link=url(L('Zum Inserat|К объявлению|View listing|Voir l’annonce|Ver anuncio')+' ↗',listingUrl(rows[0]))
   link.title=rows[0].title
   link.className='bestListing';block.classList.add('clickPrice')
   link.setAttribute('aria-label',head+' · '+link.textContent)
   block.append(link)
  }
  bands.append(block)
 }
 function table(title,cols,values,open=false){
  if(!values.length)return
  const p=make('details','trades'),tb=el('table'),h=tb.insertRow()
  p.open=open;p.append(el('summary',title+'  ·  '+values.length))
  for(let col of cols)h.append(el('th',col))
  for(const vs of values){
   const row=tb.insertRow()
   for(const v of vs)row.insertCell().append(v instanceof Node?v:document.createTextNode(v))
  }
  const sc=make('div','scroll');sc.append(tb);p.append(sc);out.append(p)
 }
 function draw(){
  bands.replaceChildren();out.replaceChildren()
  const key=item[form.value],result=cacheUEX.get(key),valid=q.validity.valid,qty=amount.validity.valid&&+amount.value>0
  const list=(result?.offers||[]).filter(a=>a.end>Date.now()/1000&&valid&&(!+q.value||(exact?a.q===+q.value:a.q>=+q.value)))
  expiry=Math.min(Infinity,...list.map(a=>a.end*1000))
  const npc=prices.filter(a=>a[0]===name&&a[1]===Number(form.value==='ref')).sort((a,b)=>b[3]-a[3]||b[5]-a[5])
  const buy=list.filter(a=>a.side==='buy').sort((a,b)=>b.price-a.price)
  const sell=list.filter(a=>a.side==='sell').sort((a,b)=>a.price-b.price)
  const desc=a=>!key?L('Keine UEX-ID|Нет ID UEX|No UEX ID|Sans ID UEX|Sin ID UEX'):!result?L('Abruf starten|Обнови цены|Fetch prices|Actualiser|Actualizar'):!a.length?L('Keine Treffer|Нет данных|No matches|Aucun résultat|Sin resultados'):(a[0].q?'Q'+a[0].q:'Q —')+' · '+a.length+' '+L('Inserate|объявл.|listings|annonces|anuncios')
  for(const b of $('oreHits').querySelectorAll('button')){
   const n=b.firstChild.textContent,best=Math.max(0,...prices.filter(a=>a[0]===n).map(a=>a[3]))
   const small=b.querySelector('small')
   small.textContent=small.textContent.split(' · NPC max.')[0]+(best?' · NPC max. '+fmt(best,0)+' aUEC/SCU':'')
  }
  panel('NPC · MAX / SCU',npc,npc[0]?.[3],npc[0]?.[2]||'—',true)
  if(npc.length){
   const date=npc[0][5],age=make('span',!date||Date.now()/1000-date>604800?'warn':'',date?new Date(date*1000).toLocaleDateString(locale()):'—')
   bands.firstChild.querySelector('span').append(' · ',age)
  }
  panel(bid+' · MAX / SCU',buy,buy[0]?.price,desc(buy))
  panel(ask+' · MIN / SCU',sell,sell[0]?.price,desc(sell))
  msg.textContent=(busy?L('Abruf läuft …|Загрузка …|Loading …|Chargement …|Cargando …'):failure)+'  NPC · '+(marketTime?stamp(marketTime):'24.12.2026 · offline')+'    /    '+L('Spieler|Игроки|Players|Joueurs|Jugadores')+' · '+stamp(result?.stamp)
  msg.classList.toggle('warn',!!failure)
  note.textContent=!qty||!valid?L('SCU oder Qualität prüfen.|Проверь объём и качество.|Check volume and quality.|Vérifier volume et qualité.|Revisa cantidad y calidad.'):L('Σ für die eingegebene Verkaufsmenge. Inserate sind Wunschpreise. Qualität, Menge und Ort vor dem Handel prüfen.|Σ за указанный объём. Это цены объявлений. Проверь качество, объём и место.|Σ for the entered sale volume. Listed prices only. Verify quality, quantity and place.|Σ pour le volume saisi. Prix affichés. Vérifier qualité, quantité et lieu.|Σ del volumen indicado. Precios anunciados. Comprueba calidad, cantidad y lugar.')
  for(const [title,arr] of [[bid,buy],[ask,sell]]){
   table(title,['UEX ↗','Q','aUEC/SCU',L('Ort|Место|Location|Lieu|Lugar'),L('Bis|До|Until|Fin|Hasta')],arr.map(a=>[url(a.title||'#'+a.id,listingUrl(a)),a.q||'—',fmt(a.price,0),a.location||'—',stamp(a.end)]))
  }
  const dt=t=>{const e=el('span',t?new Date(t*1000).toLocaleDateString(locale()):'—');if(!t||Date.now()/1000-t>604800)e.className='warn';return e}
  table('NPC  /  '+tr('Verkaufspreise'),['Terminal','aUEC/SCU','SCU¹',tr('Stand')],npc.map(a=>[a[2],fmt(a[3],0),a[4]??'—',dt(a[5])]))
  out.append(make('div','subtle',L('¹ Gemeldete Menge. Orange = älter als 7 Tage oder ohne Datum. Ohne Kosten und Raffinerieverlust.|¹ Объём по данным UEX. Оранжевый — старше 7 дней или без даты. Без затрат и потерь.|¹ Reported volume. Orange = over 7 days or undated. Excludes costs and yield loss.|¹ Volume déclaré. Orange = plus de 7 jours ou sans date. Hors frais et pertes.|¹ Volumen reportado. Naranja = más de 7 días o sin fecha. Sin costes ni pérdidas.')))
 }
 async function load(){
  if(busy||!r.isConnected)return
  const key=item[form.value];busy=true;btn.disabled=form.disabled=true;failure='';draw()
  const problems=[]
  const jobs=[api({market:true}).then(v=>{if(!v.prices?.length)throw Error();prices=v.prices;marketTime=v.stamp}).catch(()=>problems.push('NPC'))]
  if(key)jobs.push(api({offers:key}).then(v=>{if(!Array.isArray(v.offers))throw Error();cacheUEX.set(key,v)}).catch(()=>problems.push('Marketplace')))
  await Promise.all(jobs)
  if(problems.length)failure=problems.join(' + ')+L(' nicht aktualisiert · | не обновлено · | update failed · | échec · | sin actualizar · ')
  busy=false;btn.disabled=form.disabled=false;next=Date.now()+300000;draw()
 }
 amount.oninput=()=>{volume=amount.value;draw()}
 eq.onchange=()=>{exact=eq.value==='exact';draw()}
 q.oninput=()=>{quality=q.value;draw()}
 auto.onchange=()=>{automatic=auto.checked;if(automatic)load()}
 form.onchange=()=>{failure='';draw();if(automatic)load()}
 btn.onclick=load;activeReport=()=>{if(Date.now()>=expiry&&r.isConnected)draw();if(automatic&&r.isConnected&&!$('minerals').hidden&&!document.hidden&&Date.now()>=next)load()}
 draw();if(automatic)setTimeout(()=>{if(automatic&&r.isConnected&&!$('minerals').hidden&&!document.hidden)load()},500)
}
})()
