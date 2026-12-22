import {defaults,sizes} from './appearance'
import {createRoot} from 'react-dom/client'
import {Practice} from './PracticePanel'
import {useEffect,useState} from 'react'
import {selectMode,activePage,type Mode} from './browser'
import type {Entry,createLexicon} from './lexicon'
type Results=ReturnType<ReturnType<typeof createLexicon>['search']>
import {request,type View} from './client'
import {change,initial,modes,totals,type Rule} from './learning'
import {assess,questions,levels,assistanceLevels,coverage,type Script} from './vocabulary'
const options={'Adaptive':'Hints as needed','Full Pinyin':'Show every reading','Hover only':'Point to reveal','Off':'Pause this tab'}
function Sense({entry}:{entry:Entry}){
  const senses=entry.senses.length?entry.senses:entry.notes
  const rest=senses.slice(2)
  const notes=entry.senses.length?entry.notes.filter(n=>!n.startsWith('Taiwan pr.')):[]
  return <article>
    <b>{entry.reading}</b>{entry.taiwan&&<em> Taiwan · {entry.taiwan}</em>}
    <div>{senses.slice(0,2).join(' · ')}</div>
    {(rest.length+notes.length)>0&&<details>
      <summary>{rest.length?rest.length+' more '+(rest.length===1?'sense':'senses'):'Usage notes'}</summary>
      {rest.map(s=><div key={s}>{s}</div>)}
      {notes.map(s=><div className="note" key={s}>{s}</div>)}
    </details>}
  </article>
}
function Assessment({view,close}:{view:View,close:()=>Promise<void>}){
  const [script,setScript]=useState<Script>(view.script??'Simplified')
  const [answers,setAnswers]=useState<string[]>([])
  const [extra,setExtra]=useState(0)
  const [preview,setPreview]=useState(false)
  const [practice,setPractice]=useState(false)
  useEffect(()=>{window.scrollTo(0,0)},[preview,practice])
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState(false)
  const result=assess(script,extra,answers)
  function projection(){
    const model=initial()
    model.profile.records=structuredClone(view.records)
    model.profile.assistance=view.assistance
    change(model,{type:'assess',script,extra,selected:answers},false)
    return totals(model.profile)
  }
  const projected=preview?projection():undefined
  if(practice)return <Practice view={view} script={script} close={close} back={()=>setPractice(false)}
    assessment={preview?{type:'assess',script,extra,selected:answers}:undefined}/>
  async function save(){
    setSaving(true)
    try{
      await request('assess',{script,extra,selected:answers})
      await close()
    }catch{setError(true);setSaving(false)}
  }
  return <main className="assessment">
    <header><h1>Reading check</h1><button className="link" disabled={saving} onClick={()=>void close()}>Cancel</button></header>
    {projected?<div className="summary">
      <h2>{result.level} · {script}</h2>
      <p>You selected {answers.length} of {result.sample.size} distinct readings. Adaptive keeps hints for the rest. Your manual choices take priority.</p>
      <b>{projected.known} confirmed + {projected.estimated} estimated at baseline</b>
      <p>{view.assistance} uses {projected.active} estimates. Check pronunciations below or try your hints in a new passage.</p>
      <button className="primary" disabled={saving} onClick={()=>setPractice(true)}>Practice and adjust hints</button>
      <details><summary>Recognition by band</summary>
        {result.scores.map(s=><div key={s.level}>{s.level} · {s.count}/{s.total}</div>)}
        <p>Each consecutive band needs 80% of at least five readings. Alternate readings count only as individual choices.</p>
      </details>
    </div>:<>
      <nav>{(['Simplified','Traditional'] as const).map(name=>
        <button key={name} aria-pressed={script===name} onClick={()=>{
          if(name!==script){setScript(name);setAnswers([]);setExtra(0)}
        }}>{name}</button>)}</nav>
      <p>Select each character you can pronounce in context. Repeated readings are linked. Leave unfamiliar ones blank.</p>
    </>}
    {questions(script,extra).map((sentence,i)=>
      <div className="sentence" key={i}>{sentence.map(({text,key},j)=>
        key?<button key={j} aria-pressed={answers.includes(key)} disabled={preview}
          onClick={()=>setAnswers(answers.includes(key)?answers.filter(k=>k!==key):[...answers,key])}>
          {preview&&<span>{key.slice(2)}</span>}{text}</button>:<span key={j}>{text}</span>)}</div>)}
    {!preview&&!extra&&result.target>0&&<button className="link" onClick={()=>setExtra(result.target)}>Try one more sentence for a closer estimate</button>}
    <div className="row">
      {preview?<button disabled={saving} onClick={()=>setPreview(false)}>Edit answers</button>:
        <button className="link" onClick={()=>setPractice(true)}>Skip and choose a level</button>}
      <button className="primary" disabled={saving} onClick={()=>preview?void save():setPreview(true)}>{preview?'Save assessment':'Preview results'}</button>
    </div>
    {error&&<p role="alert">Could not save. Try again.</p>}
  </main>
}
function Popup(){
  const [enabled,setEnabled]=useState(false)
  const [setup,setSetup]=useState<'assessment'|'practice'>()
  const [active,setActive]=useState<Mode>()
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState(false)
  const [word,setWord]=useState('')
  const [entries,setEntries]=useState<Results|null>()
  const [page,setPage]=useState<{site:string,incognito?:boolean}>({site:''})
  const [view,setView]=useState<View>()
  const [warning,setWarning]=useState('')
  async function refresh(){
    const p=await activePage()
    setPage(p)
    setView(await request<View>('profile',p))
  }
  async function update(type:string,params:object={}){
    try{await request(type,{...page,...params});setWarning('');await refresh()}
    catch{setWarning('Could not save. Try again.')}
  }
  function site(partial:Partial<Rule>){
    if(view)void update('site',{rule:{...view.rule,...partial}})
    if(partial.activation==='Off')void change('Off')
  }
  async function change(mode?:Mode){
    setBusy(true)
    try {setActive(await selectMode(mode));setError(false)}
    catch {setError(true)}
    finally {setBusy(false);await refresh()}
  }
  async function master(on?:boolean){
    setBusy(true)
    try{
      if(on!==undefined)await chrome.storage.local.set({enabled:on})
      setEnabled(!!(await chrome.storage.local.get('enabled')).enabled)
      setWarning('')
      await change()
    }catch{setWarning('Could not load or save the switch.');setBusy(false)}
  }
  useEffect(()=>{void master()},[])
  useEffect(()=>{
    let current=true
    setEntries(undefined)
    if(word.trim())chrome.runtime.sendMessage({type:'lookup',word:word.trim()})
      .then((list:Results|null)=>{if(current)setEntries(list)}).catch(()=>{if(current)setEntries(null)})
    return ()=>{current=false}
  },[word])
  async function close(){setSetup(undefined);await refresh()}
  if(setup==='assessment'&&view)return <Assessment view={view} close={close}/>
  if(setup==='practice'&&view)return <Practice view={view} script={view.script??'Simplified'} close={close}/>
  const searching=!!word.trim()
  const appearance=view?.appearance??defaults
  return <main className={searching?'searching':''}><header><h1>Open Book</h1>
    <button role="switch" aria-label="Open Book on all sites" aria-checked={enabled} disabled={busy}
      onClick={()=>void master(!enabled)}>{enabled?'On':'Off'}</button></header>
    {!searching&&<span>{enabled?'Adaptive starts automatically on Chinese pages.':'Turn on to read Chinese pages in Adaptive.'}</span>}

    <input type="search" aria-label="Offline Chinese dictionary" value={word} placeholder="Look up a word or phrase" onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing&&word.trim()&&page.site)void update("lookupCount")}} maxLength={60} onChange={e=>setWord(e.target.value)}/>
    <nav aria-label="Reading mode">
    {modes.map(m=>
      <button key={m} disabled={!enabled||busy||(view?.rule.activation==='Off'&&m!=='Off')} aria-pressed={enabled&&m===active} onClick={()=>change(m)}>{m}<span>{options[m]}</span></button>)}
    </nav>
    {view&&!searching&&<div className="controls">
      <div className="summary">
        <div className="row">
          <button className="link assess" onClick={()=>setSetup('assessment')}>{Object.values(view.records).some(r=>r.assessment!==undefined)?'Retake assessment':'Take initial assessment'}</button>
          <button className="link assess" onClick={()=>setSetup('practice')}>Practice</button>
        </div>
        <div className="row"><label htmlFor="level">Starting level</label>
          <select id="level" value={view.level} onChange={e=>void update('level',{level:e.target.value})}>
            {levels.map(l=><option key={l}>{l}</option>)}
          </select></div>
        <div>{view.counts.known} confirmed + {view.counts.estimated} estimated at baseline</div>
        <div className="row"><label htmlFor="assistance">Adaptive assistance</label>
          <select id="assistance" value={view.assistance} onChange={e=>void update('assistance',{assistance:e.target.value})}>
            {assistanceLevels.map(name=><option key={name}>{name}</option>)}
          </select></div>
        <div className="row"><a className="link" href="progress.html?settings" target="_blank" rel="noopener">Reading settings</a>
          <label>Pinyin size <select value={appearance.size} onChange={e=>void update('appearance',{previous:appearance,value:{...appearance,size:+e.target.value}})}>
            {sizes.map(n=><option key={n} value={n}>{n} px</option>)}
          </select></label></div>
        <div aria-live="polite">{view.counts.active} active estimates · {view.counts.checks} checks</div>
        <details><summary>How assistance works</summary>
          <p>Each script has 4,000 readings ranked by subtitle frequency. {view.script?'Using '+view.script+'.':'Both scripts count until you take the assessment.'} These counts don’t measure total vocabulary.</p>
          <p>Minimal adds two bands, Light adds one, Balanced uses your starting level, Extra removes one and Maximum turns estimates off.</p>
          <p>{coverage(view.level,view.assistance)?'Adaptive estimates through '+levels[coverage(view.level,view.assistance)]+'.':'Estimates are off.'} Known stays hidden. Learning keeps its hints.</p>
        </details>
        {view.undo&&<button className="link" onClick={()=>void update('undo')}>Undo last change · {view.undo}</button>}
      </div>
      <p>Click Pinyin to switch between <b>Known</b> (Shift+K) and <b>Learning</b> (Shift+L). Hover above a character to reveal a hidden hint.</p>
      {page.site&&<>
        <label><input type="checkbox" checked={view.rule.private||!!page.incognito} disabled={page.incognito} onChange={e=>site({private:e.target.checked})}/>Private reading on {new URL(page.site).hostname}</label>
        <p>{view.rule.private||page.incognito?'Only deliberate learning changes are saved.':'Adaptive and Hover only count checks. Enter counts a dictionary lookup.'}</p>
        <div className="row"><label htmlFor="preferred">Site shortcut</label>
          <select id="preferred" value={view.rule.activation} onChange={e=>site({activation:e.target.value as Rule['activation']})}>
            <option value="manual">Default (Adaptive)</option>{modes.map(m=><option key={m} value={m}>{m==='Off'?'Keep off':m}</option>)}
          </select>
          {view.rule.activation==='Off'&&<small>EXCLUDED</small>}
          {enabled&&view.rule.activation!=='Off'&&<button className="link" onClick={()=>change(view.rule.activation==='manual'?'Adaptive':view.rule.activation as Mode)}>Apply</button>}
        </div>
      </>}
      <div className="row"><a className="link" href="progress.html" target="_blank" rel="noopener">Progress</a><a className="link" href="progress.html?readings" target="_blank" rel="noopener">My readings</a><a className="link" href="progress.html?corrections" target="_blank" rel="noopener">Corrections</a></div>
      <div className="row"><button className="link" onClick={()=>chrome.runtime.openOptionsPage()}>Backup &amp; restore</button><small>LOCAL · {chrome.runtime.getManifest().version}</small></div>
    </div>}
    <section aria-live="polite" key={word}>
      {entries?.[0]&&entries[0].source!=='exact'&&<div className="note">Showing parts in order. The first reading uses context.</div>}
      {entries?.map((group,i)=>{
        const forms=group.entries[0]?.forms.filter(s=>s!==group.word)??[]
        return <div key={i}>
          <h2>{group.word} {forms.length>0&&<em>{forms.slice(0,2).join(' / ')}</em>}
            {group.source!=='exact'&&<small> {group.source}</small>}</h2>
          {group.source==='exact'?group.entries.map(e=><Sense key={e.reading} entry={e}/>):<>
            {group.entries[0]&&<Sense entry={group.entries[0]}/>}
            {group.entries.length>1&&<details><summary>Other readings</summary>
              {group.entries.slice(1).map(e=><Sense key={e.reading} entry={e}/>)}
            </details>}
          </>}
          {!group.entries.length&&<div className="note">No reading available</div>}
        </div>
      })}
      {entries?.length===0&&'No exact match. Try a shorter word or character.'}
      {entries===null&&'Dictionary unavailable.'}
    </section>
    <footer role="status">{warning||(error?'Page hints unavailable here. Dictionary works offline.':'On this device · CC-CEDICT (CC BY-SA 4.0)')}</footer></main>
}
createRoot(document.getElementById('root')!).render(<Popup/>)








