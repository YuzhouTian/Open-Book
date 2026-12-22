import {defaults,sameAppearance,validAppearance,type Appearance} from './appearance.ts'
export const modes=['Adaptive','Full Pinyin','Hover only','Off'] as const
export type Mode=typeof modes[number]
import {evaluate,scoresFor,rotation,bankVersion,type Assessment,type Rotation} from './calibration.ts'
import {bank} from './bank.ts'
export type {Assessment}
import {assistanceLevels,coverage,frequencyRanks,levels,limits,type Assistance,type Level,type Script} from './vocabulary.ts'
export type State='known'|'learning'|'restored'
export type RecordItem={state?:State,assessment?:boolean,checks:number,partial:number}
export type Daily={checks:Record<string,number>,net:number,lookups:number}
export type Corrections=Record<string,(string|null)[]>
export type Profile={calibration?:Rotation,baseline?:{date:string,checks:Record<string,number>},appearance?:Appearance,level:Level,assistance?:Assistance,script?:Script,records:Record<string,RecordItem>,history:Record<string,Daily>,corrections?:Corrections}
export function validExpression(word:string){return typeof word==='string'&&/^\p{Script=Han}{1,16}$/u.test(word)}
function validCorrection(word:string,choices:Corrections[string]){
  const chars=Array.from(word)
  return validExpression(word)&&Array.isArray(choices)&&choices.length===chars.length&&choices.some(Boolean)&&
    chars.every((ch,i)=>choices[i]===null||(typeof choices[i]==='string'&&validKey(ch+' '+choices[i])))
}
export type Rule={activation:'manual'|Mode,private:boolean,lastMode?:Exclude<Mode,'Off'>}
export type Sites=Record<string,Rule>
export type Snapshot={version:1|2,date:string,profile:Profile,sites?:Sites}
type Previous={key:string,state?:State,partial:number}
export type Model={revision:number,reminder?:{date:string,exported:number},pendingCleanup?:boolean,profile:Profile,sites:Sites,undo?:Previous&{others?:Previous[]}}
export function undoLabel(m:Model){
  return m.undo?.others?.length ? (m.undo.others.length+1)+' readings' : m.undo?.key
}
export const standard:Rule={activation:'manual',private:false}
export function initial():Model{return {revision:0,profile:{level:'Starter',assistance:'Balanced',records:{},history:{}},sites:{}}}
export function today(){
  const d=new Date()
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function validKey(k:string){return /^\p{Script=Han} [a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]{1,10}$/u.test(k)}
export function hidesHint(state:ReturnType<typeof status>|undefined,certain:boolean){
  return state==='known'||(certain&&state==='estimated')
}
type ReaderProfile=Pick<Profile,'level'|'records'|'script'|'assistance'|'calibration'>
function explicit(p:ReaderProfile,key:string){
  const record=p.records[key]
  if(record?.state)return record.state
  if(record?.assessment!==undefined)return record.assessment?'known':'learning'
}
// Compile once per profile snapshot, never per character during article layout.
export function predictor(p:ReaderProfile){
  const ranks=frequencyRanks(p.script)
  const band=coverage(p.level,p.assistance),limit=limits[band]
  const scores=p.calibration&&p.script?scoresFor(p,p.script):[]
  const cutoffs=limits.map((end,i)=>{
    if(!i)return 0
    const score=scores[i-1]
    let margin=i===band ? .15 : 0
    if(score?.total>=5){
      const ratio=score.count/score.total
      margin=ratio<.8 ? .30 : 1.05-ratio
    }
    return end-Math.round((end-limits[i-1])*margin)
  })
  // Each distinct mark votes in a neighbourhood. Range updates keep large
  // libraries linear. Assessment answers already inform the starting level.
  let votes:Int32Array|undefined
  if(limit)for(const [key,record] of Object.entries(p.records)){
    const rank=ranks.get(key)
    if(!rank||!record.state||record.state==='restored')continue
    const radius=Math.min(90,10+Math.round(rank*.075))
    const weight=record.state==='learning'?-2:1
    votes??=new Int32Array(limits.at(-1)!+2)
    votes[Math.max(1,rank-radius)]+=weight
    votes[Math.min(votes.length-1,rank+radius+1)]-=weight
  }
  if(votes)for(let i=1;i<votes.length;i++)votes[i]+=votes[i-1]
  return (key:string)=>{
    const saved=explicit(p,key)
    if(saved)return saved
    const rank=ranks.get(key)
    if(!limit||!rank)return 'unassessed'
    // Keep the harder end visible by default. Require corroboration beyond it.
    const threshold=rank>limit?3:rank<=cutoffs[limits.findIndex(end=>rank<=end)]?0:1
    return (votes?.[rank]??0)>=threshold?'estimated':'unassessed'
  }
}
export function status(p:ReaderProfile,key:string){
  return explicit(p,key)??predictor(p)(key)
}
export function totals(p:Profile){
  const baseline=limits[coverage(p.level)],predict=predictor(p)
  let estimated=0,active=0,known=0,checks=0
  for(const [key,rank] of frequencyRanks(p.script)){
    if(rank<=baseline&&!explicit(p,key))estimated++
    if(predict(key)==='estimated')active++
  }
  for(const [key,r] of Object.entries(p.records)){
    checks+=r.checks
    if(!r.state&&r.assessment===undefined)continue
    if(r.state==='known'||(!r.state&&r.assessment))known++
  }
  return {known,estimated,active,checks}
}
export type Mark={type:'mark',key:string,state:'known'|'learning'}
export type Calibration={type:'calibrate',revision:number,script:Script,level:Level,assessment?:Assessment,assistance:Assistance,marks:Mark[]}
export type Bulk={type:'bulk',keys:string[],state:Mark['state'],revision:number}
type Correction={type:'correct',word:string,choices:Corrections[string]|null,revision:number}
export type Action={type:'appearance',value:Appearance,previous:Appearance,assistance?:Assistance,previousAssistance?:Assistance}|Correction|Bulk|Calibration|{type:'assistance',assistance:Assistance}|Assessment|{type:'toggle',key:string}|Mark|{type:'undo'}|
 {type:'check',key:string}|{type:'level',level:Level}|{type:'lookupCount'}
export function change(m:Model,a:Action,privateReading:boolean){
  const p=m.profile
  const day=()=>p.history[today()]??={checks:{},net:0,lookups:0}
  if(a.type==='appearance'){
    if(!validAppearance(a.value)||!validAppearance(a.previous)||
       (a.assistance!==undefined&&!assistanceLevels.includes(a.assistance)))throw Error('Invalid reading settings')
    if(!sameAppearance(p.appearance??defaults,a.previous)||
       (a.assistance!==undefined&&a.previousAssistance!==(p.assistance??'Balanced')))
      throw Error('Reading settings changed in another tab. Reload to review them.')
    if(sameAppearance(a.value,defaults))delete p.appearance
    else p.appearance=a.value
    if(a.assistance!==undefined)p.assistance=a.assistance
    return true
  }
  if(a.type==='correct'){
    if(a.revision!==m.revision)throw Error('Progress changed. Review the latest corrections and try again.')
    if(!validExpression(a.word))throw Error('Invalid expression')
    if(a.choices===null){
      if(!p.corrections?.[a.word])return false
      delete p.corrections[a.word]
      if(!Object.keys(p.corrections).length)delete p.corrections
    }else{
      if(!validCorrection(a.word,a.choices))throw Error('Invalid pronunciation')
      p.corrections??={}
      p.corrections[a.word]=a.choices
    }
    return true
  }
  if(a.type==='bulk'){
    if(m.revision!==a.revision)throw Error('Progress changed. Review the updated readings and try again.')
    if(!Array.isArray(a.keys)||!a.keys.length||new Set(a.keys).size!==a.keys.length||
      a.keys.some(k=>typeof k!=='string'||!validKey(k))||!['known','learning'].includes(a.state))
      throw Error('Invalid reading selection')
    const saved:Previous[]=[]
    for(const key of a.keys){
      if(p.records[key]?.state===a.state)continue
      change(m,{type:'mark',key,state:a.state},false)
      saved.push(m.undo!)
    }
    if(!saved.length)return false
    m.undo={...saved[0],others:saved.slice(1)}
    return true
  }
  if(a.type==='undo'&&m.undo?.others?.length){
    const {others,...first}=m.undo
    for(const item of [first,...others]){
      m.undo=item
      change(m,{type:'undo'},false)
    }
    return true
  }
  if(a.type==='calibrate'){
    if(m.revision!==a.revision)throw Error('Progress changed. Reopen practice to review the latest readings.')
    if(!['Simplified','Traditional'].includes(a.script)||!levels.includes(a.level)||!assistanceLevels.includes(a.assistance)||
      !Array.isArray(a.marks)||a.marks.some(mark=>mark.type!=='mark'||!validKey(mark.key)||!['known','learning'].includes(mark.state)))
      throw Error('Invalid practice settings')
    if(a.assessment){
      if(a.assessment.type!=='assess'||a.assessment.script!==a.script)throw Error('Invalid assessment')
      change(m,a.assessment,false)
    }else{
      p.script=a.script
      p.level=a.level
    }
    p.assistance=a.assistance
    for(const mark of a.marks)change(m,mark,false)
    return true
  }
  if(a.type==='assess'){
    const result=evaluate(p,a)
    const before=totals(p).known
    p.script=a.script
    p.level=result.level
    const history=rotation(p)
    const ids=a.session?.ids??['intro1','intro2',...(a.extra?['extra'+a.extra]:[])]
    p.calibration={...history,[a.script]:[...history[a.script],ids].slice(-3)}
    for(const key of result.sample){
      const record=p.records[key]??={checks:0,partial:0}
      record.assessment=result.known.has(key)
      if(record.state==='restored'&&record.assessment)delete record.state
      record.partial=0
      if(m.undo?.key===key)m.undo.partial=0
      for(const item of m.undo?.others??[])if(item.key===key)item.partial=0
    }
    day().net+=totals(p).known-before
    return true
  }
  if(a.type==='assistance'){
    if(!assistanceLevels.includes(a.assistance))throw Error('Invalid assistance')
    p.assistance=a.assistance
    return true
  }
  if(a.type==='level'){
    if(!levels.includes(a.level))throw Error('Invalid level')
    p.level=a.level
    return true
  }
  if(a.type==='lookupCount'){if(privateReading)return false;day().lookups++;return true}
  if(a.type==='check'&&privateReading)return false
  const k=a.type==='undo'?m.undo?.key:a.key
  if(!k||!validKey(k))return false
  const r=p.records[k]??={checks:0,partial:0}
  if(a.type==='check'){
    r.checks++
    const log=day().checks
    log[k]=(log[k]??0)+1
    if(status(p,k)==='estimated'&&++r.partial===3){r.state='restored';r.partial=0}
    return true
  }
  const previous=a.type==='toggle'?status(p,k):explicit(p,k)
  if(a.type==='toggle')a={type:'mark',key:k,state:previous==='known'||previous==='estimated'?'learning':'known'}
  if(a.type==='mark'){
    if(!['known','learning'].includes(a.state))throw Error('Invalid reading state')
    m.undo={key:k,state:r.state,partial:r.partial}
    r.state=a.state
    r.partial=0
  }else if(a.type==='undo'&&m.undo){
    r.partial=m.undo.partial
    r.state=m.undo.state
    delete m.undo
  }else return false
  day().net+=Number(explicit(p,k)==='known')-Number(previous==='known')
  if(!r.state&&!r.checks&&r.assessment===undefined)delete p.records[k]
  return true
}
export function originFor(url?:string){
  try{const u=new URL(url!);return /^https?:$/.test(u.protocol)?u.protocol+'//'+u.hostname:''}catch{return ''}
}
function requireValue(ok:unknown):asserts ok{if(!ok)throw Error('Invalid or unsupported Open Book backup')}
function fields(obj:unknown,keys:string[]){
  requireValue(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k)))
}
function mapRecord(obj:unknown){
  requireValue(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>!['__proto__','constructor','prototype'].includes(k)))
}
function count(n:number){requireValue(Number.isSafeInteger(n)&&n>=0)}
function validDate(s:string){requireValue(typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s)}
export function validateSite(site:string,rule:Rule){
  fields(rule,['private','activation','lastMode'])
  requireValue(rule.lastMode===undefined||modes.some(m=>m!=='Off'&&m===rule.lastMode))
  requireValue(site&&site===originFor(site)&&typeof rule.private==='boolean'&&['manual',...modes].includes(rule.activation))
}
export function validate(data:unknown):Snapshot{
  const file=data as Snapshot
  fields(file,['version','date','profile','sites'])
  requireValue(file.version===1||file.version===2);validDate(file.date)
  const p=file.profile
  requireValue(p&&(!Object.hasOwn(p,'script')||p.script==='Simplified'||p.script==='Traditional'))
  fields(p,['calibration','baseline','level','records','history','script','assistance','corrections','appearance']);requireValue(levels.includes(p.level))
  if(file.version===1)requireValue(!Object.hasOwn(p,'calibration'))
  else{
    const c=p.calibration
    fields(c,['version','Simplified','Traditional'])
    requireValue(c&&Number.isSafeInteger(c.version)&&c.version>=1&&c.version<=bankVersion)
    for(const sets of [c.Simplified,c.Traditional]){
      requireValue(Array.isArray(sets)&&sets.length<=3)
      for(const ids of sets){
        requireValue(Array.isArray(ids)&&[2,3,4,5,6].includes(ids.length)&&new Set(ids).size===ids.length)
        requireValue(ids.every(id=>typeof id==='string'&&/^[a-z]+\d{1,4}$/.test(id)))
        if(c.version===bankVersion){
          if(ids[0]==='intro1')requireValue(ids[1]==='intro2'&&(ids.length===2||ids.length===3&&/^extra[1-5]$/.test(ids[2])))
          else requireValue(ids.length!==3&&ids.every(id=>bank.some(row=>row[0]===id)))
        }
      }
    }
  }
  requireValue(p.appearance===undefined||validAppearance(p.appearance))
  if(p.corrections!==undefined){
    mapRecord(p.corrections)
    for(const [word,choices] of Object.entries(p.corrections))requireValue(validCorrection(word,choices))
  }
  requireValue(p.assistance===undefined||assistanceLevels.includes(p.assistance))
  mapRecord(p.records);mapRecord(p.history)
  const sum=new Map<string,number>()
  for(const [key,r] of Object.entries(p.records)){
    fields(r,['state','checks','partial','assessment'])
    requireValue(r.assessment===undefined||typeof r.assessment==='boolean')
    requireValue(validKey(key)&&(r.state===undefined||['known','learning','restored'].includes(r.state)))
    count(r.checks);count(r.partial);requireValue(r.partial<=2&&r.partial<=r.checks&&(!r.state||!r.partial))
  }
  if(p.baseline!==undefined){
    fields(p.baseline,['date','checks'])
    validDate(p.baseline.date)
    mapRecord(p.baseline.checks)
    for(const [key,n] of Object.entries(p.baseline.checks)){
      requireValue(Object.hasOwn(p.records,key))
      count(n)
      sum.set(key,n)
    }
  }
  for(const [date,d] of Object.entries(p.history)){
    validDate(date);fields(d,['checks','net','lookups']);mapRecord(d.checks)
    count(d.lookups);requireValue(Number.isSafeInteger(d.net))
    for(const [key,n] of Object.entries(d.checks)){
      requireValue(validKey(key)&&Object.hasOwn(p.records,key))
      count(n);sum.set(key,(sum.get(key)??0)+n)
    }
  }
  for(const [key,r] of Object.entries(p.records))requireValue((sum.get(key)??0)===r.checks)
  if(file.sites!==undefined){
    mapRecord(file.sites)
    for(const [site,rule] of Object.entries(file.sites))validateSite(site,rule)
  }
  return file
}


