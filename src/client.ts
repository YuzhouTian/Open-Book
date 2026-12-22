import type {Profile,Rule} from './learning'
export type View=Pick<Profile,'calibration'|'appearance'|'records'|'level'|'script'|'assistance'>&{remind:boolean,reminders:boolean,rule:Rule,revision:number,undo?:string,counts:{known:number,estimated:number,active:number,checks:number}}
export async function request<T=boolean>(type:string,params:object={}):Promise<T>{
  const result=await chrome.runtime.sendMessage({type,...params})
  if(!result||result.error)throw Error(result?.error||'Open Book unavailable')
  return result.value
}
