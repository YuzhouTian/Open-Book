import type {Mode} from './learning'
import {originFor} from './learning'
export type {Mode}
declare global {interface Window {
  openBookTrial?:(mode?:Mode)=>Mode
}}
export async function activePage(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  return {tabId:tab?.id,site:originFor(tab?.url),incognito:tab?.incognito}
}
export async function selectMode(tabId:number,site:string,mode?:Mode){
  const target={tabId}
  if(mode)await chrome.scripting.executeScript({target,files:['reader.js']})
  const [reply]=await chrome.scripting.executeScript({
    target,func:(expected:string,choice?:Mode)=>{
      if(location.protocol+'//'+location.hostname!==expected)return
      return window.openBookTrial?.(choice)??'Off'
    },args:mode?[site,mode]:[site]
  })
  if(!reply.result||mode&&reply.result!==mode)throw Error('Could not activate')
  return reply.result
}
