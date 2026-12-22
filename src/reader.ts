import {annotations} from './annotations'
import type {HintToken as Token} from './lexicon'
import {showCard} from './dictionary'
import type {Mode} from './browser'
import {status,validKey,hidesHint} from './learning'
import {request,type View} from './client'

const skip='script,style,noscript,textarea,input,select,button,svg,math,ruby,rt,rp,[contenteditable],[role=textbox],[hidden],[aria-hidden=true],[lang|=ja i]'
const attr='data-openbook-space-01'
const eligible='p,blockquote,h1,h2,h3'
const scrollMargin=300
type Layer='page'|'viewport'
const labelHeight=(h:number)=>Math.max(13,Math.min(23,h*.6))
type Hit={ink?:{left:number,right:number,top:number},node:Text,offset:number,key:string,personal:boolean,certain:boolean,token:Token,x:number,y:number,w:number,h:number,label:string,hidden:boolean,layer?:Layer,color:string}
function start(mode:Mode){
  const inlineMode=mode==='Adaptive'||mode==='Full Pinyin'
  const host=document.createElement('open-book-layer')
  host.setAttribute('aria-label','Open Book')
  host.style.cssText='all:initial!important;position:absolute!important;top:0!important;left:0!important;width:0!important;height:0!important;pointer-events:none!important;z-index:2147483647!important'
  const shadow=host.attachShadow({mode:'open'})
  const pageCanvas=document.createElement('canvas')
  const viewportCanvas=document.createElement('canvas')
  const band=document.createElement('div')
  // The zero-size wrapper lets the canvas scroll natively without enlarging the page.
  band.style.cssText='position:absolute;width:0;height:0;overflow:clip'
  pageCanvas.style.cssText='position:absolute;top:0;left:0'
  pageCanvas.setAttribute('aria-hidden','true')
  viewportCanvas.style.cssText='position:fixed;top:0;left:0'
  viewportCanvas.setAttribute('aria-hidden','true')
  if(inlineMode){band.append(pageCanvas);shadow.append(band)}
  const card=document.createElement('div')
  card.style.cssText='position:fixed;display:none;max-width:min(310px,90vw);box-sizing:border-box;padding:12px 15px;border-radius:10px;background:#113f38;color:white;font:15px/1.4 system-ui;box-shadow:0 4px 16px #0003;overflow-wrap:anywhere'
  card.style.pointerEvents='auto'
  const notice=document.createElement('output')
  notice.setAttribute('role','status')
  notice.style.cssText='position:fixed;display:none;bottom:24px;left:50%;transform:translateX(-50%);max-width:90vw;background:#113f38;color:white;padding:12px 18px;border-radius:12px;font:600 15px/1.4 system-ui;box-shadow:0 3px 15px #0004'
  shadow.append(viewportCanvas,card,notice)
  let noticeTimer=0,overCard=false
  function announce(message:string){
    if(abort.signal.aborted)return
    clearTimeout(noticeTimer)
    notice.textContent=message
    notice.style.display='block'
    noticeTimer=window.setTimeout(()=>{notice.style.display='none'},2400)
  }
  async function mark(key:string,state:'known'|'learning'|'toggle'){
    clearTimeout(checkTimer)
    try{
      if(state==='toggle')state=await request<'known'|'learning'>('toggle',{key})
      else if(!await request('mark',{key,state}))throw Error()
      if(!state)throw Error()
      const help=mode==='Full Pinyin'?'Full Pinyin keeps hints on':mode==='Hover only'?'Hover only stays on':'Saved for Adaptive'
      announce(key+' · '+(state==='known'?'Known':'Learning')+' · '+help)
      await refresh()
    }catch{announce('Could not save. Refresh this tab and try again.')}
  }
  const style=document.createElement('style')
  style.textContent='['+attr+']{line-height:2.35!important}'
  const spaced=new Set<HTMLElement>()
  const texts=new Set<Text>()
  const abort=new AbortController()
  let frame=0, hits:Hit[]=[], hover:Hit|undefined
  const resolve=annotations(schedule,abort.signal)
  let timer=0,tracked:Token|undefined,expanded=false
  let view:View|undefined
  let checked:Hit|undefined,checkTimer=0
  function cancelCheck(){clearTimeout(checkTimer);checked=undefined}
  function monitor(hit?:Hit){
    if(!hit||!view||view.rule.private||!hit.certain||!validKey(hit.key)||mode==='Full Pinyin'||
       document.hidden||!document.hasFocus()||chrome.extension.inIncognitoContext){cancelCheck();return}
    if(checked?.node===hit.node&&checked.offset===hit.offset&&checked.key===hit.key)return
    cancelCheck()
    checked=hit
    checkTimer=window.setTimeout(()=>{
      if(!document.hidden&&document.hasFocus()&&!abort.signal.aborted&&checked===hit){
        void request('check',{key:hit.key}).catch(()=>{})
      }
    },1000)
  }
  async function refresh(){
    try{
      const value=await request<View>('profile')
      if(abort.signal.aborted||value.revision<(view?.revision??-1))return
      if(value.rule.activation==='Off'){window.openBookTrial?.('Off');return}
      view=value
      if(value.rule.private)cancelCheck()
      if(mode!=='Full Pinyin'||hover) schedule()
    }catch{if(!abort.signal.aborted)window.openBookTrial?.('Off')}
  }
  function changed(msg:{type:string,correctionsChanged?:boolean}){
    if(msg.type!=='profileChanged')return
    if(msg.correctionsChanged){
      cancelCheck()
      resolve.invalidate()
      schedule()
    }
    void refresh()
  }
  const observer=new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='childList') record.addedNodes.forEach(scan)
      else if(record.type==='characterData') scan(record.target)
    }
    schedule()
  })
  function scan(root:Node){
    if(root===host || root===style)return
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
    let n:Node|null=root instanceof Text?root:walker.nextNode()
    while(n){
      const t=n as Text
      if(/\p{Script=Han}/u.test(t.data)) texts.add(t)
      else texts.delete(t)
      n=walker.nextNode()
    }
  }
  // Web Animations and layout shifts can move text without DOM mutations.
  const anchors=new Map<HTMLElement,DOMRect>()
  const watch=window.setInterval(()=>{
    if(frame||document.hidden)return
    for(const [el,old] of anchors){
      const box=el.getBoundingClientRect()
      if(box.x!==old.x||box.y!==old.y||box.width!==old.width||box.height!==old.height){
        schedule()
        break
      }
    }
  },100)
  function stop(){
    clearInterval(watch);clearTimeout(timer);clearTimeout(noticeTimer);cancelCheck()
    chrome.runtime.onMessage.removeListener(changed)
    anchors.clear()
    abort.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
    host.remove()
    style.remove()
    for(const el of spaced) el.removeAttribute(attr)
    texts.clear()
    spaced.clear()
  }
  function schedule(){
    if(!frame) frame=requestAnimationFrame(()=>{
      frame=0
      try{layout()}catch{window.openBookTrial?.('Off')}
    })
  }
  const wikipedia=location.hostname==='wikipedia.org'||location.hostname.endsWith('.wikipedia.org')
  function wikiProse(el:HTMLElement){
    return wikipedia && el.matches('.mw-parser-output p, .mw-parser-output blockquote') &&
      !el.closest('table,nav,aside,.infobox,.sidebar,.navbox,.metadata,.mw-editsection,.reflist')
  }
  function inlineLayer(el:HTMLElement):Layer|undefined{
    if(wikipedia && el.closest('table,.infobox,.sidebar,.navbox,.metadata,.reflist'))return
    if(el.querySelector('input,button,select,textarea,[contenteditable]'))return
    if(!wikiProse(el)&&el.querySelectorAll('a').length>=3 && !el.textContent.match(/[。！？；]/))return
    let layer:Layer='page'
    for(let p:HTMLElement|null=el;p && p!==document.body;p=p.parentElement){
      const s=getComputedStyle(p)
      if(p.computedStyleMap?.().get('height')?.toString()!=='auto' ||
         s.maxHeight!=='none' || s.whiteSpace==='nowrap')return
      if(s.overflowY!=='visible'||s.position==='fixed'||s.position==='absolute'||
         s.transform!=='none'||s.writingMode!=='horizontal-tb'||p.matches('nav,header,footer,aside,[role=dialog]'))return
      if(s.position==='sticky')layer='viewport'
    }
    return layer
  }
  let pointer:{x:number,y:number}|undefined
  function labelAt(x:number,y:number){
    // Prefer actual lettering where a long syllable crosses a column edge.
    // Short syllables still get the full width of the character beneath.
    return hits.find(a=>a.ink&&x>=a.ink.left&&x<=a.ink.right&&y>=a.ink.top&&y<a.y)
      ??hits.find(a=>a.ink&&x>=a.x&&x<a.x+a.w&&y>=a.ink.top&&y<a.y)
  }
  function underPointer(){
    if(!pointer)return
    const {x,y}=pointer
    const character=hits.find(a=>x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)
    if(character)return character
    return labelAt(x,y)
  }
  // Wikipedia readers prefer inline hints even if text reflows around a float.
  // Other MediaWiki sites retain the original line-break guard.
  // Test actual text fragments, including links, before the browser paints.
  let checkedWidth=0
  let rejected=new WeakSet<HTMLElement>()
  function spaceBlocks(blocks:Set<HTMLElement>){
    const pending=[...blocks].filter(b=>!spaced.has(b)&&!rejected.has(b))
    if(!pending.length)return
    if(wikipedia){
      for(const b of pending){b.setAttribute(attr,'');spaced.add(b)}
      return
    }
    const roots=new Set(pending.map(b=>b.closest('.mw-parser-output')).filter(Boolean))
    const range=new Range()
    function shape(p:Element){
      range.selectNodeContents(p)
      return Array.from(range.getClientRects(),r=>r.x+','+r.width).join('|')
    }
    const before=new Map<Element,string>()
    for(const root of roots){
      for(const p of root!.querySelectorAll('p,blockquote')){
        const rect=p.getBoundingClientRect()
        if(rect.height && rect.bottom>=-400 && rect.top<=innerHeight+1200)before.set(p,shape(p))
      }
    }
    for(const b of pending){b.setAttribute(attr,'');spaced.add(b)}
    function undo(b:HTMLElement){
      b.removeAttribute(attr)
      spaced.delete(b)
      rejected.add(b)
    }
    for(const [p,original] of before){
      if(shape(p)===original)continue
      const own=p.closest<HTMLElement>('['+attr+']')
      if(own && pending.includes(own))undo(own)
      // Earlier paragraphs can push this one past the same float too.
      if(shape(p)!==original){
        const root=p.closest('.mw-parser-output')
        for(const b of pending)if(root?.contains(b)&&
          (b.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING))undo(b)
      }
    }
  }
  function layout(){
    if(checkedWidth!==innerWidth){
      for(const b of spaced)b.removeAttribute(attr)
      spaced.clear()
      rejected=new WeakSet()
      checkedWidth=innerWidth
    }
    hover=undefined
    hits=[]
    anchors.clear()
    const blocks=new Set<HTMLElement>()
    const visible:{t:Text,el:HTMLElement,block:HTMLElement|null}[]=[]
    const range=new Range()
    const offscreen=(r:DOMRect)=>r.bottom< -scrollMargin||r.top>innerHeight+scrollMargin
    // Retain earlier spacing above the viewport so scrolling does not jump.
    for(const b of spaced)if(b.isConnected&&offscreen(b.getBoundingClientRect()))blocks.add(b)
    const outside=new Map<HTMLElement,boolean>()
    const approved=new Map<HTMLElement,Layer|undefined>()
    for(const t of texts){
      if(!t.isConnected){texts.delete(t);continue}
      const el=t.parentElement
      if(!el)continue
      if(!outside.has(el)){
        const box=el.getBoundingClientRect()
        outside.set(el,box.height>0&&offscreen(box))
      }
      if(outside.get(el)||el.closest(skip)||el.isContentEditable)continue
      const block=inlineMode?el.closest<HTMLElement>(eligible):null
      if(block&&!approved.has(block))approved.set(block,inlineLayer(block))
      if(block&&spaced.has(block)&&approved.get(block))blocks.add(block)
      range.selectNodeContents(t)
      const box=range.getBoundingClientRect()
      if(!box.width||offscreen(box))continue
      const s=getComputedStyle(el)
      if(s.visibility!=='visible'||s.writingMode!=='horizontal-tb')continue
      if(block && !blocks.has(block) && !block.hasAttribute(attr) && approved.get(block)){
        const bs=getComputedStyle(block)
        if(!(parseFloat(bs.lineHeight)>2.35*parseFloat(bs.fontSize)))blocks.add(block)
      }
      visible.push({t,el,block})
    }
    for(const b of spaced) if(!blocks.has(b)){b.removeAttribute(attr);spaced.delete(b)}
    spaceBlocks(blocks)
    const entries=resolve(visible.map(v=>v.t))
    const flow=new Map<Element,boolean>()
    function inFlow(element:Element):boolean{
      if(!flow.has(element)){
        const position=getComputedStyle(element).position
        flow.set(element,(position==='static'||position==='relative')&&
          (!element.parentElement||inFlow(element.parentElement)))
      }
      return flow.get(element)!
    }
    // elementFromPoint sees our own shadow host when the dictionary is open.
    // Measure the underlying page, keeping real sticky overlays in the way.
    card.style.pointerEvents='none'
    for(const {t,el,block} of visible){
      anchors.set(el,el.getBoundingClientRect())
      const s=getComputedStyle(el)
      const layer=block&&spaced.has(block)&&parseFloat(s.lineHeight)>=2.1*parseFloat(s.fontSize)?approved.get(block):undefined
      for(let i=0;i<t.length;i++){
        const annotation=entries.get(t)?.get(i)
        if(!annotation)continue
        const {label,token,length,key,certain}=annotation
        range.setStart(t,i);range.setEnd(t,i+length)
        const {x,y,width:w,height:h}=range.getBoundingClientRect()
        if(!w||!h||y< -scrollMargin||y>innerHeight+scrollMargin||x<0||x+w/2>=document.documentElement.clientWidth)continue
        const onScreen=y>=0&&y<innerHeight
        if(onScreen){
          const top=document.elementFromPoint(x+w/2,Math.min(innerHeight-1,y+h/2))
          if(!top||!(top===el||el.contains(top)))continue
        }
        // Protect the top of the label from sticky headers. At a paragraph
        // boundary the probe can instead hit ordinary padding in the previous
        // block. In that case check the centre of the syllable as well.
        const labelY=y-Math.max(14,Math.min(22,h*.55))
        const above=layer&&labelY>=0&&labelY<innerHeight?document.elementFromPoint(x+w/2,labelY):null
        let clear=above?(above.contains(el)||el.contains(above)):layer==='page'&&!onScreen
        if(!clear&&above&&block&&labelY<block.getBoundingClientRect().top&&inFlow(above)){
          const centre=document.elementFromPoint(x+w/2,y-labelHeight(h)/2)
          clear=!!centre&&(centre.contains(el)||el.contains(centre))
        }
        const state=view?status(view,key):'unassessed'
        const hidden=mode==='Adaptive'&&hidesHint(state,certain)
        const visibleLayer=clear?layer:undefined
        if(onScreen||visibleLayer)hits.push({node:t,offset:i,key,personal:annotation.personal,certain,x,y,w,h,token,label,hidden,layer:visibleLayer,color:s.color})
      }
    }
    card.style.pointerEvents='auto'
    if(inlineMode)paintPage()
    hover=underPointer()
    if(!overCard)monitor(hover)
    paint()
  }
  function clearCanvas(canvas:HTMLCanvasElement,width:number,height:number){
    const d=devicePixelRatio
    const pixelWidth=Math.round(width*d),pixelHeight=Math.round(height*d)
    if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){
      canvas.width=pixelWidth
      canvas.height=pixelHeight
    }
    canvas.style.width=width+'px'
    canvas.style.height=height+'px'
    const ctx=canvas.getContext('2d')!
    ctx.setTransform(d,0,0,d,0,0)
    ctx.clearRect(0,0,width,height)
    ctx.textAlign='center'
    return ctx
  }
  function paintPage(){
    const {x,y}=host.getBoundingClientRect()
    const top=Math.max(0,-y-scrollMargin)
    const height=innerHeight+scrollMargin-Math.min(0,y+top)
    band.style.top=top+'px'
    band.style.left=-x+'px'
    band.style.overflowClipMargin=Math.max(innerWidth,height)+'px'
    const ctx=clearCanvas(pageCanvas,innerWidth,height)
    const box=pageCanvas.getBoundingClientRect()
    ctx.translate(-box.x,-box.y)
    drawLabels(ctx,'page')
  }
  function drawLabels(ctx:CanvasRenderingContext2D,layer:Layer){
    // Use a naturally narrow face and share the available space between
    // neighbours. Keep the label close to its character even beside a gap.
    const labels=hits.filter(a=>a.layer===layer&&a.label).map(a=>{
      const size=Math.max(11,Math.min(20,Math.round(a.h*.52)))
      const font=size+'px "Arial Narrow", Arial, sans-serif'
      ctx.font=font
      const mid=a.x+a.w/2
      return {a,mid,font,width:ctx.measureText(a.label).width,
        left:Math.max(0,mid-a.w),right:Math.min(innerWidth,mid+a.w)}
    }).sort((u,v)=>u.mid-v.mid)
    for(let i=0;i<labels.length;i++){
      const u=labels[i]
      for(let j=i+1;j<labels.length;j++){
        const v=labels[j],gap=v.mid-u.mid
        if(gap>u.a.w+20)break
        if(Math.abs(u.a.y-v.a.y)>Math.min(u.a.h,v.a.h)*.55)continue
        const edge=u.mid+gap*u.width/(u.width+v.width)
        u.right=Math.min(u.right,edge-1)
        v.left=Math.max(v.left,edge+1)
      }
    }
    for(const {a,mid,font,width,left,right} of labels){
      const shift=a.w*.18
      const fit=Math.min(width,right-left,2*(mid+shift-left),2*(right-mid+shift))
      if(fit<1)continue
      const x=Math.max(left+fit/2,Math.min(mid,right-fit/2))
      ctx.fillStyle=a.color
      ctx.font=font
      a.ink={left:x-fit/2,right:x+fit/2,top:a.y-labelHeight(a.h)}
      if(!a.hidden)ctx.fillText(a.label,x,a.y-2,fit)
    }
  }
  function paint(){
    const ctx=clearCanvas(viewportCanvas,innerWidth,innerHeight)
    if(inlineMode)drawLabels(ctx,'viewport')
    if(hover?.hidden&&hover.ink){
      const {left,right}=hover.ink
      ctx.font=Math.max(11,Math.min(20,Math.round(hover.h*.52)))+'px "Arial Narrow", Arial, sans-serif'
      ctx.fillStyle=hover.color
      ctx.fillText(hover.label,(left+right)/2,hover.y-2,right-left)
    }
    card.style.display='none'
    if(tracked!==hover?.token){
      clearTimeout(timer)
      tracked=hover?.token
      expanded=false
      if(tracked)timer=window.setTimeout(()=>{expanded=true;paint()},200)
    }
    if(hover&&expanded){
      const t=hover.token
      showCard(card,t.word,t.labels.join(' ').trim()||t.entries[0].reading,t.entries,t.kind==='character')
      if(view&&validKey(hover.key)){
        const info=document.createElement('div')
        info.style.cssText='margin-top:8px;border-top:1px solid #ffffff42;padding-top:6px;font:13px/1.5 system-ui'
        const state=status(view,hover.key)
        const reason=state==='estimated'&&!hover.certain?'ambiguous':state
        const key=hover.key
        info.textContent=key+' · '+reason+(hover.personal?' · Personal':'')
        const actions=document.createElement('div')
        actions.style.cssText='display:flex;gap:7px;margin-top:7px'
        for(const choice of ['known','learning'] as const){
          const button=document.createElement('button')
          button.type='button'
          button.textContent=choice==='known'?'Known · Shift+K':'Learning · Shift+L'
          button.setAttribute('aria-pressed',String(choice===state))
          button.style.cssText='border:1px solid #9dc5b8;border-radius:7px;padding:6px 9px;font:600 13px system-ui;cursor:pointer;white-space:nowrap;'+
            (choice===state?'background:#c3f6d9;color:#123f36':'background:transparent;color:white')
          button.addEventListener('click',event=>{
            event.stopPropagation()
            if(event.isTrusted)void mark(key,choice)
          })
          actions.append(button)
        }
        card.append(info,actions)
      }
      card.style.display='block'
      card.style.left='0px'
      const x=Math.min(innerWidth-card.offsetWidth-10,hover.x+hover.w/2-card.offsetWidth/2)
      card.style.left=Math.max(8,x)+'px'
      const y=(hover.ink?.top??hover.y)-card.offsetHeight-4
      card.style.top=Math.max(0,y>0?y:Math.min(innerHeight-card.offsetHeight,hover.y+hover.h+3))+'px'
    }else if(hover&&hover.label&&!hover.ink){
      const x=Math.max(38,Math.min(innerWidth-38,hover.x+hover.w/2))
      const y=hover.y>40?hover.y-38:hover.y+hover.h+3
      ctx.fillStyle='#113f38'
      ctx.beginPath();ctx.roundRect(x-36,y,72,32,7);ctx.fill()
      ctx.fillStyle='white';ctx.font='17px Arial'
      ctx.fillText(hover.label,x,y+22)
    }
  }
  const opts={capture:true,signal:abort.signal}
  try{
    chrome.runtime.onMessage.addListener(changed)
    void refresh()
    document.documentElement.append(host)
    if(inlineMode)document.head.append(style)
    scan(document.body)
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','class','style','contenteditable','aria-hidden','lang']})
    for(const event of ['scroll','resize','load','transitionstart','transitionend','animationstart','animationend'])window.addEventListener(event,schedule,opts)
    document.fonts.addEventListener('loadingdone',schedule,opts)
    if(inlineMode)window.addEventListener('click',event=>{
      if(!event.isTrusted||event.button!==0||event.detail===0||event.altKey||event.shiftKey||event.ctrlKey||event.metaKey||
        event.composedPath().includes(host)||!getSelection()?.isCollapsed)return
      const hit=labelAt(event.clientX,event.clientY)
      if(!hit||!validKey(hit.key)||!hit.node.isConnected||!view)return
      if(hit.hidden&&hit!==hover)return
      event.preventDefault()
      event.stopImmediatePropagation()
      void mark(hit.key,'toggle')
    },opts)
    // Keep the selected character while crossing the gap to its actions.
    window.addEventListener('pointermove',e=>{
      if(!e.isTrusted)return
      const x=e.clientX,y=e.clientY
      overCard=e.composedPath().includes(card)
      if(overCard){cancelCheck();return}
      if(expanded&&hover&&card.style.display==='block'){
        const r=card.getBoundingClientRect()
        // Follow the triangle from the original pointer to the card edge.
        // Horizontal movement along a line must still select adjacent readings.
        // Native hit testing can round the last subpixel outside the card.
        if(x>=r.left-1&&x<=r.right+1&&y>=r.top-2&&y<=r.bottom+2){
          cancelCheck()
          return
        }
        const edge=r.bottom<=hover.y?r.bottom:r.top
        const travel=pointer&&edge!==pointer.y?(y-pointer.y)/(edge-pointer.y):0
        if(pointer&&travel>0&&travel<=1&&
           x>=pointer.x+(r.left-pointer.x)*travel-3&&
           x<=pointer.x+(r.right-pointer.x)*travel+3){
          cancelCheck()
          return
        }
      }
      pointer={x,y}
      const next=underPointer()
      monitor(next)
      if(next!==hover){hover=next;paint()}
    },opts)
    function exit(){overCard=false;pointer=undefined;hover=undefined;cancelCheck();paint()}
    document.addEventListener('pointerleave',exit,{signal:abort.signal})
    window.addEventListener('blur',exit,{signal:abort.signal})
    document.addEventListener('visibilitychange',exit,opts)
    window.addEventListener('keydown',e=>{
      if(!e.isTrusted||e.repeat||e.isComposing||
        e.composedPath().some(el=>el instanceof Element&&el.matches('input,textarea,select,[contenteditable],[role=textbox]')))return
      if(e.key==='Escape'&&hover){exit();return}
      if(!e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||e.getModifierState('AltGraph'))return
      const key=e.key.toLowerCase()
      if(key!=='k'&&key!=='l')return
      if(!hover||!validKey(hover.key))return
      e.preventDefault()
      e.stopImmediatePropagation()
      void mark(hover.key,key==='k'?'known':'learning')
    },opts)
    layout()
    return stop
  }catch(e){stop();throw e}
}
let current:Mode='Off'
let dispose:(()=>void)|undefined
function setMode(mode?:Mode){
  if(mode && mode!==current){
    dispose?.()
    dispose=undefined
    current='Off'
    if(mode!=='Off')dispose=start(mode)
    current=mode
  }
  return current
}

