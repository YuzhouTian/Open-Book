import {annotation} from './annotations.ts'
import type {HintToken} from './lexicon'
import {assistanceLevels,type Script,type Assistance} from './vocabulary.ts'
import {hidesHint,status,type Profile,type Mark} from './learning.ts'

export const passages={
  Simplified:'周末，我和朋友坐火车去海边。雨停了，渔船慢慢驶进港口。我们沿着石阶走到灯塔旁，看夕阳染红了天空。',
  Traditional:'週末，我和朋友坐火車去海邊。雨停了，漁船慢慢駛進港口。我們沿著石階走到燈塔旁，看夕陽染紅了天空。'
}
export function practiceText(script:Script,tokens:HintToken[]){
  const cells=new Map<number,ReturnType<typeof annotation>>()
  for(const token of tokens){
    Array.from(token.word).forEach((ch,i)=>cells.set(token.start+i,annotation(token,ch,i)))
  }
  return Array.from(passages[script],(ch,i)=>({ch,item:cells.get(i)}))
}

// Compare only deliberate corrections against the unedited baseline. Prefer
// the smallest adjustment and require at least two distinct improvements.
export function suggestion(profile:Profile,assistance:Assistance,marks:Mark[]){
  const mismatch=(level:Assistance)=>marks.filter(mark=>{
    const state=status({...profile,assistance:level},mark.key)
    return hidesHint(state,true)!==(mark.state==='known')
  }).length
  const current=assistanceLevels.indexOf(assistance)
  const ranked=assistanceLevels.map((name,i)=>({name,misses:mismatch(name),distance:Math.abs(i-current)}))
    .sort((a,b)=>a.misses-b.misses||a.distance-b.distance)
  return mismatch(assistance)-ranked[0].misses>=2?ranked[0].name:undefined
}
