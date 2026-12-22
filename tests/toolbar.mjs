import {chromium} from 'playwright'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const ext=path.resolve('dist')
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext,'--window-size=980,840'],viewport:null})
try{
 const p=ctx.pages()[0]
 const html=await readFile('tests/sample.html','utf8')
 await p.route('https://fixture.test/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html.replace('<html lang="zh">','<html lang="zh"><title>Open Book toolbar trial</title>')}))
 await p.goto('https://fixture.test/')
 console.log('Waiting for Full Pinyin via toolbar')
 await p.locator('#article[data-openbook-space-01]').waitFor({timeout:240000})
 await p.waitForTimeout(500)
 await p.screenshot({path:'results/toolbar.png'})
 console.log('Full Pinyin active')
 if(process.argv.includes('--clipboard')){
   await p.locator('#article').click()
   const expected=await p.locator('#article').innerText()
   await p.evaluate(()=>{
     const r=new Range(); r.selectNodeContents(document.querySelector('#article'))
     getSelection().removeAllRanges(); getSelection().addRange(r)
   })
   await p.keyboard.press('Control+c')
   await p.evaluate(()=>{const t=document.createElement('textarea');document.body.prepend(t);t.focus()})
   await p.keyboard.press('Control+v')
   const equal=await p.locator('textarea').inputValue()===expected
   assert.ok(equal,'Clipboard plain text mismatch')
   console.log('Plain text paste passed',expected.length)
 }
 await p.reload()
 assert.equal(await p.locator('open-book-layer').count(),0)
 console.log('Reload cleared hints')
}finally{await ctx.close()}

