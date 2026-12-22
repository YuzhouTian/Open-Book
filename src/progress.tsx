import {createRoot} from 'react-dom/client'
import {useEffect,useState} from 'react'
import {request} from './client'
import {status,totals,type Profile} from './learning'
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

function Progress(){
  const [data,setData]=useState<Data>()
  const [selected,select]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [limit,setLimit]=useState(10)
  async function refresh(){
    try{
      const next=await request<Data>('progress')
      setData(old=>old&&old.revision>next.revision?old:next)
    }catch(e){setError((e as Error).message)}
  }
  useEffect(()=>{
    void refresh()
    window.addEventListener('focus',refresh)
    return ()=>window.removeEventListener('focus',refresh)
  },[])
  async function update(state?:'known'|'learning'){
    setBusy(true)
    setError('')
    try{await request(state?'mark':'undo',{revision:data?.revision,...(state?{key:selected,state}:{})})}
    catch(e){setError((e as Error).message)}
    finally{await refresh();setBusy(false)}
  }
  if(!data)return <p>{error||'Loading progress…'}</p>
  const {profile:p,undo}=data
  const counts=totals(p)
  const records=Object.entries(p.records)
  const manual=records.filter(([,r])=>r.state==='known').length
  const ranked=records.filter(([,r])=>r.checks).sort((a,b)=>b[1].checks-a[1].checks||a[0].localeCompare(b[0]))
  const detail=p.records[selected]?.checks
  return <>
    <aside><strong>Open Book</strong><nav><a aria-current="page" href="progress.html">Progress</a>
      <a href="backup.html">Backup &amp; restore</a></nav></aside>
    <main>
      <header><h1>Progress</h1><small>On this device</small></header>
      <div className="metrics">
        <section>Confirmed readings<b>{counts.known.toLocaleString()}</b>
          <details><summary>How you confirmed them</summary>{counts.known-manual} from assessment · {manual} marked Known</details>
        </section>
        <section>Additional estimates<b>{counts.estimated.toLocaleString()}</b>
          <small>{p.level} baseline · {counts.active.toLocaleString()} active with {p.assistance??'Balanced'} assistance</small>
        </section>
      </div>
      <History profile={p}/>
      <section>
        <header><h2>Frequently checked</h2>{undo&&<button disabled={busy} onClick={()=>void update()}>Undo · {undo}</button>}</header>
        {error&&<p role="alert">{error}</p>}
        {!ranked.length?<p>Point at a character for a second in Adaptive or Hover only to record a check. Private reading skips checks.</p>:
        <div className="split"><div>
          <table><thead><tr><th>Character</th><th>Pinyin</th><th>Checks</th><th>Status</th></tr></thead>
            <tbody>{ranked.slice(0,limit).map(([key,r])=>{
              const [ch,py]=key.split(' ')
              return <tr key={key} onClick={()=>select(key)} aria-selected={key===selected}>
                <td><button aria-label={key} onClick={()=>select(key)}>{ch}</button></td>
                <td>{py}</td><td>{r.checks}</td><td>{status(p,key)}</td></tr>
            })}</tbody></table>
          {limit<ranked.length&&<button onClick={()=>setLimit(limit+20)}>Show more</button>}
        </div>
        <article>{detail?<><h2>{selected}</h2>
          <Definition key={selected} reading={selected}/>
          {(['known','learning'] as const).map(state=><button key={state} disabled={busy}
            aria-pressed={status(p,selected)===state} onClick={()=>void update(state)}>{state==='known'?'Known':'Learning'}</button>)}
          <h3>Check history</h3>
          {Object.keys(p.history).sort().reverse().filter(d=>p.history[d].checks[selected]).map(d=>
            <header key={d}><time>{d}</time><span>{p.history[d].checks[selected]}</span></header>)}
          <p><small>CC-CEDICT · CC BY-SA 4.0</small></p>
        </>:<>Select a reading to see its meaning, change its status or review daily checks.</>}</article></div>}
      </section>
    </main>
  </>
}
createRoot(document.getElementById('root')!).render(<Progress/>)
