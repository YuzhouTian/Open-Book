import {getDomain} from 'tldts'
import {standard,type Sites,type Rule} from './learning.ts'

export const allSites=['http://*/*','https://*/*']
export const policies=['Remember by site','Manual','Automatic'] as const
export type Policy=typeof policies[number]
export function policy(data:Record<string,unknown>):Policy{
  return policies.find(p=>p===data.activation)??(data.enabled===true?'Automatic':data.enabled===false?'Manual':'Remember by site')
}
export function scope(site:string){
  const host=new URL(site).hostname
  const domain=getDomain(host,{allowPrivateDomains:true})
  // Chrome checks each requested scheme against optional_host_permissions.
  const match=(domain?'*.':'')+(domain??host)+'/*'
  return {key:'https://'+(domain??host),origins:['http://'+match,'https://'+match]}
}
// Exact rules from earlier builds retain precedence until edited.
export function ruleFor(sites:Sites,site:string):Rule{
  return sites[site]??(site&&sites[scope(site).key]||standard)
}
export function saveRule(sites:Sites,site:string,rule:Rule){
  const {key}=scope(site)
  delete sites[site]
  if(rule.activation==='manual'&&!rule.private)delete sites[key]
  else sites[key]=rule
}
export function preferred(rule:Rule){
  return rule.activation==='manual'||rule.activation==='Off'?rule.lastMode??'Adaptive':rule.activation
}
export function startup(setting:Policy,rule:Rule){
  if(setting==='Manual'||rule.activation==='Off'||setting==='Remember by site'&&rule.activation==='manual')return 'Off'
  return preferred(rule)
}
