import assert from 'node:assert/strict'
import {timeline} from '../src/timeline.ts'
import {initial} from '../src/learning.ts'

const p=initial().profile
p.records={'我 wǒ':{assessment:true,checks:0,partial:0}}
for(const [day,net] of [['2024-02-28',1],['2024-03-09',2],['2024-03-11',-2]]){
  p.history[day]={net,checks:{},lookups:0}
}
const week=timeline(p,7,'2024-03-12')
assert.equal(week.dateAt(0),'2024-03-06')
assert.deepEqual(Array.from({length:7},(_,i)=>week.countAt(i)),[1,1,1,3,3,1,1])
const all=timeline(p,0,'2024-03-12')
assert.equal(all.length,14)
assert.equal(all.dateAt(1),'2024-02-29')
assert.equal(all.countAt(0),1)
assert.equal(timeline(initial().profile,0).length,1)

export async function progressTest({ctx,ui,send,backup,profile}){
  const key='我 wǒ'
  const stale=(await profile()).revision
  await send('check',{key})
  await assert.rejects(send('mark',{key,state:'known',revision:stale}),/Progress changed/)
  const before=await backup()
  const opening=ctx.waitForEvent('page',{timeout:5000})
  await ui.getByRole('link',{name:'Progress'}).click()
  const page=await opening
  page.setDefaultTimeout(5000)
  const slider=page.getByRole('slider')
  await slider.waitFor()
  assert.equal(await slider.getAttribute('max'),'29')
  await page.getByText('7 days',{exact:true}).click()
  assert.equal(await slider.getAttribute('max'),'6')
  await page.getByText('All time',{exact:true}).click()
  await page.getByRole('button',{name:key,exact:true}).click()
  await page.locator('article time').waitFor()
  await page.locator('article p').first().filter({hasText:/\b(me|my|I)\b/}).waitFor()
  assert.deepEqual(await backup(),before)
  await page.getByRole('button',{name:'Known',exact:true}).click()
  await page.locator('output').filter({hasText:'1 confirmed'}).waitFor()
  assert.equal((await profile()).records[key].state,'known')
  await page.getByRole('button',{name:/Undo/}).click()
  await page.locator('output').filter({hasText:'0 confirmed'}).waitFor()
  assert.deepEqual(await backup(),before)
  await page.setViewportSize({width:375,height:700})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  console.log('Progress calendar, offline dictionary, edits, Undo and narrow layout passed')
}
