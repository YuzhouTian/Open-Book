import {useEffect,useState} from 'react'
import {request} from './client'
import {validExpression,type Corrections} from './learning'

type Options={base?:string,available:string[]}
type Data={corrections?:Corrections,revision:number}

export function CorrectionEditor(){
  const [data,setData]=useState<Data>()
  const [input,setInput]=useState('')
  const [word,setWord]=useState('')
  const [options,setOptions]=useState<Options[]>([])
  const [editRevision,setEditRevision]=useState(0)
  const [choices,setChoices]=useState<Corrections[string]>([])
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const saved=data?.corrections??{}
  async function refresh(){
    const next=await request<Data>('corrections')
    setData(old=>old&&old.revision>next.revision?old:next)
    return next
  }
  useEffect(()=>{
    function sync(){if(!word&&!busy)void refresh().catch(e=>setError(e.message))}
    sync()
    window.addEventListener('focus',sync)
    return ()=>window.removeEventListener('focus',sync)
  },[word,busy])
  function reset(){
    setWord('')
    setInput('')
    setOptions([])
    setChoices([])
    setError('')
  }
  async function edit(expression:string){
    if(busy)return
    setMessage('')
    setError('')
    if(!validExpression(expression)){setError('Enter 1 to 16 Chinese characters without spaces or punctuation.');return}
    setBusy(true)
    try{
      const [list,current]=await Promise.all([
        chrome.runtime.sendMessage({type:'pronunciations',word:expression}) as Promise<Options[]|null>,refresh()
      ])
      if(!list)throw Error('Dictionary unavailable. Try again.')
      setEditRevision(current.revision)
      setWord(expression)
      setInput(expression)
      setOptions(list)
      setChoices(current.corrections?.[expression]??list.map(()=>null))
    }catch(e){setError((e as Error).message)}
    finally{setBusy(false)}
  }
  async function save(expression:string,value:Corrections[string]|null){
    if(!data||busy)return
    setBusy(true)
    setError('')
    setMessage('')
    try{
      await request('correct',{word:expression,choices:value,revision:word?editRevision:data.revision})
      reset()
      setMessage((value?'Saved ':'Removed ')+expression+' · Open readers updated.')
    }catch(e){
      setWord('')
      setError((e as Error).message)
    }finally{setBusy(false)}
  }
  return <main className="corrections">
    <header><h1>Pronunciation corrections</h1><small>On this device</small></header>
    <section>
      <h2>{word?'Choose the underlying pronunciation':'Add a correction'}</h2>
      <p>Enter the expression exactly as it appears, including the script. Use a longer phrase to limit a change to one context. A single character applies only when read as a separate word.</p>
      {!word?<form onSubmit={e=>{e.preventDefault();void edit(input.trim())}}>
        <input type="text" aria-label="Chinese expression" placeholder="For example, 好学" autoComplete="off"
          value={input} disabled={busy} onChange={e=>setInput(e.target.value)}/>
        <button className="primary" disabled={busy||!data||!input.trim()}>Review readings</button>
      </form>:<>
        <div className="syllables">{Array.from(word,(ch,i)=>{
          const {base,available}=options[i]
          const selected=choices[i]
          return <label key={i}>{ch}
            <select aria-label={ch+' · '+(i+1)} disabled={busy} value={selected??''} onChange={e=>{
              const next=[...choices]
              next[i]=e.target.value||null
              setChoices(next)
            }}>
              <option value="">Auto · {base??'—'}</option>
              {[...new Set(selected?[...available,selected]:available)].map(py=><option key={py}>{py}</option>)}
            </select>
          </label>
        })}</div>
        <p>Auto leaves the syllable to context and other saved rules. The example shows the dictionary default. Normal tone changes still apply.</p>
        <header><button disabled={busy} onClick={reset}>Cancel</button>
          <button className="primary" disabled={busy||!choices.some(Boolean)} onClick={()=>void save(word,choices)}>Save correction</button></header>
      </>}
      <p>Saving stores this expression locally and in backups. Your Known and Learning choices stay unchanged.</p>
      {message&&<p role="status">{message}</p>}
      {error&&<p role="alert">{error}</p>}
    </section>
    <section>
      <h2>Saved corrections · {Object.keys(saved).length}</h2>
      {!Object.keys(saved).length&&<p>No corrections saved.</p>}
      {Object.entries(saved).map(([expression,values])=>
        <header className="saved" key={expression}>
          <div>{Array.from(expression,(ch,i)=><span key={i}><small>{values[i]??'Auto'}</small>{ch}</span>)}</div>
          <div>
            <button disabled={busy||!!word} aria-label={'Edit '+expression} onClick={()=>void edit(expression)}>Edit</button>
            <button disabled={busy||!!word} aria-label={'Remove '+expression} onClick={()=>void save(expression,null)}>Remove</button>
          </div>
        </header>)}
    </section>
  </main>
}
