import {chromium} from 'playwright'
import {cp,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
export async function trial(name,urls){
  const ext=path.resolve('results/test-'+name)
  await cp('dist',ext,{recursive:true})
  const manifest=JSON.parse(await readFile(ext+'/manifest.json','utf8'))
  manifest.host_permissions=urls.map(url=>new URL(url).origin+'/*')
  await writeFile(ext+'/manifest.json',JSON.stringify(manifest))
  const browser=await chromium.launchPersistentContext('',{channel:'chromium',locale:'zh-CN',
    args:['--disable-extensions-except='+ext,'--load-extension='+ext],viewport:{width:1200,height:850}})
  const worker=browser.serviceWorkers()[0]??await browser.waitForEvent('serviceworker')
  const control=await browser.newPage()
  await control.goto('chrome-extension://'+new URL(worker.url()).host+'/popup.html')
  async function mode(choice){
    return control.evaluate(async choice=>{
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
      const target={tabId:tab.id}
      if(choice!=='Off')await chrome.scripting.executeScript({target,files:['reader.js']})
      const [reply]=await chrome.scripting.executeScript({target,func:m=>window.openBookTrial?.(m),args:[choice]})
      return reply.result
    },choice)
  }
  return {browser,mode}
}
