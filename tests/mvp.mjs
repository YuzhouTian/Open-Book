import {setupTest,openSetup,calibrationTest} from './setup.mjs'
import {chromium} from 'playwright'
import {assess,estimates} from '../src/vocabulary.ts'
import {cp,readFile,writeFile,mkdtemp} from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
const tmp=await mkdtemp(path.join(os.tmpdir(),'openbook-mvp-'))
const ext=path.resolve('results/test-mvp')
await cp('dist',ext,{recursive:true})
const manifest=JSON.parse(await readFile(ext+'/manifest.json','utf8'))
assert.deepEqual(manifest.permissions,['activeTab','scripting','storage'])
assert.deepEqual(manifest.optional_host_permissions,['http://*/*','https://*/*'])
manifest.host_permissions=['*://*.fixture.test/*','http://second.test/*','*://*.city.example/*']
await writeFile(ext+'/manifest.json',JSON.stringify(manifest))
const site='https://fixture.test'
const user=path.join(tmp,'reader1')
const key='我 wǒ'
const launch=async dir=>{
  const ctx=await chromium.launchPersistentContext(dir,{channel:'chromium',headless:true,
    args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-extensions-except='+ext,'--load-extension='+ext],viewport:{width:900,height:660}})
  const worker=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker')
  const base=new URL(worker.url()).origin.replace('null','chrome-extension://'+new URL(worker.url()).host)
  await ctx.setOffline(true)
  await ctx.route(site+'/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><style>body{padding:50px}p{font:28px/1.5 Arial}</style><p>我</p><input value="private fixture text">' }))
  const ui=await ctx.newPage()
  await ui.goto(base+'/popup.html')
  await ui.waitForFunction(async()=>!!(await chrome.storage.local.get('setupOffered')).setupOffered)
  ui.setDefaultTimeout(4000)
  await ui.getByLabel('Starting level').waitFor()
  await ui.evaluate(()=>chrome.storage.local.set({activation:'Automatic'}))
  await ui.waitForFunction(async()=>!!(await chrome.scripting.getRegisteredContentScripts()).length)
  const send=async(type,extra={})=>ui.evaluate(async msg=>{
    const r=await chrome.runtime.sendMessage(msg)
    if(r.error)throw Error(r.error)
    return r.value
  },{type,site,...extra})
  const profile=()=>send('profile')
  const backup=(includeSites=false)=>send('backup',{includeSites})
  const open=async()=>{
    const p=await ctx.newPage()
    await p.goto(site+'/trial')
    await p.bringToFront()
    await ui.reload()
    await ui.getByLabel('Starting level').waitFor()
    await ui.waitForTimeout(100)
    return p
  }
  const mode=async name=>{
    await ui.getByRole('button',{name:new RegExp('^'+name)}).click()
    await ui.locator('button[aria-pressed=true]').filter({hasText:name}).waitFor()
    await ui.waitForTimeout(450)
  }
  return {ctx,ui,base,send,profile,backup,open,mode}
}
const ink=async p=>p.evaluate(()=>{
 const c=document.querySelector('open-book-layer')?.shadowRoot.querySelector('canvas')
 if(!c)return false
 return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)
})
async function hover(p,ms){
 await p.locator('p').hover({position:{x:12,y:30}})
 await p.waitForTimeout(ms)
}
async function leave(p){await p.mouse.move(5,5);await p.waitForTimeout(160)}
async function runCalibration(){
  const trial=await launch(path.join(tmp,'calibration'))
  try{await calibrationTest(trial,ink)}finally{await trial.ctx.close()}
}
if(process.argv.includes('--calibration')){await runCalibration();process.exit(0)}
const {dataTest}=await import('./data.mjs')
const dataDir=path.join(tmp,'data')
const dataTrial=await launch(dataDir)
try{await dataTest(dataTrial)}finally{await dataTrial.ctx.close()}
const clean=await launch(dataDir)
try{
  assert.deepEqual((await clean.backup(true)).sites,{})
  assert.deepEqual((await clean.profile()).records,{})
}finally{await clean.ctx.close()}
if(process.argv.includes('--data'))process.exit(0)
const setupDir=path.join(tmp,'setup')
const setup=await launch(setupDir)
try{await setupTest(setup)}finally{await setup.ctx.close()}
const next=await launch(setupDir)
try{
  assert.equal(next.ctx.pages().some(p=>p.url().endsWith('/setup.html')),false)
  assert.equal((await next.profile()).records['行 háng'].assessment,true)
  assert.equal((await next.backup()).version,2)
  assert.equal((await next.profile()).calibration.Simplified.length,1)
}finally{await next.ctx.close()}
if(process.argv.includes('--setup'))process.exit(0)
await runCalibration()
const {activationTest}=await import('./activation.mjs')
const activation=await launch(path.join(tmp,'activation'))
try{await activationTest(activation)}finally{await activation.ctx.close()}
if(process.argv.includes('--activation'))process.exit(0)
const {appearanceTest}=await import('./appearance.mjs')
const appearanceDir=path.join(tmp,'appearance')
const appearance=await launch(appearanceDir)
try{await appearanceTest(appearance)}finally{await appearance.ctx.close()}
const reopened=await launch(appearanceDir)
try{assert.equal((await reopened.profile()).appearance.position,'below')}finally{await reopened.ctx.close()}
if(process.argv.includes('--appearance'))process.exit(0)
const {editorTest,persistedTest}=await import('./corrections.mjs')
const correctionDir=path.join(tmp,'corrections')
const editor=await launch(correctionDir)
try{await editorTest(editor,ink)}finally{await editor.ctx.close()}
const persisted=await launch(correctionDir)
try{await persistedTest(persisted)}finally{await persisted.ctx.close()}
if(process.argv.includes('--corrections'))process.exit(0)
const {libraryTest,restartTest}=await import('./library.mjs')
const libraryDir=path.join(tmp,'library')
const library=await launch(libraryDir)
try{await libraryTest(library,ink)}finally{await library.ctx.close()}
const restarted=await launch(libraryDir)
try{await restartTest(restarted)}finally{await restarted.ctx.close()}
if(process.argv.includes('--library'))process.exit(0)
const {progressTest}=await import('./progress.mjs')
const progress=await launch(path.join(tmp,'progress'))
try{await progressTest(progress)}finally{await progress.ctx.close()}
const {practiceTest}=await import('./practice.mjs')
const practice=await launch(path.join(tmp,'practice'))
try{await practiceTest(practice)}finally{await practice.ctx.close()}
if(process.argv.includes('--practice'))process.exit(0)
const {hintRegression}=await import('./hints.mjs')
const auto=await launch(path.join(tmp,'automatic'))
try{
 const {ctx,ui,send}=auto
 const first=await ctx.newPage()
 await first.goto(site+'/article')
 const layer=p=>p.locator('open-book-layer').first()
 const active=p=>layer(p).waitFor({state:'attached',timeout:4000})
 const inactive=p=>layer(p).waitFor({state:'detached',timeout:4000})
 await active(first)
 const second=await ctx.newPage()
 await second.route('http://second.test/**',r=>r.fulfill({contentType:'text/html',body:'<p>English</p>'}))
 await second.goto('http://second.test/')
 await second.waitForTimeout(250)
 assert.equal(await layer(second).count(),0)
 await second.locator('p').evaluate(p=>p.textContent='銀行')
 await active(second)
 await ui.evaluate(()=>chrome.storage.local.set({activation:'Manual'}))
 await Promise.all([inactive(first),inactive(second)])
 await first.reload()
 await first.waitForTimeout(300)
 assert.equal(await layer(first).count(),0)
 await send('site',{rule:{activation:'Off',private:false}})
 await ui.evaluate(()=>chrome.storage.local.set({activation:'Automatic'}))
 await active(second)
 await first.reload()
 await first.waitForTimeout(300)
 assert.equal(await layer(first).count(),0)
 console.log('Automatic startup, delayed Chinese, global pause and exclusions passed')
}finally{await auto.ctx.close()}
const hints=await launch(path.join(tmp,'hints'))
try{await hintRegression(hints)}finally{await hints.ctx.close()}
if(process.argv.includes('--hints'))process.exit(0)
const a=await launch(user)
let saved
try{
 const {ui,open,mode,profile,backup,send}=a
 const p=await open()
 assert.equal((await profile()).counts.checks,0)
 await ui.getByLabel('Starting level').selectOption('Everyday')
 await ui.waitForTimeout(200)
 await mode('Adaptive')
 assert.equal((await profile()).level,'Everyday')
 await ui.setViewportSize({width:364,height:600})
 await ui.screenshot({path:'results/mvp-popup.png',fullPage:true})
 assert.equal(await ink(p),false,'estimated pair should hide')
 const baseline=(await profile()).counts.estimated
 await ui.getByLabel('Adaptive assistance').selectOption('Maximum')
 await ui.waitForTimeout(450)
 assert.equal(await ink(p),true)
 assert.equal((await profile()).counts.active,0)
 assert.equal((await profile()).counts.estimated,baseline)
 assert.equal((await backup()).profile.assistance,'Maximum')
 await ui.getByLabel('Adaptive assistance').selectOption('Balanced')
 await ui.waitForTimeout(450)
 assert.equal(await ink(p),false)
 await hover(p,400);await leave(p)
 assert.equal((await profile()).counts.checks,0)
 await hover(p,2250);await leave(p)
 assert.equal((await profile()).records[key]?.partial,1,'count once until exit')
 await hover(p,1170);await leave(p)
 assert.equal((await profile()).records[key].partial,2)
 await p.evaluate(()=>{
   document.addEventListener('keydown',event=>{
     if(event.altKey&&event.key.toLowerCase()==='k')document.body.dataset.pageShortcut='received'
   })
 })
 await hover(p,260)
 await p.keyboard.press('Alt+k')
 assert.equal(await p.locator('body').getAttribute('data-page-shortcut'),'received')
 assert.equal((await profile()).records[key].partial,2)
 const input=p.locator('input')
 await input.focus()
 await p.keyboard.press('End')
 await p.keyboard.press('Shift+K')
 assert.equal(await input.inputValue(),'private fixture textK')
 assert.equal((await profile()).records[key].partial,2)
 await input.evaluate(el=>el.blur())
 await p.keyboard.press('ShiftLeft+K')
 await leave(p)
 assert.equal((await profile()).records[key].state,'known')
 assert.equal((await profile()).records[key].partial,0)
 await ui.reload()
 await ui.getByRole('button',{name:/Undo last change/}).click()
 await ui.waitForTimeout(250)
 assert.equal((await profile()).records[key].partial,2)
 await hover(p,1200);await leave(p)
 assert.equal((await profile()).records[key].state,'restored')
 assert.ok(await ink(p),'third check restores hint')
 console.log('Timing, mark, Undo and restoration passed')
 await mode('Full Pinyin')
 await hover(p,1150);await leave(p)
 assert.equal((await profile()).counts.checks,3)
 await mode('Hover only')
 await hover(p,1200);await leave(p)
 assert.equal((await profile()).counts.checks,4)
 await ui.getByLabel(/Private reading/).click()
 await ui.locator('input[type=checkbox]:checked').waitFor()
 assert.ok((await profile()).rule.private)
 await ui.waitForTimeout(250)
 const quiet=await backup()
 await hover(p,1200);await leave(p)
 await ui.getByRole('searchbox').fill('银行')
 await ui.getByRole('searchbox').press('Enter')
 await ui.waitForTimeout(200)
 assert.deepEqual(await backup(),quiet)
 await ui.getByRole('searchbox').fill('')
 await p.keyboard.press('Shift+L')
 assert.deepEqual(await backup(),quiet,'shortcut requires a hovered reading')
 await hover(p,250);await p.keyboard.press('ShiftRight+L');await leave(p)
 assert.equal((await profile()).records[key].state,'learning')
 assert.equal((await profile()).counts.checks,4)
 await mode('Adaptive')
 await ui.getByRole('switch').click()
 await ui.waitForTimeout(400)
 assert.equal(await p.locator('open-book-layer').count(),0)
 assert.equal(await ui.getByRole('button',{name:/^Adaptive/}).isDisabled(),true)
 await ui.getByRole('switch').click()
 await ui.waitForTimeout(350)
 assert.equal(await p.locator('open-book-layer').count(),1)
 const withSites=await backup(true)
 assert.equal(withSites.sites[site].private,true)
 assert.ok(!JSON.stringify(await backup()).includes('fixture'))
 assert.ok(!JSON.stringify(withSites).includes('private fixture text'))
 console.log('Full, Hover, private reading and explicit private choice passed')
 await mode('Adaptive')
 const p2=await open()
 await p2.waitForFunction(()=>document.querySelector('open-book-layer'))
 await mode('Adaptive')
 assert.ok(await ink(p2))
 await hover(p2,270);await p2.keyboard.press('Shift+K');await leave(p2)
 await p.waitForTimeout(300)
 assert.equal(await ink(p),false,'other tab sees known')
 await mode('Off')
 assert.equal(await p2.locator('open-book-layer').count(),0)
 await send('undo')
 await p.waitForTimeout(300)
 assert.ok(await ink(p))
 assert.equal(await p2.locator('open-book-layer').count(),0)
 await send('site',{rule:{activation:'Adaptive',private:false}})
 const n=(await profile()).counts.checks
 await Promise.all(Array.from({length:8},()=>send('check',{key})))
 assert.equal((await profile()).counts.checks,n+8)
 await send('site',{rule:{activation:'Adaptive',private:true}})
 console.log('Cross-tab sync, Off isolation and simultaneous writes passed')
 saved=await backup(true)
}finally{await a.ctx.close()}
const b=await launch(user)
try{
 const {ctx,backup,base,send,profile}=b
 assert.deepEqual(await backup(true),saved)
 const page=await ctx.newPage()
 page.setDefaultTimeout(4000)
 await page.goto(base+'/backup.html')
 const [file]=await Promise.all([page.waitForEvent('download'),page.getByText('Download current backup').click()])
 const downloaded=JSON.parse(await readFile(await file.path(),'utf8'))
 assert.deepEqual(downloaded,await backup())
 const load=async data=>page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
 for(const invalid of [{...downloaded,version:2},{...downloaded,profile:{}},{...downloaded,unexpected:true},{...downloaded,profile:{...downloaded.profile,records:{[key]:{checks:-1,partial:1}}}}]){
  await load(invalid);await page.getByText(/Invalid or unsupported/).waitFor()
  assert.deepEqual(await backup(true),saved)
 }
 const replace=page.getByText('Replace my profile')
 await load(downloaded);await replace.waitFor()
 assert.ok(await replace.isDisabled())
 await page.getByLabel(/I understand/).check()
 await send('level',{level:'Regular'})
 await replace.click()
 await page.getByText(/progress changed/).waitFor()
 assert.equal((await profile()).level,'Regular')
 await load(downloaded);await replace.waitFor()
 await page.screenshot({path:'results/backup-preview.png',fullPage:true})
 await page.getByLabel(/I understand/).check()
 await replace.click()
 await page.getByText(/Restored/).waitFor()
 assert.deepEqual(await backup(true),saved)
 console.log('Restart, file download, invalid input, stale preview and confirmed restore passed')
}finally{await b.ctx.close()}
const c=await launch(path.join(tmp,'reader2'))
try{
 assert.equal((await c.profile()).counts.checks,0)
 assert.equal((await c.profile()).rule.private,false)
 assert.equal((await c.profile()).level,'Starter')
 await c.send('restore',{data:saved,revision:0})
 assert.deepEqual(await c.backup(true),saved)
 const p=await c.open()
 const {profile,mode}=c
 const ui=await openSetup(c.ui,'Take initial assessment')
 await ui.getByRole('button',{name:/Traditional/}).click()
 await ui.getByText('Start reading check').click()
 await ui.getByText('和',{exact:true}).first().click()
 assert.equal(await ui.locator('.sentence button[aria-pressed=true]').count(),2)
 await ui.getByText('Preview results').click()
 assert.equal((await profile()).script,undefined)
 await ui.getByText('Back').click()
 for(const reading of assess('Traditional',0,[]).sample){
   if(!(estimates.Traditional.get(reading)<=3)||reading==='和 hé')continue
   const ch=reading[0]
   if(ch==='行'){await ui.getByText(ch,{exact:true}).last().click();continue}
   await ui.getByText(ch,{exact:true}).first().click()
 }
 await ui.getByText('Preview results').click()
 await ui.getByText('Regular · Traditional').waitFor()
 await ui.getByText('Save assessment').click()
 await ui.getByText('Ready to read').waitFor()
 assert.equal((await profile()).records[key].state,'learning')
 assert.equal((await profile()).records['書 shū'].assessment,true)
 assert.equal((await profile()).records['书 shū'],undefined)
 const snapshot=await c.backup()
 assert.equal(snapshot.version,2)
 await c.send('restore',{data:snapshot,revision:(await profile()).revision})
 await ui.reload()
 await ui.getByRole('button',{name:/Full assessment/}).click()
 for(let i=1;i<6;i++)await ui.getByText('Next passage').click()
 ui.once('dialog',dialog=>dialog.accept())
 await ui.getByText('Preview results').click()
 await ui.getByText('Save calibration').click()
 await ui.getByText('Ready to read').waitFor()
 const updated=await profile()
 assert.equal(updated.calibration.Traditional.length,2)
 assert.equal(updated.records[key].state,'learning')
 assert.ok(Object.keys(updated.records).length>Object.keys(snapshot.profile.records).length)
 await ui.close()
 await p.bringToFront()
 await c.send('site',{rule:{activation:'manual',private:false}})
 await mode('Adaptive')
 const point=await p.locator('p').evaluate(el=>{
   const r=new Range()
   r.selectNodeContents(el)
   const box=r.getBoundingClientRect()
   return {x:box.x+box.width/2,y:box.y-8}
 })
 for(const state of ['known','learning']){
   await p.mouse.move(point.x,point.y)
   await p.waitForTimeout(300)
   await p.mouse.click(point.x,point.y)
   await leave(p)
   assert.equal((await profile()).records[key].state,state)
   assert.equal(await ink(p),state==='learning')
 }
 await c.send('undo')
 assert.equal((await profile()).records[key].state,'known')
 console.log('Separate profiles, assessment, retake, backup, Pinyin clicks and Undo passed')
}finally{await c.ctx.close()}
