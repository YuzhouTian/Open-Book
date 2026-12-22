// CC-CEDICT v1. Keep the original scripts and never guess a reading for an unknown.
export type Entry={reading:string,meaning:string,senses:string[],notes:string[],forms:string[],taiwan?:string}
import type {Corrections} from './learning.ts'
export type Token={start:number,word:string,labels:string[],entries:Entry[],kind:'word'|'character'|'unknown',corrected?:boolean[]}
export type HintEntry=Pick<Entry,'reading'|'senses'|'notes'|'taiwan'>
export type HintToken=Omit<Token,'entries'>&{entries:HintEntry[]}
const vowels:Record<string,string>={a:'āáǎà',e:'ēéěè',i:'īíǐì',o:'ōóǒò',u:'ūúǔù',ü:'ǖǘǚǜ'}
export function tone(raw:string){
  const base=raw.toLowerCase().replace(/u:|v/g,'ü').replace(/[0-5]$/,'')
  const n=Number(raw.at(-1))
  if(!n||n>4)return base
  const vowel=base.match(/[ae]|o(?=u)/)?.[0]??base.match(/[iouü]/g)?.at(-1)
  if(!vowel)return base
  const i=base.lastIndexOf(vowel)
  return base.slice(0,i)+vowels[vowel][n-1]+base.slice(i+1)
}
const preferred:Record<string,string>={
  '上':'shang4','南':'nan2','台':'tai2','作':'zuo4','红':'hong2','紅':'hong2','片':'pian4','济':'ji4','濟':'ji4',
  '便宜':'pian2 yi5','说':'shuo1','說':'shuo1','跑':'pao3','格':'ge2',
  '给':'gei3','給':'gei3','教':'jiao1','种':'zhong3','種':'zhong3',
  '打':'da3','少':'shao3','下':'xia4','别':'bie2','別':'bie2','叫':'jiao4',
  '读':'du2','讀':'du2','吧':'ba5','要':'yao4','吗':'ma5','嗎':'ma5','个':'ge4','個':'ge4','听':'ting1','聽':'ting1','场':'chang3','場':'chang3','发':'fa1','發':'fa1','行':'xing2','长':'chang2','長':'chang2','重':'zhong4','乐':'le4','樂':'le4',
  '还':'hai2','還':'hai2','为':'wei4','為':'wei4','了':'le5','的':'de5','地':'di4',
  '着':'zhe5','著':'zhe5','和':'he2','都':'dou1','好':'hao3','大':'da4','看':'kan4',
  '得':'de5','没':'mei2','沒':'mei2','会':'hui4','會':'hui4','中':'zhong1',
  '东西':'dong1 xi5','東西':'dong1 xi5','花儿':'hua1 r5','花兒':'hua1 r5'
}
const segmenter=new Intl.Segmenter('zh',{granularity:'word'})
// Score alternative dictionary paths from right to left. A boundary inside
// a likely word costs more than a bonus for taking the longest local match.
function boundaries(run:string,index:Map<string,string[]>,longest:number){
  const n=run.length
  const cut=new Set<number>([n])
  for(const span of segmenter.segment(run))cut.add(span.index)
  const score=new Float64Array(n+1)
  const next=new Uint32Array(n)
  for(let i=n-1;i>=0;i--){
    if(/[\uDC00-\uDFFF]/.test(run[i]))continue
    const step=run.codePointAt(i)!>65535?2:1
    score[i]=-Infinity
    for(let end=i+step;end<=Math.min(n,i+longest);end++){
      const single=end===i+step
      if(!single&&!index.has(run.slice(i,end)))continue
      // 一行人 is a party, but 一行字 contains the row classifier.
      if(!single&&end===i+2&&run.slice(i,end)==='一行'&&/^[字诗詩文代]/.test(run.slice(end,end+1)))continue
      // 市長 normally belongs together unless 長 begins another known word,
      // e.g. 南京市 + 長江 or 上海市 + 長寧區.
      const piece=run.slice(i,end)
      const tail=run.slice(end,end+3)
      if(piece.length>1&&piece.endsWith('市')&&/^[区區]/.test(tail)&&index.has(piece.slice(0,-1)))continue
      if(piece.length>1&&piece.endsWith('市')&&/^[长長]/.test(tail)&&
        index.has(piece.slice(0,-1))&&(tail.length===1||(!index.has(tail.slice(0,2))&&!index.has(tail)))&&
        !/^[长長](江|春|安|沙|宁|寧|崎|城|岛|島)/.test(tail))continue
      if((piece==='写作'||piece==='寫作')&&/^[业業]/.test(tail))continue
      // 得很 is a sentence-final intensifier. Before a complement keep 得 separate.
      if(piece==='得很'&&tail)continue
      const value=score[end]+(single?-1:0.6*(end-i)-0.8)+(cut.has(end)?0:-1.55)
      if(value>=score[i]){score[i]=value;next[i]=end}
    }
  }
  return next
}

