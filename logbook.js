'use strict'
phrases.Logbuch=['Logbuch','Журнал','Logbook','Journal','Diario']
const logbook=(()=>{
 const fields={
 qAutoText:'HUD bei Live-Verbindung mit offenen Aufgaben starten|Включать HUD при подключении, если есть задачи|Start HUD on connection with open tasks|Activer le HUD à la connexion avec des tâches ouvertes|Iniciar HUD al conectar con tareas pendientes',
 qMeta:'Persönliche Aufgaben|Личные задачи|Personal tasks|Tâches personnelles|Tareas personales',
 qWhat:'Aufgabe|Задача|Task|Tâche|Tarea',
 qWhere:'Ort · optional|Место · необязательно|Location · optional|Lieu · facultatif|Lugar · opcional',
 qWhy:'Private Notiz|Личная заметка|Private note|Note privée|Nota privada',
 qCancel:'Abbrechen|Отмена|Cancel|Annuler|Cancelar',
 qPreview:'Im Windows-HUD|В HUD Windows|Windows HUD|Dans le HUD Windows|En el HUD de Windows',
 qHint:'Die ersten fünf offenen Aufgaben erscheinen rechts vom Kompass. Aufgaben am aktuellen Ort stehen oben, gefolgt von der angehefteten und den neuesten Aufgaben. Notizen bleiben hier.|Справа от компаса видны первые пять задач. Сначала местные, затем закреплённая и новые. Заметки остаются здесь.|The first five open tasks appear to the right of the compass. Local tasks come first, followed by pinned and recent tasks. Notes stay here.|À droite du compas, les cinq premières tâches ouvertes. Priorité au lieu, puis aux tâches épinglées et récentes. Les notes restent ici.|A la derecha de la brújula verás hasta cinco tareas. Primero las locales, después las fijadas y las recientes. Las notas se quedan aquí.'
 }
 let data=null,current={},closed=false,editing='',busy=false,stamp='',loaded=false
 const err=code=>txt('qError',code==='conflict'?L('Liste aktualisiert. Bitte erneut prüfen.|Список обновлён. Проверь ещё раз.|List updated. Review and retry.|Liste actualisée. Vérifie et réessaie.|Lista actualizada. Revisa e inténtalo de nuevo.'):
 code==='invalid'?L('Bitte Aufgabe und Ort prüfen.|Проверь задачу и место.|Check task and location.|Vérifie la tâche et le lieu.|Revisa la tarea y el lugar.'):
 L('Logbuch.json konnte nicht gelesen oder gespeichert werden. Datei und Schreibrechte prüfen.|Ошибка Logbuch.json. Проверь файл и права записи.|Cannot read or save Logbuch.json. Check the file and write permissions.|Vérifie le fichier Logbuch.json et les droits en écriture.|Revisa Logbuch.json y los permisos de escritura.'))
 function form(){
  txt('qHeading',editing?L('Aufgabe bearbeiten|Изменить задачу|Edit task|Modifier la tâche|Editar tarea'):L('Neue Aufgabe|Новая задача|New task|Nouvelle tâche|Nueva tarea'))
  txt('qSave',editing?L('Speichern|Сохранить|Save|Enregistrer|Guardar'):L('Aufgabe hinzufügen|Добавить задачу|Add task|Ajouter|Añadir tarea'))
  $('qCancel').hidden=!editing
  $('qSave').disabled=busy||!data
 }
 function edit(q){
  editing=q?.id||''
  for(const k of ['Title','Place','Note'])$('q'+k).value=q?.[k.toLowerCase()]||''
  txt('qError','');form()
  if(q)$('qTitle').focus()
 }
 function command(label,handler,kind=''){
  const b=el('button',label);b.type='button';b.onclick=handler;b.className=kind;b.disabled=busy;return b
 }
 function draw(){
  form()
  const items=data?.items||[],open=items.filter(q=>!q.done)
  txt('qOpen',L('Offen|Открытые|Open|À faire|Pendientes')+'   '+open.length)
  txt('qClosed',L('Erledigt|Готовые|Done|Terminées|Completadas')+'   '+(items.length-open.length))
  for(const [id,active] of [['qOpen',!closed],['qClosed',closed]]){
   $(id).classList.toggle('picked',active);$(id).setAttribute('aria-pressed',active)
  }
  $('qAuto').disabled=busy||!data?.show
  $('qAuto').checked=!!data?.auto
  $('qVisible').disabled=busy||!data
  $('qVisible').classList.toggle('picked',!!data?.show)
  $('qVisible').setAttribute('aria-pressed',!!data?.show)
  txt('qVisible',data?.show?L('●  Im HUD anzeigen|●  Показывать в HUD|●  Show in HUD|●  Afficher dans le HUD|●  Mostrar en HUD'):L('○  Im HUD anzeigen|○  Показывать в HUD|○  Show in HUD|○  Afficher dans le HUD|○  Mostrar en HUD'))
  const list=$('qList');list.replaceChildren()
  if(!data)return
  const shown=(current.rows||[]).filter(r=>open.some(q=>q.id===r.id))
  const tag=L('Hier|Здесь|Here|Ici|Aquí')
  const preview=$('qLine')
  preview.replaceChildren()
  if(shown.length&&data.show){
   const cap=el('div');cap.className='qCap'
   cap.append(el('strong',L('Meine Aufgaben|Мои задачи|My tasks|Mes tâches|Mis tareas')),el('b',shown.length+' / '+open.length))
   preview.append(cap)
   for(const [i,t] of shown.entries()){
    const item=el('div'),detail=el('div')
    item.className='qEntry'+(t.here?' nearby':'')
    item.append(el('b',t.pinned?'★':String(i+1).padStart(2,'0')),detail)
    detail.append(el('span',t.title))
    if(t.place)detail.append(el('em',(t.here?tag+' · ':'')+t.place))
    preview.append(item)
   }
  }
  else txt('qLine',!data.show?L('Ausgeblendet|Скрыто|Hidden|Masqué|Oculto'):L('Keine offene Aufgabe|Нет открытых задач|No open tasks|Aucune tâche|Sin tareas'))
  const rank=q=>{const i=shown.findIndex(row=>row.id===q.id);return i<0?0:10-i}
  for(const q of items.filter(q=>q.done===closed).sort((a,b)=>rank(b)-rank(a))){
   const row=el('article'),body=el('div'),action=el('div'),pin=data.pin===q.id
   const check=command(q.done?'✓':'',()=>change('done',{id:q.id}),'qTick')
   check.title=q.done?L('Wieder öffnen|Вернуть|Reopen|Rouvrir|Reabrir'):L('Erledigen|Завершить|Complete|Terminer|Completar')
   check.setAttribute('aria-label',check.title+' · '+q.title)
   const top=el('div');top.className='qTags'
   if(q.place)top.append(el('small',q.place))
   if(rank(q)&&data.show)top.append(el('small',shown.find(t=>t.id===q.id)?.here?tag+' · HUD':'HUD'))
   if(pin)top.append(el('small','★'))
   if(top.childElementCount)body.append(top)
   body.append(el('h3',q.title))
   if(q.note)body.append(el('p',q.note))
   action.className='qTools'
   if(!closed)action.append(command(pin?L('Lösen|Открепить|Unpin|Détacher|Desfijar'):L('Anheften|Закрепить|Pin|Épingler|Fijar'),()=>change('pin',{id:q.id})))
   action.append(command(L('Bearbeiten|Изменить|Edit|Modifier|Editar'),()=>edit(q)))
   action.append(command(L('Löschen|Удалить|Delete|Supprimer|Eliminar'),()=>{
    if(confirm(L('Aufgabe löschen?|Удалить задачу?|Delete task?|Supprimer la tâche ?|¿Eliminar tarea?')+'\n'+q.title))change('remove',{id:q.id})
   },'qDrop'))
   row.append(check,body,action);list.append(row)
  }
  if(!list.children.length){
   const empty=el('div');empty.className='qEmpty'
   empty.innerHTML=icon('log')
   empty.append(el('h2',closed?L('Noch nichts abgehakt|Пока ничего не выполнено|Nothing completed yet|Aucune tâche terminée|Sin tareas completadas'):L('Keine offenen Aufgaben|Нет открытых задач|No open tasks|Aucune tâche en attente|Sin tareas pendientes')))
   if(!closed)empty.append(el('p',L('Was hast du beim nächsten Flug vor?|Какие планы на следующий вылет?|What’s planned for your next flight?|Que prévois-tu pour le prochain vol ?|¿Qué planeas para tu próximo vuelo?')))
   list.append(empty)
  }
 }
 async function change(quest,args={}){
  if(busy)return
  busy=true;form()
  try{
   const result=await api({quest,rev:data?.rev,...args})
   if(result.error||!result.items){
    if(result.error==='conflict')data=await api({quest:'read'})
    if(!data?.items)data=null
    err(result.error);return
   }
   data=result;txt('qError','')
   if(quest==='add')closed=false
   if(['edit','add'].includes(quest)||quest==='remove'&&editing===args.id)edit()
   if(quest!=='read')await call()
  }catch{err()}finally{busy=false;draw()}
 }
 $('qForm').onsubmit=e=>{
  e.preventDefault()
  const q={title:$('qTitle').value.trim(),place:$('qPlace').value.trim(),note:$('qNote').value.trim()}
  if(!q.title)return err('invalid')
  change(editing?'edit':'add',{...q,id:editing})
 }
 $('qCancel').onclick=()=>edit()
 $('qOpen').onclick=()=>{closed=false;draw()}
 $('qClosed').onclick=()=>{closed=true;draw()}
 $('qAuto').onchange=()=>change('autostart')
 $('qVisible').onclick=()=>change('toggle')
 function translate(){
  for(const [id,label] of Object.entries(fields))txt(id,L(label))
  txt('qName',tr('Logbuch'))
  $('qTitle').placeholder=L('5 SCU Titan kaufen|Купить 5 SCU титана|Buy 5 SCU of titanium|Acheter 5 SCU de titane|Comprar 5 SCU de titanio')
  $('qPlace').placeholder='Levski'
  draw()
 }
 function open(){
  if(!loaded){
   const locations=new Set(['Levski','Morein Base','Ruin Station',...Object.keys(worlds),...Object.keys(spaceCatalog),...poi.all.map(p=>p[0])])
   $('qLocations').replaceChildren(...Array.from(locations).sort().map(p=>new Option(p,p)))
   loaded=true
  }
  change('read')
 }
 function sync(q){
  if(!q)return
  const k=[q.rev,...(q.rows||[]).map(t=>t.id+t.here)].join()
  if(stamp===k)return
  stamp=k;current=q
  const tab=nav.children[4];tab.dataset.count=q.count||'';tab.classList.toggle('hasTasks',q.count>0)
  if(!$('logbook').hidden&&!busy){
   if(data?.rev!==q.rev&&!editing)change('read')
   else draw()
  }
 }
 return {open,translate,sync}
})()
