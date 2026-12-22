import assert from 'node:assert/strict'
export async function stress(p,mode){
 await p.evaluate(()=>{
   document.body.innerHTML='<header style="position:sticky;top:0;background:white;z-index:2;height:50px">新闻 首页</header><section id="moving"><p>今天上海下雨</p></section><main></main>'
   document.querySelector('main').innerHTML=Array.from({length:600},(_,i)=>'<p>今天北京新闻，上海市民在家看书。'+i+'</p>').join('')
 })
 const before=await p.locator('body').innerHTML()
 await mode('Full Pinyin')
 const stats=await p.evaluate(async()=>{
   const frame=()=>new Promise(r=>requestAnimationFrame(r))
   const c=document.querySelector('open-book-layer').shadowRoot.querySelector('canvas')
   const ink=(x,y,w,h)=>{
     const box=c.getBoundingClientRect(),d=devicePixelRatio
     return c.getContext('2d').getImageData(Math.round((x-box.x)*d),Math.round((y-box.y)*d),Math.round(w*d),Math.round(h*d)).data.some(v=>v)
   }
   const range=new Range()
   const targets=[...document.querySelectorAll('main p')].slice(0,24).map(el=>{
     range.setStart(el.firstChild,0);range.setEnd(el.firstChild,1)
     return range.getBoundingClientRect()
   })
   const visible=targets.find(box=>box.top>250)
   const entering=targets.find(box=>box.top>innerHeight+20)
   const before=c.getBoundingClientRect().top
   const height=document.documentElement.scrollHeight
   const width=document.documentElement.scrollWidth
   const startY=scrollY
   scrollBy(0,160)
   const delta=scrollY-startY
   // Sample in the same task, before the scroll event can repaint the canvas.
   const nativeScroll=delta===160&&c.getBoundingClientRect().top===before-delta
   const aligned=[visible,entering].every(box=>box&&ink(box.x,box.top-delta-18,box.width,18))
   const pageSizePreserved=height===document.documentElement.scrollHeight&&width===document.documentElement.scrollWidth
   const times=[]
   let stickyInk=0,missing=0
   for(let i=0;i<100;i++){
     const start=performance.now()
     scrollTo(0,(document.body.scrollHeight-innerHeight)*Math.min(i,100-i)/50)
     await frame();await frame()
     times.push(performance.now()-start)
     if(ink(0,0,innerWidth,50))stickyInk++
     if(!ink(100,100,500,600))missing++
   }
   scrollTo(0,0)
   await frame();await frame()
   const moving=document.querySelector('#moving')
   const anim=moving.animate([{transform:'translateX(0)'},{transform:'translateX(320px)'}],{duration:450,fill:'forwards'})
   await anim.finished;await new Promise(r=>setTimeout(r,200))
   await frame();await frame()
   const r=new Range();r.selectNodeContents(moving.querySelector('p'))
   const {x,y}=r.getBoundingClientRect()
   const stale=ink(x-320,y-18,120,18)
   anim.cancel()
   times.sort((a,b)=>a-b)
   return {nativeScroll,aligned,pageSizePreserved,stickyInk,missing,stale,p95:Math.round(times[94])}
 })
 console.log('Scroll and animation',stats)
 await mode('Off')
 assert.ok(await p.locator('body').innerHTML()===before,'Long page restoration failed')
 assert.ok(stats.nativeScroll,'The Pinyin canvas must scroll before it can be repainted')
 assert.ok(stats.aligned,'Visible and incoming Pinyin must stay aligned during scrolling')
 assert.ok(stats.pageSizePreserved,'The Pinyin canvas must not create overflow')
 assert.equal(stats.stickyInk,0)
 assert.equal(stats.missing,0)
 assert.equal(stats.stale,false)
}


