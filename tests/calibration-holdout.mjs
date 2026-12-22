// Controlled comparison on unseen prose. Synthetic readers are a regression
// probe only. Actual recognition and calibration times require human trials.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createLexicon} from '../src/lexicon.ts'
import {practiceText} from '../src/practice.ts'
import {change,initial,predictor} from '../src/learning.ts'
import {frequencyRanks} from '../src/vocabulary.ts'
import {evaluate,selectSession} from '../src/calibration.ts'
const dictionary=createLexicon(readFileSync('dist/cedict.txt','utf8'))
const texts={
  Simplified:'为了保护附近的湿地，居民们商量以后，决定在湖边修一条木栈道。几名志愿者负责记录候鸟的数量和迁移路线。去年冬天，研究人员发现几种罕见的鸟类，便邀请附近的学生一起观察。展览刚刚开幕，参观的人已经排到了广场外面。观众可以亲手制作简单的模型，了解古人如何利用水流推动机器。',
  Traditional:'為了保護附近的濕地，居民們商量以後，決定在湖邊修一條木棧道。幾名志願者負責記錄候鳥的數量和遷移路線。去年冬天，研究人員發現幾種罕見的鳥類，便邀請附近的學生一起觀察。展覽剛剛開幕，參觀的人已經排到了廣場外面。觀眾可以親手製作簡單的模型，了解古人如何利用水流推動機器。'
}
for(const [script,text] of Object.entries(texts)){
  const ranks=frequencyRanks(script)
  const keys=new Set(practiceText(script,dictionary.analyze(text)).flatMap(({item})=>item?.certain&&ranks.has(item.key)?[item.key]:[]))
  const sessions=['full','quick','quick','full']
  const results=sessions.map(()=>({unknown:0,missedBefore:0,missedAfter:0,known:0,extraBefore:0,extraAfter:0}))
  for(const boundary of [80,350,480,950,1150,1900,3100]){
    const m=initial()
    const knows=k=>ranks.get(k)<=boundary
    for(const [i,mode] of sessions.entries()){
      const {session}=selectSession(m.profile,script,mode,()=>.5)
      const a={type:'assess',session,script,selected:[]}
      a.selected=[...evaluate(m.profile,a).sample].filter(knows)
      change(m,a,false)
      const before=predictor({...m.profile,calibration:undefined})
      const after=predictor(m.profile)
      const row=results[i]
      for(const key of keys){
        if(m.profile.records[key])continue
        if(knows(key)){
          row.known++
          row.extraBefore+=Number(before(key)!=='estimated')
          row.extraAfter+=Number(after(key)!=='estimated')
        }else{
          row.unknown++
          row.missedBefore+=Number(before(key)==='estimated')
          row.missedAfter+=Number(after(key)==='estimated')
        }
      }
    }
  }
  console.log(script,results)
  assert.ok(results.every(r=>r.known&&r.unknown&&r.missedAfter<=r.missedBefore))
}
