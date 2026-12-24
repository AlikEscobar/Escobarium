const coach=(()=>{
 let folded=false,previous='',step='',timer
 const strip=$('connectStrip'),remember=$('remember'),quick=$('quickRemember')
 const toggle=()=>{folded=!folded;previous='';render(latest)}
 $('collapse').onclick=toggle
 $('quickConnect').onclick=()=>{
  if(!$('quickPw').value.trim())return $('quickPw').focus()
  $('pw').value=$('quickPw').value;$('quickPw').value='';$('link').click()
 }
 const resume=()=>{demo=false;waitLive=true;call({resume:true})}
 $('resume').onclick=resume
 $('forget').onclick=()=>{waitLive=false;folded=false;$('pw').value=$('quickPw').value='';call({forget:true})}
 $('quickPw').onkeydown=ev=>{if(ev.key==='Enter')$('quickConnect').click()}
 quick.onchange=()=>remember.checked=quick.checked
 remember.onchange=()=>quick.checked=remember.checked
 const saveLabel=()=>L('In Windows speichern und automatisch verbinden|Сохранить в Windows и подключаться автоматически|Save in Windows and reconnect automatically|Enregistrer dans Windows et reconnecter|Guardar en Windows y reconectar')
 const noFix=()=>L('Erst /showlocation erfassen|Сначала запиши /showlocation|Capture /showlocation first|Saisir /showlocation|Captura /showlocation primero')
 function localize(){
  previous=''
  txt('rememberText',saveLabel());txt('rememberLabel',saveLabel())
  const auto=L('Der Windows-Dienst prüft die Zwischenablage lokal auf XYZ, auch wenn der Browser geschlossen ist. „Dienst beenden“ oder Strg+C in der Konsole stoppt die Erfassung.|Служба Windows локально проверяет буфер обмена на XYZ даже при закрытом браузере. Для остановки заверши службу или нажми Ctrl+C в консоли.|The Windows service checks clipboard text locally for XYZ even with the browser closed. Stop the service or press Ctrl+C in the console to end capture.|Le service Windows vérifie le presse-papiers localement pour XYZ, même si le navigateur est fermé. Arrête le service ou utilise Ctrl+C dans la console.|El servicio de Windows busca XYZ en el portapapeles de forma local incluso con el navegador cerrado. Detén el servicio o pulsa Ctrl+C en la consola.')
  txt('storageText',auto+' '+L('Optional speichert Windows die Passphrase für dieses Benutzerkonto. „Trennen“ pausiert bis zum Neustart. „Passphrase löschen“ entfernt die Speicherung. Flugspuren bleiben lokal.|Windows может сохранить фразу для этой учётной записи. Отключение действует до перезапуска. Удаление стирает сохранённую фразу. Треки хранятся локально.|Windows can save the phrase for this user. Disconnect pauses until restart. Forget deletes the saved phrase. Tracks stay local.|Windows peut garder la phrase pour cet utilisateur. La déconnexion dure jusqu’au redémarrage. Oublier efface la phrase. Tracés locaux.|Windows puede guardar la frase para este usuario. Desconectar pausa hasta reiniciar. Olvidar elimina la frase. Rutas locales.'))
  txt('resume',L('Erneut verbinden|Подключить снова|Reconnect|Reconnecter|Reconectar'))
  txt('forget',L('Passphrase löschen|Удалить фразу|Forget passphrase|Oublier la phrase|Olvidar frase'))
  $('follow').title=L('Einmal zentrieren|Центрировать один раз|Center once|Centrer une fois|Centrar una vez')
  $('overlayBtn').title=L('HUD einrichten|Настроить HUD|Set up HUD|Configurer HUD|Configurar HUD')
  const tips={dropPin:tr('Kartenmitte markieren'),whole:tr('Weltkarte'),plus:tr('Vergrößern'),minus:tr('Verkleinern'),layers:tr('Kartenebenen'),showLore:L('Weltgeschichte|История мира|World lore|Histoire|Historia'),trackOpts:L('Spur verwalten|Управление треками|Manage tracks|Gérer les tracés|Gestionar rutas'),trailFit:L('Flugspuren einpassen|Показать треки целиком|Fit tracks|Cadrer les tracés|Ver rutas'),full:tr('Vollbild'),pin:tr('Punkt speichern'),more:tr('Messungen'),autoWorld:L('Karte automatisch wechseln|Автовыбор карты|Switch map automatically|Changer de carte automatiquement|Cambiar mapa automáticamente'),oreHere:tr('Erze vor Ort')}
  for(const [id,t] of Object.entries(tips))$(id).title=t
  for(const a of document.querySelectorAll('button[title]'))a.setAttribute('aria-label',a.title)
 }
 function update(s,d,g,sim,stale){
  strip.hidden=sim
  const live=s.status==='Live'&&!stale,valid=g.geo&&!g.issue
  const want=live&&d.crew===1&&!d.qt&&!valid
  const mode=s.status==='Passphrase prüfen'?'bad':stale?'stale':live?(d.qt?'jump':want?'fix':valid?'tracking':'live'):s.retry||s.status==='Verbinde …'?'wait':s.saved?'paused':'setup'
  const k=[mode,lang,sim,s.saved,s.vaultError,s.status,valid,g.geo?.name,g.marker?.name,g.manual].join()
  if(s.vaultError)$('message').textContent=L('Windows-Speicher prüfen|Проверь хранилище Windows|Check Windows credentials|Vérifier le stockage Windows|Revisa el almacenamiento de Windows')
  if(k===previous)return
  previous=k
  if(step!==mode&&['bad','fix'].includes(mode))folded=false
  step=mode
  $('forget').hidden=!s.saved&&!s.vaultError
  $('resume').hidden=!s.saved||live||!!s.retry
  const connection=['bad','setup'].includes(mode)
  const warn=L('Speichern in Windows fehlgeschlagen|Ошибка хранилища Windows|Windows storage failed|Erreur du stockage Windows|Error de almacenamiento de Windows')
  if(s.vaultError)$('message').textContent=warn
  let title=tr('Lokale Telemetrie'),info='',action='',fn=null
  if(connection){
   title=mode==='bad'?L('Neue Passphrase erforderlich|Нужна новая фраза|New passphrase needed|Nouvelle phrase requise|Se necesita otra frase'):L('Star Citizen verbinden|Подключить Star Citizen|Connect Star Citizen|Connecter Star Citizen|Conectar Star Citizen')
   info='Options → Comms, FOIP, VR & Head Tracking → Game Telemetry = Yes · Local Only. '+L('Game Telemetry Passphrase anklicken und hier einfügen.|Нажми Game Telemetry Passphrase и вставь сюда.|Click Game Telemetry Passphrase and paste it here.|Cliquer sur Game Telemetry Passphrase et coller ici.|Pulsa Game Telemetry Passphrase y pégala aquí.')
  }else if(mode==='paused'){
   title=L('Verbindung pausiert|Подключение приостановлено|Paused|En pause|En pausa');action=$('resume').textContent;fn=resume
  }else if(mode==='wait'||mode==='stale'){
   title=tr(s.status);info=L('Verbindung wird automatisch geprüft.|Автоматическая проверка подключения.|Checking connection automatically.|Vérification automatique.|Comprobación automática.')
   action=tr('Trennen');fn=()=>$('off').click()
  }else if(mode==='jump'){
   title='Quantum Travel';info=L('Nach Ankunft erneut messen.|После прибытия повтори замер.|Measure again after arrival.|Mesurer à nouveau à l’arrivée.|Vuelve a medir al llegar.')
  }else if(want){
   title=L('Pilotensitz erkannt|Пилот за штурвалом|Pilot detected|Pilote détecté|Piloto detectado')
   info=L('Bitte in Bodennähe /showlocation im Spielchat eingeben, um die Position zu messen.|У поверхности введи /showlocation в чат игры для определения позиции.|Near the surface, type /showlocation in game chat for a position fix.|Près du sol, saisir /showlocation dans le chat du jeu.|Cerca de la superficie, escribe /showlocation en el chat del juego.')
  }else{
   title=valid?g.geo.name+' · '+L('Position erfasst|Позиция получена|Position captured|Position relevée|Posición registrada'):L('Telemetrie aktiv|Телеметрия активна|Telemetry connected|Télémétrie active|Telemetría activa')
   info=valid?L('Flugweg wird geschätzt|Маршрут рассчитывается|Track estimated|Trajet estimé|Ruta estimada'):L('Bereit für den Pilotensitz|Ожидание пилота|Waiting for pilot seat|En attente du pilote|Esperando piloto')
  }
  if(live&&!d.qt&&g.marker&&!g.geo){
   title=g.marker.name+' · '+L('Letzte Messung|Последний замер|Last fix|Dernier relevé|Última medida')
   info=g.manual?L('Ungefähre Position aus Einfügezeit|Примерная позиция по времени вставки|Approximate position at paste time|Position approximative au collage|Posición aproximada al pegar'):L('Flugweg pausiert · /showlocation für neue Messung|Маршрут на паузе · обнови /showlocation|Tracking paused · refresh with /showlocation|Suivi suspendu · /showlocation|Seguimiento en pausa · /showlocation')
  }
  strip.classList.toggle('good',live&&!want)
  if(s.vaultError)info=warn+' · '+info
  txt('connectTitle',title);txt('connectHelp',info)
  $('quickForm').hidden=!connection||folded;$('shortcut').hidden=!action||folded
  $('shortcut').onclick=fn;txt('shortcut',action)
  $('connectHelp').hidden=folded
  txt('collapse',folded?'⌄':'⌃')
  $('collapse').title=folded?L('Hinweis öffnen|Показать|Expand|Ouvrir|Mostrar'):L('Hinweis minimieren|Свернуть|Collapse|Réduire|Minimizar')
  strip.classList.toggle('compact',folded||!connection)
  if(!connection)$('quickPw').value=''
 }
 const tip=el('div');tip.id='toolHint';tip.hidden=true;tip.setAttribute('role','tooltip')
 document.body.append(tip)
 function hide(){clearTimeout(timer);tip.hidden=true}
 function hint(ev){
  const b=ev.target.closest('button,summary')
  if(!b||b.closest('dialog')||b.contains(ev.relatedTarget))return
  hide()
  let text=b.title||b.getAttribute('aria-label')
  if(!text)return
  if(b.disabled){
   const reason=demo?L('In der Demo gesperrt|Недоступно в демо|Unavailable in demo|Indisponible en démo|No disponible en demo'):['lockShip','follow','pin'].includes(b.id)?(latest.nav?.geo&&b.id!=='pin'?L('Zur aktuellen Welt wechseln|Выбери текущий мир|Switch to current world|Choisir le monde actuel|Elige el mundo actual'):noFix()):['trailFit','erase','exportTrack'].includes(b.id)?L('Keine Spur in dieser Auswahl|Нет треков|No matching tracks|Aucun tracé|Sin rutas'):L('Bodenkarte wählen|Выбери карту поверхности|Choose a surface map|Choisir une carte de surface|Elige un mapa de superficie')
   text+=' · '+reason
  }
  timer=setTimeout(()=>{
   if(!b.isConnected||!b.getClientRects().length)return
   const r=b.getBoundingClientRect();tip.textContent=text;tip.hidden=false
   tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,r.x+r.width/2-tip.offsetWidth/2))+'px'
   tip.style.top=(r.y>tip.offsetHeight+12?r.y-tip.offsetHeight-7:r.bottom+7)+'px'
  },260)
 }
 for(const name of ['pointerover','focusin'])document.addEventListener(name,hint,true)
 for(const name of ['pointerout','focusout','pointerdown','scroll','keydown'])document.addEventListener(name,hide,true)
 return {update,localize}
})()
