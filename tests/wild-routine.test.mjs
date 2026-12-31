import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,teams,currentLayout,reconcile,frame,createPlayback,shelter} from '../extension/wild-routine.js'
import {workSpot,restSpot,entrySpot} from '../extension/wild-paths.js'
import {places} from '../extension/village.js'

const start=1_799_100_000_000
const saved=state=>JSON.parse(JSON.stringify(state))
const point=({x,y})=>[x,y]
const jobs=(codex,claude=0,offset=0)=>teams.flatMap(team=>
  Array.from({length:team==='codex'?codex:claude},(_,i)=>({
    id:String(i+offset),team,since:start,activity:'coding',
  })))
const positions=(state,time)=>new Map(frame(state,time).map(w=>[w.team+w.index,w]))
const single=(w,time)=>frame({workers:[w]},time)[0]

test('staggered continuous walks reach every village stop and keep all nine shore activities',()=>{
  const state=initial()
  assert.equal(state.workers.length,20)
  const poses=new Set(),departures=new Set(),visits=new Map()
  const village=places.flatMap(p=>[...p.indoor,...p.outdoor])
  for(const w of state.workers){
    const acts=new Set()
    for(let i=0;i<20;i++){
      const depart=i*9600
      if(single(w,depart).pose!=='walk'||single(w,depart-1).pose==='walk')continue
      departures.add(depart)
      const before=single(w,depart-1)
      const moving=single(w,depart)
      assert.deepEqual(point(moving),point(before))
      for(let cycle=0;cycle<8;cycle++){
        const p=single(w,depart+cycle*192_000+40_000)
        if(p.place){
          const stop=village.find(s=>s.x===p.x&&s.y===p.y)
          assert.equal(p.pose,stop.pose)
          assert.equal(p.place,stop.place)
          assert.equal(visits.get(stop)??w,w,'villagers have separate seats')
          visits.set(stop,w)
        }else{
          const slot=[0,1,2].find(i=>{
            const s=restSpot(w.team,w.index,i)
            return s.x===p.x&&s.y===p.y
          })
          assert.notEqual(slot,undefined)
          assert.equal(p.pose==='fish',slot===0&&[0,4,8].includes(w.index))
          acts.add(p.pose)
          poses.add(p.pose)
        }
      }
    }
    assert.ok(acts.size>=8)
  }
  assert.equal(departures.size,20)
  assert.equal(visits.size,village.length)
  assert.deepEqual(poses,new Set(['fish','stretch','jacks','sleep','curl','read','dream','snack','lounge']))
})

test('Rowan and Cinnamon stay distinct along the shared eastern trail',()=>{
  const pair=initial().workers.filter(w=>w.team==='claude'&&[3,9].includes(w.index))
  for(let t=0;t<192_000;t+=1000/30){
    const [a,b]=frame({workers:pair},t)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>24)
  }
})

test('the Work shift keeps every destination active, including a shared café break',()=>{
  const shift=reconcile(initial(),jobs(4,4),start-90_000)
  const active=new Set(),poses=new Set()
  let conversation=false
  for(let t=0;t<192_000;t+=1000){
    const people=frame(shift,start+t)
    const patio=places.find(p=>p.id==='cafe').outdoor
    const company=people.filter(w=>w.place==='cafe'&&patio.some(p=>p.x===w.x&&p.y===w.y))
      .sort((a,b)=>a.x-b.x)
    if(company.length===2&&company[0].dir==='right'&&company[1].dir==='left')conversation=true
    for(const w of people){
      if(w.agent||!w.place)continue
      active.add(w.place)
      poses.add(w.pose)
    }
  }
  assert.ok(conversation)
  assert.deepEqual(active,new Set(places.map(p=>p.id)))
  for(const pose of ['soak','coffee','chat','fish','dangle','tackle','read','sleep'])assert.ok(poses.has(pose),pose)
})

