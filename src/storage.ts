import {initial,type Model} from './learning'
let db:Promise<IDBDatabase>|undefined
function connect(){
  return db??=new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('open-book',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('profile')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>{db=undefined;reject(req.error)}
  })
}
// One read/write transaction serialises checks, undo and replacement across tabs.
export async function transact<T>(fn:(model:Model)=>{value:T,write?:boolean,metadata?:boolean}):Promise<T>{
  const database=await connect()
  return new Promise<T>((resolve,reject)=>{
    const tx=database.transaction('profile','readwrite')
    const store=tx.objectStore('profile'),request=store.get('current')
    let result:T
    request.onsuccess=()=>{
      try{
        const m:Model=request.result??initial()
        const out=fn(m)
        result=out.value
        if(out.write)m.revision++
        if(out.write||out.metadata)store.put(m,'current')
      }catch(error){tx.abort();reject(error)}
    }
    tx.oncomplete=()=>resolve(result)
    tx.onabort=()=>reject(tx.error??Error('Write cancelled'))
  })
}
