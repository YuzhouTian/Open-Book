import type {HintEntry as Entry} from './lexicon'
export function showCard(panel:HTMLElement,word:string,reading:string,entries:Entry[],single:boolean){
  panel.replaceChildren()
  const title=document.createElement('strong')
  title.style.cssText='font:600 19px/1.4 system-ui;color:#fff'
  title.textContent=word+'  '+reading
  panel.append(title)
  const detail=document.createElement('div')
  detail.style.cssText='margin-top:5px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden'
  detail.textContent=(entries[0].senses.length?entries[0].senses:entries[0].notes).slice(0,2).join(' · ')
  panel.append(detail)
  const other=[...new Set(entries.map(e=>e.reading))].filter(r=>r!==entries[0].reading)
  const note=document.createElement('div')
  note.style.cssText='margin-top:6px;font-size:12px;color:#b9ded0'
  note.textContent=[single?'Character':'Word',entries[0].taiwan?'Taiwan '+entries[0].taiwan:'',other.length?'Also '+other.join(', '):'', 'CC-CEDICT'].filter(Boolean).join(' · ')
  panel.append(note)
}



