import assert from 'node:assert/strict'
import {defaults,drawHints,hintColor} from '../src/appearance.ts'
import {initial,validate,today,change} from '../src/learning.ts'

const custom={size:16,position:'below',opacity:60,color:'#dd3366'}
const m=initial()
const snapshot={date:today(),version:1,profile:m.profile}
validate(snapshot)
const act=value=>change(m,{type:'appearance',value,previous:defaults},false)
for(const invalid of [{size:7},{size:18.5},{opacity:0},{opacity:101},{position:'left'},{color:'red'},{site:'x'}]){
  const appearance={...custom,...invalid}
  assert.throws(()=>act(appearance))
  assert.throws(()=>validate({...snapshot,profile:{...m.profile,appearance}}))
}
act(custom)
assert.throws(()=>act(defaults),/another tab/)
validate(snapshot)
assert.equal(hintColor(defaults,'rgb(255, 255, 255)'),'#c2c7cb')
const labels=[0,1,2].map((i)=>({x:50+i*14,y:60,w:14,h:18,label:i===2?'ā':'zhuāng',hidden:false,color:'black'}))
labels[2].x=180
drawHints({measureText:s=>({width:s.length*9}),fillText(){}},labels,custom,270)
assert.ok(!labels[0].ink&&!labels[1].ink)
assert.match(labels[2].ink.font,/^16px/)
assert.equal(labels[2].ink.top,78)

export async function appearanceTest({ctx,ui,open,mode,profile,backup,send}){
  const p=await open()
  await mode('Off')
  const original=await p.locator('p').boundingBox()
  await mode('Full Pinyin')
  const sample=()=>p.evaluate(()=>{
    const c=document.querySelector('open-book-layer').shadowRoot.querySelector('canvas')
    const rect=c.getBoundingClientRect(),d=devicePixelRatio
    const range=new Range()
    range.selectNodeContents(document.querySelector('p'))
    const b=range.getBoundingClientRect()
    const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let above=0,below=0,alpha=0,rgb
    for(let i=3;i<data.length;i+=4)if(data[i]){
      const y=rect.top+Math.floor(i/4/c.width)/d
      if(y<b.top)above++
      if(y>=b.bottom)below++
      if(data[i]>alpha){alpha=data[i];rgb=[...data.slice(i-3,i)]}
    }
    return {above,below,alpha,rgb,x:b.x+b.width/2,y:b.bottom+8}
  })
  const before=await backup()
  assert.ok((await sample()).above)
  await p.locator('body').evaluate(b=>{b.style.background='#172224';b.style.color='white'})
  await p.waitForTimeout(250)
  assert.ok((await sample()).rgb[0]>170,'Auto grey lightens with page text')
  const opening=ctx.waitForEvent('page',{timeout:5000})
  await ui.getByRole('link',{name:'Reading settings'}).click()
  const page=await opening
  page.setDefaultTimeout(5000)
  const button=name=>page.getByRole('button',{name,exact:true})
  const size=page.getByRole('combobox',{name:'Size',exact:true})
  await size.selectOption('18')
  await button('Discard changes').click()
  assert.equal(await size.inputValue(),'10')
  await size.selectOption('16')
  await page.getByLabel('Position').selectOption('below')
  await page.getByLabel('Custom colour').fill(custom.color)
  await page.getByLabel('Opacity').fill('60')
  await button('Dark page').click()
  await page.screenshot({path:'results/appearance.png',fullPage:true})
  assert.deepEqual(await backup(),before)
  await button('Save settings').click()
  await page.getByRole('status').waitFor()
  await p.bringToFront()
  await p.waitForTimeout(350)
  const painted=await sample()
  assert.ok(painted.below>0&&!painted.above)
  assert.ok(painted.alpha>100&&painted.alpha<=154)
  assert.ok(painted.rgb[0]>190&&painted.rgb[1]<75)
  assert.deepEqual((await backup()).profile,{...before.profile,appearance:custom})
  await p.mouse.click(painted.x,painted.y)
  await p.waitForTimeout(350)
  assert.equal((await profile()).records['我 wǒ'].state,'learning')
  await mode('Adaptive')
  await p.mouse.click(painted.x,painted.y)
  await p.mouse.move(2,2)
  await p.waitForTimeout(350)
  assert.equal((await profile()).records['我 wǒ'].state,'known')
  assert.equal((await sample()).below,0)
  await p.mouse.move(painted.x,painted.y)
  await p.waitForTimeout(300)
  assert.ok(await p.evaluate(()=>{
    const c=document.querySelector('open-book-layer').shadowRoot.querySelectorAll('canvas')[1]
    return c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)
  }))
  await p.mouse.move(2,2)
  await mode('Off')
  assert.deepEqual(await p.locator('p').boundingBox(),original)
  assert.equal(await p.locator('[data-openbook-space-01],open-book-layer').count(),0)
  await ui.reload()
  await ui.getByLabel('Pinyin size').selectOption('14')
  await ui.waitForTimeout(250)
  assert.deepEqual((await profile()).appearance,{...custom,size:14})
  await button('Reset appearance').click()
  await button('Save settings').click()
  await page.getByRole('alert').filter({hasText:'another tab'}).waitFor()
  await page.reload()
  await button('Reset appearance').click()
  await button('Save settings').click()
  await page.getByRole('status').waitFor()
  assert.equal((await profile()).appearance,undefined)
  await send('restore',{revision:(await profile()).revision,data:{...before,profile:{...before.profile,appearance:custom}}})
  assert.deepEqual((await profile()).appearance,custom)
  console.log('Live preview, dark grey, custom ink, below clicks, stale settings, Off and restore passed')
}
