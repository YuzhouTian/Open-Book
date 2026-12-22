import {trial} from './site-driver.mjs'
import {createLexicon} from '../src/lexicon.ts'
import {readFileSync,writeFileSync} from 'node:fs'
const lex=createLexicon(readFileSync('dist/cedict.txt','utf8'))
const sites={
 science:'https://zh.wikipedia.org/zh-hans/人工智能',
 taiwan:'https://zh.wikipedia.org/zh-tw/臺灣',
 economy:'https://zh.wikipedia.org/zh-hans/经济学',
 literature:'https://zh.wikisource.org/wiki/背影',
 tech:'https://www.ithome.com/',
 news:'https://www.chinanews.com.cn/',
 taipei:'https://www.cna.com.tw/',
 hongkong:'https://news.rthk.hk/rthk/ch/latest-news.htm',
 business:'https://www.yicai.com/',
 portal:'https://www.sina.com.cn/',
 bbc:'https://www.bbc.com/zhongwen/simp',
 social:'https://www.xiaohongshu.com/explore',
 video:'https://www.douyin.com/'
}
const {browser,mode}=await trial('field',[...Object.values(sites),'https://www.rednote.com'])
const out={}
const version=JSON.parse(readFileSync('dist/manifest.json')).version
try{
 for(const [site,url] of Object.entries(sites)){
  const p=await browser.newPage(),row=out[site]={}
  try{
    const response=await p.goto(url,{waitUntil:'domcontentloaded',timeout:18000})
    row.status=response.status()
    await p.waitForTimeout(1300)
    const decline=p.getByText('Decline optional cookies',{exact:true})
    if(await decline.isVisible())await decline.click({timeout:2000})
    const text=await p.evaluate(()=>document.body.innerText)
    const runs=text.match(/\p{Script=Han}+/gu)??[]
    row.han=runs.reduce((n,s)=>n+Array.from(s).length,0)
    if(row.han<40){row.error='Insufficient text';continue}
    row.assigned=0;row.words=0;row.differences=0
    for(const run of runs){
      const tokens=lex.analyze(run)
      for(const t of tokens){
        row.assigned+=t.labels.length
        if(t.kind==='word')row.words++
      }
    }
    await p.evaluate(()=>{
      const el=Array.from(document.querySelectorAll('p')).find(e=>e.innerText?.match(/\p{Script=Han}/gu)?.length>50)
      if(el)scrollBy(0,el.getBoundingClientRect().top-150)
    })
    await p.waitForTimeout(350)
    const point=()=>p.evaluate(()=>{
      const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),r=new Range()
      const list=[]
      while(w.nextNode()&&list.length<6){
        const n=w.currentNode,el=n.parentElement
        if(!el||el.closest('input,button,script,style,ruby,svg,[hidden],[aria-hidden=true],[contenteditable]'))continue
        const i=n.data.search(/[\u4e00-\u9fff]/)
        if(i<0)continue
        r.setStart(n,i);r.setEnd(n,i+1)
        const b=r.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
        if(b.width&&y>80&&y<innerHeight-40&&document.elementFromPoint(x,y)===el)list.push({x,y})
      }
      return list
    })
    const start=Date.now()
    await mode(version.startsWith('0.2')?'Hybrid':'Full Pinyin')
    try{
      await p.waitForFunction(()=>{
        const c=document.querySelector('open-book-layer')?.shadowRoot?.querySelector('canvas')
        return c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)
      },null,{timeout:1700,polling:55})
      row.inkMs=Date.now()-start
    }catch{row.inkMs=null}
    row.hover=false
    for(const pt of await point()){
      await p.mouse.move(pt.x,pt.y);await p.waitForTimeout(330)
      if(await p.locator('open-book-layer strong').first().isVisible()){row.hover=true;break}
    }
    await p.mouse.move(2,2)
    await p.evaluate(()=>scrollBy(0,innerHeight*.8))
    await p.waitForTimeout(350)
    await mode('Off')
    row.leftovers=await p.locator('open-book-layer,[data-openbook-space-01]').count()
    delete row.differences
  }catch(e){row.error=e.message.split('\n')[0].split('https:')[0]}
  finally{console.log(site,row);await p.close();writeFileSync('results/field-'+version+'.json',JSON.stringify(out,null,2))}
 }
}finally{await browser.close()}
