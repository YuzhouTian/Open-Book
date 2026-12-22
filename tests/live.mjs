import {trial} from './site-driver.mjs'
const sites={
 wiki:'https://zh.wikipedia.org/wiki/中国',
 news:'https://www.chinanews.com.cn/',
 article:'https://www.bbc.com/zhongwen/simp',
 portal:'https://www.sina.com.cn/',
 red:'https://www.xiaohongshu.com/explore',
 douyin:'https://www.douyin.com/'
}
const {browser,mode:select}=await trial('sites',[...Object.values(sites),'https://www.rednote.com'])
async function check([key,url]){
 const page=await browser.newPage()
 try{
 const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:22000})
 await page.waitForTimeout(1600)
 if(key==='red'){
   const decline=page.getByText('Decline optional cookies',{exact:true})
   if(await decline.isVisible())await decline.click({timeout:2500})
   await page.waitForTimeout(700)
 }
 const count=await page.evaluate(()=>document.body.innerText.match(/\p{Script=Han}/gu)?.length||0)
 console.log(key,response.status(),count,'Han')
 if(count<20)return
 const painted=()=>page.evaluate(()=>{
   const c=document.querySelector('open-book-layer')?.shadowRoot.querySelector('canvas')
   return !!c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)
 })
 for(const mode of ['Full Pinyin','Off','Full Pinyin']){
   if(await select(mode)!==mode)throw Error('Failed to select '+mode)
 }
 await page.waitForTimeout(800)
 await page.screenshot({path:'results/'+key+'.png',timeout:5000,caret:'initial'})
 console.log(key,'painted',await painted())
 await select('Hover only')
 await page.waitForTimeout(400)
 const point=await page.evaluate(()=>{
   const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
   const range=new Range()
   while(walker.nextNode()){
     const n=walker.currentNode
     const i=n.data.search(/[中国新天上海看学文人美食发家市]/)
     if(i<0||n.parentElement.closest('button,script,style,ruby'))continue
     range.setStart(n,i);range.setEnd(n,i+1)
     const r=range.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
     if(r.width && y>40 && document.elementFromPoint(x,y)===n.parentElement)return {x,y}
   }
 })
 if(point){
   await page.mouse.move(point.x,point.y)
   await page.waitForTimeout(70)
   await page.waitForTimeout(250)
   console.log(key,'hover',await page.locator('open-book-layer strong').isVisible()||await painted())
 }
 await select('Off')
 console.log(key,'leftovers',await page.locator('open-book-layer,[data-openbook-space-01]').count())
 }catch(e){console.log(key,e.message.split('\n')[0])}finally{await page.close()}
}
try{for(const entry of Object.entries(sites))await check(entry)}finally{await browser.close()}



