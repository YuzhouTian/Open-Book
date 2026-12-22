import {useEffect,useMemo,useState} from 'react'
import {request,type View} from './client'
import {change,initial,status,hidesHint,totals,type Assessment,type Mark,type Calibration} from './learning'
import {levels,assistanceLevels,type Script,type Level,type Assistance} from './vocabulary'
import {passages,practiceText,suggestion} from './practice'
import type {HintToken} from './lexicon'

type Props={view:View,script:Script,assessment?:Assessment,back?:()=>void,finish?:()=>void,close:()=>Promise<void>}
export function Practice({view,script:initialScript,assessment,back,finish,close}:Props){
  const [script,setScript]=useState(initialScript)
  const [level,setLevel]=useState<Level>(view.level)
  const [assistance,setAssistance]=useState<Assistance>(view.assistance??'Balanced')
  const [edits,setEdits]=useState<Mark[]>([])
  const [hoverOnly,setHoverOnly]=useState(false)
  const [selected,setSelected]=useState<number>()
  const [rows,setRows]=useState<ReturnType<typeof practiceText>|null>()
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    window.scrollTo(0,0)
    let current=true
    setRows(undefined)
    chrome.runtime.sendMessage({type:'analyze',texts:[passages[script]]})
      .then((data:HintToken[][]|null)=>{
        if(current)setRows(data?.[0]?.length?practiceText(script,data[0]):null)
      }).catch(()=>{if(current)setRows(null)})
    return ()=>{current=false}
  },[script])
  const baseline=useMemo(()=>{
    const model=initial()
    model.profile.records=structuredClone(view.records)
    model.profile.script=script
    model.profile.level=level
    if(assessment)change(model,assessment,false)
    return model.profile
  },[view,script,level,assessment])
  // A single saved decision per key, ordered by the most recent edit.
  const latest=new Map<string,Mark>()
  for(const edit of edits){latest.delete(edit.key);latest.set(edit.key,edit)}
  const marks=[...latest.values()]
  const profile={...baseline,assistance,records:{...baseline.records}}
  for(const {key,state} of marks)profile.records[key]={checks:profile.records[key]?.checks??0,partial:0,state}
  const counts=totals(profile)
  const hidden=(item:NonNullable<ReturnType<typeof practiceText>[number]['item']>)=>
    hidesHint(status(profile,item.key),item.certain)
  const letters=rows?.flatMap(({item})=>item?.key?[item]:[])??[]
  const shown=letters.filter(item=>!hidden(item)).length
  const recommended=suggestion(baseline,assistance,marks.filter(m=>letters.some(c=>c.key===m.key&&c.certain)))
  const focus=selected===undefined?undefined:rows?.[selected].item
  const last=edits.at(-1)
  async function save(){
    setSaving(true)
    const draft:Calibration={type:'calibrate',revision:view.revision,script,level,assessment,assistance,marks}
    try{
      await request('calibrate',draft)
      if(finish)finish()
      else await close()
    }catch(e){setError(e instanceof Error?e.message:'Could not save. Try again.');setSaving(false)}
  }
  return <main className="practice">
    {!finish&&<header><h1>Practice reading</h1><button className="link" disabled={saving} onClick={()=>void close()}>Cancel</button></header>}
    <fieldset disabled={saving}>
      {finish?<p>{counts.known} confirmed + {counts.estimated} estimated at baseline · {counts.active} estimates active</p>:
        <div className="row setup">
          <select aria-label="Practice script" value={script} disabled={!!edits.length} onChange={e=>{
            setScript(e.target.value as Script);setSelected(undefined);setRows(undefined)
          }}><option>Simplified</option><option>Traditional</option></select>
          <select aria-label="Starting level" value={level} onChange={e=>setLevel(e.target.value as Level)}>
            {levels.map(l=><option key={l}>{l}</option>)}</select>
        </div>}
      <div className="row">
        <label htmlFor="help">Adaptive assistance</label>
        <select id="help" value={assistance} onChange={e=>{setAssistance(e.target.value as Assistance);setHoverOnly(false)}}>
          {assistanceLevels.map(a=><option key={a}>{a}</option>)}
        </select>
      </div>
      <p>Hover for Pinyin and meaning. Click to hide a hint (Known) or restore it (Learning).{finish&&" Try Undo after a click. On crowded pages, try Hover only to keep lines close together."}</p>
      {rows?<div className="paper">
        <div className="row">
          <b aria-live="polite">{hoverOnly?'Hover to reveal':shown+' of '+letters.length+' hints visible'}</b>
          <button className="link" aria-pressed={hoverOnly} onClick={()=>{setHoverOnly(!hoverOnly);setSelected(undefined)}}>{hoverOnly?'Back to Adaptive':'Try Hover only'}</button>
        </div>
        <div className={'passage'+(hoverOnly?' compact':'')} lang={script==='Traditional'?'zh-Hant':'zh-Hans'}>
          {rows.map(({ch,item},i)=>{
            if(!item?.key)return <span key={i}>{ch}</span>
            const off=hidden(item)
            const reveal=()=>setSelected(i)
            return <button key={i} data-key={item.key} data-hint={!hoverOnly&&!off}
              aria-label={item.key+' · Mark '+(off?'Learning':'Known')}
              onMouseEnter={reveal} onFocus={reveal} onClick={()=>{
                reveal()
                setEdits([...edits,{type:'mark',key:item.key,state:off?'learning':'known'}])
              }}>
              <span>{item.label}</span>{ch}
            </button>
          })}
        </div>
        <div className="meaning">{focus?<><b>{focus.token.word} · {focus.token.labels.join(' ')}</b> · {status(profile,focus.key)==='estimated'&&!focus.certain?'ambiguous':status(profile,focus.key)}<br/>
          {focus.token.entries[0].senses[0]??focus.token.entries[0].notes[0]}</>:
          hoverOnly?'On crowded pages, Hover only keeps the original line spacing. This demo won’t change your tab.':'Point to any character to look up its word.'}</div>
      </div>:<p role="status">{rows===null?'Dictionary unavailable. Reopen practice to retry.':'Loading local dictionary…'}</p>}
      {last&&<div className="row feedback" aria-live="polite"><b>{last.key} · {last.state==='known'?'Known':'Learning'}</b>
        <button className="link" onClick={()=>{setEdits(edits.slice(0,-1));setSelected(undefined)}}>Undo</button></div>}
      {recommended&&<button className="link" onClick={()=>{setAssistance(recommended);setHoverOnly(false)}}>Try {recommended} to match more of your choices</button>}
      <p>{marks.length?marks.length+' '+(marks.length===1?'edit':'edits')+' · ':''}No checks logged. Save to apply changes.</p>
      {error&&<p role="alert">{error}</p>}
      <div className="row actions">
        {finish&&<button className="link" onClick={()=>void close()}>Cancel</button>}
        {back&&<button onClick={back}>Back</button>}
        <button className="primary" disabled={!rows} onClick={()=>void save()}>{assessment?'Save assessment':'Save settings'}</button>
      </div>
    </fieldset>
  </main>
}
