import {createRoot} from 'react-dom/client'
import {useState} from 'react'
import {request,type View} from './client'
import {validate,totals,type Snapshot} from './learning'
function Backup(){
 const [include,setInclude]=useState(false)
 const [preview,setPreview]=useState<{data:Snapshot,revision:number}>()
 const [confirm,setConfirm]=useState(false)
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 async function save(){
  try{
   const data=validate(await request('backup',{includeSites:include}))
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
   const a=document.createElement('a')
   a.href=url;a.download='Open-Book-'+data.date+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
  }catch{setMessage('Export failed. Your profile is unchanged.')}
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
 return <main><small>OPEN BOOK / LOCAL PROFILE</small><h1>Back up your reading</h1>
 <section><h2>Save this profile</h2>
 <p>The JSON file is unencrypted. It includes your reading choices, saved expressions and pronunciation corrections, level, assistance, Pinyin appearance and daily activity. Keep it somewhere private.</p>
 <label><input type="checkbox" checked={include} onChange={e=>setInclude(e.target.checked)}/> Include site names, preferences and private rules</label>
 <button onClick={save}>Download current backup</button></section>
 <section><h2>Restore a backup</h2><p>Download your current profile first. Restoring replaces corrections and learning data and clears Undo. Browser permissions and open tab modes stay unchanged.</p>
 <input aria-label="Choose backup" type="file" accept="application/json,.json" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void load(file)}}/>
 {preview&&counts&&<aside><strong>{preview.data.date} · {preview.data.profile.level} · {preview.data.profile.assistance??'Balanced'}</strong>
 <p>{counts.known} known · {counts.estimated} estimated at baseline · {counts.checks} checks · {Object.keys(preview.data.profile.history).length} {Object.keys(preview.data.profile.history).length===1?'day':'days'} of history</p>
 <p>Pinyin · {preview.data.profile.appearance?.size??10} px · {preview.data.profile.appearance?.position??'above'} · {preview.data.profile.appearance?.opacity??100}% · {preview.data.profile.appearance?.color??'auto'}</p>
 <p>Saved corrections · {Object.keys(preview.data.profile.corrections??{}).length}</p>
 <p>{preview.data.sites?'Replaces site settings with '+Object.keys(preview.data.sites).length+' rules.':'Keeps your current site settings.'}</p>
 <label><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> I understand this replaces my current progress.</label>
 <button className="danger" disabled={!confirm||busy} onClick={restore}>Replace my profile</button></aside>}
 </section><output>{message}</output></main>
}
createRoot(document.getElementById('root')!).render(<Backup/>)

