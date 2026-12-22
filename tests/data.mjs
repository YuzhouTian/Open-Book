import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {initial,validate,change,today} from '../src/learning.ts'
import {reminderDue,reset} from '../src/data.ts'
import {timeline} from '../src/timeline.ts'

const m=initial()
m.reminder={date:'2024-01-31',exported:0}
assert.equal(reminderDue(m,'2024-03-01'),false)
m.revision++
assert.equal(reminderDue(m,'2024-02-28'),false)
assert.equal(reminderDue(m,'2024-02-29'),true)
m.reminder.date='2025-12-31'
assert.equal(reminderDue(m,'2026-01-30'),false)
assert.equal(reminderDue(m,'2026-01-31'),true)
assert.throws(()=>reset(m,'unknown',1))
assert.throws(()=>reset(m,'everything',0))
const key='我 wǒ'
const other='你 nǐ'
const old={version:1,date:'2024-01-01',profile:{level:'Everyday',
  records:{[key]:{checks:2,partial:2},[other]:{state:'known',checks:0,partial:0}},
  history:{'2024-01-01':{net:1,lookups:2,checks:{[key]:2}}}}}
m.profile=structuredClone(validate(old).profile)
reset(m,'history',1)
assert.equal(timeline(m.profile,30).length,1)
assert.equal(timeline(m.profile,30).countAt(0),1)
change(m,{type:'check',key},false)
assert.equal(m.profile.records[key].state,'restored')
validate({...old,profile:m.profile,date:today()})
const invalid=structuredClone(m.profile)
invalid.baseline.checks[key]++
assert.throws(()=>validate({...old,profile:invalid}))
reset(m,'history',1)
assert.equal(m.profile.baseline.checks[key],3)
m.profile.baseline.date='2024-02-01'
m.profile.history={'2024-02-03':{net:-1,checks:{},lookups:0}}
for(const range of [7,30,0]){
  const chart=timeline(m.profile,range,'2024-02-04')
  assert.equal(chart.dateAt(0),'2024-02-01')
  assert.deepEqual([0,1,2,3].map(chart.countAt),[2,2,1,1])
}

export async function dataTest({ctx,base,backup,profile,send,ui,open,mode}){
  const restore=async data=>send('restore',{data,revision:(await profile()).revision})
  await restore(old)
  assert.equal((await profile()).assistance,'Balanced')
  const page=await open()
  await mode('Off')
  await send('correct',{revision:(await profile()).revision,word:'好学',choices:['hào',null]})
  await send('site',{rule:{activation:'Hover only',private:true}})
  await send('assistance',{assistance:'Light'})
  const pref=await backup(true)
  pref.profile.script='Traditional'
  pref.profile.appearance={size:14,color:'auto',opacity:100,position:'below'}
  await restore(pref)
  const p=await ctx.newPage()
  p.setDefaultTimeout(5000)
  await p.goto(base+'/backup.html')
  const click=name=>p.getByRole('button',{name,exact:true}).click()
  const dialog=p.getByRole('dialog')
  const toggle=p.getByLabel(/Remind me monthly/)
  await toggle.click()
  await p.locator('input:checked').waitFor()
  assert.equal((await profile()).reminders,true)
  // Move only this disposable profile's local reminder date back one year.
  async function age(){
    await ui.evaluate(async()=>{
      await new Promise((resolve,reject)=>{
        const open=indexedDB.open('open-book')
        open.onsuccess=()=>{
          const db=open.result,tx=db.transaction('profile','readwrite'),store=tx.objectStore('profile')
          const r=store.get('current')
          r.onsuccess=()=>{const m=r.result;m.reminder.date='2000-01-01';store.put(m,'current')}
          tx.oncomplete=()=>{db.close();resolve()}
          tx.onabort=()=>reject(tx.error)
        }
      })
    })
  }
  await age()
  await ui.reload()
  await ui.getByText('Dismiss for a month').click()
  await ui.getByText('Dismiss for a month').waitFor({state:'detached'})
  assert.equal((await profile()).remind,false)
  for(const name of ['Clear history','Reset learning','Reset everything']){
    await click(name)
    await dialog.waitFor()
    await click('Cancel')
    assert.deepEqual(await backup(true),pref)
  }
  await click('Reset everything')
  await send('level',{level:'Regular'})
  await click('Confirm reset everything')
  await p.getByText(/Progress changed/).waitFor()
  assert.equal((await profile()).level,'Regular')
  await restore(pref)
  await click('Clear history')
  await dialog.waitFor()
  await p.screenshot({path:'results/history-confirm.png'})
  const [file]=await Promise.all([p.waitForEvent('download'),click('Download backup first')])
  assert.deepEqual(JSON.parse(await readFile(await file.path(),'utf8')),await backup())
  await dialog.getByText(/Download requested/).waitFor()
  await age()
  assert.equal((await profile()).remind,false)
  await click('Confirm clear history')
  await dialog.waitFor({state:'hidden'})
  const cleared=await backup(true)
  assert.deepEqual(cleared.profile.records,pref.profile.records)
  assert.deepEqual(cleared.profile.history,{})
  assert.equal((await profile()).remind,true)
  validate(cleared)
  await restore(cleared)
  await send('site',{rule:{activation:'Adaptive',private:false}})
  await send('check',{key})
  assert.equal((await profile()).records[key].state,'restored')
  assert.equal((await profile()).counts.checks,3)
  await click('Reset learning')
  await click('Confirm reset learning')
  await dialog.waitFor({state:'hidden'})
  const fresh=await backup(true)
  assert.deepEqual(fresh.profile.records,{})
  assert.equal(fresh.profile.level,'Starter')
  for(const k of ['corrections','script','appearance','assistance'])assert.deepEqual(fresh.profile[k],pref.profile[k])
  assert.equal((await profile()).reminders,true)
  assert.equal((await profile()).rule.activation,'Adaptive')
  // Abort after IndexedDB has queued the replacement, before committing it.
  await ctx.serviceWorkers()[0].evaluate(()=>{
    const original=IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put=function(...args){
      IDBObjectStore.prototype.put=original
      const request=original.apply(this,args)
      this.transaction.abort()
      return request
    }
  })
  await assert.rejects(restore(pref))
  assert.deepEqual(await backup(true),fresh)
  await restore(pref)
  // With the default activation policy there is no storage change to wake readers.
  await ui.evaluate(()=>chrome.storage.local.remove('activation'))
  const active=await ctx.newPage()
  await active.goto('https://fixture.test/active')
  await active.locator('open-book-layer').waitFor({state:'attached',timeout:5000})
  await p.bringToFront()
  const grants=await ui.evaluate(()=>chrome.permissions.getAll())
  await ui.evaluate(()=>chrome.storage.local.set({theme:'Dark'}))
  await click('Reset everything')
  await click('Confirm reset everything')
  await dialog.waitFor({state:'hidden'})
  assert.deepEqual((await backup(true)).profile,initial().profile)
  assert.deepEqual((await backup(true)).sites,{})
  assert.equal((await profile()).reminders,false)
  assert.deepEqual(await ui.evaluate(()=>chrome.storage.local.get(['theme','activation','enabled'])),{})
  assert.deepEqual(await ui.evaluate(()=>chrome.permissions.getAll()),grants)
  await active.locator('open-book-layer').waitFor({state:'detached',timeout:5000})
  assert.equal(await page.locator('open-book-layer').count(),0)
  console.log('Legacy restore, monthly reminder, export, cancel, stale and confirmed resets, counters, rollback and privacy passed')
}
