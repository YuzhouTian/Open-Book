import {initial,today,totals,type Model} from './learning.ts'

export const scopes=['history','assessment','learning','everything'] as const
export type Scope=typeof scopes[number]

export function reset(m:Model,scope:Scope,revision:number){
  if(!scopes.includes(scope)||m.revision!==revision)throw Error('Progress changed. Review the reset again.')
  const p=m.profile
  delete m.undo
  if(scope==='assessment'){
    const before=totals(p).known
    delete p.calibration
    p.level='Starter'
    for(const [key,r] of Object.entries(p.records)){
      delete r.assessment
      if(!r.state&&!r.checks)delete p.records[key]
    }
    const day=p.history[today()]??={checks:{},net:0,lookups:0}
    day.net+=totals(p).known-before
    return
  }
  if(scope==='history'){
    const checks:Record<string,number>={}
    for(const [key,r] of Object.entries(p.records))if(r.checks)checks[key]=r.checks
    p.baseline={date:today(),checks}
    p.history={}
    return
  }
  m.profile=initial().profile
  if(scope==='learning'){
    if(p.script)m.profile.script=p.script
    if(p.appearance)m.profile.appearance=p.appearance
    if(p.assistance)m.profile.assistance=p.assistance
    if(p.corrections)m.profile.corrections=p.corrections
    return
  }
  m.sites={}
  delete m.reminder
  m.pendingCleanup=true
}

// A month after Jan 31 is the last day of February. Compare calendar labels only.
export function reminderDue(m:Model,date=today()){
  const r=m.reminder
  if(!r||r.exported>=m.revision)return false
  const [year,month,day]=r.date.split('-').map(Number)
  const last=new Date(Date.UTC(year,month+1,0)).getUTCDate()
  const due=new Date(Date.UTC(year,month,Math.min(day,last))).toISOString().slice(0,10)
  return date>=due
}
