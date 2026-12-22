import {createRoot} from 'react-dom/client'
import {useEffect,useRef,useState} from 'react'
import {request,type View} from './client'
import {validate,totals,type Snapshot} from './learning'
import {scopes,type Scope} from './data'
const options={
 assessment:['Reset assessment','Clear assessment answers and passage history. Return to Starter. Keep manual choices, restored hints, checks, history, corrections and settings.'],
 history:['Clear history','Remove daily checks, lookup counts and chart history. Keep recognition, lifetime checks, progress toward the next restored hint, corrections and settings. The chart restarts today.'],
 learning:['Reset learning','Remove recognition, assessment answers, all checks and history. Return to Starter. Keep pronunciation corrections, script, assistance, appearance, reminders and site settings.'],
 everything:['Reset everything','Erase learning, history, corrections and site rules, including private reading and exclusions. Restore default settings and turn off reminders. Open readers stop. Chrome website permissions stay in place.']
} as const
function Backup(){
 const [include,setInclude]=useState(false)
 const [preview,setPreview]=useState<{data:Snapshot,revision:number}>()
 const [confirm,setConfirm]=useState(false)
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 const [reminders,setReminders]=useState(false)
 const [pending,setPending]=useState<{scope:Scope,revision:number}>()
 const dialog=useRef<HTMLDialogElement>(null)
 const [problem,setProblem]=useState('')
 useEffect(()=>{
   void request<View>('profile').then(v=>setReminders(v.reminders)).catch(()=>setMessage('Could not load preferences.'))
   if(location.hash==='#reset')document.getElementById('reset')?.scrollIntoView()
 },[])
 async function toggle(enabled:boolean){
   setBusy(true)
   try{
     await request('reminder',{action:enabled?'enable':'disable'})
     setReminders(enabled)
   }catch{setMessage('Could not change the reminder.')}
   finally{setBusy(false)}
 }
 async function review(scope:Scope){
   setBusy(true);setMessage('');setProblem('')
   try{
     const {revision}=await request<View>('profile')
     setPending({scope,revision})
     dialog.current?.showModal()
   }catch{setMessage('Cannot open reset. Try again.')}
   finally{setBusy(false)}
 }
 async function apply(){
   if(!pending)return
   setBusy(true)
   try{
     await request('reset',pending)
     if(pending.scope==='everything')setReminders(false)
     setPreview(undefined);setConfirm(false)
     setMessage(options[pending.scope][0]+' completed. Open readers have been notified.')
   }catch(e){setMessage(e instanceof Error?e.message:'Reset interrupted. Check your profile before retrying.')}
   finally{dialog.current?.close();setBusy(false)}
 }
 async function save(){
  setBusy(true)
  try{
   const {data,revision}=await request<{data:Snapshot,revision:number}>('export',{includeSites:include})
   validate(data)
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
   const a=document.createElement('a')
   a.href=url;a.download='Open-Book-'+data.date+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
   const report=pending?setProblem:setMessage
   report('Download requested. Check the saved file.')
   await request('reminder',{action:'exported',revision}).catch(()=>report('Download requested. Could not update reminder.'))
  }catch{(pending?setProblem:setMessage)('Export failed. Your profile is unchanged.')}
  finally{setBusy(false)}
 }
 async function load(file:File){
  setConfirm(false);setPreview(undefined);setMessage('');setBusy(true)
  try{
   const data=validate(JSON.parse(await file.text()))
   const current=await request<View>('profile')
   setPreview({data,revision:current.revision})
  }catch{setMessage('Invalid or unsupported backup. Nothing was changed.')}
  finally{setBusy(false)}
 }
 async function restore(){
  if(!preview||!confirm)return
  setBusy(true)
  try{
    await request('restore',preview)
    setMessage('Restored. Open readers have been notified.')
  }catch{setMessage('Restore failed or progress changed. Preview the file again.')}
  finally{setConfirm(false);setPreview(undefined);setBusy(false)}
 }
 const counts=preview&&totals(preview.data.profile)
 return <main><a href="progress.html?general">← General settings</a><h1>Manage your data</h1>
 <section><h2>Save this profile</h2>
 <p>Backups with calibration history require Open Book 0.4.9 or later.</p>
 <p>The JSON file is unencrypted. It includes your reading choices, saved expressions and pronunciation corrections, level, assistance, Pinyin appearance and daily activity. Keep it somewhere private.</p>
 <label><input type="checkbox" checked={include} onChange={e=>setInclude(e.target.checked)}/> Include site names, preferences and private rules</label>
 <button disabled={busy} onClick={save}>Download current backup</button>
 <label><input type="checkbox" disabled={busy} checked={reminders} onChange={e=>void toggle(e.target.checked)}/> Remind me monthly after changes</label>
 <small>Shown in the toolbar popup. Dismiss for a month or turn off here.</small></section>
 <section><h2>Restore a backup</h2><p>Download your current profile first. Restoring replaces corrections and learning data and clears Undo. Browser permissions and open tab modes stay unchanged.</p>
 <input aria-label="Choose backup" type="file" accept="application/json,.json" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void load(file)}}/>
 {preview&&counts&&<aside><strong>{preview.data.date} · {preview.data.profile.level} · {preview.data.profile.assistance??'Balanced'}</strong>
 <p>{counts.known} known · {counts.estimated} estimated at baseline · {counts.checks} checks · {Object.keys(preview.data.profile.history).length} {Object.keys(preview.data.profile.history).length===1?'day':'days'} of history</p>
 {preview.data.version===2&&<p>Includes calibration. Requires Open Book 0.4.9 or later.</p>}
 {preview.data.profile.baseline&&<p>Daily history restarted {preview.data.profile.baseline.date}. Checks include earlier activity.</p>}
 <p>Pinyin · {preview.data.profile.appearance?.size??10} px · {preview.data.profile.appearance?.position??'above'} · {preview.data.profile.appearance?.opacity??100}% · {preview.data.profile.appearance?.color??'auto'}</p>
 <p>Saved corrections · {Object.keys(preview.data.profile.corrections??{}).length}</p>
 <p>{preview.data.sites?'Replaces site settings with '+Object.keys(preview.data.sites).length+' rules.':'Keeps your current site settings.'}</p>
 <label><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> I understand this replaces my current progress.</label>
 <button className="danger" disabled={!confirm||busy} onClick={restore}>Replace my profile</button></aside>}
 </section>
 <section id="reset"><h2>Clear or reset</h2>
 <p>Each action clears Undo. You can download a backup before confirming.</p>
 {scopes.map(scope=><div className="choice" key={scope}>
   <p>{options[scope][1]}</p>
   <button disabled={busy} className="danger" onClick={()=>void review(scope)}>{options[scope][0]}</button>
 </div>)}
 <dialog ref={dialog} aria-labelledby="question" onCancel={e=>{if(busy)e.preventDefault()}} onClose={()=>setPending(undefined)}>
 {pending&&<>
   <h2 id="question">{options[pending.scope][0]}?</h2>
   <p>{options[pending.scope][1]}</p><p>You cannot undo this action.</p>
   <label><input type="checkbox" checked={include} onChange={e=>setInclude(e.target.checked)}/> Include site names and private rules in backup</label>
   <button disabled={busy} onClick={save}>Download backup first</button>
   <p>Keep the unencrypted file private. Check that it saved before continuing.</p>
   {problem&&<p role="status">{problem}</p>}
   <div className="buttons"><button disabled={busy} onClick={()=>dialog.current?.close()}>Cancel</button>
   <button disabled={busy} className="danger" onClick={apply}>Confirm {options[pending.scope][0].toLowerCase()}</button></div>
 </>}
 </dialog></section>
 <output>{message}</output></main>
}
createRoot(document.getElementById('root')!).render(<Backup/>)

