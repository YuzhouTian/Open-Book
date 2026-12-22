import assert from 'node:assert/strict'
import {trial} from './site-driver.mjs'
const url='https://www.bbc.com/zhongwen/articles/cw3dd9z94m2xo/simp'
const {browser,mode}=await trial('bbc-hints',[url])
try{
 const ui=browser.pages().at(-1)
 const p=await browser.newPage()
 console.log((await p.goto(url,{waitUntil:'domcontentloaded',timeout:30000}))?.status(),await p.title())
 const para=p.locator('main p').filter({hasText:/[\u4e00-\u9fff]{6}/}).first()
 await para.waitFor({timeout:8000})
 await para.evaluate(el=>el.scrollIntoView({block:'center'}))
 await p.waitForTimeout(1200)
 await mode('Adaptive')
 await p.waitForTimeout(1200)
 await para.evaluate(el=>el.scrollIntoView({block:'center'}))
 await p.waitForTimeout(500)
 const points=await p.evaluate(()=>Array.from(document.querySelectorAll('main p[data-openbook-space-01]')).flatMap((el,index)=>{
   if(el.firstChild?.nodeType!==Node.TEXT_NODE)return []
   const a=[],r=new Range(),t=el.firstChild
   for(let i=0;i<t.length;i++){
     if(!/\p{Script=Han}/u.test(t.data[i]))continue
     r.setStart(t,i);r.setEnd(t,i+1)
     const b=r.getBoundingClientRect(),x=b.x+b.width/2
     const above=document.elementFromPoint(x,b.y-14)
     if(b.y>100&&b.y<innerHeight-45&&above&&!above.contains(el)&&!el.contains(above)){
       a.push({index,i,ch:t.data[i]})
       break
     }
   }
   return a
 }))
 assert.ok(points.length,'Find first lines next to another block')
 const send=(type,data={})=>ui.evaluate(async msg=>(await chrome.runtime.sendMessage(msg)).value,{type,...data})
 for(const {index,i,ch} of points){
   const target=p.locator('main p[data-openbook-space-01]').nth(index)
   await target.evaluate(el=>el.scrollIntoView({block:'center'}))
   await p.waitForTimeout(400)
   const {x,y,h}=await target.evaluate((el,i)=>{
     const r=new Range()
     r.setStart(el.firstChild,i);r.setEnd(el.firstChild,i+1)
     const b=r.getBoundingClientRect()
     return {x:b.x+b.width/2,y:b.y,h:b.height}
   },i)
   const ink=layer=>p.evaluate(({layer,x,y})=>{
     const c=document.querySelector('open-book-layer').shadowRoot.querySelectorAll('canvas')[layer]
     const b=c.getBoundingClientRect()
     return c.getContext('2d').getImageData(Math.round(x-b.x)-6,Math.round(y-b.y)-13,12,13).data.some(v=>v)
   },{layer,x,y})
   await p.mouse.move(x,y+h/2)
   await p.waitForTimeout(320)
   await p.keyboard.press('Shift+K')
   await p.waitForTimeout(350)
   const key=(await send('profile')).undo
   const before=[await ink(0),await ink(1)]
   await p.mouse.move(x,y-7,{steps:5})
   await p.mouse.click(x,y-7)
   await p.waitForTimeout(400)
   assert.equal(key?.[0],ch)
   assert.deepEqual(before,[false,true],'Known must reveal on hover')
   assert.equal((await send('profile')).records[key]?.state,'learning')
   assert.equal(await ink(0),true,'Learning must be painted immediately')
   await p.mouse.move(10,10)
   await p.waitForTimeout(200)
 }
 console.log(points.length,'BBC paragraph starts passed')
}finally{await browser.close()}

