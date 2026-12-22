import {useEffect,useState} from 'react'
import {request,type View} from './client'
import {policies,policy,allSites,type Policy} from './sites'

export function GeneralSettings(){
  const [theme,setTheme]=useState('Browser')
  const [setting,setSetting]=useState<Policy>('Remember by site')
  const [wide,setWide]=useState(false)
  const [view,setView]=useState<View>()
  const [error,setError]=useState('')
  async function load(){
    const data=await chrome.storage.local.get(['theme','activation','enabled'])
    setTheme(typeof data.theme==='string'?data.theme:'Browser')
    setSetting(policy(data))
    setWide(await chrome.permissions.contains({origins:allSites}))
    setView(await request<View>('profile'))
  }
  useEffect(()=>{void load().catch(()=>setError('Could not load settings.'))},[])
  async function save(data:{theme?:string,activation?:Policy,script?:string}){
    setError('')
    try{
      if(data.activation==='Automatic'&&!await chrome.permissions.request({origins:allSites})){
        setError('Access declined. Your activation preference is unchanged.')
        return
      }
      if(data.script&&view)await request('calibrate',{...data,revision:view.revision,level:view.level,assistance:view.assistance,marks:[]})
      else await chrome.storage.local.set(data)
      await load()
    }catch{setError('Could not save. Refresh and try again.')}
  }
  return <main className="settings">
    <header><h1>General settings</h1><small>Open Book · {chrome.runtime.getManifest().version}</small></header>
    {error&&<p role="alert">{error}</p>}
    {view&&<>
    <section><h2>Appearance and activation</h2>
      <fieldset>
        <label>Theme<select value={theme} onChange={e=>void save({theme:e.target.value})}>
          {['Browser','Light','Dark'].map(t=><option key={t}>{t}</option>)}</select></label>
        <label>Activation<select value={setting} onChange={e=>void save({activation:e.target.value as Policy})}>
          {policies.map(p=><option key={p}>{p}</option>)}</select></label>
      </fieldset>
      <p>{setting==='Automatic'?'Start on Chinese pages except excluded sites. Automatic needs access to all HTTP and HTTPS sites.':
        setting==='Manual'?'Start each page from the toolbar. Your last mode is saved for next time.':
        'Enable a site from the toolbar to start on future visits, including its subdomains.'}</p>
      <p>Turn a site off to exclude it from automatic starts. Choose Off in the mode grid to pause only the current page.</p>
      {setting==='Automatic'&&!wide&&<button className="primary" onClick={()=>void save({activation:'Automatic'})}>Allow all websites</button>}
      {wide&&<p>Chrome allows all websites. <button onClick={async()=>{
        try{await chrome.permissions.remove({origins:allSites});await load()}catch{setError('Review site access in Chrome.')}
      }}>Remove all website access</button></p>}
    </section>
    <section><h2>Reading profile</h2>
      <fieldset><label>Script<select value={view.script??''} onChange={e=>void save({script:e.target.value})}>
        <option disabled value="">Both scripts</option><option>Simplified</option><option>Traditional</option>
      </select></label></fieldset>
      <a href="setup.html" target="_blank" rel="noopener">Refine my reading level</a><a href="progress.html?settings">Reading settings</a>
    </section>
    <section><h2>Local data</h2><p>Save a copy, restore a backup or manage monthly reminders.</p>
      <a href="backup.html">Export or import a backup</a><a href="backup.html#reset">Clear history or reset</a></section>
    </>}
  </main>
}
