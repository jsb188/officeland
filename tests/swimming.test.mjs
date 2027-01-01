import test from 'node:test'
import assert from 'node:assert/strict'
import {frame,initial,reconcile,shelter,slotTime,currentLayout} from '../extension/wild-routine.js'
import {pools,swimming,swimStop} from '../extension/swimming.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const single=(w,t)=>frame({workers:[w]},t)[0]

test('the original shore swims keep their IDs and former garden swims become ordinary breaks',()=>{
  assert.deepEqual(pools.map(p=>p.name),['Fishing Shack','Central beach','Cove lake'])
  const {workers}=initial()
  for(const cycle of [3,11])assert.equal(swimStop(workers[7],3,cycle),undefined)
  for(const cycle of [2,6,10,14])assert.equal(swimStop(workers[8],3,cycle),undefined)
})

test('an interrupted swim in the retired pool cannot resume from storage',()=>{
  const old={...initial(),layout:'villa-seven-rooms'}
  old.workers[7].motion={start:0,end:2000,points:[
    {x:3050,y:-1400,pool:3,t:0},{x:3137,y:-1438,t:2000},
  ]}
  const updated=currentLayout(old)
  assert.equal(updated.workers[7].motion,undefined)
  assert.equal(frame(updated,1000).length,old.workers.length)
})

for(const [pool,{name,shore,turn,bounds}] of pools.entries()){
  test(name+' swimmers repeat a lap, tread, pick new points and wade out',()=>{
    const w=initial().workers[5],duration=150_000
    const at=t=>swimming(w,pool,0,t,duration)
    const pauses=[]
    const [left,top,right,bottom]=bounds
    let prev=at(0),lastTurn,passes=0
    assert.equal(distance(prev,shore),0)
    assert.equal(prev.immersion,0)
    for(let t=50;t<=duration;t+=50){
      const p=at(t)
      assert.ok(distance(p,prev)<6)
      if(!p.inlet){
        assert.ok(p.x>=Math.min(left,turn.x)&&p.x<=Math.max(right,turn.x))
        assert.ok(p.y>=Math.min(top,turn.y)&&p.y<=Math.max(bottom,turn.y))
        assert.equal(p.immersion,1)
      }
      if(p.pose==='tread'){
        if(prev.pose==='tread')assert.equal(distance(prev,p),0)
        else{
          pauses.push(p)
          // A full lap returns to the same endpoint before the pause.
          for(let earlier=t-2000;earlier>0;earlier-=50){
            if(at(earlier).pose==='tread')break
            if(distance(p,at(earlier))<2){passes++;break}
          }
          lastTurn=t
        }
      }else if(prev.pose==='tread')assert.ok(t-lastTurn>3000)
      prev=p
    }
    assert.ok(pauses.length>=2)
    assert.equal(passes,pauses.length)
    assert.ok(distance(pauses[0],pauses[1])>1)
    assert.equal(distance(prev,shore),0)
    assert.equal(prev.immersion,0)
    const old=at(35000)
    const next=swimming(w,pool,duration,duration+35000,duration*2)
    assert.ok(distance(old,next)>1)
    assert.deepEqual(at(35000),old)
  })
}

test('jobs and rain interrupt laps and treading without walking on water',()=>{
  const state={...initial(),lighting:'day'},seen=new Set()
  const jobs=state.workers.map(({team,index})=>({team,id:team+index,activity:'coding'}))
  for(let t=0;t<64*slotTime&&seen.size<2*pools.length;t+=2500){
    for(const p of frame(state,t)){
      const key=p.pool+p.pose
      if(p.pool===undefined||p.inlet||seen.has(key))continue
      seen.add(key)
      const {shore,turn}=pools[p.pool]
      for(const next of [reconcile(state,jobs,t),shelter(state,true,t)]){
        const w=next.workers.find(w=>w.team===p.team&&w.index===p.index)
        const {points,end}=w.motion
        assert.equal(distance(single(w,t),p),0)
        assert.equal(distance(points[1],turn),0)
        const exit=points.find(pt=>pt.pool===undefined)
        assert.equal(distance(exit,shore),0)
        for(let now=t;now<exit.t;now+=100)assert.equal(single(w,now).pose,'swim')
        assert.ok(single(w,exit.t-1).immersion<.01)
        assert.equal(single(w,exit.t+1).pose,w.agent?'run':'walk')
        const arrived=single(w,end+1)
        assert.equal(arrived.pool,undefined)
        if(w.agent)assert.match(arrived.pose,/Code$/)
        else assert.ok(arrived.place)
      }
    }
  }
  assert.equal(seen.size,2*pools.length)
})
