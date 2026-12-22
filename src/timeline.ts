import {totals,type Profile,today} from './learning.ts'

// Treat local calendar labels as day numbers so DST cannot shorten a range.
const day=86400000
export function timeline(profile:Profile,range:number,end=today()){
  const dates=Object.keys(profile.history).sort()
  const last=Date.parse(end)/day
  const earliest=Math.min(last,Date.parse(dates[0]??end)/day,Date.parse(profile.baseline?.date??end)/day)
  let start=range?last-range+1:earliest
  if(profile.baseline)start=Math.max(start,earliest)
  let count=totals(profile).known
  const changes:{index:number,count:number}[]=[]
  for(const date of dates.reverse()){
    const index=Date.parse(date)/day-start
    if(index<0)break
    const {net}=profile.history[date]
    if(net&&index<=last-start)changes.push({index,count})
    count-=net
  }
  if(changes.at(-1)?.index!==0)changes.push({index:0,count})
  changes.reverse()
  return {
    changes,length:last-start+1,
    dateAt:(index:number)=>new Date((start+index)*day).toISOString().slice(0,10),
    countAt:(index:number)=>changes.reduce((n,c)=>c.index<=index?c.count:n,0)
  }
}
