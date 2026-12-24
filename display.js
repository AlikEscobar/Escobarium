const paintHUD=(canvas,p)=>{
 const ctx=canvas.getContext('2d')
 const ratio=Math.max(2,Math.min(4,Math.ceil((canvas.clientWidth||p.w)*devicePixelRatio/p.w)))
 if(canvas.width!==p.w*ratio||canvas.height!==p.h*ratio){
  canvas.width=p.w*ratio;canvas.height=p.h*ratio
 }
 ctx.setTransform(ratio,0,0,ratio,0,0)
 ctx.textBaseline='middle'
 for(const op of p.ops){
  if(op[0]==='r'){
   const [,x,y,w,h,col]=op
   ctx.fillStyle=col;ctx.fillRect(x,y,w,h)
  }else if(op[0]==='p'){
   const [,x,y,a,b,col,n]=op
   ctx.strokeStyle=col;ctx.lineWidth=n
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
  }else{
   const [,x,y,w,text,n,col,align]=op
   ctx.textAlign={l:'left',r:'right',c:'center'}[align]
   ctx.fillStyle=col
   ctx.font='600 '+n+'px "Segoe UI", Arial, sans-serif'
   let str=text
   if(ctx.measureText(str).width>w){
    while(str&&ctx.measureText(str+'…').width>w)str=str.slice(0,-1)
    str+='…'
   }
   ctx.fillText(str,align==='l'?x:align==='c'?x+w/2:x+w,y+.5)
  }
 }
}
