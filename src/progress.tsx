import {GeneralSettings} from './GeneralSettings'
import {ReadingSettings} from './ReadingSettings'
import {CorrectionEditor} from './CorrectionEditor'
import {filterReadings,filters,readings,type Filter} from './readings'
import {createRoot} from 'react-dom/client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {request} from './client'
import {status,totals,type Profile,type Mark} from './learning'
import {timeline} from './timeline'
import type {Entry} from './lexicon'

type Data={profile:Profile,revision:number,undo?:string}

function History({profile}:{profile:Profile}){
  const [range,setRange]=useState(30)
  const [cursor,setCursor]=useState<number>()
  const {changes,length,dateAt,countAt}=timeline(profile,range)
  const index=Math.min(cursor??length-1,length-1)
  const peak=changes.reduce((n,c)=>Math.max(n,c.count),1)
  const x=(i:number)=>800*i/length
  const y=(n:number)=>150-144*n/peak
  const line='M0 '+y(changes[0].count)+changes.slice(1).map(c=>' H'+x(c.index)+' V'+y(c.count)).join('')+' H800'
  return <section>
    <header><h2>Confirmed readings</h2><div>{[7,30,0].map(n=>
      <button key={n} aria-pressed={range===n} onClick={()=>{setRange(n);setCursor(undefined)}}>{n?n+' days':'All time'}</button>)}</div></header>
    {profile.baseline&&<p>History restarted {profile.baseline.date}. Lifetime checks include earlier activity.</p>}
    <output>{dateAt(index)} · {countAt(index).toLocaleString()} confirmed</output>
    <div className="plot">
      <svg viewBox="0 0 800 152" preserveAspectRatio="none" aria-hidden="true">
        <path d={line+' V150 H0 Z'} fill="#d8ede3"/>
        <path d={line} fill="none" stroke="#146555" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
        <path d={'M'+x(index+.5)+' 0 v150'} stroke="#31675b" strokeDasharray="4 3"/>
      </svg>
      <input aria-label="Inspect daily totals" type="range" min="0" max={length-1} value={index}
        aria-valuetext={dateAt(index)+' · '+countAt(index)+' confirmed'}
        onChange={e=>setCursor(+e.target.value)}
        onPointerMove={e=>{
          const rect=e.currentTarget.getBoundingClientRect()
          setCursor(Math.max(0,Math.min(length-1,Math.floor((e.clientX-rect.left)*length/rect.width))))
        }}/>
    </div>
    <header><small>{dateAt(0)}</small><small>Today</small></header>
  </section>
}

function Definition({reading}:{reading:string}){
  const [meaning,setMeaning]=useState('Looking up…')
  useEffect(()=>{
    let current=true
    const [word,pinyin]=reading.split(' ')
    chrome.runtime.sendMessage({type:'lookup',word}).then(groups=>{
      const entry:Entry|undefined=groups?.[0]?.entries.find((e:Entry)=>e.reading===pinyin)
      if(current)setMeaning(entry?.meaning||'No matching character entry.')
    }).catch(()=>{if(current)setMeaning('Dictionary unavailable.')})
    return ()=>{current=false}
  },[reading])
  return <p>{meaning}</p>
}


const library=new URLSearchParams(location.search).has('readings')
const corrections=new URLSearchParams(location.search).has('corrections')
const settings=new URLSearchParams(location.search).has('settings')
const general=location.search==='?general'
const title=general?'General settings':settings?'Reading settings':corrections?'Pronunciation corrections':library?'My readings':'Progress'
document.title=title+' · Open Book'
type Choice=Mark['state']

