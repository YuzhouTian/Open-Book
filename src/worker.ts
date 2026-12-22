import './profile-service'
import {createLexicon,type HintToken} from './lexicon'
type Request={type:'lookup',word:string}|{type:'analyze',texts:string[]}
declare const chrome:{runtime:{getURL:(s:string)=>string,onMessage:{addListener:(listener:(msg:Request,sender:unknown,respond:(v:unknown)=>void)=>boolean)=>void}}}
let pending:Promise<ReturnType<typeof createLexicon>>|undefined
chrome.runtime.onMessage.addListener((msg,_sender,respond)=>{
  if(msg.type!=='lookup'&&msg.type!=='analyze')return false
  pending??=fetch(chrome.runtime.getURL('cedict.txt')).then(r=>{
    if(!r.ok)throw Error('Dictionary unavailable')
    return r.text()
  }).then(createLexicon)
  pending.then(dict=>respond(msg.type==='lookup'?dict.search(msg.word):msg.texts.map(text=>dict.analyze(text).map((token):HintToken=>({
    ...token,
    // Hover needs two senses and the other pronunciations. Full entries stay in search.
    entries:token.entries.map((e,i)=>i===0?{
      reading:e.reading,senses:e.senses.slice(0,2),notes:e.senses.length?[]:e.notes.slice(0,2),taiwan:e.taiwan
    }:{reading:e.reading,senses:[],notes:[]})
  })))))
    .catch(()=>{pending=undefined;respond(null)})
  return true
})




