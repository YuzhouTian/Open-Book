import {transact} from './storage'
import {originFor,type Mode} from './learning'
import {policy,ruleFor,startup} from './sites'

const id='open-book'
let queue=Promise.resolve()
function register(){
  queue=queue.catch(()=>{}).then(async()=>{
    const {origins=[]}=await chrome.permissions.getAll()
    const manual=policy(await chrome.storage.local.get(['activation','enabled']))==='Manual'
    const matches=manual?[]:origins.filter(s=>/^(https?|\*):\/\//.test(s))
    const [old]=await chrome.scripting.getRegisteredContentScripts({ids:[id]})
    if(!matches.length){
      if(old)await chrome.scripting.unregisterContentScripts({ids:[id]})
      return
    }
    const scripts=[{id,matches,js:['reader.js'],runAt:'document_idle' as const}]
    if(old)await chrome.scripting.updateContentScripts(scripts)
    else await chrome.scripting.registerContentScripts(scripts)
  })
  return queue
}
async function sync(){
  await register()
  const manual=policy(await chrome.storage.local.get(['activation','enabled']))==='Manual'
  const tabs=await chrome.tabs.query({})
  await Promise.all(tabs.map(async tab=>{
    if(!tab.id)return
    const target={tabId:tab.id}
    try{
      if(!manual&&originFor(tab.url))await chrome.scripting.executeScript({target,files:['reader.js']})
      await chrome.tabs.sendMessage(tab.id,{type:'activationChanged'})
    }catch{/* Restricted or closed tab. */}
  }))
}
chrome.runtime.onInstalled.addListener(async({reason})=>{
  void sync()
  // Unpacked extensions may receive another install event on a later launch.
  const {setupOffered}=await chrome.storage.local.get('setupOffered')
  if(setupOffered)return
  if(reason==='install')await chrome.tabs.create({url:chrome.runtime.getURL('setup.html')})
  await chrome.storage.local.set({setupOffered:true})
})
chrome.runtime.onStartup.addListener(register)
chrome.permissions.onAdded.addListener(sync)
chrome.permissions.onRemoved.addListener(sync)
chrome.storage.local.onChanged.addListener(changes=>{
  if(changes.activation||changes.enabled)void sync()
})

function book(active:boolean){
  const canvas=new OffscreenCanvas(32,32)
  const pen=canvas.getContext('2d')!
  pen.fillStyle=active?'#08775f':'#758181'
  pen.beginPath()
  pen.roundRect(0,0,32,32,7)
  pen.fill()
  pen.fillStyle='white'
  for(const side of [1,-1]){
    pen.setTransform(side,0,0,1,16,0)
    pen.beginPath()
    pen.moveTo(1,10)
    pen.quadraticCurveTo(6,7,12,7)
    pen.lineTo(12,22)
    pen.quadraticCurveTo(6,22,1,25)
    pen.fill()
  }
  return pen.getImageData(0,0,32,32)
}
const icons=[book(false),book(true)]
void chrome.action.setIcon({imageData:icons[0]})
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  const site=originFor(sender.url),tabId=sender.tab?.id
  if(!site||!tabId)return false
  if(msg.type==='indicator'){
    const mode:Mode=msg.mode
    void chrome.action.setIcon({tabId,imageData:icons[Number(mode!=='Off')]})
    void chrome.action.setTitle({tabId,title:'Open Book · '+mode})
    return false
  }
  if(msg.type!=='startup')return false
  Promise.all([
    chrome.storage.local.get(['enabled','activation']),
    chrome.permissions.contains({origins:[site+'/*']}),
    transact(m=>({value:ruleFor(m.sites,site)}))
  ]).then(([data,allowed,rule])=>reply(allowed?startup(policy(data),rule):'Off')).catch(()=>reply('Off'))
  return true
})
