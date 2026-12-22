import {bank} from './bank.ts'
import {assess,estimates,levels,questions,type Script} from './vocabulary.ts'
import type {Profile} from './learning.ts'

export const bankVersion=1
export type Rotation={version:number,Simplified:string[][],Traditional:string[][]}
export type Session={mode:'quick'|'full',ids:string[],version:number}
export type Assessment={type:'assess',script:Script,selected:string[]}&(
  {extra:number,session?:never}|{session:Session,extra?:never})
type Knowledge=Pick<Profile,'level'|'records'|'calibration'>
export function rotation(p:Knowledge):Rotation{
  return p.calibration?.version===bankVersion?p.calibration:{version:bankVersion,Simplified:[],Traditional:[]}
}
export function sentences(a:Assessment){
  if(!Object.hasOwn(estimates,a.script))throw Error('Invalid script')
  if(a.session===undefined)return questions(a.script,a.extra)
  const {version,mode,ids}=a.session
  if(a.extra!==undefined||version!==bankVersion||!Array.isArray(ids)||new Set(ids).size!==ids.length||
    !(mode==='quick'?ids.length===2:mode==='full'&&ids.length>=4&&ids.length<=6))throw Error('Invalid sample')
  return ids.map(id=>passage(a.script,id))
}
export function passage(script:Script,id:string){
  const row=bank.find(r=>r[0]===id)
  if(!row)throw Error('Unknown passage')
  const readings=row[4].split(' ')
  return Array.from(row[script==='Simplified'?2:3],text=>({
    text,key:/\p{Script=Han}/u.test(text)?text+' '+readings.shift():undefined
  }))
}

export function scoresFor(p:Knowledge,script:Script){
  const scores=levels.slice(1).map(level=>({level,count:0,total:0}))
  for(const [key,r] of Object.entries(p.records)){
    const band=estimates[script].get(key)
    if(!band||r.assessment===undefined)continue
    scores[band-1].total++
    if(r.assessment)scores[band-1].count++
  }
  return scores
}
type Score=ReturnType<typeof scoresFor>[number]
const passes=(s:Score)=>s.total>=5&&s.count*5>=s.total*4
export function selectSession(p:Knowledge,script:Script,mode:Session['mode'],random=Math.random){
  const list=estimates[script],recent=rotation(p)[script]
  const current=levels.indexOf(p.level)
  const scores=scoresFor(p,script)
  // A strong current band can tie the next one from incidental answers.
  // Probe the higher boundary directly so a quick check can confirm growth.
  const advance=current>0&&current<scores.length&&scores.slice(0,current).every(passes)&&
    scores[current-1].count/scores[current-1].total>=.95
  const target=advance?current+1:scores.map((s,i)=>({
    band:i+1,dist:Math.abs(i+1-current),gap:s.total<5?-1:Math.abs(s.count/s.total-.8)
  })).filter(s=>s.dist<=1).sort((a,b)=>a.gap-b.gap||a.dist-b.dist||a.band-b.band)[0].band
  const pool=bank.map(([id,topic])=>({id,topic,tie:random(),
    keys:[...new Set(passage(script,id).flatMap(c=>c.key?[c.key]:[]))]}))
  for(let skip=0;skip<=recent.length;skip++){
    const blocked=new Set(recent.slice(skip).flat())
    const available=pool.filter(row=>!blocked.has(row.id))
    const ids:string[]=[],topics=new Set<string>(),seen=new Set<string>()
    const counts=[0,0,0,0,0,0]
    for(let i=0;i<(mode==='quick'?2:6);i++){
      let best:typeof pool[number]|undefined,high=-Infinity
      for(const row of available){
        if(ids.includes(row.id))continue
        const added=counts.slice()
        let score=row.tie+(topics.has(row.topic)?0:2)
        for(const key of row.keys){
          if(seen.has(key))continue
          const band=list.get(key),fresh=p.records[key]?.assessment===undefined
          score+=fresh?3:1
          if(mode==='quick'){
            if(band===target)score+=fresh?100:10
          }else if(band&&added[band]++<5)score+=100/(1+counts[band])
        }
        if(score>high){best=row;high=score}
      }
      if(!best)break
      ids.push(best.id)
      topics.add(best.topic)
      for(const key of best.keys){
        if(seen.has(key))continue
        seen.add(key)
        const band=list.get(key)
        if(band)counts[band]++
      }
    }
    if(mode==='quick'?ids.length===2:ids.length>=4&&counts.slice(1).every(n=>n>=5)){
      return {session:{ids,mode,version:bankVersion},reused:skip>0,target}
    }
  }
  throw Error('Insufficient coverage. Try Quick calibration.')
}

export function evaluate(p:Knowledge,a:Assessment){
  const rows=sentences(a)
  const sample=new Set(rows.flatMap(row=>row.flatMap(c=>c.key?[c.key]:[])))
  if(!Array.isArray(a.selected)||a.selected.some(k=>!sample.has(k)))throw Error('Invalid selection')
  const known=new Set(a.selected)
  const scores=scoresFor(p,a.script)
  const tested=levels.map(()=>0),changed=new Set<number>()
  let fresh=0
  for(const key of sample){
    const old=p.records[key]?.assessment,yes=known.has(key)
    if(old===undefined)fresh++
    const band=estimates[a.script].get(key)
    if(!band)continue
    tested[band]++
    if(old!==yes)changed.add(band)
    const s=scores[band-1]
    if(old===undefined)s.total++
    s.count+=Number(yes)-Number(old===true)
  }
  if(a.session?.mode==='full'&&tested.slice(1).some(n=>n<5))throw Error('Incomplete band coverage')
  let index=0
  while(index<scores.length&&passes(scores[index]))index++
  if(a.session?.mode==='quick'){
    const current=levels.indexOf(p.level)
    const eligible=(i:number)=>tested[i]>=5&&changed.has(i)
    if(index>current&&eligible(current+1))index=current+1
    else if(current&&eligible(current)&&!passes(scores[current-1]))index=current-1
    else index=current
  }
  const target=a.session?0:assess(a.script,a.extra,a.selected).target
  return {scores,sample,known,level:levels[index],fresh,target}
}
