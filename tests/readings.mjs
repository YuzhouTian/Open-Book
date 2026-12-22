import assert from 'node:assert/strict'
import {initial,change,status,totals,today,validate} from '../src/learning.ts'
import {readings,filterReadings} from '../src/readings.ts'

const model=initial()
const p=model.profile
const act=action=>change(model,action,false)
for(const key of ['行 háng','行 xíng','书 shū','書 shū','女 nǚ','吕 lǚ','路 lù']){
  act({type:'mark',key,state:'learning'})
}
for(let i=0;i<3;i++)act({type:'check',key:'我 wǒ'})
act({type:'check',key:'你 nǐ'})
act({type:'check',key:'龘 dá'})
const rows=readings(p)
const find=(query,filter='All')=>filterReadings(rows,query,filter).map(r=>r.key)
assert.deepEqual(find('行','Learning'),['行 háng','行 xíng'])
assert.deepEqual(find('HANG2','Learning'),['行 háng'])
assert.deepEqual(find('xíng','Learning'),['行 xíng'])
assert.deepEqual(find('nv3','Learning'),['女 nǚ'])
assert.deepEqual(find('lü','Learning'),['吕 lǚ'])
assert.deepEqual(find('lu','Learning'),['路 lù'])
assert.equal(find('','Estimated').length,totals(p).active)
assert.ok(find('','Learning').includes('我 wǒ'))
assert.deepEqual(find('','Unassessed'),['龘 dá'])
const before=JSON.stringify(p)
const bulk={type:'bulk',keys:['行 háng','书 shū','我 wǒ','你 nǐ'],state:'known',revision:0}
for(const keys of [[],['书 shū','bad'],['行 háng','行 háng']]){
  assert.throws(()=>act({...bulk,keys}),/Invalid/)
}
assert.throws(()=>act({...bulk,revision:8}),/changed/)
assert.equal(JSON.stringify(p),before)
act(bulk)
assert.equal(act(bulk),false)
assert.equal(totals(p).known,4)
assert.equal(p.history[today()].net,4)
assert.equal(status(p,'行 xíng'),'learning')
assert.equal(status(p,'書 shū'),'learning')
assert.equal(p.records['你 nǐ'].partial,0)
validate({version:1,date:today(),profile:p})
act({type:'undo'})
assert.equal(JSON.stringify(p),before)
console.log('Reading filters, tones, alternate forms, bulk validation, daily totals and Undo passed')