test('normal playback, a fresh tab and a resumed tab match the shared clock',()=>{
  const busy=reconcile(initial(),jobs(12,12),start)
  const play=createPlayback()
  for(let i=0;i<300;i++){
    const now=start+i*1000/30
    assert.deepEqual(play(busy,now),frame(busy,now))
    if(i===84)assert.deepEqual(createPlayback()(saved(busy),now),play(busy,now))
  }
  const resumed=start+400_000
  assert.deepEqual(createPlayback()(saved(busy),resumed),frame(busy,resumed))
})

test('delayed assignments and departures catch up on foot without rewriting the shared state',()=>{
  const busy=reconcile(initial(),jobs(11,11),start-12_000)
  const off=reconcile(busy,[],start)
  const play=createPlayback()
  const key=p=>p.team+p.index
  let prev=new Map(play(initial(),start).map(p=>[key(p),p]))
  for(const [state,time] of [[busy,start],[off,start+30_000]]){
    const original=saved(state)
    for(let i=1;i<=900;i++){
      const now=time+i*1000/30
      const people=play(state,now)
      const next=new Map(people.map(p=>[key(p),p]))
      for(const p of people){
        const from=prev.get(key(p))??entrySpot(p.team)
        const limit=i===1&&state===off?15.01:5.01
        assert.ok(Math.hypot(p.x-from.x,p.y-from.y)<=limit,key(p)+' jumped')
      }
      for(const [id,p] of prev){
        if(next.has(id))continue
        assert.ok(p.index>=10)
        const exit=entrySpot(p.team)
        assert.ok(Math.hypot(p.x-exit.x,p.y-exit.y)<=5.01)
      }
      if(i===1)assert.equal(people.length,22)
      if(i===900)assert.deepEqual(people,frame(state,now))
      prev=next
    }
    assert.deepEqual(state,original)
  }
})

test('snapshots, activity changes, and refreshing midway preserve the same cast and work clock',()=>{
  const active=jobs(10,10)
  const state=reconcile(initial(),active,start)
  assert.equal(frame(state,start-30).length,20)
  const duplicate=active[0]
  const same=reconcile(saved(state),[...active.reverse(),duplicate],start+230)
  assert.deepEqual(same,state)
  for(const t of [start,start+750,start+8700,start+60_000]){
    assert.deepEqual(frame(state,t),frame(saved(same),t))
  }
  const arrivedAt=Math.max(...state.workers.map(w=>w.motion.end))
  const coding=frame(state,arrivedAt)
  assert.deepEqual(new Set(coding.map(w=>w.pose)),new Set(['sitCode','bellyCode']))
  const changed=reconcile(state,active.map((a,i)=>({...a,
    activity:['thinking','approval','reading'][i%3]})),arrivedAt)
  const thinking=frame(changed,arrivedAt)
  assert.deepEqual(new Set(thinking.map(w=>w.pose)),new Set(['sitThink','bellyThink']))
  assert.deepEqual(coding.filter(p=>p.desk).map(p=>p.place).sort(),['cafe','cafe','library','library'])
  for(const [i,w] of state.workers.entries()){
    const arrived=single(w,w.motion.end)
    assert.equal(arrived.elapsed,0)
    if(arrived.desk){
      assert.equal(arrived.pose,'sitCode')
      assert.ok(places.find(p=>p.id===arrived.place).indoor.some(p=>p.x===arrived.x&&p.y===arrived.y))
    }else assert.deepEqual(point(arrived),point(workSpot(w.team,w.index)))
    assert.equal(coding[i].elapsed,thinking[i].elapsed)
    assert.equal(coding[i].agent.id,thinking[i].agent.id)
    assert.deepEqual(point(coding[i]),point(thinking[i]))
    const later=single(w,w.motion.end+65_000)
    assert.equal(later.pose===arrived.pose,!!arrived.desk)
    assert.equal(later.elapsed,65_000)
  }
})

