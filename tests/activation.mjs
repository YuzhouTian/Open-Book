import assert from 'node:assert/strict'
import {policy,scope,ruleFor,saveRule,startup} from '../src/sites.ts'
const news='https://news.city.example',local='https://local.city.example'
const saved={activation:'Hover only',private:true}
const sites={}
saveRule(sites,news,saved)
assert.equal(policy({}),'Remember by site')
assert.equal(policy({enabled:true}),'Automatic')
assert.equal(policy({enabled:false}),'Manual')
assert.deepEqual(scope('https://www.bbc.com').origins,['http://*.bbc.com/*','https://*.bbc.com/*'])
assert.equal(scope('https://a.city.co.uk').key,'https://city.co.uk')
assert.notEqual(scope('https://a.github.io').key,scope('https://b.github.io').key)
assert.deepEqual(scope('http://127.0.0.1').origins,['http://127.0.0.1/*','https://127.0.0.1/*'])
assert.deepEqual(ruleFor(sites,local),saved)
assert.equal(ruleFor(sites,'https://feed.circle.example').private,false)
assert.equal(startup('Manual',saved),'Off')
assert.equal(startup('Automatic',{activation:'Off',private:true}),'Off')
assert.equal(startup('Remember by site',ruleFor(sites,local)),'Hover only')
assert.equal(ruleFor({...sites,[news]:{activation:'Off',private:false}},news).activation,'Off')

export async function activationTest({ctx,ui,send,base}){
  const settings=await ctx.newPage()
  settings.setDefaultTimeout(5000)
  await settings.goto(base+'/progress.html?general')
  await settings.getByLabel('Activation').selectOption('Remember by site')
  await settings.getByLabel('Theme').selectOption('Dark')
  await ui.locator('html.dark').waitFor()
  await settings.getByLabel('Theme').selectOption('Light')
  await ui.locator('html.dark').waitFor({state:'detached'})
  await settings.emulateMedia({colorScheme:'dark'})
  await settings.getByLabel('Theme').selectOption('Browser')
  await settings.locator('html.dark').waitFor()
  await settings.screenshot({path:'results/general.png',fullPage:true})
  await settings.evaluate(()=>{chrome.permissions.request=async ({origins})=>{
    window.requested=origins
    return false
  }})
  await settings.getByLabel('Activation').selectOption('Automatic')
  await settings.getByRole('alert').waitFor()
  assert.deepEqual(await settings.evaluate(()=>window.requested),['http://*/*','https://*/*'])
  assert.equal(await settings.getByLabel('Activation').inputValue(),'Remember by site')
  await ctx.route('https://**.example/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<p>中国</p>'}))
  const visit=async url=>{
    const page=await ctx.newPage()
    await page.goto(url)
    await page.waitForTimeout(300)
    return page
  }
  const layer=p=>p.locator('open-book-layer')
  // Only the exact HTTP host is pre-granted, so the site switch must request access.
  await ctx.route('http://second.test/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<p>中国</p>'}))
  const partial=await visit('http://second.test/')
  await ui.reload()
  await ui.evaluate(()=>{chrome.permissions.request=async ({origins})=>{
    window.requested=origins
    return false
  }})
  await ui.getByRole('switch').click()
  await ui.getByText(/Site access declined/).waitFor()
  assert.deepEqual(await ui.evaluate(()=>window.requested),['http://*.second.test/*','https://*.second.test/*'])
  assert.equal((await send('profile',{site:'http://second.test'})).rule.activation,'manual')
  assert.equal(await layer(partial).count(),0)
  const first=await visit(news)
  assert.equal(await layer(first).count(),0)
  await ui.reload()
  await ui.getByRole('switch').click()
  await ui.getByRole('button',{name:/^Hover only/}).click()
  await ui.locator('button[aria-pressed=true]').filter({hasText:'Hover only'}).waitFor()
  await ui.getByLabel(/Private reading/).click()
  await ui.locator('input:checked').waitFor()
  await ui.getByRole('button',{name:/^Off/}).click()
  await layer(first).waitFor({state:'detached'})
  const other=await visit(local)
  await layer(other).waitFor({state:'attached',timeout:4000})
  const title=()=>ui.evaluate(async()=>{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
    return chrome.action.getTitle({tabId:tab.id})
  })
  assert.match(await title(),/Hover only/)
  assert.equal((await send('profile',{site:local})).rule.private,true)
  await send('level',{level:'Everyday'})
  assert.equal(await layer(first).count(),0)
  await send('site',{site:'https://ungranted.example',rule:saved})
  assert.equal(await layer(await visit('https://ungranted.example')).count(),0)
  await settings.getByLabel('Activation').selectOption('Manual')
  await layer(other).waitFor({state:'detached',timeout:4000})
  const manual=await visit(news)
  assert.equal(await layer(manual).count(),0)
  await ui.reload()
  await ui.getByRole('switch').click()
  await layer(manual).waitFor({state:'attached',timeout:4000})
  assert.match(await title(),/Hover only/)
  await manual.reload()
  await manual.waitForTimeout(350)
  assert.equal(await layer(manual).count(),0)
  console.log('Themes, denied broad access, remembered subdomains, private rules, active indicator, separate grants, pauses and manual startup passed')
}
