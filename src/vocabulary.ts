export const levels=['All hints','Starter','Everyday','Regular','Independent','Advanced'] as const
export type Level=typeof levels[number]
export type Script='Simplified'|'Traditional'
export const assistanceLevels=['Minimal','Light','Balanced','Extra','Maximum'] as const
export type Assistance=typeof assistanceLevels[number]
const offsets={Minimal:2,Light:1,Balanced:0,Extra:-1,Maximum:-levels.length}
export function coverage(level:Level,assistance:Assistance='Balanced'){
  return Math.max(0,Math.min(levels.length-1,levels.indexOf(level)+offsets[assistance]))
}

import {ranked} from './ranked.ts'
export const limits=[0,100,500,1200,2200,4000]
function index(script:Script){
  const list=new Map<string,number>()
  ranked[script].split(' ').forEach((pair,i)=>{
    list.set(pair[0]+' '+pair.slice(1),limits.findIndex(limit=>limit>i))
  })
  return list
}
export const estimates={Simplified:index('Simplified'),Traditional:index('Traditional')}
// Before script selection a shared reading enters at its earliest eligible band.
export const combined=new Map(estimates.Simplified)
for(const [key,band] of estimates.Traditional)combined.set(key,Math.min(combined.get(key)??Infinity,band))

// The source lists are in frequency order. Shared readings use the earlier rank.
function ranks(list:Map<string,number>){
  return new Map([...list.keys()].map((key,i)=>[key,i+1]))
}
const positions={Simplified:ranks(estimates.Simplified),Traditional:ranks(estimates.Traditional)}
const shared=new Map(positions.Simplified)
for(const [key,rank] of positions.Traditional)shared.set(key,Math.min(shared.get(key)??Infinity,rank))
export function frequencyRanks(script?:Script){return script?positions[script]:shared}

// Explicit keys keep the assessment independent of estimated pronunciations.
const core=[
  ['今天我和他在家看书，读到一篇关于银行服务的报道。','今天我和他在家看書，讀到一篇關於銀行服務的報道。','jīn tiān wǒ hé tā zài jiā kàn shū dú dào yī piān guān yú yín háng fú wù de bào dào'],
  ['清晨，她和同学们从附近的市场出发，沿着崎岖的山路步行，穿过茂密的竹林，抵达偏僻的村庄。','清晨，她和同學們從附近的市場出發，沿著崎嶇的山路步行，穿過茂密的竹林，抵達偏僻的村莊。','qīng chén tā hé tóng xué men cóng fù jìn de shì chǎng chū fā yán zhe qí qū de shān lù bù xíng chuān guò mào mì de zhú lín dǐ dá piān pì de cūn zhuāng']
]
const followUps=[
  ['你们有三本书吗？','你們有三本書嗎？','nǐ men yǒu sān běn shū ma'],
  ['明年你来中国学汉语吗？','明年你來中國學漢語嗎？','míng nián nǐ lái zhōng guó xué hàn yǔ ma'],
  ['我去社区图书馆借了本历史书。','我去社區圖書館借了本歷史書。','wǒ qù shè qū tú shū guǎn jiè le běn lì shǐ shū'],
  ['他们在雨中沿着小径走进山谷。','他們在雨中沿著小徑走進山谷。','tā men zài yǔ zhōng yán zhe xiǎo jìng zǒu jìn shān gǔ'],
  ['游客沿着陡峭的石阶攀登，眺望峡谷里的瀑布。','遊客沿著陡峭的石階攀登，眺望峽谷裡的瀑布。','yóu kè yán zhe dǒu qiào de shí jiē pān dēng tiào wàng xiá gǔ lǐ de pù bù']
]
export function questions(script:Script,extra=0){
  if(!Object.hasOwn(estimates,script)||!Number.isInteger(extra)||extra<0||extra>followUps.length)throw Error('Invalid assessment')
  const sentences=extra?[...core,followUps[extra-1]]:core
  return sentences.map(([simp,trad,pinyin])=>{
    const readings=pinyin.split(' ')
    return Array.from(script==='Traditional'?trad:simp,text=>({
      text,key:/\p{Script=Han}/u.test(text)?text+' '+readings.shift():undefined
    }))
  })
}
export function assess(script:Script,extra:number,selected:string[]){
  const sample=new Set(questions(script,extra).flat().flatMap(item=>item.key?[item.key]:[]))
  if(!Array.isArray(selected)||selected.some(key=>!sample.has(key)))throw Error('Invalid selection')
  const known=new Set(selected)
  let passed=0,target=0
  const scores=levels.slice(1).map((level,i)=>{
    const band=i+1
    const items=[...sample].filter(key=>estimates[script].get(key)===band)
    const count=items.filter(key=>known.has(key)).length
    const threshold=Math.ceil(items.length*.8)
    const qualifies=items.length>=5&&count>=threshold
    if(!target&&(items.length<5||count===threshold||count===threshold-1))target=band
    if(qualifies){
      if(passed===i)passed++
      else target=passed+1
    }
    return {level,count,total:items.length}
  })
  return {sample,known,level:levels[passed],target,scores}
}





