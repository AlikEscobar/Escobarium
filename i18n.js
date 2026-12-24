const codes=['de','ru','en','fr','es'],longNames=['Deutsch','Русский','English','Français','Español']
let lang=Math.max(0,codes.indexOf(document.documentElement.lang))
const locale=()=>['de-DE','ru-RU','en-US','fr-FR','es-ES'][lang]
const compassLabels=['NOSW','СВЮЗ','NESW','NESO','NESO'],faceLabels=['VHLR','ПЗЛП','FBLR','AVGD','DTID']
function tr(v){
 if(typeof v!=='string')return v
 let k=v.trim().replace(/\s+/g,' '),line=phrases[v.trim()]||phrases[k]
 return line?v.replace(v.trim(),line[lang]):v
}
function message(v){
 if(!v)return v
 if(v.startsWith('Ziel liegt auf '))return tr('Ziel liegt auf ')+v.slice(15).split('. Dort')[0]+tr('. Dort neu messen.')
 const suffix=' Mit /showlocation neu messen.'
 return v.endsWith(suffix)?tr(v.slice(0,-suffix.length))+tr(suffix):tr(v)
}
const elapsed=s=>['vor '+s+' s',s+' с назад',s+' s ago','il y a '+s+' s','hace '+s+' s'][lang]
const flags=[
'<path fill="#141414" d="M0 0h36v8H0z"/><path fill="#dd1421" d="M0 8h36v8H0z"/><path fill="#ffce00" d="M0 16h36v8H0z"/>',
'<path fill="#fff" d="M0 0h36v8H0z"/><path fill="#1645b0" d="M0 8h36v8H0z"/><path fill="#de332e" d="M0 16h36v8H0z"/>',
'<rect width="36" height="24" fill="#b22234"/>'+Array.from({length:6},(_,i)=>'<rect y="'+(2*i+1)*24/13+'" width="36" height="1.85" fill="white"/>').join('')+'<rect width="16" height="12.93" fill="#3c3b6e"/>'+Array.from({length:9},(_,i)=>Array.from({length:i%2?5:6},(_,j)=>'<circle cx="'+(1.4+j*2.6+i%2*1.3)+'" cy="'+(1.1+i*1.34)+'" r=".49" fill="white"/>').join('')).join(''),
'<path fill="#053593" d="M0 0h12v24H0z"/><path fill="#fff" d="M12 0h12v24H12z"/><path fill="#ef3545" d="M24 0h12v24H24z"/>',
'<rect width="36" height="24" fill="#bc102c"/><path fill="#ffce18" d="M0 6h36v12H0z"/><path fill="#aa1620" d="M8 10h5v4l-2.5 2L8 14z"/><path stroke="#eee" d="M10 10v5m-4-5v5m9-5v5"/>'
]
const menu=document.getElementById('languages'),summary=menu.querySelector('summary')
function flag(i){return '<svg aria-hidden="true" viewBox="0 0 36 24">'+flags[i]+'</svg>'}
let bindings=[]
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
while(walker.nextNode()){
 let node=walker.currentNode,v=node.data
 if(phrases[v.trim()])bindings.push(()=>node.data=tr(v))
}
document.querySelectorAll('[title],[placeholder],[aria-label]').forEach(x=>{
 for(let attr of ['title','placeholder','aria-label']){
 let v=x.getAttribute(attr);if(v)bindings.push(()=>x.setAttribute(attr,tr(v)))
 }
})
function localize(){
 document.documentElement.lang=codes[lang];document.title='Escobarium 1.5 · Strudel 5.7 · '+tr('Navigation')
 for(let f of bindings)f()
 summary.innerHTML=flag(lang)+codes[lang].toUpperCase()+' ⌄'
 summary.setAttribute('aria-label',['Sprache','Язык','Language','Langue','Idioma'][lang])
 menu.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',i===lang))
}
longNames.forEach((name,i)=>{
 let b=document.createElement('button');b.innerHTML=flag(i)+name;b.lang=codes[i]
 b.onclick=async()=>{
  menu.open=false;summary.focus();if(i===lang)return
  let old=lang;lang=i;localize()
  document.dispatchEvent(new Event('strudel-language'))
  refreshLang()
  try{if(!(await api({language:codes[i]})).ok)throw Error()}catch{alert(['Sprache nicht gespeichert','Язык не сохранён','Language not saved','Langue non enregistrée','Idioma no guardado'][i])}
 }
 document.getElementById('options').append(b)
})
document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;summary.focus()}})
localize()
