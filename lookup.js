const lookup=(()=>{
 const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/quantainium/g,'quantanium').replace(/[^\p{L}\p{N}]/gu,'')
 const types={'Power Plant':'Kraftwerk','Shield Generator':'Schildgenerator','Cooler':'Kühler','Quantum Drive':'Quantenantrieb','Mining Laser':'Bergbaulaser','Mining Module (Active)':'Bergbaumodul (aktiv)','Mining Module (Passive)':'Bergbaumodul (passiv)','Flight Controller':'Flugsteuerung','Jump Module':'Sprungmodul','Tractor Beam':'Traktorstrahl','Life Support':'Lebenserhaltung','Mining Gadget':'Bergbauwerkzeug','Mining Module':'Bergbaumodul','Battery':'Batterie','Shield':'Schild','Module':'Modul','Relay':'Relais'}
 const type=n=>lang===2?n:tr(types[n]||n)
 const extra={Iron:'Eisen железо',Copper:'Kupfer медь',Tungsten:'Wolfram вольфрам',Tin:'Zinn олово',Silicon:'Silizium кремний',Titanium:'Titan титан',Ice:'Eis Raw Ice Pressurized Ice лёд лед',Quartz:'Quarz кварц',Aluminum:'Aluminium алюминий',Stileron:'стилерон',Ouratite:'оуратит',Gold:'золото',Savrilium:'Savrillium',Quantanium:'Quantainium'}
 let ore='Stileron',component='Helix II Mining Laser'
 let marketLabel='UEX · lokaler Preisstand vom 22.12.2026'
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
    list.push([n,detail])
  }
  hits('ore',list.sort((a,b)=>a[0].localeCompare(b[0])),ore,oreDetails)
 }
 function oreDetails(n,box){
  ore=n;let v=ores[n],vplace=Object.keys(v.places),w=$('where').value
  box.append(el('small','STAR CITIZEN 5.0   /   '+v.grade),el('h2',n==='Ice'?'Raw Ice':n))
  if(n==='Stileron'||n==='Ouratite')box.append(el('p',L('Wikelo · Clipper Fight Now · Test #146 benötigt je 1 SCU Stileron und Ouratite, raffiniert und mindestens Q700.|Wikelo · Clipper Fight Now · Для #146 нужен 1 SCU Stileron и 1 SCU Ouratite после очистки, оба от Q700.|Wikelo · Clipper Fight Now · Test #146 requires 1 refined SCU each of Stileron and Ouratite, both Q700 or higher.|Wikelo · Clipper Fight Now · Test #146 demande 1 SCU de Stileron et 1 SCU d’Ouratite raffinés, Q700 minimum.|Wikelo · Clipper Fight Now · La prueba #146 requiere 1 SCU de Stileron y 1 SCU de Ouratite refinados de Q700 o superior.')))
  const group=el('div');group.className='places'
  for(let k of vplace.sort((a,b)=>(b===w)-(a===w))){
   const p=worlds[k],r=v.places[k],b=el(p?'button':'div')
   b.append(el('strong',p?p.name+' ↗':k),el('span',r.length?r.map(([rock,s])=>(rock===n?'':rock+' · ')+'RS '+s).join('  /  '):'RS —'))
   if(w===k)b.className='active'
   if(p)b.onclick=()=>{atlas.choose(k);page(0)}
   group.append(b)
  }
  box.append(el('h3',tr('Fundorte')),group,el('p',L('RS pro Felsen. Mehrere Felsen können ein gemeinsames Signal ergeben. Orte sind mögliche Vorkommen, keine Live-Funde.|RS на камень. Сигналы группы могут складываться. Показаны возможные места добычи.|RS per rock. Signals can combine in a cluster. Locations show potential deposits, not live scans.|RS par roche. Les signaux peuvent se cumuler. Les sites indiquent des gisements possibles.|RS por roca. Un grupo puede sumar señales. Son ubicaciones posibles, no lecturas en vivo.')),url('Motherlode · '+n+' ↗',v.url))
  if(prices.some(a=>a[0]===n)){let area=el('div');area.id='result';area.append(el('h3',tr('Verkaufspreise')));box.append(area);market(n)}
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
   box.append(el('p',L('Ein Strich bedeutet, dass im Katalog keine Angabe vorliegt.|Прочерк означает отсутствие данных.|A dash indicates missing catalog data.|Un tiret indique une valeur inconnue.|El guion indica un dato desconocido.')),url('Motherlode · '+type(t)+' ↗',gear[n]?'https://cryon.rocks/data/gear':'https://cryon.rocks/data/items'))
 }
 $('oreTerm').oninput=$('where').onchange=openOre
 $('partTerm').oninput=$('kind').onchange=$('size').onchange=$('grade').onchange=openPart
 return {openOre,openPart,filter,refresh}

function market(name){
 const r=$('result')
 let amount=el('input','');amount.type='number';amount.min='0';amount.step='any';amount.value='1';amount.id='quantity'
 let l=el('label',tr('Menge in SCU'));l.append(amount)
 let refresh=el('button',tr('UEX aktualisieren')),tools=el('div',''),out=el('div',''),msg=el('p',tr(marketLabel))
 tools.className='row';tools.append(l,refresh);r.append(tools,msg,out)
 function draw(){
  out.replaceChildren()
  if(!(+amount.value>0))return out.append(el('p',tr('Bitte positive SCU eingeben.')))
  for(let mode of [0,1]){
   let list=prices.filter(a=>a[0]==name&&a[1]==mode).sort((a,b)=>b[3]-a[3]||b[5]-a[5])
   out.append(el('h3',mode?tr('Raffinierte Ware'):tr('Rohware')))
   if(!list.length){out.append(el('p',tr('Kein gemeldeter Verkaufspreis.')));continue}
   let top=list[0]
   out.append(el('strong',top[2]+' · '+fmt(top[3]*amount.value,0)+tr(' aUEC für ')+fmt(amount.value,2)+' SCU'))
   let table=el('table',''),head=table.insertRow()
   for(let h of ['Terminal','aUEC/SCU','SCU¹',tr('Stand')])head.append(el('th',h))
   for(let [, ,place,price,qty,date] of list){
    let tr=table.insertRow()
    for(let v of [place,fmt(price,0),qty??'—',date?new Date(date*1000).toLocaleDateString(locale()):'—'])tr.insertCell().textContent=v
    if(!date||Date.now()/1000-date>7*86400)tr.lastChild.style.color='#ffbd7b'
   }
   let scroll=el('div','');scroll.className='scroll';scroll.append(table);out.append(scroll)
  }
  out.append(el('p',tr('¹ Gemeldete UEX-Menge. Höchster gemeldeter Preis unabhängig von Nachfrage. Orange markiert ältere Meldungen (> 7 Tage) oder ein fehlendes Datum. Gleiche Verkaufsmenge je Warenform, ohne Raffinerieverluste und Kosten.')))
 }
 amount.oninput=draw;draw()
 refresh.onclick=async()=>{refresh.disabled=true;msg.textContent=tr('UEX wird abgefragt …')
 try{let a=await api({market:true});if(!a.prices?.length)throw Error();prices=a.prices;marketLabel='UEX abgerufen · Cache 30 min · Meldedaten prüfen';msg.textContent=tr(marketLabel);draw()}
 catch{msg.textContent=tr('UEX nicht erreichbar. Bisherige Daten bleiben aktiv.')}finally{refresh.disabled=false}}
}

})()
