import assert from 'node:assert/strict'

// A large character low on the page puts the card above the hint. Keep
// the pointer still while the reader remeasures and saves the change.
export async function hintRegression({open,mode,send,profile}){
 const p=await open()
 const key='一 yī'
 await send('mark',{key,state:'known'})
 await p.locator('p').evaluate(el=>{
   el.style.cssText='font-size:36px;margin:280px 0 0'
   el.textContent='一'
 })
 await mode('Adaptive')
 const measure=()=>p.locator('p').evaluate(el=>{
   const range=new Range()
   range.selectNodeContents(el)
   return range.getBoundingClientRect().toJSON()
 })
 const box=await measure()
 let x=box.x+box.width/2,y=box.y-8
 const ink=layer=>p.evaluate(({layer,x,y})=>{
   const c=document.querySelector('open-book-layer').shadowRoot.querySelectorAll('canvas')[layer]
   const r=c.getBoundingClientRect(),d=devicePixelRatio
   return c.getContext('2d').getImageData((x-r.x-12)*d,(y-r.y-14)*d,24*d,20*d).data.some(v=>v)
 },{layer,x,y})
 assert.equal(await ink(0),false)
 await p.mouse.move(x,box.y+10)
 await p.waitForTimeout(300)
 assert.ok(await ink(1),'Known reveals Pinyin with card open')
 await p.locator('p').evaluate(el=>el.classList.add('remeasure'))
 await p.waitForTimeout(180)
 assert.ok(await ink(1),'Known remains revealed across layout with card open')
 await p.mouse.move(box.x+4,y)
 await p.mouse.click(box.x+4,y)
 await p.waitForTimeout(300)
 assert.equal((await profile()).records[key].state,'learning','click across the revealed column')
 assert.ok(await ink(0),'Learning paints immediately under the open card')
 await p.mouse.move(5,5)
 await p.waitForTimeout(180)
 assert.ok(await ink(0),'Learning stays painted after leaving')
 // The previous block owns the padding just above the first line (BBC).
 await p.locator('p').evaluate(el=>{
   el.style.cssText='font-size:16px;margin:0'
   const previous=document.createElement('div')
   previous.style.height='260px'
   el.before(previous)
 })
 await p.waitForTimeout(300)
 const first=await measure()
 x=first.x+first.width/2
 y=first.y-8
 assert.ok(await ink(0),'First line retains its hint under an adjacent block')
 // A different, similarly ranked reading should follow the mark without a reload.
 await p.locator('p').evaluate(el=>el.textContent='我')
 await p.waitForTimeout(300)
 assert.ok(await ink(0),'Learning 一 brings back the hint for 我')
 assert.equal((await profile()).records['我 wǒ'],undefined)
 await send('undo')
 await p.waitForTimeout(300)
 assert.equal(await ink(0),false,'Undo restores the estimate for 我')
 console.log('Adaptive reveal, click target and immediate Learning repaint passed')
}
