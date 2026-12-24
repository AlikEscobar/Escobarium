// Presentation only. Demo data stays out of the navigation and flight history services.
const flight=(()=>{
 let data=[],key='',previous=null,labels=-1
 const valid=Number.isFinite,blue='#fcfdff',teal='#75e6de',ink='#edf8ff'
 const names={
  heightTitle:'Höhenprofil|Профиль высоты|Altitude profile|Profil d’altitude|Perfil de altitud',
  groundKey:'Gelände|Рельеф|Terrain|Relief|Terreno',
  aslName:'Über Meeresspiegel|Над уровнем моря|Above sea level|Au-dessus de la mer|Sobre el nivel del mar',
  aglName:'Über Grund|Над землёй|Above ground|Au-dessus du sol|Sobre el suelo',
  climbName:'Steigrate|Скороподъёмность|Vertical speed|Vitesse verticale|Velocidad vertical',
  avgName:'Durchschnitt|Средняя|Average|Moyenne|Media',
  accName:'Beschleunigung|Ускорение|Acceleration|Accélération|Aceleración',
  speedTitle:'Geschwindigkeit|Скорость|Speed|Vitesse|Velocidad',
  heightLabel:'Über Grund|Над землёй|Above ground|Sur sol|Sobre suelo',
  pasteFix:'Strg+V|Ctrl+V|Ctrl+V|Ctrl+V|Ctrl+V',
  manualNote:'Nur frische XYZ einfügen. Die Karte nutzt die Einfügezeit. Die Position ist ungefähr, die Peilung bleibt pausiert.|Вставляй только свежие XYZ. Время вставки даёт примерную позицию без наведения.|Paste fresh XYZ only. Paste time gives an approximate position without guidance.|Collez des XYZ récents. Position estimée à l’heure du collage, sans guidage.|Pega XYZ recientes. Posición aproximada al pegar, sin guía.'
 }
 function mock(t){
  const {sin,cos}=Math,h=1240+155*sin(t/8)+41*cos(t/3.5)
  return {hoehe:h,radar:h-540-205*sin(t/5.7)-104*cos(t/2.2)-33*sin(t/1.17),tempo:153+53*sin(t/8)+20*sin(t/2.9)+6*cos(t/1.53),vertikal:155/8*cos(t/8)-41/3.5*sin(t/3.5)}
 }
 function push(t,d){
  const a=d.hoehe,b=d.radar
  data.push({t,a,b,v:d.tempo,floor:valid(a)&&valid(b)?a-b:null})
 }
 function sample(d,s,sim,stale){
  let t=performance.now()/1000,k=sim?'demo':s.status==='Live'?[d.schiff,d.world,d.qt].join(':'):'off'
  if(k!==key&&!stale){
   data=[];key=k;previous=null
   if(sim)for(let i=240;i>0;i--)push(t-i/4,mock(t-i/4))
  }
  while(data.length&&data[0].t<t-60)data.shift()
  if(stale||k==='off'||d.qt||(!sim&&d.frame!=null&&previous===d.frame))return
  if(!data.length||t-data.at(-1).t>.09){push(t,d);previous=d.frame}
 }
 function scale(id,value,side){
  let [c,w,h]=ctx(id);if(!w||!valid(value))return
  const factor=side? (value>5000?100:value>1000?20:5):(value>500?10:2)
  const step=Math.min(11,h/21),x=side?1:w-1,m=side?1:-1
  c.textAlign=side?'left':'right';c.textBaseline='middle'
  c.font='600 14px Segoe UI, Arial';c.fillStyle=ink
  for(let i=-14;i<=14;i++){
   let v=(Math.round(value/factor)+i)*factor,y=h/2+(value-v)*step/factor
   if(v<0||y<7||y>h-7||Math.abs(y-h/2)<34)continue
   let major=v%(4*factor)===0
   c.fillStyle=major?ink:'#94b1c8'
   c.fillRect(x,y,m*(major?19:9),major?2:1)
   if(major)c.fillText(fmt(v,0),x+m*27,y,Math.max(30,w-28))
  }
 }
 function gauge(d,turn){
  txt('radVal',fmt(d.radar,0));for(const [id,n] of [['speed',d.tempo],['radVal',d.radar]])$(id).parentNode.parentNode.classList.toggle('long',n>=1000)
  $('heightDiff').hidden=$('diff').textContent==='—'
  scale('velTape',d.tempo,false);scale('radTape',d.radar,true)
  const [c,w,h]=ctx('tape')
  if(!w||!valid(d.kurs))return
  const ratio=Math.max(4.5,w/100)
  c.textAlign='center';c.font='600 14px Segoe UI, Arial'
  for(let i=Math.floor(d.kurs/2)*2-60;i<d.kurs+60;i+=2){
    let x=w/2+(i-d.kurs)*ratio
    if(Math.abs(x-w/2)<46||x<3||x>w-3)continue
    let a=(i+360)%360,major=a%10===0
    c.fillStyle=major?ink:'#aec5d7';c.fillRect(x,1,major?2:1,major?16:9)
    if(major&&Math.abs(x-w/2)>55&&x>13&&x<w-13)c.fillText(compassLabels[lang][a/90]||a,x,35)
  }
  if(valid(turn)){
   const x=Math.min(w-7,Math.max(7,w/2+turn*ratio))
   c.fillStyle=teal;c.beginPath();c.moveTo(x,38);c.lineTo(x-6,47);c.lineTo(x+6,47);c.fill()
  }
 }
 function plot(id,lines,now){
  const [c,w,h]=ctx(id);if(w<60||h<36)return
  let values=[0]
  for(let row of data)for(let [k] of lines)if(valid(row[k]))values.push(row[k])
  let lo=Math.min(...values),hi=Math.max(...values),raw=Math.max(1,(hi-lo)/3),mag=10**Math.floor(Math.log10(raw))
  let step=mag*[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*mag>=raw)
  let bottom=Math.floor(lo/step)*step,top=Math.max(bottom+step,Math.ceil(hi/step)*step)
  const x=t=>48+(w-58)*(1+(t-now)/60),y=v=>8+(h-30)*(top-v)/(top-bottom)
  c.font='11px Segoe UI, Arial';c.fillStyle='#bed1e3';c.textAlign='right'
  for(let a=bottom;a<=top;a+=step){
   let u=y(a);c.fillText(fmt(a,Number.isInteger(a)?0:1),42,u+3,41);c.strokeStyle='#2d4154';c.lineWidth=1;c.beginPath();c.moveTo(48,u);c.lineTo(w-8,u);c.stroke()
  }
  for(let i=0;i<=4;i++){
   c.textAlign=i===4?'right':i===0?'left':'center'
   c.fillText(i===4?L('Jetzt|Сейчас|Now|Maintenant|Ahora'):'−'+(60-15*i)+' s',x(now-60+15*i),h-4)
  }
  for(let [k,col,fill] of lines){
   let first=null,last=null
   function finish(){
    if(!last)return
    c.lineWidth=k==='floor'?1.3:2.2;c.strokeStyle=col;c.stroke()
    if(fill){c.lineTo(x(last.t),y(bottom));c.lineTo(x(first.t),y(bottom));c.closePath()
     let grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,col+fill);grad.addColorStop(1,col+'08');c.fillStyle=grad;c.fill()}
    c.fillStyle=col;c.beginPath();c.arc(x(last.t),y(last[k]),2.9,0,7);c.fill();last=null
   }
   for(let row of data){
    if(last&&row.t-last.t>1.3)finish()
    if(!valid(row[k])){finish();continue}
    if(!last){c.beginPath();first=row}
    c.lineTo(x(row.t),y(row[k]));last=row
   }
   finish()
  }
  if(values.length===1){c.textAlign='center';c.fillStyle='#c4d6e5';c.fillText(L('Warte auf Flugdaten|Ожидание данных|Waiting for flight data|En attente de données|Esperando datos'),w/2,h/2-3)}
 }
 const info={
  existing:'Alte XYZ · erneut messen|Старые XYZ · повторить|Previous XYZ · remeasure|Anciennes XYZ · actualiser|XYZ previas · actualizar',
  stalled:'Lesedienst pausiert|Чтение приостановлено|Reader paused|Lecture en pause|Lectura en pausa',
  retry:'Lese Zwischenablage …|Чтение буфера…|Reading clipboard…|Lecture…|Leyendo…',
  unavailable:'Kein lesbarer Text|Нет текста|No readable text|Texte indisponible|Texto no disponible',
  format:'XYZ-Format unbekannt|Неизвестный формат XYZ|Unknown XYZ format|Format XYZ inconnu|Formato XYZ desconocido',
  other:'Keine XYZ im Text|Нет XYZ в тексте|No XYZ in text|XYZ absents|Sin XYZ en el texto',
  error:'Lesefehler · Strg+V nutzen|Ошибка · Ctrl+V|Read failed · Ctrl+V|Erreur · Ctrl+V|Error · Ctrl+V'
 }
 function toggle(){
  let hide=$('graphs').hidden
  txt('toggleGraphs',L('Kurven|Графики|Charts|Courbes|Gráficos')+(hide?' ⌃':' ⌄'))
  $('toggleGraphs').setAttribute('aria-expanded',String(!hide))
  $('cockpit').classList.toggle('expanded',hide)
 }
 function update(d,g,s,sim,turn){
  if(labels!==lang){
   for(let [id,v] of Object.entries(names))txt(id,L(v))
   $('heightPlot').setAttribute('aria-label',L(names.heightTitle));$('velocityPlot').setAttribute('aria-label',L(names.speedTitle))
   labels=lang;toggle()
  }
  $('targetDetails').hidden=!sim&&!g.selected
  gauge(d,turn)
  let label=sim?L('Demoflug|Демонстрация|Demo flight|Vol de démo|Vuelo de prueba'):
   g.geo?g.geo.name+' · '+L('XYZ erfasst|XYZ получены|XYZ captured|XYZ reçus|XYZ recibidas'):
   g.marker?g.marker.name+' · '+(g.manual?L('Ungefähr · Einfügezeit|Примерно · время вставки|Approx. · paste time|Approx. · heure de collage|Aprox. · hora de pegado'):L('Letzte Messung|Последний замер|Last fix|Dernier relevé|Última medida')):
   g.age!=null?L('XYZ ohne Kartenpunkt|XYZ без метки|XYZ without map fix|XYZ sans repère|XYZ sin marcador'):
   s.watch?L('Warte auf XYZ|Ожидание XYZ|Waiting for XYZ|En attente de XYZ|Esperando XYZ'):L('XYZ-Leser startet|Запуск XYZ|Starting XYZ reader|Démarrage XYZ|Iniciando XYZ')
  const stats=s.clipStats
  const report=stats?L('Leseversuche|Чтений|Read attempts|Lectures|Lecturas')+' '+stats.reads+' · '+L('Änderungen|Изменений|Changes|Modifications|Cambios')+' '+stats.changes+' · XYZ '+rows.length+' · '+(stats.source||'—'):''
  txt('clipInfo',report||label)
  $('readXYZ').title=L('Einmalig XYZ aus der Zwischenablage lesen · Ungefähre Position|Прочитать XYZ из буфера · Примерно|Read clipboard XYZ once · Approximate|Lire XYZ une fois · Approximation|Leer XYZ una vez · Aproximación')
  $('more').title=tr('Messungen')+(report?' · '+report:'')
  if(!sim&&info[s.clip]&&(!g.geo||s.clip==='error'))label=L(info[s.clip])
  if(stats?.stalled)label=L(info.stalled)
  if($('clipLabel').textContent!==label)txt('clipLabel',label)
  $('receipt').className=g.geo?'ok':s.watch||g.marker?'wait':''
  if(g.manual&&g.marker&&!g.geo)txt('advice',L('Zeit geschätzt · Für Live-Flug /showlocation neu erfassen.|Время примерное · повтори /showlocation.|Approximate time · repeat /showlocation for tracking.|Heure estimée · répétez /showlocation.|Hora estimada · repite /showlocation.'))
  if(!sim&&s.watch&&!g.marker&&!g.geo&&g.age==null)txt('advice',L('Im Chat /showlocation eingeben. Kein Punkt? Hier Strg+V drücken.|Введи /showlocation в чате. Нет метки? Нажми здесь Ctrl+V.|Use /showlocation in chat. No marker? Press Ctrl+V here.|Tapez /showlocation. Pas de repère ? Ctrl+V ici.|Usa /showlocation. ¿Sin marcador? Ctrl+V aquí.'))
  if(!sim&&s.watch&&!g.geo&&!g.marker&&g.age==null)txt('advice',L('Nach /showlocation kein Pfeil? XYZ ↓ liest einmalig aus der Zwischenablage.|Нет стрелки? XYZ ↓ читает буфер один раз.|No arrow? XYZ ↓ reads the clipboard once.|Pas de flèche ? XYZ ↓ lit le presse-papiers.|¿Sin flecha? XYZ ↓ lee el portapapeles.'))
  if(sim)txt('advice',L('Kurs mit dem Regler ändern.|Курс меняется ползунком.|Set heading with slider.|Réglez le cap.|Ajusta el rumbo.'))
  if($('graphs').hidden)return
  const now=performance.now()/1000,vs=data.map(a=>a.v).filter(valid),last=data.at(-1),past=data.findLast(a=>last.t-a.t>=.8)
  const acceleration=past&&last.t-past.t<1.5&&valid(last.v)&&valid(past.v)&&valid(d.tempo)?(last.v-past.v)/(last.t-past.t):null
  const signed=n=>valid(n)?(n>0?'+':'')+fmt(n,1):'—'
  txt('asl',fmt(d.hoehe,0));txt('climb',signed(d.vertikal));txt('acc',signed(acceleration));txt('avg',vs.length?fmt(vs.reduce((x,y)=>x+y)/vs.length,0):'—')
  plot('heightPlot',[['floor','#98b0cc','34'],['a',blue,'22'],['b',teal]],now)
  plot('velocityPlot',[['v','#bdf577','51']],now)
 }
 async function paste(value){
  if(!/^\s*(?:coordinates\s*:\s*)?x\s*:\s*[-+.,\d]+\s*[,;\s]\s*y\s*:\s*[-+.,\d]+\s*[,;\s]\s*z\s*:\s*[-+.,\d]+\s*$/i.test(value.replace(/\u200b/g,'')))return false
  if(latest.nav?.geo&&rows[0]&&latest.nav.age<10){
   const match=[...value.matchAll(/[xyz]\s*:\s*([-+\d.]+)/gi)]
   if(match.length===3&&match.every((m,i)=>Number(m[1])===Number(rows[0]['xyz'[i]]))){
    $('follow').click()
    return true
   }
  }
  return call({point:value})
 }
 $('readXYZ').onclick=async()=>{
  $('readXYZ').disabled=true
  try{
   const r=await api({xyz_once:true})
   if(['ok','same'].includes(r.result)){
    await call()
    if($('follow').disabled)$('autoWorld').click()
    if(!$('follow').disabled)$('follow').click()
   }else if(r.result==='nomap'){
    await call()
    notify(message(latest.nav?.issue)||L(info.format))
   }else notify(L(info[r.result]||info.error))
  }catch{notify(L(info.error))}
  finally{$('readXYZ').disabled=false}
 }
 $('pasteFix').onclick=()=>{$('manual').open=true;$('measure').showModal();$('point').focus()}
 document.addEventListener('paste',async e=>{
  if(demo||secs[0].hidden||document.querySelector('dialog[open]')||e.target.closest('input:not([type=checkbox]):not([type=range]),textarea,dialog,[contenteditable]'))return
  const str=e.clipboardData?.getData('text/plain')
  if(!str)return
  e.preventDefault()
  if(!await paste(str))notify(tr('Bitte die vollständige Coordinates-Zeile einfügen.'))
 })
 $('toggleGraphs').onclick=()=>{$('graphs').hidden=!$('graphs').hidden;toggle();render(latest)}
 return {mock,sample,update,paste}
})()