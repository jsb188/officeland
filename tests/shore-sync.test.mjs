import test from 'node:test'
import assert from 'node:assert/strict'
import {watchSync} from '../extension/shore-sync.js'

function companion(office){
  const listeners=new Set(),messages=[],updates=[],casts=[]
  const api={
    runtime:{async sendMessage(message){messages.push(message)}},
    storage:{
      local:{async get(){return {office:await office}}},
      onChanged:{addListener:f=>listeners.add(f),removeListener:f=>listeners.delete(f)}
    }
  }
  const sync=watchSync(update=>updates.push(update),api,cast=>casts.push(cast))
  function emit(value,area='local'){
    for(const f of listeners)f({office:{newValue:value}},area)
  }
  return {...sync,emit,messages,updates,listeners,casts}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve))
const live={revision:3,connected:true,workers:[
  {team:'codex',agent:{project:'Secret'}},{team:'codex',agent:null},
  {team:'claude',agent:{id:'1'}},{team:'claude',agent:{id:'2'}},
]}

test('tabs receive the same harvest clock alongside their routes without session names',async()=>{
  const orchard={started:1040,next:9512,picked:{42:2761},turn:1}
  const c=companion({...live,orchard})
  await flush()
  assert.deepEqual(c.casts[0].orchard,orchard)
  assert.equal(JSON.stringify(c.casts[0]).includes('Secret'),false)
  c.dispose()
})

test('preview has no simulated live connection',()=>{
  const updates=[],casts=[]
  const sync=watchSync(data=>updates.push(data),{},cast=>casts.push(cast))
  sync.reconnect()
  sync.dispose()
  assert.deepEqual(updates,[{status:'preview',codex:0,claude:0,error:''}])
  assert.deepEqual(casts,[null])
})

test('the first cast waits for storage, including a new install or failed read',async()=>{
  let resolve
  const c=companion(new Promise(done=>{resolve=done}))
  await flush()
  assert.deepEqual(c.casts,[])
  c.emit(live)
  resolve(undefined)
  await flush()
  assert.equal(c.casts.length,1)
  assert.equal(c.casts[0].workers.length,4)
  c.dispose()
  for(const fails of [false,true]){
    const fresh=companion(fails?Promise.reject(new Error('unavailable')):undefined)
    await flush()
    assert.deepEqual(fresh.casts,[null])
    fresh.dispose()
  }
})

test('the cast receives activity changes even when counts stay fixed',async()=>{
  const office=(revision,activity)=>({revision,connected:true,layout:'shore1',workers:[
    {team:'claude',index:1,seed:28,motion:{end:333},agent:{activity,since:123,id:'hidden',project:'private'}},
  ]})
  const c=companion(office(1,'coding'))
  await flush()
  c.emit(office(3,'thinking'))
  c.emit(office(2,'testing'))
  c.dispose()
  c.emit(office(4,'approval'))
  assert.deepEqual(c.updates.map(s=>s.status),['checking','live'])
  assert.deepEqual(c.casts,['coding','thinking'].map(activity=>({
    layout:'shore1',workers:[{team:'claude',index:1,seed:28,motion:{end:333},agent:{activity,since:123}}],
  })))
})

test('only active counts are shared and a late read cannot replace a newer update',async()=>{
  const c=companion({revision:1,connected:false})
  c.emit(live)
  await flush()
  c.emit({...live,revision:2,connected:false})
  c.emit({...live,revision:4,connected:false},'sync')
  c.emit({...live,revision:4})
  assert.deepEqual(c.updates.map(s=>s.status),['checking','live'])
  assert.deepEqual(c.updates.at(-1),{status:'live',codex:1,claude:2,error:''})
  c.emit({...live,revision:5,connected:false,error:'Companion unavailable'})
  assert.deepEqual(c.updates.at(-1),{status:'offline',codex:0,claude:0,error:'Companion unavailable'})
  c.dispose()
  assert.equal(c.listeners.size,0)
})

test('reconnect settles even if the same failure is not broadcast twice',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const c=companion({revision:1,connected:false,error:'Host missing'})
  await flush()
  assert.equal(c.updates.at(-1).status,'offline')
  c.reconnect()
  assert.equal(c.updates.at(-1).status,'checking')
  t.mock.timers.tick(2000)
  assert.equal(c.updates.at(-1).error,'Host missing')
  c.reconnect()
  c.emit(live)
  t.mock.timers.tick(2000)
  assert.equal(c.updates.at(-1).status,'live')
  assert.deepEqual(c.messages,Array(3).fill({type:'connect'}))
  c.dispose()
})
