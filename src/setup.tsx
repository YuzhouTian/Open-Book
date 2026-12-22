import {useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {request,type View} from './client'
import {Practice} from './PracticePanel'
import {assess,questions,levels,type Level,type Script} from './vocabulary'

const steps=['Welcome','Reading check','Preview & practice','Ready']
const samples={Simplified:'我喜欢读书。',Traditional:'我喜歡讀書。'}
const descriptions=['Beginner','Elementary','Intermediate','Advanced','Fluent reader']
type Stage='welcome'|'check'|'level'|'preview'|'ready'

function Setup({view}:{view:View}){
  const [stage,setStage]=useState<Stage>('welcome')
  const [script,setScript]=useState<Script>(view.script??'Simplified')
  const [level,setLevel]=useState<Level>(view.level==='All hints'?'Starter':view.level)
  const [answers,setAnswers]=useState<string[]>([])
  const [extra,setExtra]=useState(0)
  const [skip,setSkip]=useState(false)
  const step=stage==='welcome'?0:stage==='preview'?2:stage==='ready'?3:1
  const lang=script==='Traditional'?'zh-Hant':'zh-Hans'
  const result=assess(script,extra,answers)
  const sentences=questions(script,extra)
  const start=skip?level:result.level
  useEffect(()=>{document.querySelector('h1')?.focus();window.scrollTo(0,0)},[stage])
  function manual(){setSkip(true);setStage('level')}
  return <>
    <header className="mast"><strong>Open Book</strong><small>Reading setup</small></header>
    <ol>{steps.map((name,i)=><li key={name} aria-current={step===i?'step':undefined} className={i<=step?'reached':''}>{i+1}. {i===1&&skip?'Starting level':name}</li>)}</ol>
    <section>
      {stage==='welcome'&&<>
        <h1 tabIndex={-1}>Which script do you read?</h1>
        <p>Open Book adds Pinyin where you need it. Choose a script for the reading check and your first hints.</p>
        <div className="scripts">{(['Simplified','Traditional'] as const).map(name=>
          <button key={name} aria-pressed={script===name} onClick={()=>{
            if(name!==script){setScript(name);setAnswers([]);setExtra(0)}
          }}><span lang={name==='Traditional'?'zh-Hant':'zh-Hans'}>{samples[name]}</span>{name}</button>)}</div>
        <p>Try two sentences in about five minutes, or choose a level for a quicker start. Your answers stay on this device.</p>
        <div className="actions row"><button className="link" onClick={manual}>Skip and choose a level</button>
          <button className="primary" onClick={()=>{setSkip(false);setStage('check')}}>Start reading check</button></div>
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
        <p>Select characters you can read in context. Click again to deselect. Matching readings change together. Leave unfamiliar ones blank.</p>
        {sentences.map((sentence,i)=><div key={i} lang={lang} className="sentence">
          {sentence.map(({key,text},j)=>key?<button key={j} aria-pressed={answers.includes(key)}
            onClick={()=>setAnswers(answers.includes(key)?answers.filter(k=>k!==key):[...answers,key])}>{text}</button>:<span key={j}>{text}</span>)}
        </div>)}
        <p aria-live="polite">{answers.length} of {result.sample.size} distinct readings selected</p>
        {!extra&&result.target>0&&<button className="link" onClick={()=>setExtra(result.target)}>Try one more sentence for a closer estimate</button>}
        <div className="actions row"><button onClick={()=>setStage('welcome')}>Back</button>
          <button className="link" onClick={manual}>Skip and choose a level</button>
          <button className="primary" onClick={()=>setStage('preview')}>Preview results</button></div>
      </>}
      {stage==='preview'&&<>
        <h1 tabIndex={-1}>{start} · {script}</h1>
        <p>{skip?'This level adds no confirmations.':`You selected ${answers.length} of ${result.sample.size} distinct readings.`} Adaptive estimates which other hints to hide. Your manual choices take priority.</p>
        {!skip&&<details><summary>Review readings and estimate</summary>
          {sentences.map((sentence,i)=><div className="review" key={i} lang={lang}>{sentence.map(({key,text},j)=>
            key?<ruby key={j} className={answers.includes(key)?'picked':''}>{text}<rt>{key.slice(2)}</rt></ruby>:text)}</div>)}
          <p>Each consecutive band needs 80% of at least five readings. This short sample gives a rough starting point.</p>
          {result.scores.map(s=><div key={s.level}>{s.level} · {s.count}/{s.total}</div>)}
        </details>}
        <Practice view={{...view,level:start}} script={script}
          assessment={skip?undefined:{type:'assess',script,extra,selected:answers}}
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
