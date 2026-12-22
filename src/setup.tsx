import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {request,type View} from './client'
import {Practice} from './PracticePanel'
import {levels,type Level,type Script} from './vocabulary'
import {evaluate,selectSession,sentences as sampleRows,type Assessment,type Session} from './calibration'

const steps=['Welcome','Reading check','Preview & practice','Ready']
const samples={Simplified:'我喜欢读书。',Traditional:'我喜歡讀書。'}
const descriptions=['Beginner','Elementary','Intermediate','Advanced','Fluent reader']
type Stage='welcome'|'check'|'level'|'preview'|'ready'

function Setup({view:initial}:{view:View}){
  const [view,setView]=useState(initial)
  const [selection,setSelection]=useState<ReturnType<typeof selectSession>>()
  const [index,setIndex]=useState(0)
  const [error,setError]=useState('')
  const [reset,setReset]=useState(false)
  const [busy,setBusy]=useState(false)
  const tested=Object.values(view.records).filter(r=>r.assessment!==undefined)
  const [stage,setStage]=useState<Stage>('welcome')
  const [script,setScript]=useState<Script>(view.script??'Simplified')
  const [level,setLevel]=useState<Level>(view.level==='All hints'?'Starter':view.level)
  const [answers,setAnswers]=useState<string[]>([])
  const [extra,setExtra]=useState(0)
  const [skip,setSkip]=useState(false)
  const step=stage==='welcome'?0:stage==='preview'?2:stage==='ready'?3:1
  const lang=script==='Traditional'?'zh-Hant':'zh-Hans'
  const assessment:Assessment={type:'assess',script,selected:answers,...(selection?{session:selection.session}:{extra})}
  const result=evaluate(view,assessment)
  const sentences=sampleRows(assessment)
  const last=!selection||index===sentences.length-1
  const start=skip?level:result.level
  useEffect(()=>{document.querySelector('h1')?.focus();window.scrollTo(0,0)},[stage,index])
  function begin(mode:Session['mode']){
    try{
      if(selection?.session.mode!==mode){
        setSelection(selectSession(view,script,mode))
        setAnswers([])
      }
      setError('');setIndex(0);setSkip(false);setStage('check')
    }catch{setError('Could not cover all levels. Try Quick calibration.')}
  }
  async function clear(){
    setBusy(true)
    try{
      await request('reset',{scope:'assessment',revision:view.revision})
      location.reload()
    }catch{
      setError('Could not reset. Reload to review your latest progress.')
      setBusy(false)
    }
  }
  function manual(){setSkip(true);setStage('level')}
  return <>
    <header className="mast"><strong>Open Book</strong><small>Reading setup</small></header>
    <ol>{steps.map((name,i)=><li key={name} aria-current={step===i?'step':undefined} className={i<=step?'reached':''}>{i+1}. {i===1&&skip?'Starting level':name}</li>)}</ol>
    <section>
      {stage==='welcome'&&<>
        <h1 tabIndex={-1}>{tested.length?'Refine my reading level':'Which script do you read?'}</h1>
        <p>{tested.length?view.level+' · '+tested.length+' distinct readings tested. New answers update your earlier results. Manual choices take priority.':'Open Book adds Pinyin where you need it. Choose a script for the reading check and your first hints.'}</p>
        <div className="scripts">{(['Simplified','Traditional'] as const).map(name=>
          <button key={name} aria-pressed={script===name} onClick={()=>{
            if(name!==script){setScript(name);setAnswers([]);setExtra(0);setSelection(undefined)}
          }}><span lang={name==='Traditional'?'zh-Hant':'zh-Hans'}>{samples[name]}</span>{name}</button>)}</div>
        {!tested.length&&<p>Start with two sentences or choose a level yourself. Your answers stay on this device.</p>}
        <details open={!!tested.length||!!view.script}>
        <summary>{tested.length?'Choose a check':'More assessment options'}</summary>
        <div className="options">
          <button onClick={()=>begin('quick')}><b>Quick calibration</b><span>About 1 minute · Focus on your current level</span></button>
          <button onClick={()=>begin('full')}><b>Full assessment</b><span>About 5 minutes · Check all five levels</span></button>
        </div>
        </details>
        {error&&<p role="alert">{error}</p>}
        <div className="actions row"><button className="link" onClick={manual}>Skip and choose a level</button>
          {!tested.length?<button className="primary" onClick={()=>{if(selection){setSelection(undefined);setAnswers([]);setExtra(0)}setSkip(false);setStage('check')}}>Start reading check</button>:
            <button onClick={()=>setReset(true)}>Reset assessment</button>}</div>
        {reset&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={e=>{if(busy)e.preventDefault();else setReset(false)}}>
          <h2>Reset assessment?</h2>
          <p>Remove {tested.length} answers and passage history, including {tested.filter(r=>r.assessment&&!r.state).length} assessment confirmations. Return to Starter. Keep your manual choices, restored hints, checks and settings.</p>
          <a href="backup.html" target="_blank" rel="noopener">Back up first</a>
          {error&&<p role="alert">{error}</p>}
          <div className="row actions"><button disabled={busy} onClick={()=>setReset(false)}>Cancel</button>
            <button disabled={busy} onClick={()=>void clear()}>Confirm reset assessment</button></div>
        </dialog>}
      </>}
      {stage==='level'&&<>
        <h1 tabIndex={-1}>Choose a starting level</h1>
        <p>Higher levels hide more common readings. This leaves your previous answers and manual choices intact.</p>
        <label>Starting level <select value={level} onChange={e=>setLevel(e.target.value as Level)}>
          {levels.slice(1).map((l,i)=><option key={l} value={l}>{descriptions[i]} · {l}</option>)}
        </select></label>
        <div className="actions row"><button onClick={()=>setStage('welcome')}>Back</button>
          <button className="primary" onClick={()=>setStage('preview')}>Preview hints</button></div>
      </>}
      {stage==='check'&&<>
        <h1 tabIndex={-1}>What can you pronounce?</h1>
        {selection&&<p>Passage {index+1} of {sentences.length} · {selection.session.mode==='quick'?levels[selection.target]+' focus':'All levels'}{selection.reused?' · Includes a recent passage':''}</p>}
        <p>Select characters you can read in context. Click again to deselect. Matching readings change together. Leave unfamiliar ones blank.</p>
        <p>Unselected readings will receive hints unless you marked them Known.</p>
        {sentences.map((sentence,i)=>selection&&i!==index?null:<div key={i} lang={lang} className="sentence">
          {sentence.map(({key,text},j)=>key?<button key={j} aria-pressed={answers.includes(key)}
            onClick={()=>setAnswers(answers.includes(key)?answers.filter(k=>k!==key):[...answers,key])}>{text}</button>:<span key={j}>{text}</span>)}
        </div>)}
        <p aria-live="polite">{answers.length} of {result.sample.size} distinct readings selected</p>
        {!extra&&result.target>0&&<button className="link" onClick={()=>setExtra(result.target)}>Try one more sentence for a closer estimate</button>}
        <div className="actions row"><button onClick={()=>selection&&index?setIndex(index-1):setStage('welcome')}>Back</button>
          {selection?<button className="link" onClick={()=>{setAnswers([]);setSelection(undefined);setStage('welcome')}}>Cancel</button>:
            <button className="link" onClick={manual}>Skip and choose a level</button>}
          <button className="primary" onClick={()=>{
            if(!last)setIndex(index+1)
            else if(answers.length||window.confirm('No readings selected. Preview hints for all sampled readings?'))setStage('preview')
          }}>{last?'Preview results':'Next passage'}</button></div>
      </>}
      {stage==='preview'&&<>
        <h1 tabIndex={-1}>{start} · {script}</h1>
        {!skip&&<p>{view.level===start?'Your starting level stays the same.':view.level+' → '+start+'.'} {result.fresh} new readings tested. {selection?.session.mode==='quick'&&'Quick checks move at most one level. Try Full assessment if your results vary across levels.'}</p>}
        <p>{skip?'This level adds no confirmations.':`You selected ${answers.length} of ${result.sample.size} distinct readings.`} Adaptive estimates which other hints to hide. Your manual choices take priority.</p>
        {!skip&&<details><summary>Review readings and estimate</summary>
          {sentences.map((sentence,i)=><div className="review" key={i} lang={lang}>{sentence.map(({key,text},j)=>
            key?<ruby key={j} className={answers.includes(key)?'picked':''}>{text}<rt>{key.slice(2)}</rt></ruby>:text)}</div>)}
          <p>Each consecutive band needs 80% of at least five readings. These totals combine your latest answer for each tested reading across checks.</p>
          {result.scores.map(s=><div key={s.level}>{s.level} · {s.count} of {s.total} tested{s.total<5?' · limited evidence':''}</div>)}
        </details>}
        <Practice view={skip?{...view,level:start}:view} script={script} refresh={skip?undefined:setView}
          assessment={skip?undefined:assessment}
          back={()=>setStage(skip?'level':'check')} finish={()=>setStage('ready')}
          close={async()=>location.replace('progress.html?general')}/>
      </>}
      {stage==='ready'&&<>
        <h1 tabIndex={-1}>Ready to read</h1>
        <p>Saved {start} · {script}. Open a Chinese article, choose Open Book from the extensions menu and turn on the site. Allow access if Chrome asks.</p>
        <p>Hover to reveal a reading. Choose Off to pause just that page. You can retake the check in General settings.</p>
        <div className="actions row"><a className="link" href="progress.html">View progress</a>
          <button className="primary" onClick={()=>window.close()}>Start reading</button></div>
      </>}
    </section>
  </>
}
const root=createRoot(document.getElementById('root')!)
request<View>('profile').then(view=>root.render(<Setup view={view}/>))
  .catch(()=>root.render(<p role="alert">Could not load your profile. <button onClick={()=>location.reload()}>Retry</button></p>))
