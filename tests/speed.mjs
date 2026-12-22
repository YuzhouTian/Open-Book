import {trial} from './site-driver.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const articles={
 science:'https://zh.wikipedia.org/zh-hans/人工智能',
 taiwan:'https://zh.wikipedia.org/zh-tw/臺灣',
 economics:'https://zh.wikipedia.org/zh-hans/经济学',
 literature:'https://zh.wikisource.org/wiki/背影'
}
const {browser,mode}=await trial('speed',Object.values(articles))
const result={}
try{
 for(const [key,url] of Object.entries(articles)){
  const p=await browser.newPage()
  try{
   await p.goto(url,{waitUntil:'domcontentloaded',timeout:18000})
   await p.waitForTimeout(900)
   const target=await p.evaluateHandle(()=>Array.from(document.querySelectorAll('p')).find(el=>el.innerText?.match(/\p{Script=Han}/gu)?.length>50))
   await target.evaluate(el=>scrollBy(0,el.getBoundingClientRect().top-150))
   await p.waitForTimeout(300)
   const initial=await target.evaluate(el=>el.innerHTML)
   const stats=result[key]=[]
   for(const choice of ['Adaptive','Full Pinyin','Adaptive','Adaptive']){
     await p.mouse.move(1,1)
     const start=Date.now()
     assert.equal(await mode(choice),choice)
     await p.waitForFunction(()=>{
       const c=document.querySelector('open-book-layer')?.shadowRoot.querySelector('canvas')
       return c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)
     },null,{timeout:4000,polling:'raf'})
     const ms=Date.now()-start
     await p.waitForTimeout(240)
     const ink=await p.evaluate(()=>{
        const c=document.querySelector('open-book-layer').shadowRoot.querySelector('canvas')
        return c.getContext('2d').getImageData(0,0,c.width,c.height).data.filter((v,i)=>i%4===3&&v).length
     })
     stats.push({choice,ms,ink})
     await mode('Off')
     assert.equal(await p.locator('open-book-layer,[data-openbook-space-01]').count(),0)
     assert.ok(await target.evaluate(el=>el.innerHTML)===initial)
     await p.waitForTimeout(180)
   }
   console.log(key,stats)
  }finally{await p.close()}
 }
}finally{await browser.close();writeFileSync('results/speed.json',JSON.stringify(result,null,2))}
