import {chromium} from 'playwright'
import path from 'node:path'
const ext=path.resolve('dist')
const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:false,args:['--disable-extensions-except='+ext,'--load-extension='+ext,'--window-size=1230,900'],viewport:null})
const p=ctx.pages()[0]
try{
 await p.goto('https://zh.wikipedia.org/wiki/中国',{waitUntil:'domcontentloaded',timeout:45000})
 await p.waitForFunction(()=>Array.from(document.querySelectorAll('.mw-parser-output p')).some(e=>e.innerText?.includes('中国')&&e.innerText.length>60))
 await p.evaluate(()=>document.fonts.ready)
 const para=await p.evaluateHandle(()=>Array.from(document.querySelectorAll('.mw-parser-output p')).find(e=>e.innerText?.includes('中国')&&e.innerText.length>60))
 await para.evaluate(e=>window.scrollBy(0,e.getBoundingClientRect().top-180))
 const measure=()=>para.evaluate(e=>{
   const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),r=new Range(),xs=[]
   while(w.nextNode()){
     const n=w.currentNode
     for(let i=0;i<n.length;i++)if(/\p{Script=Han}/u.test(n.data[i])){
       r.setStart(n,i);r.setEnd(n,i+1);xs.push(r.getBoundingClientRect().x)
     }
   }
   return {xs,h:e.offsetHeight}
 })
 const before=await measure()
 console.log('Ready',await p.title(),before.xs.length)
 await p.waitForFunction(()=>document.querySelector('open-book-layer'),null,{timeout:0})
 await p.waitForTimeout(450)
 const after=await measure()
 const painted=await p.evaluate(()=>{
   const c=document.querySelector('open-book-layer')?.shadowRoot?.querySelector('canvas')
   return !!c&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x)
 })
 console.log({painted,heights:[before.h,after.h],sameCount:before.xs.length===after.xs.length,shifted:before.xs.filter((x,i)=>Math.abs(x-after.xs[i])>1).length})
} catch(e){if(!p.isClosed())console.log(e.message.split('\n')[0])}
if(!p.isClosed())await new Promise(resolve=>p.once('close',resolve))
await ctx.close()

