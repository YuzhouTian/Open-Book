// CC-CEDICT v1. Keep the original scripts and never guess a reading for an unknown.
export type Entry={reading:string,meaning:string}
export type Token={start:number,word:string,labels:string[],entries:Entry[],kind:'word'|'character'|'unknown'}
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
  '读':'du2','讀':'du2','吧':'ba5','要':'yao4','吗':'ma5','嗎':'ma5','个':'ge4','個':'ge4','听':'ting1','聽':'ting1','场':'chang3','場':'chang3','发':'fa1','發':'fa1','行':'xing2','长':'chang2','長':'chang2','重':'zhong4','乐':'le4','樂':'le4',
  '还':'hai2','還':'hai2','为':'wei4','為':'wei4','了':'le5','的':'de5','地':'di4',
  '着':'zhe5','著':'zhe5','和':'he2','都':'dou1','好':'hao3','大':'da4','看':'kan4',
  '得':'de5','没':'mei2','沒':'mei2','会':'hui4','會':'hui4','中':'zhong1',
  '东西':'dong1 xi5','東西':'dong1 xi5','花儿':'hua1 r5','花兒':'hua1 r5'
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
  function lookup(word:string){
    const options=(index.get(word)??[]).flatMap(line=>{
      const match=line.match(/^(\S+) (\S+) \[([^\]]+)\] \/(.*)\/\s*$/)
      if(!match)return []
      const [,trad,simp,raw,gloss]=match
      const rank=(preferred[word]===raw.toLowerCase()?12:0)
        -(/^(variant of|old variant|see |surname |archaic variant)/i.test(gloss)?6:0)
        -(/^[A-Z]/.test(raw)&&word.length===1?2:0)
        -(word!==simp&&trad!==word?1:0)
      return [{raw,gloss,rank}]
    }).sort((a,b)=>b.rank-a.rank)
    return options.map(({raw,gloss})=>({
      reading:raw.split(' ').map(tone).join(' '),meaning:gloss.split('/').join(' · ')
    }))
  }
  function analyze(text:string){
    const tokens:Token[]=[]
    for(const m of text.matchAll(/\p{Script=Han}+/gu)){
      const run=m[0]
      for(let i=0;i<run.length;){
        const first=String.fromCodePoint(run.codePointAt(i)!)
        let word=first
        for(let len=Math.min(run.length-i,longest);len>first.length;len--){
          const candidate=run.slice(i,i+len)
          if(index.has(candidate)){word=candidate;break}
        }
        // Prefer two known pairs over a three-character place name and a stranded suffix.
        if(word.length===3 && /[市省县縣区區]$/.test(word) && index.has(word.slice(0,2))&&
           index.has(run.slice(i+2,i+4)) && run.length>=i+4)word=word.slice(0,2)
        const entries=lookup(word)
        if(/^[还還]$/.test(word)&&/^[钱錢债債书書款]/.test(run.slice(i+1))){
          entries.sort((a,b)=>Number(b.reading==='huán')-Number(a.reading==='huán'))
        }
        if(/^[长長]$/.test(word)&&/^(身体|身體|个子|個子|高|胖|肉|胡子|鬍子)/.test(run.slice(i+1))){
          entries.sort((a,b)=>Number(b.reading==='zhǎng')-Number(a.reading==='zhǎng'))
        }
        if(word==='地方'&&/[个個些这這那]/.test(run[i-1]??'')){
          entries.sort((a,b)=>Number(b.reading==='dì fang')-Number(a.reading==='dì fang'))
        }
        const labels=entries[0]?.reading.split(' ')??[]
        if(labels.length!==Array.from(word).length||labels.some(s=>!/^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+$/u.test(s)))labels.length=0
        if(labels.at(-1)==='r'&&labels.length>1){
          labels[labels.length-2]+='r'
          labels[labels.length-1]=''
        }
        tokens.push({start:m.index!+i,word,labels,entries:entries.slice(0,4),kind:!entries.length?'unknown':word===first?'character':'word'})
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
      if(char==='一'&&t.labels[i]==='yī'&&!/[第零〇一二三四五六七八九十]/.test(text[t.start+i-1]??'')&&
         !/[零〇一二三四五六七八九十月日号號年]/.test(next.char)){
        if(fourth||/[个個]/.test(next.char))t.labels[i]='yí'
        else if(/[āáǎēéěīíǐōóǒūúǔǖǘǚ]/.test(following))t.labels[i]='yì'
      }
    }
    return tokens
  }
  return {lookup,analyze}
}



