import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fruitTrees} from '../extension/fruit-trees.js'
import {fruitBranches} from '../extension/fruit-branches.js'
import {harvest} from '../extension/fruit-art.js'
import {newOrchard,ripeFruit,reserve,ripeness,fruitPoint,fruitAt,branch,nextCrop} from '../extension/orchard.js'
import {initial,frame,forage,reconcile,shelter,slotTime} from '../extension/wild-routine.js'

const now=1_800_000_000_000,hour=3600000,day=24*hour
const {trees}=JSON.parse(readFileSync(new URL('../extension/shore/sprites.json',import.meta.url)))
const reload=s=>JSON.parse(JSON.stringify(s))
const jobs=n=>Array.from({length:n},(_,i)=>({team:'codex',id:String(i),activity:'coding',since:now}))
const visiting=(state,t)=>state.workers.find(w=>w.outing&&w.motion.start>t)
const visitor=(state,t)=>frame(state,t).find(w=>w.tree!==undefined)

test('a picked branch stays empty for a full day after the last bite, then grows gradually',()=>{
  const delays=new Set()
  for(const {id} of fruitBranches){
    const state={...newOrchard(now),picked:{[id]:now}}
    const done=now+harvest.duration-harvest.pluck
    const {start,duration}=nextCrop(id,now)
    assert.ok(start>=done+day)
    assert.ok(duration>=6*hour&&duration<=9*hour)
    delays.add(start-done)
    for(const t of [now,done,done+day-1,start])assert.equal(ripeness(id,state,t),0)
    for(const part of [.1,.25,.5,.75,1]){
      assert.equal(ripeness(id,reload(state),start+duration*part),part)
    }
    assert.equal(ripeness(id,state,now+20*day),1)
  }
  assert.ok(delays.size>=4)
})

test('a reserved fruit sways and transfers from the exact branch to one paw across reloads',()=>{
  const state=forage(initial(),now,{tree:18})
  const w=visiting(state,now)
  const {tree,walk}=w.outing
  const spot=branch(tree)
  const t=walk.end+harvest.pluck
  assert.equal(state.orchard.picked[tree],t)
  assert.equal(forage(state,now+20,{tree}),state)
  assert.equal(forage(reload(state),t-1).orchard.picked[tree],t)
  for(const time of [now,walk.end,t-1,t,t+1500,w.motion.start-1,w.motion.start,w.motion.end]){
    assert.deepEqual(frame(state,time),frame(reload(state),time))
  }
  assert.equal(visitor(state,walk.end).pose,'harvest')
  assert.equal(visitor(state,t).fruit,spot.kind)
  assert.equal(visitor(state,t).elapsed,harvest.pluck)
  for(const time of [now,t+3*day]){
    const a=fruitPoint(spot,trees,state.orchard,time)
    assert.notDeepEqual(a,fruitPoint(spot,trees,state.orchard,time+300))
    assert.equal(fruitAt(trees,state.orchard,time,a.x,a.y),tree)
  }
  const at=fruitPoint(spot,trees,state.orchard,t)
  assert.deepEqual(at,{x:spot.x+(spot.dir==='right'?1:-1)*harvest.x,y:spot.y+harvest.y})
  assert.equal(fruitAt(trees,state.orchard,t-1,at.x,at.y),tree)
  assert.equal(fruitAt(trees,state.orchard,t,at.x,at.y),undefined)
  assert.equal(visitor(state,w.motion.start),undefined)
  const resumed=w.motion.end+2*slotTime
  assert.deepEqual(frame(state,resumed),frame(initial(),resumed))
})

test('clicking any ripe fruit selects that exact branch and leaves its neighbors in place',()=>{
  const full={...initial(),orchard:newOrchard(now-day)}
  for(const spot of fruitBranches){
    const {x,y}=fruitPoint(spot,trees,full.orchard,now)
    const fruitId=fruitAt(trees,full.orchard,now,x,y)
    assert.equal(fruitId,spot.id)
    const state=forage(full,now,{fruitId})
    const t=state.orchard.picked[fruitId]
    const person=visitor(state,t)
    assert.equal(person.tree,spot.tree)
    assert.equal(person.fruitId,fruitId)
    assert.equal(person.elapsed,harvest.pluck)
    assert.equal(person.fruit,spot.kind)
    const hand=fruitPoint(spot,trees,state.orchard,t)
    assert.equal(hand.x,person.x+(spot.dir==='left'?-1:1)*harvest.x)
    assert.equal(hand.y,person.y+harvest.y+(fruitId===spot.tree?0:harvest.catchDrop))
    assert.equal(ripeness(fruitId,state.orchard,t),0)
    for(const other of fruitBranches){
      if(other.tree!==spot.tree||other.id===fruitId)continue
      assert.equal(ripeness(other.id,state.orchard,t),1)
      assert.deepEqual(fruitPoint(other,trees,state.orchard,t),fruitPoint(other,trees,full.orchard,t))
    }
  }
})

