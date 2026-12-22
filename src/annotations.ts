import type {HintToken as Token} from './lexicon'
declare const chrome:{runtime:{sendMessage:(msg:object)=>Promise<Token[][]|null>}}
type Annotation={token:Token,key:string,personal:boolean,certain:boolean,label:string,length:number}
export function annotation(token:Token,ch:string,index:number):Annotation{
  const base=token.entries[0]?.reading.split(' ')[index]
  const personal=!!token.corrected?.[index]
  const certain=!!base&&!!token.labels[index]&&(personal||token.entries.every(e=>e.reading.split(' ')[index]===base))
  return {token,personal,key:base?ch+' '+base:'',certain,label:token.labels[index]??'',length:ch.length}
}
type Segment={node:Text,start:number,end:number}
export function annotations(refresh:()=>void,signal:AbortSignal){
  let generation=0
  const cache=new Map<string,Token[]|null>()
  const pending=new Set<string>()
  // Only Han runs are sent to the extension's local service worker.
  function resolve(nodes:Text[]){
    const active=new Set<string>()
    const result=new Map<Text,Map<number,Annotation>>()
    const groups=new Set<Node>()
    for(const node of nodes)groups.add(node.parentElement!.closest('p,h1,h2,h3,blockquote')??node)
    for(const group of groups){
      let raw=''
      const parts:Segment[]=[]
      function collect(node:Node){
        if(node instanceof Text){
          const start=raw.length
          raw+=node.data
          parts.push({node,start,end:raw.length})
          return
        }
        if(node!==group && (!(node instanceof HTMLElement)||!node.matches('a,b,strong,em,i,span,u,small,mark,abbr')||
          node.matches('[contenteditable],[lang|=ja i],[hidden],[aria-hidden=true]'))){raw+=' ';return}
        node.childNodes.forEach(collect)
      }
      collect(group)
      let part=0
      for(const match of raw.matchAll(/\p{Script=Han}+/gu)){
        const text=match[0]
        active.add(text)
        if(!cache.has(text)){pending.add(text);continue}
        const tokens=cache.get(text)
        if(!tokens)continue
        for(const token of tokens){
          let offset=match.index!+token.start
          let index=0
          for(const ch of token.word){
            while(parts[part]&&parts[part].end<=offset)part++
            const segment=parts[part]
            if(!segment)break
            if(!result.has(segment.node))result.set(segment.node,new Map())
            if(token.entries.length){
              result.get(segment.node)!.set(offset-segment.start,annotation(token,ch,index))
            }
            offset+=ch.length
            index++
          }
        }
      }
    }
    // Drop page fragments once they leave the working area.
    for(const key of cache.keys())if(!active.has(key))cache.delete(key)
    if(pending.size){
      const batch=generation
      const texts=[...pending]
      pending.clear()
      texts.forEach(s=>cache.set(s,null))
      chrome.runtime.sendMessage({type:'analyze',texts}).then(rows=>{
        if(signal.aborted||batch!==generation)return
        if(!rows)throw Error('Dictionary unavailable')
        texts.forEach((s,i)=>{if(cache.has(s))cache.set(s,rows[i])})
        refresh()
      }).catch(()=>{if(!signal.aborted&&batch===generation)window.openBookTrial?.('Off')})
    }
    return result
  }
  return Object.assign(resolve,{invalidate(){generation++;cache.clear();pending.clear()}})
}