test('visitors enter in order, retain their tasks, celebrate, and disappear at the trailhead',()=>{
  const active=jobs(15,13)
  const state=reconcile(initial(),active,start)
  const guests=state.workers.filter(w=>w.index>=10)
  assert.equal(guests.length,8)
  for(const w of guests){
    assert.equal(w.motion.start,start+350*(w.index-10))
    assert.deepEqual(point(single(w,w.motion.start)),point(entrySpot(w.team,w.index)))
    assert.equal(single(w,w.motion.start).pose,'run')
  }
  assert.equal(frame(state,start+13_000).filter(w=>w.agent).length,active.length)
  const busy=active.filter(a=>Number(a.id)>=10)
  const fewer=reconcile(state,busy,start+15_000)
  const working=frame(fewer,start+15_000).filter(w=>w.agent)
  assert.equal(working.length,8)
  assert.ok(working.every(w=>w.index>=10))
  const end=start+20_000
  const off=reconcile(fewer,[],end)
  for(const w of off.workers.filter(w=>w.index>=10)){
    assert.equal(single(w,end).pose,'cheer')
    assert.equal(single(w,end).elapsed,0)
    assert.equal(single(w,end+2499).pose,'cheer')
    assert.equal(single(w,end+2500).pose,'walk')
    assert.deepEqual(point(single(w,end)),point(single(w,end+2500)))
    assert.equal(single(w,w.motion.end),undefined)
  }
  assert.equal(frame(off,end+30_000).length,20)
  assert.equal(reconcile(off,[],end+30_000).workers.length,20)
})

test('a job interrupted while running celebrates in place and rejoins the normal route',()=>{
  const active=reconcile(initial(),jobs(20,16),start)
  const end=start+800
  const before=positions(active,end)
  const off=reconcile(active,[],end)
  const after=positions(off,end)
  assert.deepEqual([...after.keys()],[...before.keys()])
  for(const [id,p] of after){
    assert.deepEqual(point(p),point(before.get(id)))
    assert.equal(p.pose,'cheer')
  }
  const back=reconcile(saved(off),jobs(10,10,100),end+100)
  for(const [id,p] of positions(back,end+100)){
    assert.deepEqual(point(p),point(after.get(id)))
  }
  for(const w of off.workers.filter(w=>w.index<10)){
    const left=single(w,w.motion.end-.1)
    const right=single(w,w.motion.end)
    assert.ok(Math.hypot(right.x-left.x,right.y-left.y)<1)
    assert.equal(right.elapsed,0)
    assert.notEqual(right.pose,'walk')
    for(let t=w.motion.end;t<w.motion.end+120_000;t+=300){
      const a=single(w,t),b=single(w,t+300)
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<65)
    }
  }
  assert.deepEqual(frame(off,end+200_000),frame(initial(),end+200_000))
})

test('lost connections end work without a false celebration',()=>{
  const busy=reconcile(initial(),jobs(12),start)
  const off=reconcile(busy,[],start+14_000,{celebrate:false})
  assert.ok(frame(off,start+14_000).every(w=>!w.agent&&w.pose!=='cheer'))
  assert.equal(frame(off,start+60_000).length,20)
})

test('a downpour reserves one indoor seat per resident across rain, work and clearing',()=>{
  const dry=reconcile(initial(),jobs(4,4),start-90_000)
  const wet=shelter(dry,true,start)
  assert.equal(shelter(wet,true,start+1000),wet)
  assert.deepEqual(frame(wet,start).map(point),frame(dry,start).map(point))
  const indoors=places.flatMap(place=>place.indoor)
  const settled=start+35_000
  const people=frame(wet,settled)
  assert.equal(new Set(people.map(p=>String(point(p)))).size,20)
  for(const p of people){
    const seat=indoors.find(s=>s.x===p.x&&s.y===p.y)
    assert.equal(p.place,seat.place)
    assert.equal(p.pose,p.agent?'sitCode':seat.pose)
  }
  const busy=reconcile(saved(wet),jobs(10,10),settled)
  assert.deepEqual(frame(busy,settled).map(point),people.map(point))
  assert.ok(frame(busy,settled).every(p=>p.pose==='sitCode'))
  const clear=shelter(busy,false,settled+500)
  assert.deepEqual(frame(clear,settled+1000),frame(busy,settled+1000))
  const off=reconcile(wet,[],settled)
  const ending=shelter(saved(off),false,settled+1200)
  assert.equal(frame(ending,settled+2499).filter(p=>p.pose==='cheer').length,8)
  assert.equal(frame(ending,settled+2500).filter(p=>p.pose==='cheer').length,0)
  const later=settled+100_000
  assert.deepEqual(frame(ending,later),frame(initial(),later))
})

