(()=>{
 const canvas=document.querySelector('canvas'),msg=document.getElementById('state')
 const key=location.hash.slice(1)
 const lang=(navigator.language||'en').slice(0,2)
 const info=(d,r,e)=>lang==='de'?d:lang==='ru'?r:e
 const invalid=info('Link ungültig · Im HUD-Menü neu kopieren','Неверная ссылка · Скопируй новую в меню HUD','Invalid link · Copy again from HUD settings')
 function fail(s){canvas.hidden=true;msg.hidden=false;msg.textContent=s}
 if(!/^[a-f0-9]{48}$/.test(key)){fail(invalid);return}
 let last=0
 async function poll(){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1300)
  try{
   const res=await fetch('/hud',{method:'POST',headers:{'X-Hud-Key':key},cache:'no-store',signal:controller.signal,redirect:'error'})
   if(res.status===403){fail(invalid);return}
   if(!res.ok)throw Error()
   const p=await res.json()
   paintHUD(canvas,p)
   document.body.style.backgroundColor=p.bg
   canvas.hidden=false;msg.hidden=true;last=performance.now()
  }catch{fail(info('Offline · Start.cmd prüfen','Нет связи · Проверь Start.cmd','Offline · Check Start.cmd'))}
  finally{clearTimeout(timer)}
  setTimeout(poll,canvas.hidden?1500:140)
 }
 document.addEventListener('visibilitychange',()=>{if(performance.now()-last>1500)fail('…')})
 window.addEventListener('hashchange',()=>location.reload())
 poll()
})()
