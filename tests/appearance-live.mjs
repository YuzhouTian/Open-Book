import {trial} from './site-driver.mjs'
import {defaults} from '../src/appearance.ts'
import assert from 'node:assert/strict'

const urls=['https://zh.wikipedia.org/zh-hans/人工智能','https://zh.wikisource.org/wiki/背影']
const {browser,mode}=await trial('appearance-live',urls)
const control=browser.pages().find(p=>p.url().endsWith('/popup.html'))
let previous=defaults
try{
  for(const url of urls){
    const p=await browser.newPage()
    await p.goto(url,{waitUntil:'domcontentloaded',timeout:30000})
    await p.waitForTimeout(1200)
    const target=await p.evaluateHandle(()=>[...document.querySelectorAll('.mw-parser-output p')].find(el=>
      el.getBoundingClientRect().width>300&&(el.innerText.match(/\p{Script=Han}/gu)??[]).length>70&&!el.closest('table')))
    assert.ok(target.asElement(),'No article paragraph on '+url)
    const geometry=()=>target.evaluate(el=>[el.offsetWidth,el.offsetHeight])
    for(const zoom of [1,1.25]){
      await control.evaluate(async factor=>{
        const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
        await chrome.tabs.setZoom(tab.id,factor)
      },zoom)
      await p.waitForTimeout(450)
      const original=await geometry()
      await target.evaluate(el=>scrollBy(0,el.getBoundingClientRect().top-165))
      await mode('Full Pinyin')
      for(const position of ['above','below']){
        const value={...defaults,size:position==='above'?10:14,position}
        const response=await control.evaluate(msg=>chrome.runtime.sendMessage(msg),{type:'appearance',value,previous})
        assert.ok(response.value,response.error)
        previous=value
        await p.waitForTimeout(600)
        await target.evaluate(el=>scrollBy(0,el.getBoundingClientRect().top-165))
        await p.waitForTimeout(600)
        const counts=await target.evaluate((el,position)=>{
          const c=document.querySelector('open-book-layer').shadowRoot.querySelector('canvas')
          const rect=c.getBoundingClientRect(),d=devicePixelRatio
          const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
          const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),r=new Range()
          let seen=0,painted=0
          while(w.nextNode()){
            const n=w.currentNode
            for(let i=0;i<n.length;i++){
              if(!/\p{Script=Han}/u.test(n.data[i]))continue
              r.setStart(n,i);r.setEnd(n,i+1)
              const b=r.getBoundingClientRect()
              if(b.top<90||b.bottom>innerHeight-24||!b.width)continue
              seen++
              const start=position==='above'?b.top-13:b.bottom
              let hit=false
              for(let y=start;y<start+13&&!hit;y++)for(let x=b.left+2;x<b.right-2;x++){
                if(pixels[4*(Math.floor((y-rect.top)*d)*c.width+Math.floor((x-rect.left)*d))+3]){hit=true;break}
              }
              if(hit)painted++
            }
          }
          return {seen,painted}
        },position)
        console.log(new URL(url).hostname,zoom,position,counts)
        assert.ok(counts.seen>30&&counts.painted>=counts.seen*.6)
        assert.equal((await geometry())[0],original[0])
      }
      await mode('Off')
      await p.waitForTimeout(250)
      assert.deepEqual(await geometry(),original)
      assert.equal(await p.locator('open-book-layer,[data-openbook-space-01]').count(),0)
    }
    await p.close()
  }
}finally{await browser.close()}
