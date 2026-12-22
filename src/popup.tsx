import {preferred,policy,scope,type Policy} from './sites'
import {defaults,sizes} from './appearance'
import {createRoot} from 'react-dom/client'
import {Practice} from './PracticePanel'
import {useEffect,useState} from 'react'
import {selectMode,activePage,type Mode} from './browser'
import type {Entry,createLexicon} from './lexicon'
type Results=ReturnType<ReturnType<typeof createLexicon>['search']>
import {request,type View} from './client'
import {change,initial,modes,totals,type Rule} from './learning'
import {assess,questions,levels,assistanceLevels,type Script} from './vocabulary'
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
  const [setup,setSetup]=useState<'assessment'|'practice'|undefined>(location.search==='?assessment'?'assessment':undefined)
  const [active,setActive]=useState<Mode>()
  const [busy,setBusy]=useState(true)
  const [word,setWord]=useState('')
  const [entries,setEntries]=useState<Results|null>()
  const [page,setPage]=useState<{tabId?:number,site:string,incognito?:boolean}>({site:''})
  const [view,setView]=useState<View>()
  const [warning,setWarning]=useState('')
  const [granted,setGranted]=useState(false)
  const [setting,setSetting]=useState<Policy>('Remember by site')
  async function refresh(){
    const p=await activePage()
    setPage(p)
    setSetting(policy(await chrome.storage.local.get(['activation','enabled'])))
    setGranted(!!p.site&&await chrome.permissions.contains({origins:[scope(p.site).pattern]}))
    setView(await request<View>('profile',p))
    setActive(p.site&&p.tabId?await selectMode(p.tabId,p.site).catch(()=>'Off' as const):'Off')
  }
  async function update(type:string,params:object={}){
    try{await request(type,{...page,...params});setWarning('');await refresh()}
    catch{setWarning('Could not save. Try again.')}
  }
  async function choose(mode:Mode,exclude=false){
    if(!view||!page.tabId)return
    setBusy(true)
    try{
      if(mode!=='Off'&&!granted&&setting!=='Manual'){
        const origins=[scope(page.site).pattern]
        if(!await chrome.permissions.request({origins}))throw Error()
      }
      if(exclude||mode!=='Off'){
        const rule:Rule={private:view.rule.private,activation:mode}
        if(exclude)rule.lastMode=preferred(view.rule)
        await request('site',{...page,rule,field:'activation'})
      }
      setActive(await selectMode(page.tabId,page.site,mode))
      setWarning('')
    }catch{setWarning('Cannot start here. Check site access and try again.')}
    finally{await refresh();setBusy(false)}
  }
  useEffect(()=>{void refresh().catch(()=>setWarning('Cannot load settings.')).finally(()=>setBusy(false))},[])
  useEffect(()=>{
    let current=true
    setEntries(undefined)
    if(word.trim())chrome.runtime.sendMessage({type:'lookup',word:word.trim()})
      .then((list:Results|null)=>{if(current)setEntries(list)}).catch(()=>{if(current)setEntries(null)})
    return ()=>{current=false}
  },[word])
  async function close(){if(location.search==='?assessment'){location.replace("progress.html?general");return}setSetup(undefined);await refresh()}
  if(setup==='assessment'&&view)return <Assessment view={view} close={close}/>
  if(setup==='practice'&&view)return <Practice view={view} script={view.script??'Simplified'} close={close}/>
  const searching=!!word.trim()
  const appearance=view?.appearance??defaults
  const enabled=!!view&&view.rule.activation!=='Off'&&(setting==='Manual'?active!=='Off':granted&&(setting==='Automatic'||view.rule.activation!=='manual'))
  const host=page.site?new URL(scope(page.site).key).hostname:''
  return <main className={searching?'searching':''}><header><h1>Open Book</h1>
    <a className="link" href="progress.html?general" target="_blank" rel="noopener">Settings</a></header>
    {!searching&&<div className="row site"><div><b>{host||'Offline dictionary'}</b>
      <span>{host?setting+(view?.rule.activation==='Off'?' · Excluded':''):'Open a website to use hints'}</span></div>
      <button role="switch" aria-label="Enable on this site" aria-checked={enabled} disabled={!host||busy}
        onClick={()=>view&&void choose(enabled?'Off':preferred(view.rule),enabled&&setting!=='Manual')}>{enabled?'On':'Off'}</button></div>}
    <input type="search" aria-label="Offline Chinese dictionary" value={word} placeholder="Look up a word or phrase" onKeyDown={e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing&&word.trim()&&page.site)void update("lookupCount")}} maxLength={60} onChange={e=>setWord(e.target.value)}/>
    <nav aria-label="Reading mode">
    {modes.map(m=>
      <button key={m} disabled={!host||busy||(!enabled&&m!=='Off')} aria-pressed={m===active} onClick={()=>void choose(m)}>{m}<span>{options[m]}</span></button>)}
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
        <div className="row"><label htmlFor="assistance">Adaptive assistance</label>
          <select id="assistance" value={view.assistance} onChange={e=>void update('assistance',{assistance:e.target.value})}>
            {assistanceLevels.map(name=><option key={name}>{name}</option>)}
          </select></div>
        <div className="row"><a className="link" href="progress.html?settings" target="_blank" rel="noopener">Reading settings</a>
          <label>Pinyin size <select value={appearance.size} onChange={e=>void update('appearance',{previous:appearance,value:{...appearance,size:+e.target.value}})}>
            {sizes.map(n=><option key={n} value={n}>{n} px</option>)}
          </select></label></div>
        {view.undo&&<button className="link" onClick={()=>void update('undo')}>Undo last change · {view.undo}</button>}
      </div>
      {host&&<label><input type="checkbox" checked={view.rule.private||!!page.incognito} disabled={page.incognito||busy}
        onChange={e=>void update('site',{field:'private',rule:{...view.rule,private:e.target.checked}})}/>Private reading · skip checks and lookups</label>}
      <div className="row"><a className="link" href="progress.html" target="_blank" rel="noopener">Progress</a><a className="link" href="progress.html?readings" target="_blank" rel="noopener">My readings</a><a className="link" href="progress.html?corrections" target="_blank" rel="noopener">Corrections</a></div>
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
    <footer role="status">{warning||'On this device · CC-CEDICT (CC BY-SA 4.0)'}</footer></main>
}
createRoot(document.getElementById('root')!).render(<Popup/>)








