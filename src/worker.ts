import './activation'
import {correctionsForReading} from './profile-service'
import {validExpression,validKey} from './learning'
import {createLexicon,type HintToken} from './lexicon'
type Request={type:'pronunciations',word:string}|{type:'lookup',word:string}|{type:'analyze',texts:string[]}
declare const chrome:{runtime:{getURL:(s:string)=>string,onMessage:{addListener:(listener:(msg:Request,sender:unknown,respond:(v:unknown)=>void)=>boolean)=>void}}}
let pending:Promise<ReturnType<typeof createLexicon>>|undefined
chrome.runtime.onMessage.addListener((msg,_sender,respond)=>{
  if(msg.type!=='pronunciations'&&msg.type!=='lookup'&&msg.type!=='analyze')return false
  pending??=fetch(chrome.runtime.getURL('cedict.txt')).then(r=>{
    if(!r.ok)throw Error('Dictionary unavailable')
    return r.text()
  }).then(createLexicon)
  pending.then(async dict=>{
    if(msg.type==='lookup')return dict.search(msg.word)
    if(msg.type==='pronunciations'){
      if(!validExpression(msg.word))return null
      const base=dict.analyze(msg.word).flatMap(t=>Array.from(t.word,(_,i)=>t.entries[0]?.reading.split(' ')[i]))
      return Array.from(msg.word,(ch,i)=>{
        const choices=new Set(dict.lookup(ch).map(e=>e.reading))
        if(base[i])choices.add(base[i])
        const available=[...choices].filter(py=>validKey(ch+' '+py))
        return {base:base[i],available}
      })
    }
    const corrections=await correctionsForReading()
    return msg.texts.map(text=>dict.analyze(text,corrections).map((token):HintToken=>({
      ...token,
      // Hover needs two senses and the other pronunciations. Full entries stay in search.
      entries:token.entries.map((e,i)=>i===0?{
        reading:e.reading,senses:e.senses.slice(0,2),notes:e.senses.length?[]:e.notes.slice(0,2),taiwan:e.taiwan
      }:{reading:e.reading,senses:[],notes:[]})
    })))
  }).then(respond)
    .catch(()=>{pending=undefined;respond(null)})
  return true
})




