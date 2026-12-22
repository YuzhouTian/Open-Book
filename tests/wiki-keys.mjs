import {trial} from './site-driver.mjs'
import assert from 'node:assert/strict'
const url='https://zh.wikipedia.org/wiki/中国'
const {browser,mode}=await trial('wiki-keys',[url])
try{
 const p=await browser.newPage()
 p.setDefaultTimeout(4500)
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:25000})
 await p.waitForTimeout(900)
 const para=await p.evaluateHandle(()=>Array.from(document.querySelectorAll('.mw-parser-output p')).find(p=>p.innerText.match(/\p{Script=Han}/gu)?.length>170))
 await para.evaluate(el=>scrollBy(0,el.getBoundingClientRect().top-210))
 const control=browser.pages().find(page=>page.url().startsWith('chrome-extension://'))
 const profile=()=>control.evaluate(async()=> (await chrome.runtime.sendMessage({type:'profile'})).value)
 const card=p.locator('open-book-layer strong')
 const target=async()=>para.evaluate(el=>{
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),r=new Range()
  while(w.nextNode()){
   const n=w.currentNode,i=n.data.search(/[\u4e00-\u9fff]/)
   if(i<0||n.parentElement.closest('a'))continue
   r.setStart(n,i);r.setEnd(n,i+1)
   const {x,y,width,height}=r.getBoundingClientRect()
   if(y>100&&y<600&&width)return {x:x+width/2,y:y+height/2,above:y-7,char:n.data[i]}
  }
 })
 for(const choice of ['Adaptive','Full Pinyin','Hover only']){
   await mode(choice)
   await p.waitForTimeout(800)
   const t=await target()
   console.log(choice,t.char)
   await p.mouse.move(t.x,t.y)
   await p.waitForTimeout(400)
   console.log('card',await card.isVisible())
   for(const key of ['k','l']){
    await p.keyboard.press('Shift+'+key.toUpperCase())
    await p.waitForTimeout(400)
    const data=await profile()
    const pair=data.undo
    console.log(key,pair,data.records[pair]?.state)
    assert.ok(pair?.startsWith(t.char+' '))
    assert.equal(data.records[pair].state,key==='k'?'known':'learning')
   }
   if(choice==='Adaptive'){
    await p.mouse.move(t.x,t.above)
    await p.waitForTimeout(400)
    console.log('over Pinyin, card visible',await card.isVisible())
    await p.keyboard.press('Shift+K')
    await p.waitForTimeout(400)
    const data=await profile()
    assert.equal(data.records[data.undo].state,'known')
    await p.keyboard.press('Shift+L')
    await p.waitForTimeout(380)
    assert.equal((await profile()).records[data.undo].state,'learning')
   }
   const pair=(await profile()).undo
   for(const [button,state] of [['Known','known'],['Learning','learning']]){
     await p.mouse.move(5,5)
     await p.mouse.move(t.x,t.y)
     await p.waitForTimeout(400)
     const action=p.locator('open-book-layer button').filter({hasText:button})
     const box=await action.boundingBox()
     assert.ok(box)
     const x=box.x+box.width/2,y=box.y+box.height/2
     if(process.argv.includes('--trace')){
       console.log('path',t,box)
       await p.evaluate(()=>{
         window.steps=[]
         window.addEventListener('pointermove',e=>{
           const panel=document.querySelector('open-book-layer').shadowRoot.querySelector('div')
           const b=panel.getBoundingClientRect()
           window.steps.push([Math.round(e.clientX),Math.round(e.clientY),e.target.tagName,panel.querySelector('strong')?.textContent,b.top,b.bottom])
         },true)
       })
     }
     await p.mouse.move(x,y,{steps:18})
     if(process.argv.includes('--trace'))console.log(await p.evaluate(()=>window.steps))
     await p.waitForTimeout(90)
     assert.ok(await action.isVisible(),button+' disappeared in transit')
     await p.mouse.click(x,y)
     await p.waitForTimeout(350)
     const data=await profile()
     assert.equal(data.undo,pair)
     assert.equal(data.records[pair].state,state)
     assert.ok((await p.locator('open-book-layer output').innerText()).includes(button))
     if(button==='Learning'&&choice==='Adaptive')await p.screenshot({path:'results/wiki-actions.png'})
   }
   console.log('Buttons and saved-state message passed')
   await p.mouse.move(1,1)
   await mode('Off')
 }
}finally{await browser.close()}


