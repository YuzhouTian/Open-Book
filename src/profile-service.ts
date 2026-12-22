import {saveRule,ruleFor} from './sites'
import {undoLabel,status,change,originFor,today,totals,validate,validateSite,type Action,type Corrections,type Rule,type Snapshot} from './learning'
import {transact} from './storage'
type Message=Action|{type:'corrections'}|{type:'progress'}|{type:'profile'}|{type:'site',rule:Rule,field?:'activation'|'private'}|{type:'backup',includeSites:boolean}|{type:'restore',data:Snapshot,revision:number}
type Request=Message&{site?:string,incognito?:boolean}
// Avoid loading an entire learning history for every new group of visible characters.
let cached:Promise<Corrections|undefined>|undefined
export function correctionsForReading(){
  return cached??=transact(m=>({value:m.profile.corrections})).catch(error=>{
    cached=undefined
    throw error
  })
}
async function notify(correctionsChanged:boolean){
  if(correctionsChanged)cached=undefined
  const tabs=await chrome.tabs.query({})
  await Promise.all(tabs.map(t=>t.id?chrome.tabs.sendMessage(t.id,{type:'profileChanged',correctionsChanged}).catch(()=>{}):undefined))
}
async function processRequest(req:Request,sender:chrome.runtime.MessageSender){
  const page=!!originFor(sender.url)
  if(page&&!['profile','check','mark','toggle','undo'].includes(req.type))throw Error('Page request rejected')
  const site=page?originFor(sender.url):originFor(req.site)
  if(req.type==='profile')return transact(m=>{
    const {level,records,script}=m.profile
    const rule=ruleFor(m.sites,site)
    return {value:{level,records,script,appearance:m.profile.appearance,assistance:m.profile.assistance??'Balanced',rule,revision:m.revision,undo:undoLabel(m),counts:totals(m.profile)}}
  })
  if(req.type==='corrections')return transact(m=>({value:{corrections:m.profile.corrections,revision:m.revision}}))
  if(req.type==='progress')return transact(m=>({value:{profile:m.profile,revision:m.revision,undo:undoLabel(m)}}))
  if(req.type==='backup')return transact(m=>({value:{date:today(),version:1,profile:m.profile,...(req.includeSites?{sites:m.sites}:{})}}))
  if(req.type==='site')validateSite(site,req.rule)
  if(req.type==='restore')validate(req.data)
  const write=await transact<boolean|string>(m=>{
    let changed=true
    if(req.type==='site'){
      const previous=ruleFor(m.sites,site)
      const rule=req.field==='private'?{...previous,private:req.rule.private}:
        req.field==='activation'?{...req.rule,private:previous.private}:req.rule
      saveRule(m.sites,site,rule)
    }else if(req.type==='restore'){
      if(m.revision!==req.revision)throw Error('Progress changed. Reopen the file to preview it again.')
      m.profile=req.data.profile
      if(req.data.sites)m.sites=req.data.sites
      delete m.undo
    }else{
      if((req.type==='mark'||req.type==='undo')&&'revision' in req&&req.revision!==m.revision)throw Error('Progress changed. Review the updated readings and try again.')
      changed=change(m,req,!!(ruleFor(m.sites,site).private||sender.tab?.incognito||req.incognito))
    }
    return {write:changed,value:changed&&req.type==='toggle'?status(m.profile,req.key):changed}
  })
  if(write)await notify(req.type==='correct'||req.type==='restore')
  return write
}
chrome.runtime.onMessage.addListener((req:Request,sender,respond)=>{
  if(!['appearance','corrections','correct','bulk','progress','profile','site','check','lookupCount','mark','toggle','assess','calibrate','assistance','level','undo','backup','restore'].includes(req.type))return false
  processRequest(req,sender).then(value=>respond({value})).catch(e=>respond({error:e.message||'Could not update Open Book'}))
  return true
})