function Progress(){
  const [data,setData]=useState<Data>()
  const [selected,select]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [limit,setLimit]=useState(library?20:10)
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState<Filter>('All')
  const [picked,setPicked]=useState<string[]>([])
  const [pending,setPending]=useState<Choice>('known')
  const [notice,setNotice]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const rows=useMemo(()=>data?readings(data.profile,!library):[],[data])
  const results=useMemo(()=>library?filterReadings(rows,query,filter):rows,[rows,query,filter])
  function resetList(){
    setLimit(20)
    setError('')
    setPicked([])
    select('')
    setNotice('')
  }
  async function refresh(){
    try{
      const next=await request<Data>('progress')
      setData(old=>old&&old.revision>=next.revision?old:next)
    }catch(e){setError((e as Error).message)}
  }
  useEffect(()=>{
    void refresh()
    window.addEventListener('focus',refresh)
    return ()=>window.removeEventListener('focus',refresh)
  },[])
  useEffect(()=>{
    if(picked.length){
      dialog.current?.close()
      setNotice('Progress changed. Select readings again to review the latest list.')
      setPicked([])
    }
  },[data?.revision])
  async function update(state?:Choice,keys?:string[]){
    setBusy(true)
    setError('')
    setNotice('')
    setPicked([])
    try{
      const changed=await request(keys?'bulk':state?'mark':'undo',{
        revision:data?.revision,...(state?{state,...(keys?{keys}:{key:selected})}:{})
      })
      if(library)setNotice(!changed?'No changes needed.':state?'Saved as '+(state==='known'?'Known':'Learning')+'.':'Last change undone.')
    }catch(e){setError((e as Error).message)}
    finally{await refresh();setBusy(false)}
  }
  if(!data)return <p>{error||'Loading progress…'}</p>
  const {profile:p,undo}=data
  const counts=totals(p)
  const manual=Object.values(p.records).filter(r=>r.state==='known').length
  const visible=results.slice(0,limit)
  const current=visible.find(r=>r.key===selected)
  const pickedSet=new Set(picked)
  const allPicked=visible.length>0&&visible.every(r=>pickedSet.has(r.key))
  function review(state:Choice){
    setPending(state)
    dialog.current?.showModal()
  }
  return <>
    <main>
      <header><h1>{title}</h1><small>On this device</small></header>
      {!library&&<>
        <div className="metrics">
          <section>Confirmed readings<b>{counts.known.toLocaleString()}</b>
            <details><summary>How you confirmed them</summary>{counts.known-manual} from assessment · {manual} marked Known</details>
          </section>
          <section>Additional estimates<b>{counts.estimated.toLocaleString()}</b>
            <small>{p.level} baseline · {counts.active.toLocaleString()} active with {p.assistance??'Balanced'} assistance</small>
          </section>
        </div>
        <p>{Object.values(p.records).filter(r=>r.assessment!==undefined).length} distinct readings tested · <a href="setup.html" target="_blank" rel="noopener">Refine my reading level</a></p>
        <History profile={p}/>
      </>}
      <section>
        {library&&<>
          <header>
            <input type="search" aria-label="Character or Pinyin" placeholder="Search 行, hang, háng or hang2"
              maxLength={30} value={query} onChange={e=>{resetList();setQuery(e.target.value)}}/>
            <select aria-label="Reading status" value={filter} onChange={e=>{resetList();setFilter(e.target.value as Filter)}}>
              {filters.map(f=><option key={f} value={f}>{f==='All'?'All statuses':f}</option>)}
            </select>
          </header>
          <p>Search saved readings, checks and active estimates. Learning includes restored hints.</p>
        </>}
        <header className="toolbar">
          <h2>{library?results.length.toLocaleString()+(results.length===1?' reading':' readings'):'Frequently checked'}</h2>
          {undo&&<button disabled={busy} onClick={()=>void update()}>Undo · {undo}</button>}
        </header>
        {error&&<p role="alert">{error}</p>}
        {notice&&<p role="status">{notice}</p>}
        {picked.length>0&&<header className="actions"><span>{picked.length} selected</span><div>
          <button onClick={()=>setPicked([])}>Clear</button>
          <button onClick={()=>review('learning')}>Mark Learning</button>
          <button onClick={()=>review('known')}>Mark Known</button>
        </div></header>}
        {!results.length?<p>{library?'No matching readings. Try another search or status.':'Point at a character for a second in Adaptive or Hover only to record a check. Private reading skips checks.'}</p>:
        <div className="split"><div>
          <table><thead><tr>
            {library&&<th><input type="checkbox" aria-label="Select visible readings" checked={allPicked} disabled={busy}
              onChange={()=>setPicked(allPicked?[]:visible.map(r=>r.key))}/></th>}
            <th>{library?'Han':'Character'}</th><th>Pinyin</th><th>Checks</th><th>Status</th></tr></thead>
            <tbody>{visible.map(({key,ch,py,checks,state})=>
              <tr key={key} onClick={()=>select(key)} aria-selected={key===selected}>
                {library&&<td onClick={e=>e.stopPropagation()}><input type="checkbox" aria-label={'Select '+key} disabled={busy}
                  checked={pickedSet.has(key)} onChange={e=>setPicked(e.target.checked?[...picked,key]:picked.filter(k=>k!==key))}/></td>}
                <td><button aria-label={key}>{ch}</button></td>
                <td>{py}</td><td>{checks}</td><td>{state}</td>
              </tr>)}</tbody></table>
          {limit<results.length&&<button onClick={()=>setLimit(limit+20)}>Show more</button>}
        </div>
        <article>{current?<><h2>{selected}</h2>
          <Definition key={selected} reading={selected}/>
          {(['known','learning'] as const).map(state=><button key={state} disabled={busy||picked.length>0}
            aria-pressed={status(p,selected)===state} onClick={()=>void update(state)}>{state==='known'?'Known':'Learning'}</button>)}
          <h3>Check history</h3>
          {!current.checks&&<p>No checks yet.</p>}
          {!!p.baseline?.checks[selected]&&<p>{p.baseline.checks[selected]} checks before history was cleared</p>}
          {Object.keys(p.history).sort().reverse().filter(d=>p.history[d].checks[selected]).map(d=>
            <header key={d}><time>{d}</time><span>{p.history[d].checks[selected]}</span></header>)}
          <p><small>CC-CEDICT · CC BY-SA 4.0</small></p>
        </>:<>Select a character to see its meaning, change its status or review daily checks.
          {library&&<p>Use the checkboxes to edit several readings together. Changing the search or filter clears your selection.</p>}</>}</article></div>}
        <dialog ref={dialog} aria-labelledby="confirm">
          <h2 id="confirm">Mark {picked.length} {picked.length===1?'reading':'readings'} as {pending==='known'?'Known':'Learning'}?</h2>
          <p>Adaptive will {pending==='known'?'hide':'show'} these hints. This resets partial checks and keeps lifetime counts.</p>
          <div>{picked.map(key=><span key={key}>{key}</span>)}</div>
          <header><button onClick={()=>dialog.current?.close()}>Cancel</button>
            <button className="primary" disabled={busy||!picked.length} onClick={()=>{
              dialog.current?.close()
              void update(pending,picked)
            }}>Apply changes</button></header>
        </dialog>
      </section>
    </main>
  </>
}
createRoot(document.getElementById('root')!).render(<>
  <aside><strong>Open Book</strong><nav>
    <a aria-current={!general&&!settings&&!library&&!corrections?'page':undefined} href="progress.html">Progress</a>
    <a aria-current={library?'page':undefined} href="progress.html?readings">My readings</a>
    <a aria-current={corrections?'page':undefined} href="progress.html?corrections">Corrections</a>
    <a aria-current={settings?'page':undefined} href="progress.html?settings">Reading settings</a>
    <a aria-current={general?'page':undefined} href="progress.html?general">General settings</a>
    <a href="backup.html">Backup &amp; restore</a>
  </nav></aside>
  {general?<GeneralSettings/>:settings?<ReadingSettings/>:corrections?<CorrectionEditor/>:<Progress/>}
</>)
