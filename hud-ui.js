;(()=>{
const b=document.getElementById('overlayBtn'),box=document.createElement('dialog')
box.id='overlayPanel';document.body.appendChild(box)
const t=x=>x.split('|')[lang]
let current
function renderHud(){
 const a=current
 box.innerHTML='<div class="row"><h2>Strudel HUD</h2><button id="hudX">×</button></div><div class="row"><button id="hudToggle" class="accent">'+(a.on?t('Ausblenden|Скрыть|Hide|Masquer|Ocultar'):t('Einblenden|Показать|Show|Afficher|Mostrar'))+'</button><button id="hudTest">'+(a.demo?'✓ ':'')+'Demo</button><button id="hudPos">'+(a.bottom?'↓':'↑')+' '+t('Position|Позиция|Position|Position|Posición')+'</button></div><div class="row"><select id="hudMonitor">'+Array.from({length:a.count},(_,i)=>'<option value="'+i+'">Monitor '+(i+1)+'</option>').join('')+'</select><select id="hudSize">'+[80,100,125,150].map(n=>'<option value="'+n+'">'+n+' %</option>').join('')+'</select></div><p id="hudInfo"></p><small>'+t('Rahmenloses Fenster · Ziel im Cockpit wählen|Без рамки · Выбери цель в кабине|Borderless · Choose target in cockpit|Sans bordure · Choisir la cible au cockpit|Sin bordes · Elige destino en cabina')+' · /showlocation</small>'
 const q=id=>box.querySelector('#'+id)
 q('hudInfo').textContent=a.error||(a.hot?'Ctrl + Alt + F9':'HUD · '+t('Hotkey belegt|Клавиши заняты|Hotkey unavailable|Raccourci indisponible|Atajo no disponible'))
 q('hudMonitor').value=a.screen;q('hudSize').value=a.scale
 q('hudMonitor').onchange=e=>update({screen:+e.target.value})
 q('hudSize').onchange=e=>update({scale:+e.target.value})
 q('hudX').onclick=()=>box.close()
 q('hudToggle').onclick=()=>update({on:!a.on,demo:false})
 q('hudPos').onclick=()=>update({bottom:!a.bottom})
 q('hudTest').onclick=()=>update({demo:!a.demo,on:true})
 b.classList.toggle('active',a.on)
}
async function update(v){
 current=await api({hud:{...v,lang}})
 renderHud()
}
b.onclick=async()=>{await update({});box.showModal()}
document.addEventListener('strudel-language',()=>update({}))
setInterval(async()=>{if(box.open){const r=await api({hud:{lang}});if(current.on!==r.on||current.error!==r.error){current=r;renderHud()}}},900)
})()
