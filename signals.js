// A local, opt-in file reader. Never upload lines, paths or identities.
const spaceCatalog={"ARC-L1": ["Stanton", null, []], "Mining Claim #9WB-MTS": ["Stanton", null, []], "Mining Claim #0K8-HE1": ["Stanton", null, []], "Mining Claim #LH7-KP4": ["Stanton", null, []], "Mining Claim #6G3-YNQ": ["Stanton", null, []], "Mining Claim #10E-4EX": ["Stanton", null, []], "Mining Claim #95S-AN6": ["Stanton", null, []], "Mining Claim #X1A-79O": ["Stanton", null, []], "Mining Claim #H20-5FY": ["Stanton", null, []], "Child Cloud S3 L1 01": ["Stanton", null, []], "ARC-L2": ["Stanton", null, []], "Mining Claim #29N-704": ["Stanton", null, []], "Mining Claim #05D-PZR": ["Stanton", null, []], "Mining Claim #9OE-85E": ["Stanton", null, []], "Mining Claim #489-YQ1": ["Stanton", null, []], "Mining Claim #Z4O-0M1": ["Stanton", null, []], "Mining Claim #2FC-DQ3": ["Stanton", null, []], "Mining Claim #19F-MUY": ["Stanton", null, []], "Mining Claim #FJ2-26X": ["Stanton", null, []], "ChildCloud S3L2": ["Stanton", null, []], "ARC-L3": ["Stanton", null, []], "ChildCloud S3L3": ["Stanton", null, []], "ARC-L4": ["Stanton", null, []], "ChildCloud S3L4": ["Stanton", null, []], "ARC-L5": ["Stanton", null, []], "ChildCloud S3L5": ["Stanton", null, []], "CRU-L1": ["Stanton", null, []], "Mining Claim #187-EK3": ["Stanton", null, []], "Mining Claim #M77-B9R": ["Stanton", null, []], "Mining Claim #U3Z-O5M": ["Stanton", null, []], "Mining Claim #6QU-VLF": ["Stanton", null, []], "Mining Claim #LOW-9SW": ["Stanton", null, []], "Mining Claim #Q02-658": ["Stanton", null, []], "Mining Claim #RDM-570": ["Stanton", null, []], "Mining Claim #2JR-IH4": ["Stanton", null, []], "ChildCloud S2L1": ["Stanton", null, []], "CRU-L2": ["Stanton", null, []], "CRU-L3": ["Stanton", null, []], "Mining Claim #5QZ-EVL": ["Stanton", null, []], "Mining Claim #233-0BG": ["Stanton", null, []], "Mining Claim #1WF-8Q2": ["Stanton", null, []], "Mining Claim #7BH-6IB": ["Stanton", null, []], "Mining Claim #2AO-YXA": ["Stanton", null, []], "Mining Claim #6VQ-R0L": ["Stanton", null, []], "Mining Claim #B93-ECE": ["Stanton", null, []], "Mining Claim #SNS-133": ["Stanton", null, []], "ChildCloud S2L3": ["Stanton", null, []], "CRU-L4": ["Stanton", null, []], "ChildCloud S2L4": ["Stanton", null, []], "CRU-L5": ["Stanton", null, []], "Mining Claim #35F-7IY": ["Stanton", null, []], "Mining Claim #J2P-9P8": ["Stanton", null, []], "Mining Claim #714-SK2": ["Stanton", null, []], "Mining Claim #Z8V-6O0": ["Stanton", null, []], "Mining Claim #A83-1XB": ["Stanton", null, []], "Mining Claim #UU1-PPU": ["Stanton", null, []], "Mining Claim #W70-48O": ["Stanton", null, []], "Mining Claim #J5B-CJZ": ["Stanton", null, []], "ChildCloud S2L5": ["Stanton", null, []], "HUR-L1": ["Stanton", null, []], "Mining Claim #252-RDC": ["Stanton", null, []], "Mining Claim #564-AT7": ["Stanton", null, []], "Mining Claim #5GU-TMT": ["Stanton", null, []], "Mining Claim #89K-011": ["Stanton", null, []], "Mining Claim #LW2-QQA": ["Stanton", null, []], "Mining Claim #PCV-664": ["Stanton", null, []], "Mining Claim #SA0-62G": ["Stanton", null, []], "Mining Claim #W80-8T2": ["Stanton", null, []], "Child Cloud S1 L1": ["Stanton", null, []], "HUR-L2": ["Stanton", null, []], "Mining Claim #117-6KR": ["Stanton", null, []], "Mining Claim #117-P8P": ["Stanton", null, []], "Mining Claim #17D-NF2": ["Stanton", null, []], "Mining Claim #1P2-O6W": ["Stanton", null, []], "Mining Claim #26X-9QI": ["Stanton", null, []], "Mining Claim #407-4F2": ["Stanton", null, []], "Mining Claim #46K-104": ["Stanton", null, []], "Mining Claim #L7X-O1Z": ["Stanton", null, []], "Child Cloud S1 L2": ["Stanton", null, []], "HUR-L3": ["Stanton", null, []], "Mining Claim #286-T23": ["Stanton", null, []], "Mining Claim #3EH-MR5": ["Stanton", null, []], "Mining Claim #7Y5-2BL": ["Stanton", null, []], "Mining Claim #H29-61U": ["Stanton", null, []], "Mining Claim #M9Q-1JW": ["Stanton", null, []], "Mining Claim #MHP-7R3": ["Stanton", null, []], "Mining Claim #T9P-B90": ["Stanton", null, []], "Mining Claim #X79-361": ["Stanton", null, []], "Child Cloud S1 L3": ["Stanton", null, []], "HUR-L4": ["Stanton", null, []], "Mining Claim #K16-4PN": ["Stanton", null, []], "Mining Claim #P0C-84M": ["Stanton", null, []], "Mining Claim #OXK-LWP": ["Stanton", null, []], "Mining Claim #5P7-CB5": ["Stanton", null, []], "Mining Claim #U7S-YF2": ["Stanton", null, []], "Mining Claim #0A3-EB6": ["Stanton", null, []], "Mining Claim #5TP-9LV": ["Stanton", null, []], "Mining Claim #IG2-PUS": ["Stanton", null, []], "Child Cloud S1 L4": ["Stanton", null, []], "HUR-L5": ["Stanton", null, []], "Mining Claim #P4S-50Z": ["Stanton", null, []], "Mining Claim #69H-T0M": ["Stanton", null, []], "Mining Claim #62W-6FF": ["Stanton", null, []], "Mining Claim #PY9-010": ["Stanton", null, []], "Mining Claim #9R4-US2": ["Stanton", null, []], "Mining Claim #H08-C6Q": ["Stanton", null, []], "Mining Claim #2ZK-92P": ["Stanton", null, []], "Mining Claim #031-L6W": ["Stanton", null, []], "Child Cloud S1 L5": ["Stanton", null, []], "MIC-L1": ["Stanton", null, []], "Wrecked Relay 6": ["Stanton", null, []], "Relay 2": ["Stanton", null, []], "Relay 7": ["Stanton", null, []], "Wrecked Relay 3": ["Stanton", null, []], "Relay 1": ["Stanton", null, []], "Wrecked Relay 5": ["Stanton", null, []], "Wrecked Relay 8": ["Stanton", null, []], "Wrecked Relay 4": ["Stanton", null, []], "Fake Landing Pad": ["Stanton", null, []], "Object Container 04": ["Stanton", null, []], "Object Container 05": ["Stanton", null, []], "Object Container 03": ["Stanton", null, []], "ProCyon Wreck Site": ["Stanton", null, []], "INS-Jericho": ["Stanton", null, []], "MIC-L2": ["Stanton", null, []], "MIC-L3": ["Stanton", null, []], "MIC-L4": ["Stanton", null, []], "MIC-L5": ["Stanton", null, []], "P1-L1": ["Pyro", null, []], "P6-L5": ["Pyro", null, []], "P6-L4": ["Pyro", null, []], "P6-L3": ["Pyro", null, []], "P6-L2": ["Pyro", null, []], "P6-L1": ["Pyro", null, []], "P5-L5": ["Pyro", null, []], "P5-L4": ["Pyro", null, []], "P5-L3": ["Pyro", null, []], "P5-L2": ["Pyro", null, []], "P5-L1": ["Pyro", null, []], "P3-L5": ["Pyro", null, []], "P3-L4": ["Pyro", null, []], "P3-L3": ["Pyro", null, []], "P3-L2": ["Pyro", null, []], "P3-L1": ["Pyro", null, []], "P2-L5": ["Pyro", null, []], "P2-L4": ["Pyro", null, []], "P2-L3": ["Pyro", null, []], "P2-L2": ["Pyro", null, []], "P2-L1": ["Pyro", null, []], "P1-L5": ["Pyro", null, []], "P1-L4": ["Pyro", null, []], "P1-L3": ["Pyro", null, []], "P1-L2": ["Pyro", null, []], "Pyro Gateway Station": ["Stanton", null, []], "Nyx Gateway Station": ["Stanton", null, []], "Terra Gateway Station": ["Stanton", null, []], "Stanton Gateway Station (Pyro)": ["Pyro", null, []], "Nyx Gateway Station (Pyro)": ["Pyro", null, []], "Pyro Gateway Station (Nyx)": ["Nyx", null, []], "Stanton Gateway Station (Nyx)": ["Nyx", null, []], "Nyx Gateway": ["Stanton", null, []], "Pyro Gateway": ["Stanton", null, []], "Terra Gateway": ["Stanton", null, []], "Stanton Gateway (Pyro)": ["Pyro", "Stanton Gateway (Pyro)", ["refuel", "refinery", "repair", "trade_terminal"]], "Nyx Gateway (Pyro)": ["Pyro", "Nyx Gateway (Pyro)", ["refuel", "refinery", "repair", "trade_terminal"]], "Pyro Gateway (Nyx)": ["Nyx", "Pyro Gateway (Nyx)", ["refuel", "refinery", "repair", "trade_terminal"]], "Stanton Gateway (Nyx)": ["Nyx", "Stanton Gateway (Nyx)", ["refuel", "refinery", "repair", "trade_terminal"]], "Wikelo Emporium Dasi Station": ["Stanton", "Wikela Dasi", ["refuel", "repair"]], "Wikelo Emporium Selo Station": ["Stanton", "Wikela Selo", ["refuel", "repair"]], "Wikelo Emporium Kinga Station": ["Stanton", "Wikela Kinga", ["refuel", "repair"]], "Checkmate Station": ["Pyro", "Checkmate", ["refuel", "refinery", "repair", "trade_terminal"]], "ARC-L1 Wide Forest Station": ["Stanton", "ARC-L1", ["refuel", "refinery", "repair", "trade_terminal"]], "ARC-L2 Lively Pathway Station": ["Stanton", "ARC-L2", ["refuel", "refinery", "repair", "trade_terminal"]], "ARC-L3 Modern Express Station": ["Stanton", "ARC-L3", ["refuel", "repair", "trade_terminal"]], "ARC-L4 Faint Glen Station": ["Stanton", "ARC-L4", ["refuel", "repair", "trade_terminal"]], "ARC-L5 Yellow Core Station": ["Stanton", "ARC-L5", ["refuel", "repair", "trade_terminal"]], "CRU-L1 Ambitious Dream Station": ["Stanton", "CRU-L1", ["refuel", "refinery", "repair", "trade_terminal"]], "CRU-L4 Shallow Fields Station": ["Stanton", "CRU-L4", ["refuel", "repair", "trade_terminal"]], "CRU-L5 Beautiful Glen Station": ["Stanton", "CRU-L5", ["refuel", "repair", "trade_terminal"]], "HUR-L1 Green Glade Station": ["Stanton", "HUR-L1", ["refuel", "refinery", "repair", "trade_terminal"]], "HUR-L2 Faithful Dream Station": ["Stanton", "HUR-L2", ["refuel", "refinery", "repair", "trade_terminal"]], "HUR-L3 Thundering Express Station": ["Stanton", "HUR-L3", ["refuel", "repair", "trade_terminal"]], "HUR-L4 Melodic Fields Station": ["Stanton", "HUR-L4", ["refuel", "repair", "trade_terminal"]], "HUR-L5 High Course Station": ["Stanton", "HUR-L5", ["refuel", "repair", "trade_terminal"]], "MIC-L1 Shallow Frontier Station": ["Stanton", "MIC-L1", ["refuel", "refinery", "repair", "trade_terminal"]], "MIC-L2 Long Forest Station": ["Stanton", "MIC-L2", ["refuel", "refinery", "repair", "trade_terminal"]], "MIC-L3 Endless Odyssey Station": ["Stanton", "MIC-L3", ["refuel", "repair", "trade_terminal"]], "MIC-L4 Red Crossroads Station": ["Stanton", "MIC-L4", ["refuel", "repair", "trade_terminal"]], "MIC-L5 Modern Icarus Station": ["Stanton", "MIC-L5", ["refuel", "repair", "trade_terminal"]], "Transit Point Glaciem Charlie": ["Nyx", null, []], "Transit Point Glaciem Bravo": ["Nyx", null, []], "Transit Point Glaciem Alpha": ["Nyx", null, []], "QV Breaker Station BRK-425": ["Nyx", null, []], "QV Breaker Station BRK-546": ["Nyx", null, []], "People's Service Station Theta": ["Nyx", "PSS Theta", ["refuel", "refinery", "repair", "trade_terminal"]], "QV Breaker Station BRK-127": ["Nyx", null, []], "QV Breaker Station BRK-320": ["Nyx", null, []], "QV Breaker Station BRK-204": ["Nyx", null, []], "People's Service Station Alpha": ["Nyx", "PSS Alpha", ["refuel", "refinery", "repair", "trade_terminal"]], "People's Service Station Delta": ["Nyx", "PSS Delta", ["refuel", "refinery", "repair", "trade_terminal"]], "People's Service Station Lambda": ["Nyx", "PSS Lambda", ["refuel", "refinery", "repair", "trade_terminal"]], "Gaslight": ["Pyro", "Gaslight", ["refuel", "repair", "trade_terminal"]], "Starlight Service Station": ["Pyro", "Starlight Service", ["refuel", "repair", "trade_terminal"]], "Patch City": ["Pyro", "Patch City", ["refuel", "repair", "trade_terminal"]], "Megumi Refueling": ["Pyro", "Megumi Refueling", ["refuel", "repair", "trade_terminal"]], "Endgame": ["Pyro", "Endgame", ["refuel", "repair", "trade_terminal"]], "Rod's Fuel 'N Supplies": ["Pyro", "Rod's Fuel 'N Supplies", ["refuel", "repair", "trade_terminal"]], "Dudley & Daughters": ["Pyro", "Dudley & Daughters", ["refuel", "repair", "trade_terminal"]], "Rat's Nest": ["Pyro", "Rat's Nest", ["refuel", "repair", "trade_terminal"]], "PYAM-FARSTAT-1-2": ["Pyro", "PYAM-FARSTAT-1-2", []], "PYAM-FARSTAT-1-3": ["Pyro", "PYAM-FARSTAT-1-3", []], "PYAM-FARSTAT-1-5": ["Pyro", "PYAM-FARSTAT-1-5", []], "PYAM-FARSTAT-3-5": ["Pyro", "PYAM-FARSTAT-3-5", []], "PYAM-FARSTAT-5-1": ["Pyro", "PYAM-FARSTAT-5-1", []], "PYAM-FARSTAT-5-3": ["Pyro", "PYAM-FARSTAT-5-3", []], "PYAM-FARSTAT-6-2": ["Pyro", "PYAM-FARSTAT-6-2", []], "PYAM-FARSTAT-2-3": ["Pyro", "PYAM-FARSTAT-2-3", []], "PYAM-SUPVISR-3-4": ["Pyro", "PYAM-SUPVISR-3-4", []], "PYAM-SUPVISR-3-5": ["Pyro", "PYAM-SUPVISR-3-5", []], "Baijini Point": ["Stanton", "Baijini", ["refuel", "repair", "trade_terminal"]], "Everus Harbor": ["Stanton", "Everus", ["refuel", "repair", "trade_terminal"]], "Green Imperial Housing Exchange": ["Stanton", "Grim HEX", ["refuel", "repair", "trade_terminal"]], "Port Tressler": ["Stanton", "Tressler", ["refuel", "repair", "trade_terminal"]], "Pyro Gateway (Stanton)": ["Stanton", "Pyro Gateway (Stanton)", ["refuel", "refinery", "repair", "trade_terminal"]], "Nyx Gateway (Stanton)": ["Stanton", "Nyx Gateway (Stanton)", ["refuel", "refinery", "repair", "trade_terminal"]], "Terra Gateway (Stanton)": ["Stanton", "Terra Gateway (Stanton)", ["refuel", "refinery", "repair", "trade_terminal"]], "Seraphim Station": ["Stanton", "Seraphim", ["refuel", "repair", "trade_terminal"]], "Orbituary": ["Pyro", "Orbituary", ["refuel", "refinery", "repair", "trade_terminal"]], "INS Jericho": ["Stanton", "INS Jericho", ["trade_terminal"]], "Ruin Station": ["Pyro", "Ruin Station", ["refuel", "refinery", "repair", "trade_terminal"]]};
const signals=(()=>{
 const key=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,'')
 const names=new Map(),bodies=new Map(),aliases=new Map()
 const ru={'Nyx I':['Никс I','Никс 1','Никс Ай','Никс-1'],Terminus:['Терминус'],Daymar:['Деймар','Дэймар'],Yela:['Йела','Йела'],Cellin:['Селлин'],Crusader:['Крусейдер'],Hurston:['Хёрстон','Херстон'],Aberdeen:['Абердин'],ArcCorp:['АркКорп'],microTech:['Микротек'],Lyria:['Лирия'],Wala:['Вала'],Bloom:['Блум'],Monox:['Монокс']}
 for(const [b,w] of Object.entries(worlds))for(const n of [b,w.name,w.code,...(ru[b]||[])])if(n)bodies.set(key(n),b)
 for(const a of poi.all){
  const k=key(a[0])
  if(!names.has(k))names.set(k,[])
  names.get(k).push(a)
 }
 for(const [a,b] of Object.entries({'Nyx_Levski':'Levski','Левски':'Levski','Левский':'Levski','Морейн Бейс':'Morein Base','База Морейн':'Morein Base','Станция Руин':'Ruin Station'}))aliases.set(key(a),b)
 for(const [name,[system,nick]] of Object.entries(spaceCatalog)){
  if(nick&&!names.has(key(nick))&&!bodies.has(key(nick))&&Object.values(spaceCatalog).filter(v=>v[1]===nick).length===1)aliases.set(key(nick),name)
 }
 const canonical=n=>aliases.get(key(n))||n
 function resolve(n,world){
  n=canonical(n)
  let a=names.get(key(n))||[]
  if(world)a=a.filter(x=>x.meta.world===world)
  const point=a.length===1?a[0]:null
  return {point,name:point?.[0]||n,body:point?.meta.world||bodies.get(key(n))||''}
 }
 function parser(){
  let lookup=new Map(),flight=null,events=[],last=0
  function add(time,kind,name){
   if(!name||name.length>130)return
   if(events[0]?.kind===kind&&events[0].name===name&&time-events[0].time<30000)return
   events.unshift({time,kind,name});events.length=Math.min(45,events.length)
  }
  function line(l){
   if(l.length>4500||!l.startsWith('<'))return
   const tm=Date.parse(l.slice(1,l.indexOf('>')))
   if(!Number.isFinite(tm))return
   if(tm<last-300000){lookup.clear();events=[];flight=null}
   last=tm
   const v=l.match(/\|(.*?)\[(\d+)\]\|CSCItemNavigation::/)?.[2]
   let m
   if(l.includes('<InitializeSlotMetadata_Success>')&&(m=l.match(/Slot Host \[[^\]]+? \(([^\]]{1,130})\)\]\[(\d+)\]/))){
    if(lookup.size>20000)lookup.clear()
    lookup.set(m[2],m[1])
   }else if(l.includes('<Player Selected Quantum Target - Local>')){
    const id=l.match(/selected point (\d+) as their destination/)?.[1]
    flight=id&&v?{id,v,tm}:null
   }else if(l.includes('CancelQuantumRoute>')||l.includes('<Quantum Drive Cancelled'))flight=null
   else if(l.includes('<Quantum Drive Arrived - Arrived at Final Destination>')){
    if(flight&&v===flight.v&&tm>=flight.tm&&tm-flight.tm<600000)add(tm,'arrival',lookup.get(flight.id))
    flight=null
   }else if(l.includes('<Calculate Route>')&&(m=l.match(/Projected Start Location is (.{1,128}?) for route to destination/)))add(tm,'start',m[1])
   else if(l.includes('<RequestLocationInventory>')&&(m=l.match(/inventory for Location\[([^\]]{1,130})\]/)))add(tm,'store',m[1])
  }
  return {line,events:()=>events}
 }
 let reader=parser(),handle=null,pos=0,head='',rev=0,reading=false,msg='',current=null
 function label(k){return {arrival:L('QT-Ankunft|Прибытие QT|QT arrival|Arrivée QT|Llegada QT'),start:L('Routenstart|Начало маршрута|Route start|Départ|Inicio'),store:L('Inventar|Инвентарь|Inventory|Inventaire|Inventario')}[k]}
 const clock=t=>new Date(t).toLocaleString(locale(),{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'})
 function reset(){
  rev++;handle=null;pos=0;head='';reader=parser();msg='';current=null
 }
 function decode(buf){
  try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{return new TextDecoder('windows-1251').decode(buf)}
 }
 async function read(file,serial){
  if(!/^Game(?:[._-].*)?\.log$/i.test(file.name))throw Error()
  if(serial!==rev)return
  const signature=file.size>=100?decode(await file.slice(0,100).arrayBuffer()):''
  if(serial!==rev)return
  if(file.size<pos||(head&&signature!==head)){pos=0;reader=parser();historyList()}
  head=signature
  if(file.size===pos)return
  if(file.size-pos>32*1024*1024){pos=file.size-32*1024*1024;reader=parser()}
  const data=new Uint8Array(await file.slice(pos).arrayBuffer())
  if(serial!==rev)return
  const stop=data.lastIndexOf(10)
  const limit=handle?stop+1:data.length
  if(!limit)return
  let k=0
  for(let i=0;i<limit;i++)if(data[i]===10||i+1===limit){
   const end=data[i]===10?i:i+1
   if(data[k]===60&&end-k<4500)reader.line(decode(data.subarray(k,end)))
   k=i+1
  }
  pos+=limit;msg='';historyList()
 }
 async function poll(){
  if(!handle||reading)return
  const serial=rev;reading=true
  try{await read(await handle.getFile(),serial)}
  catch{if(serial===rev){handle=null;msg=L('Datei erneut wählen|Выбери файл заново|Reselect file|Resélectionner|Vuelve a elegir');historyList()}}
  finally{reading=false}
 }
 setInterval(poll,2300)
 function historyList(){
  if(!$('logHistory'))return
  const log=$('logHistory')
  log.replaceChildren()
  txt('fileState',msg||((handle?'● Auto':pos?L('Einmal gelesen|Снимок|Snapshot|Instantané|Instantánea'):'')+(pos?' · '+fmt(pos/1048576,1)+' MB':'')))
  for(const a of reader.events()){
   const info=resolve(a.name),t=el('button',label(a.kind)+' · '+info.name+(info.point?' ↗':''))
   t.prepend(el('small',clock(a.time)))
   t.disabled=!info.body
   t.onclick=()=>{if(demo)return;page(0);if(info.point)atlas.locate(info.point);else atlas.choose(info.body)}
   log.append(t)
  }
 }
 function ui(){
  const controls=$('logControl'),row=el('div'),select=el('button','Game.log ↗'),off=el('button','×'),file=el('input')
  row.className='row';file.type='file';file.accept='.log';file.hidden=true
  const list=el('div'),state=el('small');list.id='logHistory';state.id='fileState'
  const manual=el('button',L('Einmal lesen|Снимок|Read once|Lire une fois|Leer una vez'))
  file.onchange=async()=>{if(!file.files[0])return;reset();try{await read(file.files[0],rev)}catch{msg='Game.log ?';historyList()}file.value=''}
  manual.onclick=()=>file.click()
  select.onclick=async()=>{
   if(!window.showOpenFilePicker)return file.click()
   try{
    const [h]=await window.showOpenFilePicker({multiple:false,types:[{description:'Game.log',accept:{'text/plain':['.log']}}]})
    reset();handle=h;await poll()
   }catch(e){if(e.name!=='AbortError')file.click()}
  }
  off.onclick=()=>{reset();historyList()}
  row.append(select,off,file)
  const alias=el('input');alias.type='file';alias.accept='.txt,.csv,.ini';alias.multiple=true;alias.hidden=true
  const load=el('button',L('Ortsnamen laden|Загрузить названия|Load names|Charger les noms|Cargar nombres'))
  load.onclick=()=>alias.click()
  alias.onchange=async()=>{
   try{
    const files=[...alias.files]
    if(!files.length||files.length>2||files.some(x=>x.size>40*1024*1024))throw Error()
    const parsed=await Promise.all(files.map(async f=>{
     const entries=new Map()
     for(const line of decode(await f.arrayBuffer()).replace(/^\uFEFF/,'').split(/\r?\n/)){
      const m=line.match(/^([^=;\t]{1,160})[=;\t](.{1,130})$/)
      if(m)entries.set(m[1].trim(),m[2].trim())
     }
     return entries
    }))
    let count=0
    function add(from,to){if(from&&key(from)&&key(from)!==key(to)&&(names.has(key(to))||bodies.has(key(to))||/^(Levski|Morein Base|Ruin Station)$/i.test(to))){aliases.set(key(from),to);count++}}
    for(const [k,v] of parsed[0]){const n=parsed[1]?.get(k)||k;add(n,v);add(v,n)}
    msg=fmt(count,0)+' · '+load.textContent
   }catch{msg='TXT / CSV / INI ?'}
   alias.value='';historyList()
  }
  const opts=el('div');opts.className='row';opts.append(manual,load,alias)
  const explain=L('Optional · LIVE/Game.log lokal lesen. QT-Ankunft zeigt das letzte erkannte Ziel. Inventar und Routenstart sind Hinweise. Für Übersetzungen zwei global.ini oder eine TXT mit Alias=Kartenname wählen.|По желанию выбери LIVE/Game.log. Прибытие QT — последняя распознанная цель. Инвентарь и начало маршрута — подсказки. Для перевода загрузи две global.ini или TXT (перевод=имя на карте).|Optional local LIVE/Game.log. QT arrival is the last recognized target. Inventory and route starts are hints. Import two global.ini files or TXT alias=map name.|Journal local facultatif. Arrivée QT = dernière cible reconnue. Inventaire et départ sont indicatifs. Deux global.ini ou TXT alias=nom.|Registro local opcional. Llegada QT = último destino reconocido. Inventario e inicio son pistas. Dos global.ini o TXT alias=nombre.')
  controls.replaceChildren(el('h2',L('Ortserkennung|Распознавание мест|Location signals|Localisation|Ubicación')),el('p',explain),row,opts,state,list)
  historyList()
 }
 function update(d,sim){
  const chip=$('logChip')
  current=null;chip.hidden=true
  if(sim||d.qt)return
  for(const path of [d.ids,d.ort]){
   const leaf=path?.split(' / ').at(-1)
   if(!leaf)continue
   const info=resolve(leaf,d.world)
   if(info.point){current=info;break}
  }
  const last=reader.events()[0]
  const sdkLeaf=d.ort?.split(' / ').at(-1)
  const specific=sdkLeaf&&d.ort.includes(' / ')&&!bodies.has(key(sdkLeaf))&&!bodies.has(key(d.ids?.split(' / ').at(-1)))
  if(current){chip.textContent='SDK · '+current.name}
  else if(specific)chip.textContent='SDK · '+canonical(sdkLeaf)
  else if(last){
   const info=resolve(last.name),age=Date.now()-last.time
   if(handle&&age>=0&&age<90000&&last.kind==='arrival'&&(!d.world||d.world===info.body)&&(!d.ort||!info.body||!['Nyx','Pyro','Stanton'].includes(d.ort.split(' / ')[0])||worlds[info.body]?.system===d.ort.split(' / ')[0]))current=info
   chip.textContent=label(last.kind)+' · '+info.name+' · '+clock(last.time)
  }
  else return
  chip.hidden=false;chip.title=chip.textContent;chip.onclick=()=>current?.point?atlas.locate(current.point):page(6)
 }
 function searchSpace(input,box){
  const words=canonical(input.trim()).split(/\s+/).map(key).filter(Boolean)
  if(!words.length)return 0
  let count=0
  for(const [n,[system,nick,tags]] of Object.entries(spaceCatalog)){
   if(!words.every(w=>key(n+' '+(nick||'')+' '+system).includes(w)))continue
   const label=L('Weltraum|Космос|Space|Espace|Espacio')
   const btn=el('button'),v=el('div'),icon=el('i')
   icon.innerHTML=poi.glyph('site')
   v.append(el('strong',n),el('small',system+' · '+label))
   btn.append(icon,v);box.append(btn)
   const services={refuel:L('Tanken|Заправка|Fuel|Carburant|Combustible'),repair:L('Reparatur|Ремонт|Repair|Réparation|Reparación'),refinery:L('Raffinerie|Переработка|Refinery|Raffinerie|Refinería'),trade_terminal:L('Handel|Торговля|Trade|Commerce|Comercio')}
   btn.onclick=()=>{box.hidden=true;notify(n+' · '+system+' · '+label+'\n'+tags.map(t=>services[t]).join(' · ')+'\n'+L('Kein Bodenziel. Im Spiel über die Starmap suchen.|Не наземная цель. Используй звёздную карту.|Space location. Search the in-game starmap.|Voir la carte stellaire.|Usa el mapa estelar.'))}
   if(++count>=25)break
  }
  return count
 }
 return {ui,update,searchSpace,canonical,body:(d,sim)=>sim||d.qt?'':current?.body,parser,resolve}
})()