test('a shower can reverse mid-walk without teleporting or restarting the trip in another tab',()=>{
  let state=initial()
  for(let step=0;step<10;step++){
    const now=start+step*4111
    const next=shelter(state,step%2===0,now)
    assert.deepEqual(frame(next,now).map(point),frame(state,now).map(point))
    assert.deepEqual(frame(saved(next),now+678),frame(next,now+678))
    state=next
  }
})

test('rain reroutes Busy visitors, including the ones waiting to enter, without changing their arrival order',()=>{
  const dry=reconcile(initial(),jobs(13,12),start)
  const shower=start+200
  const wet=shelter(dry,true,shower)
  assert.deepEqual(frame(wet,shower).map(point),frame(dry,shower).map(point))
  for(const w of wet.workers.filter(p=>p.index>10)){
    assert.equal(w.motion.start,start+350*(w.index-10))
    assert.equal(single(w,w.motion.start-1),undefined)
    assert.deepEqual(point(single(w,w.motion.start)),point(entrySpot(w.team)))
  }
  const settled=start+40_000
  const people=frame(wet,settled)
  assert.equal(people.length,25)
  assert.ok(people.every(p=>p.place&&p.pose==='sitCode'))
  assert.equal(new Set(people.map(p=>String(point(p)))).size,25)
  const off=reconcile(saved(wet),[],settled)
  const clear=shelter(off,false,settled+500)
  for(const w of clear.workers.filter(p=>p.index>=10)){
    assert.equal(single(w,settled+2499).pose,'cheer')
    assert.equal(single(w,settled+2500).pose,'walk')
    assert.deepEqual(point(w.motion.points.at(-1)),point(entrySpot(w.team)))
    assert.equal(single(w,w.motion.end),undefined)
  }
})

test('a wet shift seats four visitors per team and passes an open seat to the next visitor',()=>{
  const active=jobs(15,15)
  const wet=reconcile(shelter(initial(),true,start),active,start)
  const settled=start+40_000
  const visitors=frame(wet,settled).filter(w=>w.index>=10)
  const covered=visitors.filter(w=>w.place)
  assert.equal(covered.length,8)
  assert.equal(new Set(covered.map(p=>String(point(p)))).size,8)
  for(const team of teams)assert.equal(covered.filter(w=>w.team===team).length,4)
  const next=reconcile(saved(wet),active.filter(a=>a.id!=='10'),settled)
  assert.deepEqual(frame(next,settled).map(point),frame(wet,settled).map(point))
  const replacements=frame(next,settled+40_000).filter(w=>w.index===14)
  for(const w of replacements){
    const original=covered.find(p=>p.team===w.team&&p.index===10)
    assert.deepEqual(point(w),point(original))
    assert.equal(w.pose,'sitCode')
  }
})

test('migrating from the office discards old coordinates but keeps assignments and revision',()=>{
  const state=reconcile(initial(),jobs(11,5),start)
  state.layout=6
  state.revision=81
  for(const w of state.workers)w.motion={points:[{x:-999,y:-990}],end:start+99999}
  const updated=currentLayout(state)
  assert.equal(updated.revision,81)
  assert.equal(currentLayout(updated),updated)
  assert.ok(updated.workers.every(w=>!w.motion))
  assert.deepEqual(updated.workers.map(w=>w.agent?.id),state.workers.map(w=>w.agent?.id))
  const active=frame(updated,start+10_000).filter(w=>w.agent)
  assert.equal(active.length,16)
  assert.ok(active.every(w=>w.elapsed===10_000))
})
