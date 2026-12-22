// Run the shared modules in Firefox independently of the Chrome-only manifest.
import assert from 'node:assert/strict'
import path from 'node:path'
import {build} from 'esbuild'
import {chromium,firefox} from 'playwright'

async function chromeExports(){
  const ext=path.resolve('dist')
  const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,
    args:['--disable-extensions-except='+ext,'--load-extension='+ext]})
  try{
    const worker=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker')
    await ctx.setOffline(true)
    const ui=await ctx.newPage()
    await ui.goto('chrome-extension://'+new URL(worker.url()).host+'/popup.html')
    return await ui.evaluate(async()=>{
      async function send(type,params={}){
        const result=await chrome.runtime.sendMessage({type,...params})
        if(result.error)throw Error(result.error)
        return result.value
      }
      const snapshots=[]
      async function capture(){
        const {data}=await send('export',{includeSites:false})
        const {counts}=await send('profile')
        snapshots.push({data,counts})
      }
      await send('mark',{key:'行 háng',state:'known'})
      await send('mark',{key:'行 xíng',state:'learning'})
      await send('check',{key:'我 wǒ'})
      await capture()
      const {revision}=await send('profile')
      await send('calibrate',{revision,level:'Starter',script:'Traditional',assistance:'Extra',
        marks:[],assessment:{type:'assess',script:'Traditional',extra:0,selected:['我 wǒ']}})
      await capture()
      return snapshots
    })
  }finally{await ctx.close()}
}

const snapshots=await chromeExports()
assert.deepEqual(snapshots.map(s=>s.data.version),[1,2])
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),contents:`
  export {validate,totals,status} from './src/learning.ts'
  export {transact} from './src/storage.ts'
  export {defaults,drawHints} from './src/appearance.ts'
`},globalName:'reader',bundle:true,write:false})
const browser=await firefox.launch()
try{
  const page=await browser.newPage()
  await page.route('**/*',route=>route.request().url()==='https://fixture.test/'?
    route.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><canvas width="160" height="100"></canvas>'}):
    route.abort())
  async function open(){
    await page.goto('https://fixture.test/')
    await page.addScriptTag({content:outputFiles[0].text})
  }
  await open()
  for(const {data,counts} of snapshots){
    assert.equal(data.sites,undefined)
    await page.evaluate(async snapshot=>{
      const {profile}=reader.validate(snapshot)
      await reader.transact(model=>{
        model.profile=profile
        return {write:true}
      })
    },data)
    await open()
    const restored=await page.evaluate(()=>reader.transact(({profile})=>({value:{
      profile,counts:reader.totals(profile),bank:reader.status(profile,'行 háng'),
      walk:reader.status(profile,'行 xíng')
    }})))
    assert.deepEqual(restored,{profile:data.profile,counts,bank:'known',walk:'learning'})
    console.log('Firefox retained Chromium backup v'+data.version+' across page reload')
  }
  const ink=await page.evaluate(()=>{
    const ctx=document.querySelector('canvas').getContext('2d')
    function paint(hidden,position){
      ctx.clearRect(0,0,160,100)
      const hit={x:50,y:40,w:40,h:20,label:'háng',color:'#123456',hidden}
      reader.drawHints(ctx,[hit],{...reader.defaults,position},160)
      const painted=y=>ctx.getImageData(0,y,160,40).data.some(v=>v>0)
      return [painted(0),painted(60)]
    }
    return [paint(true,'above'),paint(false,'above'),paint(false,'below')]
  })
  assert.deepEqual(ink,[[false,false],[true,false],[false,true]])
  console.log('Firefox hidden, above and below Pinyin rendering passed')
}finally{await browser.close()}
