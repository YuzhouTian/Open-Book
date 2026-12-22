import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createLexicon} from '../src/lexicon.ts'
import {passages,practiceText,suggestion} from '../src/practice.ts'
import {initial,change,status,totals,validate,today,validKey} from '../src/learning.ts'
import {assess,questions,estimates,coverage,assistanceLevels} from '../src/vocabulary.ts'
const dict=createLexicon(readFileSync('dist/cedict.txt','utf8'))
for(const script of Object.keys(estimates)){
  const list=estimates[script]
  const passage=practiceText(script,dict.analyze(passages[script]))
  const letters=passage.filter(({ch})=>/\p{Script=Han}/u.test(ch))
  assert.ok(letters.every(({item})=>item?.label&&validKey(item.key)))
  assert.ok(letters.some(({item})=>item.key==='友 you'))
  assert.deepEqual(new Set(letters.filter(({item})=>item.certain&&list.has(item.key)).map(({item})=>list.get(item.key))),new Set([1,2,3,4,5]))
  assert.equal(list.size,4000)
  assert.equal(new Set([...list.keys()].map(k=>k[0])).size,4000)
  assert.equal(list.get('的 de'),1)
  assert.equal(list.get('行 háng'),undefined)
  assert.equal(list.get('行 xíng'),2)
  assert.equal(list.get('竹 zhú'),5)
  assert.equal(list.has('书 shū'),script==='Simplified')
  assert.equal(list.has('書 shū'),script==='Traditional')
  for(const [i,level] of ['All hints','Starter','Everyday','Regular','Independent','Advanced'].entries()){
    const p={...initial().profile,level,script}
    assert.equal(totals(p).estimated,[0,100,500,1200,2200,4000][i])
    for(const assistance of assistanceLevels){
      p.assistance=assistance
      assert.equal(totals(p).active,[...list.keys()].filter(k=>status(p,k)==='estimated').length)
    }
  }
  for(const key of list.keys())assert.ok(validKey(key),key)
  const {sample,scores}=assess(script,0,[])
  assert.ok(scores.every(s=>s.total>=5))
  assert.equal(assess(script,0,[...sample]).level,'Advanced')
  assert.equal(assess(script,0,['行 háng','行 háng']).known.size,1)
  assert.throws(()=>assess(script,0,['错 cuò']))
  for(let band=1;band<=5;band++){
    const items=[...sample].filter(k=>list.get(k)===band)
    const earlier=[...sample].filter(k=>list.get(k)<band)
    const threshold=Math.ceil(items.length*.8)
    const result=assess(script,0,earlier.concat(items.slice(0,threshold-1)))
    assert.equal(coverage(result.level),band-1)
    assert.equal(coverage(assess(script,0,earlier.concat(items.slice(0,threshold))).level),band)
    const expanded=assess(script,band,[])
    assert.ok(expanded.scores[band-1].total>items.length)
    for(const row of questions(script,band).slice(band===1?0:2)){
      const text=row.map(t=>t.text).join('')
      for(const token of dict.analyze(text)){
        token.entries[0].reading.split(' ').forEach((r,i)=>assert.equal(row[token.start+i].key,token.word[i]+' '+r))
      }
    }
  }
  const inconsistent=assess(script,0,[...sample].filter(k=>list.get(k)!==2))
  assert.equal(inconsistent.target,2)
  assert.equal(inconsistent.level,'Starter')
}
assert.deepEqual(assistanceLevels.map(a=>coverage('Regular',a)),[5,4,3,2,0])
assert.equal(coverage('Advanced','Minimal'),5)
assert.equal(coverage('All hints','Extra'),0)
const m=initial(),p=m.profile
const corrections=['坐 zuò','火 huǒ'].map(key=>({type:'mark',key,state:'known'}))
assert.equal(suggestion(p,'Balanced',corrections),'Light')
assert.equal(suggestion(p,'Balanced',corrections.slice(0,1)),undefined)
assert.equal(suggestion(p,'Light',corrections),undefined)
const act=a=>change(m,a,false)
const key='我 wǒ'
act({type:'check',key})
act({type:'check',key})
const baseline=totals(p).estimated
act({type:'assistance',assistance:'Maximum'})
act({type:'check',key})
assert.equal(p.records[key].partial,2)
assert.equal(totals(p).estimated,baseline)
assert.equal(totals(p).active,0)
act({type:'assistance',assistance:'Minimal'})
act({type:'check',key})
assert.equal(status(p,key),'restored')
const retake={type:'assess',script:'Traditional',extra:1,selected:['行 háng','你 nǐ']}
act(retake)
assert.equal(status(p,'行 xíng'),'learning')
assert.equal(status(p,'行 háng'),'known')
assert.equal(status(p,key),'restored')
act({...retake,extra:0,selected:[key]})
assert.equal(status(p,key),'known')
assert.equal(status(p,'你 nǐ'),'known')
act({type:'level',level:'Advanced'})
assert.equal(status(p,'图 tú'),'unassessed')
assert.equal(status(p,'圖 tú'),'estimated')
assert.equal(totals(p).known,2)
const data={version:2,profile:p,date:today()}
validate(data)
delete p.assistance
validate(data)
assert.deepEqual(totals(p),totals({...p,assistance:'Balanced'}))
p.assistance='invalid'
assert.throws(()=>validate(data))
for(const script of Object.keys(estimates)){
  const model=initial(),profile=model.profile
  profile.script=script
  const keys=[...estimates[script].keys()]
  const at=rank=>status(profile,keys[rank-1])
  const mark=(rank,state)=>change(model,{type:'mark',key:keys[rank-1],state},false)
  assert.equal(totals(profile).active,85)
  assert.equal(at(90),'unassessed')
  mark(92,'known')
  assert.equal(at(90),'estimated')
  assert.equal(totals(profile).known,1)
  mark(82,'learning')
  assert.equal(at(90),'unassessed')
  assert.equal(at(80),'unassessed')
  assert.equal(at(1),'estimated')
  assert.equal(at(92),'known')
  assert.equal(profile.records[keys[89]],undefined)
  change(model,{type:'undo'},false)
  assert.equal(at(90),'estimated')
  mark(300,'known')
  mark(300,'known')
  mark(302,'known')
  assert.equal(at(301),'unassessed')
  mark(303,'known')
  assert.equal(at(301),'estimated')
  assert.equal(at(500),'unassessed')
  assert.equal(status(profile,'行 háng'),'unassessed')
  assert.equal(totals(profile).active,keys.filter(k=>status(profile,k)==='estimated').length)
  profile.assistance='Maximum'
  assert.equal(at(301),'unassessed')
  assert.equal(at(303),'known')
}
console.log('Assessment, contextual readings, assistance, restoration and legacy profiles passed')
