export type Appearance={size:number,color:string,opacity:number,position:'above'|'below'}
export const defaults:Appearance={size:10,color:'auto',opacity:100,position:'above'}
export const sizes=Array.from({length:11},(_,i)=>i+8)
export function validAppearance(a:Appearance){
  return !!a&&typeof a==='object'&&Object.keys(a).every(k=>Object.hasOwn(defaults,k))&&
    sizes.includes(a.size)&&Number.isInteger(a.opacity)&&a.opacity>=20&&a.opacity<=100&&
    (a.position==='above'||a.position==='below')&&typeof a.color==='string'&&
    (a.color==='auto'||/^#[0-9a-f]{6}$/i.test(a.color))
}
export function sameAppearance(a:Appearance,b:Appearance){
  return a.size===b.size&&a.opacity===b.opacity&&a.color===b.color&&a.position===b.position
}
export function hintColor(a:Appearance,textColor:string){
  if(a.color!=='auto')return a.color
  const [r,g,b]=(textColor.match(/[\d.]+/g)??[]).map(Number)
  return .299*r+.587*g+.114*b>150?'#c2c7cb':'#666b70'
}

type Ink={left:number,right:number,top:number,bottom:number,font:string,baseline:number}
export type Label={x:number,y:number,w:number,h:number,label:string,color:string,hidden:boolean,ink?:Ink}
const font=(size:number)=>size+'px "Arial Narrow", Arial, sans-serif'
export function paintHint(ctx:CanvasRenderingContext2D,a:Label,appearance:Appearance){
  if(!a.ink)return
  const {left,right,font,baseline}=a.ink
  ctx.font=font
  ctx.fillStyle=a.color
  ctx.globalAlpha=appearance.opacity/100
  ctx.fillText(a.label,(left+right)/2,baseline,right-left)
  ctx.globalAlpha=1
}

// Reserve the same space for hidden readings so revealing a hint never moves its neighbours.
export function drawHints(ctx:CanvasRenderingContext2D,hits:Label[],appearance:Appearance,width:number){
  const {size,position}=appearance
  ctx.textAlign='center'
  ctx.font=font(size)
  const labels=hits.map(a=>{
    a.ink=undefined
    const mid=a.x+a.w/2
    return {a,mid,width:ctx.measureText(a.label).width,left:0,right:width}
  }).sort((u,v)=>u.mid-v.mid)
  const widest=labels.reduce((n,l)=>Math.max(n,l.width),0)
  for(let i=0;i<labels.length;i++){
    const u=labels[i]
    for(let j=i+1;j<labels.length;j++){
      const v=labels[j],gap=v.mid-u.mid
      if(gap>widest+3)break
      if(Math.abs(u.a.y-v.a.y)>Math.min(u.a.h,v.a.h)*.55)continue
      const edge=u.mid+gap*u.width/(u.width+v.width)
      u.right=Math.min(u.right,edge-1)
      v.left=Math.max(v.left,edge+1)
    }
  }
  for(const {a,mid,width:natural,left,right} of labels){
    const shift=a.w*.18
    const room=Math.min(right-left,2*(mid+shift-left),2*(right-mid+shift))
    const px=Math.min(size,Math.floor(size*room/natural))
    // Below the readable minimum, leave the word available on hover.
    if(px<8||!natural)continue
    const fit=Math.min(room,natural*px/size)
    const x=Math.max(left+fit/2,Math.min(mid,right-fit/2))
    const above=position==='above'
    const top=above?a.y-px-4:a.y+a.h
    const bottom=above?a.y:top+px+4
    a.ink={left:x-fit/2,right:x+fit/2,top,bottom,font:font(px),baseline:above?bottom-3:top+px+1}
    if(!a.hidden)paintHint(ctx,a,appearance)
  }
}
