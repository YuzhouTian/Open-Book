import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bank} from '../src/bank.ts'
import {evaluate,passage,scoresFor,selectSession} from '../src/calibration.ts'
import {initial,change,status,today,totals,validKey,validate,predictor} from '../src/learning.ts'
import {estimates,levels,frequencyRanks} from '../src/vocabulary.ts'
import {reset} from '../src/data.ts'
import {createLexicon} from '../src/lexicon.ts'
const dictionary=createLexicon(readFileSync('dist/cedict.txt','utf8'))
assert.ok(bank.length>=30)
assert.equal(new Set(bank.map(row=>row[0])).size,bank.length)
const draft=(script,session,selected=[])=>({type:'assess',script,session,selected})
const quick={mode:'quick',version:1,ids:['p1','p14']}
let seed=2901
const random=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32)
for(const script of Object.keys(estimates)){
  const texts=new Set()
  for(const [id,,,,py] of bank){
    const row=passage(script,id)
    const text=row.map(c=>c.text).join('')
    assert.ok(!texts.has(text))
    texts.add(text)
    const keys=row.flatMap(c=>c.key?[c.key]:[])
    assert.equal(keys.length,py.split(' ').length)
    assert.ok(keys.every(validKey))
    const analyzed=dictionary.analyze(text).flatMap(t=>t.entries[0].reading.split(' '))
    assert.equal(analyzed.join(' '),py,text)
  }
  for(const mode of ['quick','full']){
    const sizes=[]
    for(const level of levels){
      const m=initial(),p=m.profile
      p.level=level
      for(let i=0;i<10;i++){
        const {session,reused}=selectSession(p,script,mode,random)
        assert.equal(reused,false)
        assert.ok(!session.ids.some(id=>p.calibration?.[script].flat().includes(id)))
        const a=draft(script,session)
        const {sample}=evaluate(p,a)
        sizes.push(sample.size)
        a.selected=[...sample].filter(()=>random()<.75)
        const result=evaluate(p,a)
        const previous=levels.indexOf(p.level)
        change(m,a,false)
        if(mode==='quick')assert.ok(Math.abs(levels.indexOf(p.level)-previous)<=1)
        assert.equal(p.level,result.level)
        assert.deepEqual(scoresFor(p,script),result.scores)
        assert.equal(p.calibration[script].length,Math.min(i+1,3))
        assert.equal(totals(p).known,p.history[today()].net)
        validate({version:2,date:today(),profile:p})
      }
    }
    console.log(script,mode,sizes.length,'checks, distinct readings',Math.min(...sizes),Math.max(...sizes))
  }
  const m=initial(),p=m.profile
  const fluent=initial()
  for(let i=0;i<6;i++){
    const a=draft(script,selectSession(fluent.profile,script,'quick',()=>.5).session)
    a.selected=[...evaluate(fluent.profile,a).sample]
    change(fluent,a,false)
  }
  assert.equal(fluent.profile.level,'Advanced','Strong answers should move on to harder bands')
  const a=draft(script,quick)
  const keys=[...evaluate(p,a).sample]
  const ranked=keys.filter(k=>estimates[script].get(k)===1)
  const other=[...estimates[script].keys()].filter(k=>!keys.includes(k))
  const set=(key,assessment)=>{p.records[key]={assessment,checks:0,partial:0}}
  // Start with 8/10. Keep two answers and add five, of which two pass.
  for(let i=0;i<8;i++)set(other[i],i<6)
  const first=ranked.slice(0,7)
  set(first[0],true);set(first[1],true)
  assert.deepEqual(scoresFor(p,script)[0],{level:'Starter',count:8,total:10})
  const seven={...a,selected:first.slice(0,4)}
  const result=evaluate(p,seven)
  assert.equal(result.scores[0].count,10)
  assert.equal(result.scores[0].total,15)
  assert.equal(result.level,'All hints')
  change(m,seven,false)
  const before=totals(p)
  change(m,seven,false)
  assert.deepEqual(totals(p),before)
  assert.equal(evaluate(p,seven).fresh,0)
  const key=first[0]
  change(m,{type:'mark',key,state:'known'},false)
  change(m,a,false)
  assert.equal(status(p,key),'known')
  assert.equal(p.records[key].assessment,false)
  assert.equal(p.records[other[0]].assessment,true)
  const snapshot={version:2,date:today(),profile:structuredClone(p)}
  assert.deepEqual(validate(snapshot),snapshot)
  assert.throws(()=>validate({...snapshot,version:1}))
  for(const bad of [null,{}, {...p.calibration,version:2},...[[['bad']], [['p1','p1']], [['p1','p999']],Array(4).fill(quick.ids)].map(sets=>({...p.calibration,[script]:sets}))]){
    assert.throws(()=>validate({...snapshot,profile:{...p,calibration:bad}}))
  }
  for(const bad of [{...quick,mode:'oops'},{...quick,version:2},{...quick,ids:['p1','p1']},{...quick,ids:['p1','bad']},{...quick,mode:'full',ids:['p1','p2','p3','p4']}]){
    assert.throws(()=>change(m,draft(script,bad),false))
  }
  assert.throws(()=>change(m,draft(script,quick,['龘 dá']),false))
  assert.deepEqual(p,snapshot.profile)
  reset(m,'history',0)
  assert.ok(p.calibration)
  change(m,{type:'mark',key:other[1],state:'learning'},false)
  p.records[other[2]].state='restored'
  reset(m,'assessment',0)
  assert.equal(m.undo,undefined)
  assert.equal(p.calibration,undefined)
  assert.equal(p.level,'Starter')
  assert.equal(status(p,key),'known')
  assert.equal(status(p,other[1]),'learning')
  assert.equal(status(p,other[2]),'restored')
  assert.ok(Object.values(p.records).every(r=>r.assessment===undefined))
  validate({version:1,date:today(),profile:p})
  const fresh=initial()
  const all=draft(script,selectSession(fresh.profile,script,'full',random).session)
  all.selected=[...evaluate(fresh.profile,all).sample]
  change(fresh,all,false)
  assert.equal(fresh.profile.level,'Advanced')
  fresh.profile.assistance='Maximum'
  assert.equal(totals(fresh.profile).active,0)
  assert.equal(status(fresh.profile,all.selected[0]),'known')
  reset(fresh,'learning',0)
  assert.equal(fresh.profile.calibration,undefined)
  // Distinct unseen readings at the Starter boundary. No passage in this test
  // contributes a scored answer to the simulated reader's profile.
  const ranks=frequencyRanks(script)
  const held=[...ranks].filter(([,rank])=>rank>40&&rank<=120)
  for(const [correct,total,cutoff] of [[3,4,85],[4,5,75],[5,5,95],[3,5,70]]){
    const profile={...initial().profile,script,calibration:{version:1,Simplified:[],Traditional:[]}}
    for(const [k,r] of ranks)if(r<=total)profile.records[k]={assessment:r<=correct,partial:0,checks:0}
    const predict=predictor(profile)
    for(const [k,rank] of held)assert.equal(predict(k)==='estimated',rank<=cutoff)
  }
}
console.log('Calibration bank, rotation, score updates, growth, overrides, validation and resets passed')