function containsChinese(root:Node){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  let node:Node|null=root instanceof Text?root:walker.nextNode()
  while(node){
    if(/\p{Script=Han}/u.test((node as Text).data)&&!node.parentElement?.closest(skip))return true
    node=walker.nextNode()
  }
  return false
}

// Popup injection can precede document_idle or reach a tab open before installation.
if(!window.openBookTrial){
  let enabled:boolean|undefined
  let generation=0
  let pending=Promise.resolve()
  const detector=new MutationObserver(records=>{
    if(records.some(r=>r.type==='characterData'?containsChinese(r.target):
      Array.from(r.addedNodes).some(containsChinese)))pending=activate()
  })
  async function activate(){
    detector.disconnect()
    const token=++generation
    try{
      const {rule}=await request<View>('profile')
      if(token===generation)setMode(rule.activation==='manual'?'Adaptive':rule.activation)
    }catch{/* Leave the page untouched if site preferences are unavailable. */}
  }
  window.openBookTrial=mode=>{
    if(mode){generation++;detector.disconnect()}
    return setMode(mode)
  }
  window.openBookSync=on=>{
    if(enabled===on)return pending
    enabled=on
    generation++
    detector.disconnect()
    if(!on)setMode('Off')
    else if(document.body&&containsChinese(document.body))return pending=activate()
    else detector.observe(document,{childList:true,subtree:true,characterData:true})
    return pending=Promise.resolve()
  }
  chrome.storage.local.onChanged.addListener(changes=>{
    if(changes.enabled)void window.openBookSync?.(!!changes.enabled.newValue)
  })
  void chrome.storage.local.get('enabled').then(result=>{
    if(enabled===undefined)void window.openBookSync?.(!!result.enabled)
  })
}












