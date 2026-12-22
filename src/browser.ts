import type {Mode} from './learning'
import {originFor} from './learning'
export type {Mode}
declare global {interface Window {
  openBookTrial?:(mode?:Mode)=>Mode
  openBookSync?:(enabled:boolean)=>Promise<void>
}}
export async function activePage(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  return {tabId:tab?.id,site:originFor(tab?.url),incognito:tab?.incognito}
}
export async function selectMode(mode?:Mode){
  const {tabId,site}=await activePage()
  if(!tabId||!site)throw Error('Unsupported page')
  const target={tabId}
  const [installed]=await chrome.scripting.executeScript({target,func:()=>!!window.openBookSync})
  if(!installed.result)await chrome.scripting.executeScript({target,files:['reader.js']})
  const [reply]=await chrome.scripting.executeScript({
    target,func:async(choice?:Mode)=>{
      const {enabled}=await chrome.storage.local.get('enabled')
      await window.openBookSync?.(!!enabled)
      if(!enabled)return 'Off'
      return window.openBookTrial?.(choice)??'Off'
    },args:mode?[mode]:[]
  })
  if(mode&&reply.result!==mode)throw Error('Could not activate')
  return reply.result
}
