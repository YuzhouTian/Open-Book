import {trial} from './site-driver.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const {browser,mode:select}=await trial('wrap',['https://fixture.test','https://zh.wikipedia.org'])
try{
 for(const live of [false,true]){
  if(live&&!process.argv.includes('--live'))continue
  const page=await browser.newPage()
  await page.setViewportSize({width:1230,height:760})
  if(!live){await page.route('https://fixture.test/**',r=>r.fulfill({body:'<html></html>',contentType:'text/html'}));await page.goto('https://fixture.test/')}
  if(live)await page.goto('https://zh.wikipedia.org/wiki/中国',{waitUntil:'domcontentloaded'})
  else await page.setContent('<style>body{width:560px;font:18px/1.5 Arial}aside{float:right;width:220px;height:100px;background:#ccc}</style><div class="mw-parser-output"><aside></aside><p>'+'中国新闻今天上海市民看书。'.repeat(16)+'</p><p>北京新闻</p></div>')
  await page.waitForTimeout(900)
  const target=await page.evaluateHandle(()=>Array.from(document.querySelectorAll('.mw-parser-output p')).find(e=>/[中][国國]/.test(e.innerText)&&e.innerText.match(/\p{Script=Han}/gu)?.length>170))
  const measure=()=>target.evaluate(el=>{
   const r=new Range(),w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),xs=[]
   while(w.nextNode()){
    const n=w.currentNode
    for(let i=0;i<n.length;i++)if(/\p{Script=Han}/u.test(n.data[i])){
     r.setStart(n,i);r.setEnd(n,i+1);xs.push(r.getBoundingClientRect().x)
    }
   }
   return xs
  })
  for(const width of live?[1230,980,1440]:[900]){
   await page.setViewportSize({width,height:760})
   await target.evaluate(el=>scrollBy(0,el.getBoundingClientRect().top-180))
   await page.waitForTimeout(300)
   const geometry=()=>target.evaluate(el=>({
     height:el.offsetHeight,width:el.offsetWidth,html:el.innerHTML,
     pageWidth:document.documentElement.scrollWidth
   }))
   const initial=await geometry()
   const before=await measure()
   assert.ok(before.length>170)
   for(const mode of ['Full Pinyin','Off']){
    assert.equal(await select(mode,page),mode)
    await page.waitForTimeout(250)
    const xs=await measure()
    const moved=before.filter((x,i)=>x!==xs[i]).length
    console.log({live,width,mode,count:xs.length,moved,inline:await page.locator('[data-openbook-space-01]').count()})
    assert.equal(xs.length,before.length)
    const now=await geometry()
    assert.equal(now.html,initial.html)
    if(live && mode==='Full Pinyin'){
      assert.ok(now.height>initial.height,'Article needs extra leading')
      assert.equal(now.width,initial.width)
      assert.equal(now.pageWidth,initial.pageWidth)
      assert.ok(await target.evaluate(el=>el.hasAttribute('data-openbook-space-01')))
      await page.waitForFunction(()=>{
        const c=document.querySelector('open-book-layer')?.shadowRoot.querySelector('canvas')
        return c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)
      },null,{timeout:5000})
      const stats=await target.evaluate(el=>{
        const c=document.querySelector('open-book-layer').shadowRoot.querySelector('canvas')
        const {width,height}=c
        const origin=c.getBoundingClientRect()
        const d=devicePixelRatio
        const ink=c.getContext('2d').getImageData(0,0,width,height).data
        const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),range=new Range()
        let seen=0,above=0
        while(walk.nextNode()){
          const n=walk.currentNode
          for(let i=0;i<n.length;i++){
            if(!/\p{Script=Han}/u.test(n.data[i]))continue
            range.setStart(n,i);range.setEnd(n,i+1)
            const b=range.getBoundingClientRect()
            if(b.top<85||b.bottom>innerHeight||!b.width)continue
            seen++
            let found=false
            for(let y=Math.floor(b.top)-14;y<b.top&&!found;y++)
              for(let x=Math.ceil(b.left+2);x<b.right-2;x++)
                if(ink[(Math.round((y-origin.y)*d)*width+Math.round((x-origin.x)*d))*4+3]){found=true;break}
            if(found)above++
          }
        }
        return {seen,above,links:el.querySelectorAll('a').length}
      })
      console.log('Visible character positions with Pinyin',stats)
      assert.ok(stats.seen>30&&stats.above>=stats.seen*.9)
      assert.equal(await page.locator('table [data-openbook-space-01]').count(),0)
      await page.screenshot({path:'results/wiki-inline-'+width+'.png'})
    }else{
      assert.equal(moved,0)
      if(mode==='Off')assert.deepEqual(now,initial)
    }
    if(!live&&mode==='Full Pinyin')assert.ok(await page.locator('p:last-child[data-openbook-space-01]').count())
   }
  }
  await page.close()
 }
}finally{await browser.close()}