test('a saved single-fruit visit survives the upgrade and each new harvest gets its own timer',()=>{
  const full={...initial(),orchard:newOrchard(now-day)}
  const [first,second]=fruitBranches.filter(spot=>spot.tree===0)
  const saved=reload(forage(full,now,{tree:first.tree}))
  const w=visiting(saved,now)
  delete w.outing.fruitId
  const at=saved.orchard.picked[first.id]
  assert.equal(visitor(saved,at).fruitId,first.id)
  assert.equal(ripeness(first.id,shelter(saved,true,at-1).orchard,at),1)
  const later=forage(saved,at+12*hour,{fruitId:second.id})
  const otherAt=later.orchard.picked[second.id]
  assert.equal(later.orchard.picked[first.id],at)
  const canceled=shelter(later,true,otherAt-1)
  assert.deepEqual(canceled.orchard.picked,saved.orchard.picked)
  const crop=nextCrop(first.id,at)
  const ripe=crop.start+crop.duration
  assert.equal(ripeness(first.id,later.orchard,ripe),1)
  assert.ok(ripeness(second.id,later.orchard,ripe)<1)
})

test('rain and job assignments cancel unpicked fruit but preserve a completed pickup',()=>{
  const state=forage(initial(),now)
  const {fruitId}=visiting(state,now).outing
  const t=state.orchard.picked[fruitId]
  const team=visiting(state,now).team
  for(const interrupt of [(s,time)=>shelter(s,true,time),(s,time)=>reconcile(s,jobs(10).map(a=>({...a,team})),time)]){
    for(const time of [now+100,t-1,t,t+4300]){
      const p=visitor(state,time)
      const interrupted=interrupt(reload(state),time)
      const q=frame(interrupted,time).find(w=>w.team===p.team&&w.index===p.index)
      assert.equal(Math.hypot(p.x-q.x,p.y-q.y),0)
      assert.equal(visitor(interrupted,time),undefined)
      assert.equal(ripeness(fruitId,interrupted.orchard,t+hour),time<t?1:0)
    }
  }
  const same=reconcile(reload(state),[],now+10)
  assert.deepEqual(same.orchard,state.orchard)
  const rain=shelter(initial(),true,now)
  assert.equal(visitor(forage(rain,now),now),undefined)
})

test('all residents get a turn and the automatic picking rate maintains ripe fruit over many days',()=>{
  let state=initial()
  const seen=new Set(),last=new Map()
  const period=12
  for(let time=now;time<now+day*period;time+=60000){
    const next=forage(state,time)
    if(next!==state){
      const w=visiting(next,time)
      const {fruitId}=w.outing
      const at=next.orchard.picked[fruitId]
      assert.ok(at>(last.get(fruitId)??0)+day)
      if(last.has(fruitId))assert.equal(ripeness(fruitId,state.orchard,time),1)
      last.set(fruitId,at)
      seen.add(w.team+w.index)
      state=reload(next)
    }
    assert.ok(ripeFruit(state.orchard,time).length>=reserve)
  }
  assert.equal(seen.size,20)
  assert.equal(last.size,fruitBranches.length)
})

test('clicks respect the reserve, maturity and a single active trip even with multiple tabs',()=>{
  let state={...initial(),orchard:newOrchard(now)}
  const initialCount=ripeFruit(state.orchard,now).length
  const unripe=fruitTrees.find(p=>ripeness(p.tree,state.orchard,now)<1)
  assert.equal(forage(state,now,{tree:unripe.tree}),state)
  let t=now
  for(let n=initialCount;n>reserve;n--){
    const [spot,other]=ripeFruit(state.orchard,t)
    state=forage(state,t,{fruitId:spot.id})
    const w=visiting(state,t)
    assert.equal(w.outing.tree,spot.tree)
    assert.equal(w.outing.fruitId,spot.id)
    assert.equal(forage(state,t+1,{fruitId:other.id}),state)
    t=w.motion.start+1
    assert.equal(forage(state,t,{fruitId:spot.id}),state)
  }
  const ripe=ripeFruit(state.orchard,t)
  assert.equal(ripe.length,reserve)
  assert.equal(reserve,Math.ceil(fruitBranches.length/3))
  for(const spot of ripe)assert.equal(forage(state,t,{fruitId:spot.id}),state)
  assert.equal(ripeFruit(state.orchard,t+3*day).length,fruitBranches.length)
})

test('a visiting worker can pick fruit after celebrating and still exits at the gate',()=>{
  const all=jobs(11)
  const busy=reconcile(initial(),all,now)
  const state=reconcile(busy,all.slice(0,10),now+30_000)
  state.orchard={...newOrchard(now),turn:20}
  const t=now+32_600
  const next=forage(state,t)
  const guest=visiting(next,t)
  assert.equal(guest.index,10)
  assert.equal(visitor(next,guest.outing.walk.end).pose,'harvest')
  assert.equal(frame(next,guest.motion.end).length,20)
  const later=reconcile(next,all.slice(0,10),guest.motion.end)
  assert.equal(later.workers.length,20)
  assert.deepEqual(later.orchard,next.orchard)
})
