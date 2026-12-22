import {chromium} from 'playwright'
import {readFile,writeFile,mkdir,cp} from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import {readings} from '../src/language.ts'

await mkdir('results',{recursive:true})
const fixture=await readFile('tests/sample.html','utf8')
const ext=path.resolve('results/test-extension')
await cp('dist',ext,{recursive:true})
// A test-only host grant replaces the toolbar gesture in headless Chrome.
const manifest=JSON.parse(await readFile(ext+'/manifest.json','utf8'))
manifest.host_permissions=['*://*.fixture.test/*']

await writeFile(ext+'/manifest.json',JSON.stringify(manifest))

const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,
  args:['--disable-extensions-except='+ext,'--load-extension='+ext],viewport:{width:1024,height:800}})
try{
 const worker=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker')
 const popup=await ctx.newPage()
 await popup.goto('chrome-extension://'+new URL(worker.url()).host+'/popup.html')
 await ctx.setOffline(true)
 const search=popup.getByRole('searchbox')
 for(const query of ['銀行','银行']){
   await search.fill(query)
   await popup.locator('article').filter({hasText:'yín háng'}).filter({hasText:'bank'}).first().waitFor({timeout:4000})
 }
 await search.fill('行')
 await popup.locator('article').filter({hasText:'háng'}).first().waitFor({timeout:3000})
 await popup.locator('article').filter({hasText:'xíng'}).first().waitFor({timeout:3000})
 await popup.setViewportSize({width:348,height:600})
 await popup.screenshot({path:'results/dictionary.png'})
 await popup.locator('summary').first().click()
 assert.ok(await popup.locator('details').first().evaluate(el=>el.open))
 await search.fill('垃圾')
 await popup.getByText('Taiwan · lè sè').waitFor({timeout:3000})
 await search.fill('台灣')
 await popup.locator('article').filter({hasText:'Taiwan'}).first().waitFor({timeout:3000})
 await search.fill('我得去医院')
 await popup.getByText(/Showing parts in order/).waitFor({timeout:3000})
 await popup.locator('article').filter({hasText:'děi'}).first().waitFor({timeout:3000})
 assert.ok(await popup.evaluate(()=>document.documentElement.scrollHeight<=600),'Popup overflows Chrome height')
 await popup.screenshot({path:'results/phrase.png'})
 await popup.getByText('Other readings',{exact:true}).first().click()
 await popup.locator('article b').filter({hasText:'dé'}).first().waitFor({timeout:2500})
 await search.fill('')
 const p=await ctx.newPage()
 await p.route('https://fixture.test/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:fixture}))
 await p.goto('https://fixture.test/')
 const zoomTab=factor=>worker.evaluate(async factor=>{
   const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
   await chrome.tabs.setZoom(tab.id,factor)
 },factor)
 const mode=async name=>{
   await popup.getByRole('button',{name:new RegExp('^'+name)}).click({timeout:3000})
   await popup.locator('button[aria-pressed=true]').filter({hasText:name}).waitFor({timeout:3000})
   await p.waitForTimeout(80)
 }
 const lines=()=>p.evaluate(()=>{
   const n=document.querySelector('#article').firstChild,r=new Range(),xs=[]
   for(let i=0;i<n.length;i++){r.setStart(n,i);r.setEnd(n,i+1);xs.push(r.getBoundingClientRect().x)}
   return xs
 })
 const pixels=()=>p.evaluate(()=>{
   const c=document.querySelector('open-book-layer').shadowRoot.querySelector('canvas')
   return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)
 })
 const original=await lines()
 // Confirm that ink is centred above the first character, including after zoom.
 const aligned=()=>p.evaluate(()=>{
   const c=document.querySelector('open-book-layer').shadowRoot.querySelector('canvas')
   const r=new Range()
   const text=document.querySelector('#article').firstChild
   r.setStart(text,0);r.setEnd(text,1)
   const box=r.getBoundingClientRect(),canvas=c.getBoundingClientRect(),d=devicePixelRatio
   const w=Math.round(box.width*d),h=Math.round(box.height*.65*d)
   const ink=c.getContext('2d').getImageData(Math.round((box.left-canvas.left)*d),Math.round((box.top-canvas.top)*d)-h,w,h).data
   let left=w,right=-1
   for(let i=3;i<ink.length;i+=4)if(ink[i]>30){
     const x=Math.floor(i/4)%w
     left=Math.min(left,x);right=Math.max(right,x)
   }
   return right>left && Math.abs((left+right+1-w)/2)<=2*d
 })
 const html=await p.locator('body').innerHTML()
 await popup.reload()
 await popup.getByRole('switch').click()
 for(const name of ['Full Pinyin','Adaptive','Hover only']){
   await mode(name)
   assert.deepEqual(await lines(),original)
   assert.equal(await pixels(),name!=='Hover only')
   if(name==='Full Pinyin')assert.ok(await aligned(),'First hint is missing or misaligned')
   if(name==='Hover only'){
     await p.locator('#thread').hover({position:{x:10,y:16}})
     assert.ok(await pixels())
     await p.evaluate(()=>document.body.classList.add('feed-update'))
     await p.waitForTimeout(150)
     assert.ok(await pixels(),'Hover lost after page update')
     await p.evaluate(()=>document.body.classList.remove('feed-update'))
   }
   await p.screenshot({path:'results/'+name+'.png',caret:'initial'})
   await mode('Off')
   assert.equal(await p.locator('body').innerHTML(),html)
   assert.equal(await p.locator('open-book-layer').count(),0)
 }
 await mode('Full Pinyin')
 await p.evaluate(()=>{
   const r=new Range();r.selectNodeContents(document.querySelector('#article'))
   getSelection().removeAllRanges();getSelection().addRange(r)
 })
 const originalText=await p.locator('#article').textContent()
 assert.equal(await p.evaluate(()=>getSelection().toString()),originalText)
 if(process.argv.includes('--clipboard')){
   await p.bringToFront()
   await p.keyboard.press('Control+c')
   await p.evaluate(()=>{
     const area=document.createElement('textarea')
     document.body.append(area)
     area.focus()
   })
   await p.keyboard.press('Control+v')
   assert.ok(await p.locator('textarea').inputValue()===originalText,'Pasted text mismatch')
   await p.evaluate(()=>document.querySelector('textarea').remove())
   console.log('Ctrl+C / Ctrl+V exact match',originalText.length)
 }
 assert.equal(await p.locator('#article').innerText(),originalText)
 await p.locator('[contenteditable]').fill('我去上海')
 for(let i=0;i<6;i++){
   await p.evaluate(i=>{
     document.querySelector('#feed').innerHTML='<p>今天北京新闻'+i+'</p>'
     document.querySelector('#thread').firstChild.data='明天见'+i
   },i)
   await p.locator('#feed [data-openbook-space-01]').waitFor({timeout:2000})
 }
 assert.equal(await p.locator('open-book-layer').count(),1)
 assert.equal(await p.locator('ruby').count(),1)
 await p.locator('aside a').click()
 await p.waitForURL('**/#news')
 await p.waitForTimeout(150)
 assert.ok(await pixels())
 await p.evaluate(()=>{scrollTo(0,0);document.body.style.zoom='125%'})
 await p.waitForTimeout(150)
 const zoom=await lines()
 await mode('Off')
 assert.deepEqual(await lines(),zoom)
 assert.equal(await p.locator('#thread').textContent(),'明天见5')
 assert.equal(await p.locator('[contenteditable]').innerText(),'我去上海')
 assert.equal(await p.locator('[data-openbook-space-01]').count(),0)
 await p.reload()
 for(const factor of [1.25,0.8,1]){
   await zoomTab(factor)
   await p.waitForTimeout(200)
   const xs=await lines()
   await mode('Full Pinyin')
   assert.ok(await pixels())
   assert.ok(await aligned(),'First hint is missing or misaligned at zoom '+factor)
   assert.deepEqual(await lines(),xs)
   await mode('Off')
   assert.deepEqual(await lines(),xs)
 }
 const width=await p.evaluate(pairs=>{
   const el=document.querySelector('#article'),map=new Map(pairs)
   const before=el.offsetHeight
   const nodes=Array.from(el.textContent,ch=>{
     if(!map.has(ch))return ch
     const ruby=document.createElement('ruby'),rt=document.createElement('rt')
     rt.textContent=map.get(ch);ruby.append(ch,rt);return ruby
   })
   el.replaceChildren(...nodes)
   return [before,el.offsetHeight]
 },[...readings])
 await p.screenshot({path:'results/Ruby.png'})
 console.log('Fixture passed. Plain / ruby heights:',width)
 await p.reload()
 await p.locator('#article').evaluate(el=>{el.innerHTML='銀<b>行</b>行長正在聽音樂。'})
 await mode('Full Pinyin')
 await p.locator('#article b').hover()
 const card=p.locator('open-book-layer div:has(> strong)')
 await card.filter({hasText:'yín háng'}).waitFor({timeout:2500})
 assert.match(await card.textContent(),/bank/i)
 await p.screenshot({path:'results/word.png'})
 await mode('Off')
 assert.equal(await card.count(),0)
 console.log('Offline lookup and cross-format hover passed')
 await p.reload()
 await mode('Off') // Measure the unmodified page before the stress test.
 const {stress}=await import('./stress.mjs')
 await stress(p,mode)
}finally{await ctx.close()}