function contextual(word:string,left:string,right:string){
  if(/^[还還]$/.test(word)&&/^[钱錢债債书書款]/.test(right))return 'huán'
  if(/^[长長]$/.test(word)&&/^(身体|身體|个子|個子|高|胖|肉|胡子|鬍子)/.test(right))return 'zhǎng'
  if(/^[为為]$/.test(word)&&/(确认|確認|认定|認定|称|稱|被称|被稱|視|视|列|評|评|定|改|变|變)$/.test(left))return 'wéi'
  if(word==='地方'&&/[个個些这這那]$/.test(left))return 'dì fang'
  if(word==='得'){
    if(/^(很努力|去|回|来|來|走|买|買|带|帶|等|把|先|赶|趕|上班|准备|準備|马上|馬上|再|注意|小心|工作|吃|做|看|交|出发|出發)/.test(right)
       &&(!left||/(我|你|您|他|她|它|们|們|大家|都|还|還|也|就|可|必须|必須|今天|明天|现在|現在)$/.test(left)))return 'děi'
    if(/^(到|奖|獎|分|病)/.test(right))return 'dé'
  }
  if(word==='地'&&/(慢慢|轻轻|輕輕|认真|認真|高兴|高興|开心|開心|安静|安靜|小心|努力|迅速|不断|不斷|仔细|仔細|突然|自由|紧张|緊張|积极|積極|悄悄|激动|激動|生气|生氣)$/.test(left))return 'de'
  if(word==='教'&&/^[育师師授室材堂]/.test(right))return 'jiào'
  if(word==='只'&&/[一二两兩三四五六七八九十几幾每这這那]$/.test(left))return 'zhī'
  if(word==='便宜'&&/^(行事|从事|從事)/.test(right))return 'biàn yí'
  if(word==='系'&&/^(鞋带|鞋帶|安全带|安全帶|领带|領帶)/.test(right))return 'jì'
  if(word==='行'&&/[一二三四五六七八九十几幾每这這那]$/.test(left)&&/^[字诗詩文]/.test(right))return 'háng'
}
function marked(raw:string){return raw.split(/\s+/).map(tone).join(' ')}
function clean(s:string){
  return s.replace(/\[([A-Za-züÜ:0-5 ]+)\]/g,(all,raw:string)=>/[1-5]/.test(raw)?' ('+marked(raw)+')':all)
    .replace(/\(Tw\)/g,'(Taiwan)').replace(/\bsb\b/g,'someone').replace(/\bsth\b/g,'something')
    .replace(/ +/g,' ').trim()
}
// Match the saved spelling within one Han run. Use UTF-16 offsets like the DOM.
// A longer expression wins only where it explicitly sets a syllable.
function overrides(run:string,corrections:Corrections){
  const hits=new Map<number,{py:string,length:number}>()
  for(const [word,choices] of Object.entries(corrections)){
    if(choices.length===1)continue
    for(let at=run.indexOf(word);at>=0;at=run.indexOf(word,at+1)){
      let offset=at
      for(const [i,ch] of Array.from(word).entries()){
        const py=choices[i]
        if(py&&(hits.get(offset)?.length??0)<choices.length)hits.set(offset,{py,length:choices.length})
        offset+=ch.length
      }
    }
  }
  return hits
}
export function createLexicon(data:string){
  const index=new Map<string,string[]>()
  let longest=1
  for(const line of data.split('\n')){
    if(!line||line.startsWith('#'))continue
    const [trad,simp]=line.split(' ',2)
    if(!simp)continue
    for(const key of trad===simp?[trad]:[trad,simp]){
      longest=Math.max(longest,key.length)
      const list=index.get(key)
      if(list)list.push(line)
      else index.set(key,[line])
    }
  }
  // BBC Chinese also writes 什么 / 什麼 with 甚. Index the same entries
  // for segmentation and lookup, retaining the original text and reading keys.
  for(const [word,entries] of index){
    if(!word.includes('什么')&&!word.includes('什麼'))continue
    const variant=word.replace(/什(?=[么麼])/g,'甚')
    if(!index.has(variant))index.set(variant,entries)
  }
  function lookup(word:string,resolve=true):Entry[]{
    const options=(index.get(word)??[]).flatMap(line=>{
      const match=line.match(/^(\S+) (\S+) \[([^\]]+)\] \/(.*)\/\s*$/)
      if(!match)return []
      const [,trad,simp,raw,gloss]=match
      const rank=(preferred[word]===raw.toLowerCase()?12:0)
        -(/^(variant of|old variant|see |used in |surname |archaic variant)/i.test(gloss)?6:0)
        -(/^[A-Z]/.test(raw)&&word.length===1?2:0)
        -(word!==simp&&trad!==word?1:0)
      return [{raw,gloss,rank,trad,simp}]
    }).sort((a,b)=>b.rank-a.rank)
    const results=new Map<string,Entry>()
    for(const {raw,gloss,trad,simp} of options){
      const reading=marked(raw)
      const e=results.get(reading)??{reading,meaning:'',senses:[],notes:[],forms:[]} as Entry
      for(const form of [trad,simp])if(!e.forms.includes(form))e.forms.push(form)
      for(const sense of gloss.split('/')){
        const tw=sense.match(/Taiwan pr\. \[([^\]]+)\]/i)
        if(tw&&sense.startsWith('Taiwan pr.'))e.taiwan=marked(tw[1])
        const note=/^(CL:|Taiwan pr\.|also pr\.|variant of |old variant of |see |surname |archaic variant of )/i.test(sense)
        const text=clean(sense.replace(/^CL:/,'Measure words · '))
          .replace(/Taiwan pr\. \(([^)]+)\)/g,'Taiwan pr. $1')
          .replace(/([\p{Script=Han}]+)\|([\p{Script=Han}]+)/gu,'$1 / $2')
        const list=note?e.notes:e.senses
        if(text&&!list.includes(text))list.push(text)
      }
      results.set(reading,e)
    }
    for(const e of results.values()){
      if(resolve&&!e.senses.length){
        const ref=e.notes.map(s=>s.match(/^(?:old )?variant of ([\p{Script=Han}]+)/iu)?.[1]).find(w=>w&&w!==word)
        if(ref){
          const target=lookup(ref,false).find(x=>x.reading===e.reading)
          if(target)e.senses.push(...target.senses)
        }
      }
      if(e.senses.length)e.notes=e.notes.filter(n=>!/^(old )?variant of /.test(n))
      if(word==='只'&&e.reading==='zhī')e.senses.sort((a,b)=>Number(b.startsWith('classifier'))-Number(a.startsWith('classifier')))
      e.meaning=[...e.senses,...e.notes].join(' · ')
    }
    return [...results.values()]
  }

  function analyze(text:string,corrections?:Corrections){
    const tokens:Token[]=[]
    for(const m of text.matchAll(/\p{Script=Han}+/gu)){
      const run=m[0]
      const next=boundaries(run,index,longest)
      const fixes=corrections&&overrides(run,corrections)
      for(let i=0;i<run.length;){
        const first=String.fromCodePoint(run.codePointAt(i)!)
        const word=run.slice(i,next[i])
        const entries=lookup(word)
        if(entries.length>1){
          const chosen=contextual(word,run.slice(Math.max(0,i-8),i),run.slice(next[i],next[i]+8))
          if(chosen)entries.sort((a,b)=>Number(b.reading===chosen)-Number(a.reading===chosen))
        }
        let corrected:boolean[]|undefined
        if(fixes){
          let offset=i
          const base=entries[0]?.reading.split(' ')??[]
          const mask:boolean[]=[]
          const chosen=Array.from(word,(ch,j)=>{
            const py=fixes.get(offset)?.py??(word===first?corrections?.[word]?.[0]:null)
            offset+=ch.length
            mask.push(!!py)
            return py??base[j]
          })
          if(mask.some(Boolean)&&chosen.every(Boolean)){
            corrected=mask
            const reading=chosen.join(' ')
            const match=entries.findIndex(e=>e.reading===reading)
            if(match>=0)entries.unshift(...entries.splice(match,1))
            else entries.unshift({reading,forms:[word],meaning:'',senses:[],notes:['No matching dictionary entry for this pronunciation.']})
          }
        }
        const labels=entries[0]?.reading.split(' ')??[]
        if(labels.length!==Array.from(word).length||labels.some(s=>!/^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+$/u.test(s)))labels.length=0
        if(labels.at(-1)==='r'&&labels.length>1){
          labels[labels.length-2]+='r'
          labels[labels.length-1]=''
        }
        tokens.push({start:m.index!+i,word,labels,entries:entries.slice(0,4),kind:!entries.length?'unknown':word===first?'character':'word',...(corrected?{corrected}:{})})
        i+=word.length
      }
    }
    // Predictable tone changes keep the dictionary's underlying reading intact.
    const syllables=tokens.flatMap(t=>Array.from(t.word,(char,i)=>({char,t,i})))
    for(let k=0;k<syllables.length-1;k++){
      const {char,t,i}=syllables[k],next=syllables[k+1]
      if(t!==next.t&&t.start+t.word.length!==next.t.start)continue
      const following=next.t.labels[next.i]
      if(!following)continue
      const fourth=/[àèìòùǜ]/.test(following)
      if(char==='不'&&t.labels[i]==='bù'&&fourth)t.labels[i]='bú'
      if(char==='一'&&!/(星期|周|週|礼拜|禮拜)$/.test(text.slice(Math.max(0,t.start+i-2),t.start+i))&&t.labels[i]==='yī'&&!/[第零〇一二三四五六七八九十]/.test(text[t.start+i-1]??'')&&
         !/[零〇一二三四五六七八九十月日号號年]/.test(next.char)){
        if(fourth||/[个個]/.test(next.char))t.labels[i]='yí'
        else if(/[āáǎēéěīíǐōóǒūúǔǖǘǚ]/.test(following))t.labels[i]='yì'
      }
    }
    return tokens
  }
  function search(query:string){
    const word=query.normalize('NFC').trim()
    const exact=lookup(word)
    if(exact.length)return [{word,entries:exact,source:'exact' as const}]
    // Tag partial results explicitly so definitions never appear to apply to the whole phrase.
    if(!/^[\p{Script=Han}\s，。？！、；,.?!]+$/u.test(word))return []
    return analyze(word).map(t=>({word:t.word,entries:t.entries,source:t.kind}))
  }
  return {lookup,analyze,search}
}









