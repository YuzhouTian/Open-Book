import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {createLexicon} from '../src/lexicon.ts'
const dict=createLexicon(readFileSync('dist/cedict.txt','utf8'))
// Fixed probes for readings in actual surrounding text. Retain counts only.
const probes=[
 [/銀行|银行/g,1,'háng'],[/行業|行业/g,0,'háng'],[/進行|进行/g,1,'xíng'],[/執行|执行/g,1,'xíng'],
 [/發展|发展/g,0,'fā'],[/經濟|经济/g,1,'jì'],[/成長|成长|增長|增长/g,1,'zhǎng'],
 [/長期|长期/g,0,'cháng'],[/重要/g,0,'zhòng'],[/重新/g,0,'chóng'],[/音樂|音乐/g,1,'yuè'],
 [/影響|影响/g,1,'xiǎng'],[/研究/g,1,'jiū'],[/認為|认为|成為|成为/g,1,'wéi'],
 [/社會|社会/g,1,'huì'],[/開發|开发/g,1,'fā'],[/國家|国家/g,0,'guó'],[/中國|中国/g,0,'zhōng'],
 [/時間|时间/g,1,'jiān'],[/可以/g,0,'kě'],[/使用/g,0,'shǐ'],[/發生|发生/g,0,'fā'],
 [/政府/g,0,'zhèng'],[/臺灣|台湾|台灣/g,0,'tái'],[/歷史|历史/g,0,'lì'],[/計算|计算/g,1,'suàn']
]
const b=await chromium.launch({channel:'chromium'})
const result={}
try{
 for(const [key,url] of Object.entries({science:'https://zh.wikipedia.org/zh-hans/人工智能',economics:'https://zh.wikipedia.org/zh-hans/经济学',taiwan:'https://zh.wikipedia.org/zh-tw/臺灣',tech:'https://www.ithome.com/',taipei:'https://www.cna.com.tw/',business:'https://www.yicai.com/'})){
  const p=await b.newPage()
  try{
   await p.goto(url,{waitUntil:'domcontentloaded',timeout:18000})
   const runs=await p.evaluate(()=>document.body.innerText.match(/\p{Script=Han}+/gu)||[])
   const stats=result[key]={checked:0,missed:0,split:0,types:{},mismatches:{}}
   for(const text of runs){
    if(!probes.some(([re])=>text.search(re)>=0))continue
    const tokens=dict.analyze(text)
    for(const [re,offset,expected] of probes){
     for(const m of text.matchAll(re)){
      const i=m.index+offset
      const t=tokens.find(t=>t.start<=i&&t.start+t.word.length>i)
      const reading=t?.labels[Array.from(text.slice(t.start,i)).length]
      stats.checked++
      stats.types[m[0]]=(stats.types[m[0]]||0)+1
      if(!t||t.start>m.index||t.start+t.word.length<m.index+2)stats.split++
      if(reading!==expected){
        stats.missed++
        const k=m[0]+' '+(reading||'?')+' → '+expected
        stats.mismatches[k]=(stats.mismatches[k]||0)+1
      }
     }
    }
   }
   console.log(key,stats.checked,stats.missed,stats.split,stats.mismatches)
  }catch{console.log(key,'Unavailable')}finally{await p.close()}
 }
}finally{await b.close()}
writeFileSync('results/spot-'+JSON.parse(readFileSync('dist/manifest.json')).version+'.json',JSON.stringify(result,null,2))
