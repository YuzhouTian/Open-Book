import {predictor,type Profile} from './learning.ts'
import {combined} from './vocabulary.ts'
import {tone} from './lexicon.ts'

export const filters=['All','Known','Estimated','Learning','Unassessed'] as const
export type Filter=typeof filters[number]

export function readings(profile:Profile,checkedOnly=false){
  const keys=new Set(Object.keys(profile.records))
  const predict=predictor(profile)
  if(!checkedOnly)for(const key of combined.keys())if(predict(key)==='estimated')keys.add(key)
  return [...keys].filter(key=>!checkedOnly||profile.records[key].checks>0).map(key=>{
    const [ch,py]=key.split(' ')
    return {key,ch,py,state:predict(key),checks:profile.records[key]?.checks??0}
  }).sort((a,b)=>b.checks-a.checks||a.py.localeCompare(b.py,'en')||a.ch.localeCompare(b.ch,'zh'))
}

function plain(py:string){
  return py.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g,'').normalize('NFC')
}

export function filterReadings(rows:ReturnType<typeof readings>,query:string,filter:Filter){
  const q=query.trim().toLowerCase().normalize('NFC').replace(/u:|v/g,'ü')
  const numbered=/^[a-zü]+[0-5]$/.test(q)
  const marked=plain(q)!==q
  const exact=numbered?tone(q):''
  return rows.filter(({state,ch,py})=>{
    const group=state==='restored'?'learning':state
    if(filter!=='All'&&filter.toLowerCase()!==group)return false
    if(!q||ch===q)return true
    if(numbered)return py===exact
    return (marked?py:plain(py)).startsWith(q)
  })
}
