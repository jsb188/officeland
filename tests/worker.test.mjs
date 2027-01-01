import {test} from 'node:test'
import assert from 'node:assert/strict'
import {frame} from '../extension/wild-routine.js'

function event() {
  const listeners=[]
  return {addListener(fn){listeners.push(fn)}, send(...args){listeners.forEach(fn=>fn(...args))}}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve))

test('one native connection feeds every tab and persists through background worker restarts',async t=>{
  const ports=[]
  const data={}
  const changes=[]
  const session=()=>{
    globalThis.chrome={
      runtime:{
        connectNative(name){
          assert.equal(name,'com.officespace.agents')
          const port={onDisconnect:event(),onMessage:event()}
          ports.push(port)
          return port
        },
        onMessage:event(),onInstalled:event(),onStartup:event(),
      },
      alarms:{onAlarm:event(),create(){}},
      action:{onClicked:event()},
      storage:{local:{
        async get(){return structuredClone(data)},
        async set(changeset){
          await Promise.resolve()
          Object.assign(data,structuredClone(changeset))
          changes.push(data.office)
        }
      }}
    }
  }
  t.after(()=>delete globalThis.chrome)
  session()
  await import('../extension/worker.js?initial')
  const openTab=()=>chrome.runtime.onMessage.send({type:'connect'})
  openTab()
  openTab()
  chrome.alarms.onAlarm.send({name:'reconnect'})
  assert.equal(ports.length,1)
  const start=Date.now()
  const agents=Array.from({length:13},(_,i)=>({team:'codex',id:String(i),activity:'reading',since:start,project:'Somewhere',unused:'test'}))
  const update=list=>ports.at(-1).onMessage.send({type:'snapshot',agents:list})
  update(agents)
  update([...agents].reverse())
  await flush()
  assert.equal(changes.length,2)
  assert.equal(data.office.revision,2)
  assert.equal(data.office.workers.length,23)
  assert.ok(!JSON.stringify(data.office).includes('unused'))
  const original=frame(data.office,start+500)
  session()
  await import('../extension/worker.js?restart')
  update(agents)
  await flush()
  assert.deepEqual(frame(data.office,start+500),original)
  ports.at(-1).onDisconnect.send()
  await flush()
  assert.equal(data.office.connected,false)
  openTab()
  update(agents)
  await flush()
  assert.equal(data.office.connected,true)
  assert.deepEqual(frame(data.office,start+500),original)
  update([])
  await flush()
  assert.equal(frame(data.office,start+60000).length,20)
  assert.equal(data.office.workers.filter(w=>w.agent).length,0)

  // Several open tabs notice the same shower. Persist its reroutes once.
  const revision=data.office.revision
  chrome.runtime.onMessage.send({type:'shelter',raining:true})
  chrome.runtime.onMessage.send({type:'shelter',raining:true})
  await flush()
  assert.equal(data.office.revision,revision+1)
  assert.equal(data.office.raining,true)
  // A shower mid-walk between the villa and the far west can take
  // just over a minute to clear the last resident from the trail.
  const shelteredAt=Math.max(...data.office.workers.map(w=>w.motion.end))
  assert.ok(frame(data.office,shelteredAt).every(w=>w.place))
  chrome.runtime.onMessage.send({type:'shelter',raining:false})
  await flush()
  assert.equal(data.office.revision,revision+2)
  assert.equal(data.office.raining,false)

  // Two tabs can request the same fruit, or different fruit on one tree.
  const pick=fruitId=>chrome.runtime.onMessage.send({type:'forage',fruitId})
  pick(1007)
  pick(1007)
  pick(2007)
  await flush()
  const {orchard,workers}=data.office
  assert.equal(data.office.revision,revision+3)
  const pickers=workers.filter(w=>w.outing)
  assert.equal(pickers.length,1)
  assert.equal(pickers[0].outing.tree,7)
  assert.equal(pickers[0].outing.fruitId,1007)
  assert.ok(orchard.picked[1007]>Date.now())
  assert.deepEqual(Object.keys(orchard.picked),['1007'])
  session()
  await import('../extension/worker.js?fruit')
  pick(1007)
  update([])
  await flush()
  assert.equal(data.office.revision,revision+4)
  assert.deepEqual(data.office.orchard,orchard)
  assert.deepEqual(data.office.workers,workers)
})
