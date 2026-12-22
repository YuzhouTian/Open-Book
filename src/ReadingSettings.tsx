import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {request,type View} from './client'
import {defaults,drawHints,hintColor,sameAppearance,sizes,type Appearance,type Label} from './appearance'
import {passages,practiceText} from './practice'
import {hidesHint,predictor} from './learning'
import {assistanceLevels,type Assistance} from './vocabulary'
import type {HintToken} from './lexicon'

type Rows=ReturnType<typeof practiceText>
function Preview({rows,value,view}:{rows:Rows,value:Appearance,view:View}){
  const [dark,setDark]=useState(false)
  const [adaptive,setAdaptive]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null)
  const text=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const target=canvas.current!,sample=text.current!
    const predict=predictor(view)
    function draw(){
      const rect=sample.getBoundingClientRect()
      const d=devicePixelRatio
      target.width=Math.round(rect.width*d)
      target.height=Math.round(rect.height*d)
      const ctx=target.getContext('2d')!
      ctx.scale(d,d)
      const color=hintColor(value,getComputedStyle(sample).color)
      const labels:Label[]=[]
      const range=new Range()
      rows.forEach(({item},i)=>{
        if(!item?.label)return
        range.selectNodeContents(sample.children[i])
        const r=range.getBoundingClientRect()
        labels.push({x:r.x-rect.x,y:r.y-rect.y,w:r.width,h:r.height,color,label:item.label,
          hidden:adaptive&&hidesHint(predict(item.key),item.certain)})
      })
      drawHints(ctx,labels,value,rect.width)
    }
    const observer=new ResizeObserver(draw)
    observer.observe(sample)
    draw()
    return ()=>observer.disconnect()
  },[value,rows,view,dark,adaptive])
  return <section>
    <header><h2>Live preview</h2><div>
      <button aria-pressed={!adaptive} onClick={()=>setAdaptive(false)}>Full Pinyin</button>
      <button aria-pressed={adaptive} onClick={()=>setAdaptive(true)}>Adaptive</button>
      <button aria-pressed={dark} onClick={()=>setDark(!dark)}>Dark page</button>
    </div></header>
    <div className="sample" data-dark={dark}>
      <div ref={text}>{rows.map(({ch,item},i)=><span key={i} title={item?.label}>{ch}</span>)}</div>
      <canvas ref={canvas} aria-hidden="true"/>
    </div>
    <small>Long syllables shrink to fit. When 8 px won’t fit, hover over the character to read it.</small>
  </section>
}

export function ReadingSettings(){
  const [view,setView]=useState<View>()
  const [value,setValue]=useState(defaults)
  const [assistance,setAssistance]=useState<Assistance>('Balanced')
  const [rows,setRows]=useState<Rows>()
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    async function load(){
      const current=await request<View>('profile')
      const script=current.script??'Simplified'
      const data:HintToken[][]|null=await chrome.runtime.sendMessage({type:'analyze',texts:[passages[script]]})
      if(!data?.[0]?.length)throw Error('Preview unavailable. Reload to try again.')
      setRows(practiceText(script,data[0]))
      setView(current)
      setValue(current.appearance??defaults)
      setAssistance(current.assistance??'Balanced')
    }
    void load().catch(e=>setError(e.message))
  },[])
  if(!view||!rows)return <p>{error||'Loading reading settings…'}</p>
  const previous=view.appearance??defaults
  const previousAssistance=view.assistance??'Balanced'
  const dirty=!sameAppearance(value,previous)||assistance!==previousAssistance
  function adjust(patch:Partial<Appearance>){
    setValue({...value,...patch})
    setMessage('')
  }
  async function save(){
    setBusy(true)
    setMessage('')
    setError('')
    try{
      await request('appearance',{value,previous,assistance,previousAssistance})
      setView(old=>({...old!,appearance:value,assistance}))
      setMessage('Saved to this profile and applied to open readers.')
    }catch(e){setError((e as Error).message)}
    finally{setBusy(false)}
  }
  return <main className="settings">
    <header><h1>Reading settings</h1><small>On this device</small></header>
    <Preview rows={rows} value={value} view={{...view,assistance}}/>
    <section>
      <header><h2>Pinyin appearance</h2><button disabled={busy} onClick={()=>adjust(defaults)}>Reset appearance</button></header>
      <fieldset disabled={busy}>
        <label>Size<select value={value.size} onChange={e=>adjust({size:+e.target.value})}>
          {sizes.map(n=><option key={n} value={n}>{n} px</option>)}
        </select></label>
        <label>Position<select value={value.position} onChange={e=>adjust({position:e.target.value as Appearance['position']})}>
          <option value="above">Above</option><option value="below">Below</option>
        </select></label>
        <div>Colour<div className="colour">
          <button aria-pressed={value.color==='auto'} onClick={()=>adjust({color:'auto'})}>Auto grey</button>
          <input aria-label="Custom colour" type="color" value={value.color==='auto'?'#666b70':value.color}
            onChange={e=>adjust({color:e.target.value})}/>
          <small>{value.color==='auto'?'Light or dark':value.color}</small>
        </div></div>
        <label>Opacity · {value.opacity}%<input aria-label="Opacity" type="range" min="20" max="100"
          value={value.opacity} onChange={e=>adjust({opacity:+e.target.value})}/></label>
        <label>Adaptive assistance<select value={assistance} onChange={e=>{setAssistance(e.target.value as Assistance);setMessage('')}}>
          {assistanceLevels.map(a=><option key={a}>{a}</option>)}
        </select></label>
      </fieldset>
      <p>Auto grey follows the page’s text colour. A custom colour stays the same on light and dark pages.</p>
      <header>
        <button disabled={!dirty||busy} onClick={()=>{adjust(previous);setAssistance(previousAssistance)}}>Discard changes</button>
        <button className="primary" disabled={!dirty||busy} onClick={()=>void save()}>Save settings</button>
      </header>
      {message&&<p role="status">{message}</p>}
      {error&&<p role="alert">{error}</p>}
    </section>
  </main>
}
