const overlay=(()=>{
 const b=$('overlayBtn'),box=el('dialog')
 box.id='overlayPanel';document.body.appendChild(box)
 let current={},last='',busy=false
 const all=()=>L('Alle Monitore|Все мониторы|All displays|Tous les écrans|Todos los monitores')
 const startLabel=()=>L('HUD starten|Запустить HUD|Start HUD|Activer HUD|Iniciar HUD')
 function status(a){
   if(a.error)return L('HUD-Fehler|Ошибка HUD|HUD error|Erreur HUD|Error HUD')+' · '+a.error
   if(!a.alive)return L('HUD-Dienst inaktiv · Windows erforderlich|Служба HUD неактивна · требуется Windows|HUD service offline · Windows required|HUD inactif · Windows requis|HUD inactivo · requiere Windows')
   if(!a.ready)return L('Startet …|Запуск …|Starting …|Démarrage …|Iniciando …')
   if(!a.on)return L('Ausgeschaltet|Выключен|Off|Désactivé|Desactivado')
   if(!a.drawn)return L('Blende ein …|Включение …|Showing …|Affichage …|Mostrando …')
   if(a.demo)return 'DEMO · '+L('Teststreifen auf allen Monitoren|Проверка всех экранов|Testing all monitors|Test sur tous les écrans|Prueba en todas las pantallas')+' ('+a.count+')'
   return L('Fenster an Windows übergeben|Окно передано Windows|Window sent to Windows|Fenêtre transmise à Windows|Ventana enviada a Windows')+' · '+(a.screen===-1?all():'Monitor '+(a.screen+1))
 }
 let samples=[],link={},copied='',manual=false
 const trHud=(de,ru,en,fr,es)=>[de,ru,en,fr,es][lang]||en
 function screenName(a,i){
  const pos=a.sides?.[i]
  return 'M'+(i+1)+(pos==='left'?' '+L('links|слева|left|gauche|izquierda'):pos==='right'?' '+L('rechts|справа|right|droite|derecha'):'')
 }
 function layers(a){
  const panel=$('hudLayers')
  if(!panel)return
  panel.hidden=!a.on||!a.drawn
  if(panel.hidden)return
  const lines=[]
  for(let i=0;i<a.count;i++){
   if(!a.demo&&a.screen!==-1&&a.screen!==i)continue
   const x=a.order?.[i]
   const label=!x?L('Keine Überlappung|Нет пересечения|No overlap|Aucun recouvrement|Sin solapamiento'):
    x.order==='front'?L('HUD vorn|HUD выше|HUD above|HUD devant|HUD delante'):
    x.order==='behind'||x.order==='blocked'?L('HUD hinten|HUD ниже|HUD below|HUD derrière|HUD detrás'):L('Unklar|Неясно|Unknown|Inconnu|Sin datos')
   const line=el('div')
   const suffix=x?.repairs?' · ↥ '+x.repairs:''
   line.append(el('span',screenName(a,i)),el('b',label+(x&&!x.recent?' *':'')+suffix))
   line.className=x?.order||'unknown'
   lines.push(line)
  }
  panel.replaceChildren(...lines,el('small',L('Vergleich mit aktivem Fenster · * letzter Wert · ↥ Korrekturen|Сравнение с активным окном · * последнее · ↥ исправления|Compared to active window · * last value · ↥ corrections|Comparaison avec la fenêtre active · * dernier relevé · ↥ corrections|Comparado con ventana activa · * último valor · ↥ correcciones')))
 }
 function render(){
  const a=current,button=(id,t,fn)=>{const x=el('button',t);x.id=id;x.onclick=fn;return x}
  const group=(cls,...nodes)=>{const r=el('div');r.className=cls;r.append(...nodes);return r}
  const old=box.scrollTop
  box.replaceChildren()
  const header=group('hu-title',el('h2','Escobarium HUD'),el('span','1.5'),button('hudX','×',()=>box.close()))
  const tabs=group('hu-tabs')
  const labels=['Vector','Orbit','Compact']
  const s=a.style||0
  for(let i=0;i<3;i++){
   let x=button('skin'+i,labels[i],()=>send({style:i}))
   x.setAttribute('aria-pressed',String(i===s))
   tabs.append(x)
  }
  const stage=group('hu-stage'),cv=el('canvas')
  cv.id='hudPreview'
  cv.style.opacity=1-(a.transparency||0)/100
  cv.setAttribute('aria-label',labels[s])
  stage.append(cv)
  if(samples[s])paintHUD(cv,samples[s])
  const cap=el('small',trHud('VORSCHAU','ПРИМЕР','PREVIEW','APERÇU','VISTA PREVIA'))
  stage.append(cap)
  const desktop=group('hu-col'),widget=group('hu-col hu-widget')
  desktop.append(el('h3',trHud('Windows-Overlay','Оверлей Windows','Windows overlay','Affichage Windows','Overlay de Windows')))
  const screen=el('select'),size=el('select')
  screen.id='hudMonitor';size.id='hudSize'
  screen.setAttribute('aria-label','Monitor');size.setAttribute('aria-label',tr('Größe'))
  screen.add(new Option(all(),-1))
  for(let i=0;i<a.count;i++)screen.add(new Option(screenName(a,i)+' · '+(a.monitors?.[i]||'—'),i))
  for(let n of [80,100,125,150])size.add(new Option(n+' %',n))
  screen.value=a.screen;size.value=a.scale
  screen.onchange=()=>send({screen:+screen.value});size.onchange=()=>send({scale:+size.value})
  const slider=el('input'),value=el('output')
  slider.type='range';slider.id='hudTransparency';slider.min=0;slider.max=80;slider.step=1;slider.value=a.transparency||0
  const label=el('label',trHud('Transparenz','Прозрачность','Transparency','Transparence','Transparencia'))
  label.htmlFor=slider.id;value.textContent=slider.value+' %'
  slider.oninput=()=>{value.textContent=slider.value+' %';cv.style.opacity=1-slider.value/100}
  slider.onchange=()=>send({transparency:+slider.value})
  const pos=button('hudPos',a.bottom?trHud('↓ Unten','↓ Внизу','↓ Bottom','↓ Bas','↓ Abajo'):trHud('↑ Oben','↑ Сверху','↑ Top','↑ Haut','↑ Arriba'),()=>send({bottom:!a.bottom}))
  desktop.append(group('hu-row hu-monitor',screen,size,pos),group('hu-row hu-slider',label,slider,value))
  const toggle=button('hudToggle',a.on&&!a.demo?L('Ausblenden|Скрыть|Hide|Masquer|Ocultar'):L('Einblenden|Показать|Show|Afficher|Mostrar'),()=>send({on:!a.on||a.demo,demo:false}))
  toggle.className='accent'
  desktop.append(group('hu-row',toggle,button('hudTest',a.demo?L('Test beenden|Завершить тест|Stop test|Arrêter le test|Finalizar prueba'):L('Selbsttest · Demo|Проверка · Демо|Self-test · Demo|Test · Démo|Prueba · Demo'),()=>send({on:!a.demo,demo:!a.demo}))))
  const note=el('p',status(a));note.id='hudInfo';if(a.error||!a.alive)note.className='warn'
  const z=el('div');z.id='hudLayers'
  desktop.append(note,z)
  if(a.writeError)desktop.append(el('p',trHud('Nicht gespeichert','Не сохранено','Not saved','Non enregistré','No guardado')))
  if(!a.alive||a.error)desktop.append(button('hudRetry',trHud('Neu starten','Перезапуск','Retry','Réessayer','Reintentar'),()=>send({restart:true,on:true,demo:true})))
  widget.append(el('h3','Vulkan  /  Game Assist'))
  const steps=el('ol')
  for(const t of [
   trHud('HUD-Link kopieren. Im Spiel Win + G drücken.','Скопируй ссылку. В игре нажми Win + G.','Copy the HUD link. Press Win + G in game.','Copier le lien HUD. Dans le jeu, appuyer sur Win + G.','Copia el enlace. Pulsa Win + G en el juego.'),
   trHud('In Edge Game Assist einfügen, öffnen und anheften.','Вставь в Edge Game Assist, открой и закрепи.','Paste in Edge Game Assist, open and pin it.','Coller dans Edge Game Assist, ouvrir et épingler.','Pega en Edge Game Assist, abre y ancla.'),
   trHud('Transparenz und Klicks in der Game Bar einstellen.','Прозрачность и клики настраиваются в Game Bar.','Set transparency and click-through in Game Bar.','Régler la transparence et les clics dans Game Bar.','Ajusta transparencia y clics en Game Bar.')
  ])steps.append(el('li',t))
  const copy=button('hudCopy',trHud('HUD-Link kopieren','Копировать ссылку','Copy HUD link','Copier le lien HUD','Copiar enlace HUD'),async()=>{
   copy.disabled=true
   try{
    if(!link.url)link=await api({widgetLink:'create'})
    if(!link.url)throw Error()
    await navigator.clipboard.writeText(link.url)
    manual=false
    copied=trHud('Kopiert · Jetzt Win + G','Готово · Нажми Win + G','Copied · Press Win + G','Copié · Win + G','Copiado · Win + G')
   }catch{manual=!!link.url;copied=manual?'Strg + C':'Offline'}
   render()
   if(manual)$('huUrl').select()
  })
  copy.className='hu-action'
  const revoke=button('hudRevoke',trHud('Widerrufen','Отозвать','Revoke','Révoquer','Revocar'),async()=>{
   try{const r=await api({widgetLink:'revoke'});manual=false;link={};copied=r.ok?trHud('Link deaktiviert','Ссылка отключена','Link revoked','Lien révoqué','Enlace revocado'):'HUD-Link.json !'}catch{copied='Offline'}
   render()
  })
  revoke.hidden=!link.url
  widget.append(steps,group('hu-row',copy,revoke))
  if(manual&&link.url){
   const f=el('input');f.id='huUrl';f.value=link.url;f.readOnly=true;widget.append(f)
  }
  const hint=el('div',copied||trHud('Privater Leselink · Ersetzt die Zwischenablage.','Приватная ссылка · Заменит буфер обмена.','Private read-only link · Replaces clipboard contents.','Lien privé en lecture · Remplace le presse-papiers.','Enlace privado · Reemplaza el portapapeles.'))
  hint.id='huCopyState';hint.setAttribute('role','status')
  widget.append(hint)
  if(link.url&&!link.saved)widget.append(el('small',trHud('Nur diese Sitzung','Только для этой сессии','This session only','Cette session seulement','Solo esta sesión')))
  box.append(header,tabs,stage,group('hu-panels',desktop,widget))
  const who=book.points.find(x=>x.id===book.selected)
  if(who){
    const flight=button('hudFly',startLabel(),async()=>{if(await navigate())box.close()})
    flight.className='accent'
    const guidance=el('span');guidance.id='hudRoute'
    box.append(group('hu-row hu-nav',flight,el('strong',who.name),guidance))
    updateRoute(a)
  }
  layers(a);box.scrollTop=old
 }
 function updateRoute(a){
   const info=$('hudRoute')
   if(!info)return
   const g=latest.nav||{}
   const active=a.on&&!a.demo&&a.drawn&&a.alive&&latest.watch
   if($('hudFly'))$('hudFly').hidden=!!active
   info.textContent=!active?'':g.turn!=null?
      L('Zielführung|Навигация|Guidance|Guidage|Navegación')+' · '+fmt(g.bearing,0)+'° · '+metric(g.distance):
      message(g.hint)||'/showlocation'
 }
 function sync(a){
  if(a&&box.open){updateRoute(a);layers(a)}
  if(!a||busy)return
  const {order,...settings}=a
  const k=JSON.stringify([settings,lang,book.selected])
  if(k===last){current=a;return}
  last=k;current=a
  b.classList.toggle('active',!!(a.alive&&a.drawn&&a.on));b.classList.toggle('warn',!!a.error)
  b.textContent=a.error?'HUD !':a.on&&a.demo?'HUD DEMO':a.drawn&&a.on?(a.screen===-1?'HUD ×'+a.count:'HUD '+(a.screen+1)):'HUD'
  b.title='HUD · '+status(a)+(a.hot?' · Ctrl + Alt + F9':'')
  if(box.open)render()
 }
 async function send(v){
  busy=true
  try{const a=await api({hud:{...v,lang}});if(!a.count)throw Error();busy=false;sync(a)}
  catch{busy=false;sync({...current,alive:false,error:tr('Offline')})}
 }
 b.onclick=async()=>{
  copied='';manual=false
  await send({})
  try{[samples,link]=await Promise.all([api({previews:true}),api({widgetLink:'info'})])}catch{samples=[];link={}}
  render();if(!box.open)box.showModal()
 }
 document.addEventListener('strudel-language',()=>send({}))
 async function navigate(){
  demo=false
  try{
   const a=await api({hud:{flight:true,lang}})
   if(!a.count){notify(tr(a.error||'Ziel auswählen'));return false}
   sync(a);await call()
   if(a.error||!a.on){notify(status(a));return false}
   return true
  }catch{notify(tr('Lokaler Dienst nicht erreichbar.'));return false}
 }
 return {sync,navigate,startLabel}
})()
