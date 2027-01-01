import { currentLayout, initial, reconcile, shelter, teams, forage } from './wild-routine.js'

const host = 'com.officespace.agents'
let connection, retry, stale
let office
const statuses = new Set(['working','thinking','coding','reading','approval','testing'])

// Serialize all writes, including the initial read on MV3 worker wakeup.
let pending = chrome.storage.local.get('office').then(result => {
  office = result.office ? currentLayout(result.office) : {...initial(), connected:false, revision:0}
})
function update(change) {
  pending = pending.then(async () => {
    const next = change(office)
    if (!next) return
    office = {...next, revision:office.revision+1}
    await chrome.storage.local.set({office})
  }).catch(error => console.error('Cannot sync the office',error))
}

function disconnect(port) {
  const problem = chrome.runtime.lastError?.message
  if (port !== connection) return
  connection = null
  const lastError = problem || 'Companion disconnected'
  update(old=> old.connected || old.error!==lastError ?
    {...old,connected:false,error:lastError} : null)
  // A brief helper restart must not send everyone home.
  stale ??= setTimeout(()=>{
    stale = null
    update(old=>!old.connected && old.workers.some(w=>w.agent) ?
      {...old,...reconcile(old,[],Date.now(),{celebrate:false})}:null)
  }, 9000)
  clearTimeout(retry)
  retry = setTimeout(connect,office?.connected ? 1000 : 15000)
}
function connect() {
  if (connection) return
  clearTimeout(retry)
  const port = chrome.runtime.connectNative(host)
  connection = port
  port.onDisconnect.addListener(()=>disconnect(port))
  port.onMessage.addListener(msg=>{
    if (port!==connection || msg?.type!=='snapshot' || !Array.isArray(msg.agents)) return
    clearTimeout(stale)
    stale = null
    const agents = msg.agents.filter(a=>teams.includes(a?.team) && typeof a.id==='string')
      .map(a=>({team:a.team,id:a.id,project:String(a.project || 'Local').slice(0,64),
        activity:statuses.has(a.activity)?a.activity:'working',
        since:Number.isFinite(a.since)?a.since:Date.now()}))
    update(old=>({...reconcile(old,agents,Date.now(),{celebrate:old.connected}),connected:true}))
  })
}
chrome.runtime.onMessage.addListener(message=>{
  if(message?.type==='connect') connect()
  if(message?.type==='forage'){
    update(old=>{
      const next=forage(old,Date.now(),message)
      return next===old?null:next
    })
  }
  // One clock and one set of paths for all open tabs, even when several
  // notice the first drop of rain at the same time.
  if(message?.type==='shelter' && typeof message.raining==='boolean'){
    update(old=>{
      const next=shelter(old,message.raining,Date.now(),message.lighting)
      return next===old ? null : next
    })
  }
})
chrome.runtime.onStartup.addListener(connect)
chrome.runtime.onInstalled.addListener(connect)
chrome.action.onClicked.addListener(()=>chrome.tabs.create({}))
chrome.alarms.onAlarm.addListener(({name})=>{if(name==='reconnect')connect()})
chrome.alarms.create('reconnect',{periodInMinutes:1})
connect()
