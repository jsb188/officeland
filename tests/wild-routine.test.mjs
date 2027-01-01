import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,teams,currentLayout,reconcile,frame,createPlayback,shelter,slotTime} from '../extension/wild-routine.js'
import {workSpot,restSpot,entrySpot,onBeach} from '../extension/wild-paths.js'
import {places} from '../extension/village.js'
import {mansionVisits,gardenStops} from '../extension/mansion-paths.js'
import {courtyard,estateAt} from '../extension/mansion.js'
import {gardenSeats,cushions,pavilionFor,hammock} from '../extension/garden-paths.js'
import {outings} from '../extension/village-walks.js'
import {beachChairs,beachBeds} from '../extension/beach.js'
import {crowns} from '../scripts/shore-layout.mjs'

const start=1_799_100_000_000
const roundTime=4*slotTime,stagger=roundTime/20
const sleeping=p=>['sleep','curl'].includes(p.pose)
const saved=state=>JSON.parse(JSON.stringify(state))
const point=({x,y})=>[x,y]
const at=(a,b)=>a.x===b.x&&a.y===b.y
const jobs=(codex,claude=0,offset=0)=>teams.flatMap(team=>
  Array.from({length:team==='codex'?codex:claude},(_,i)=>({
    id:String(i+offset),team,since:start,activity:'coding',
  })))
const positions=(state,time)=>new Map(frame(state,time).map(w=>[w.team+w.index,w]))
const single=(w,time,lighting)=>frame({workers:[w]},time,lighting)[0]
const daytime=(w,time)=>single(w,time,'day')
const mansion=Object.values(mansionVisits).flatMap(Object.values)
const grounds=[...Object.values(gardenStops),courtyard,...gardenSeats]
const officeSeats=mansion.filter(s=>s.seat==='sofa')
const indoors=[...places.flatMap(p=>p.indoor),...mansion,...cushions]
const workSeats=[...places.flatMap(p=>p.workSeats),...officeSeats,...cushions]

test('mansion visits use the right rooms, and a shower lets residents stay inside',()=>{
  const state=initial(),seen=new Set()
  for(let t=0;t<2*roundTime;t+=stagger){
    for(const w of state.workers){
      const p=single(w,t)
      if(p.place!=='mansion'||seen.has(p.area))continue
      const spot=mansionVisits[w.team][w.index]
      assert.ok(at(p,spot))
      assert.equal(p.area,spot.area)
      const wet=shelter(state,true,t)
      const later=positions(wet,t+slotTime).get(w.team+w.index)
      assert.ok(at(later,spot))
      seen.add(p.area)
    }
  }
  assert.equal(seen.size,7)
  assert.deepEqual(seen,new Set(mansion.map(spot=>spot.area)))
})

test('a resident naps in the botanical garden hammock during the night shift',()=>{
  const beds=mansion.filter(s=>s.seat==='hammock')
  assert.equal(beds.length,1)
  const [bed]=beds
  assert.equal(estateAt(bed.x,bed.y).id,'conservatory')
  const state=initial()
  for(let t=0;t<2*roundTime;t+=stagger){
    const occupant=frame(state,t,'night').find(p=>p.place==='mansion'&&at(p,bed))
    if(!occupant)continue
    assert.equal(occupant.seat,'hammock')
    assert.equal(occupant.pose,'sleep')
    return
  }
  assert.fail('No visit to the botanical garden hammock')
})

test('the Work shift uses both seats in the main office, even in rain, without switching to prone poses',()=>{
  const state=reconcile(initial(),jobs(4,4),start)
  const settled=start+90_000
  const workers=frame(state,settled).filter(p=>p.agent&&p.place==='mansion')
  assert.deepEqual(workers.map(p=>p.team),teams)
  // Each inward-facing laptop extends 32 map pixels toward the other seat.
  assert.ok(Math.abs(workers[0].x-workers[1].x)>64,'the laptop screens overlap')
  const wet=shelter(state,true,settled)
  const thinking=reconcile(wet,jobs(4,4).map(j=>({...j,activity:'thinking'})),settled+1000)
  for(const p of workers){
    const seat=mansionVisits[p.team][p.index]
    assert.ok(at(p,seat))
    assert.equal(estateAt(p.x,p.y).id,'books')
    assert.equal(p.seat,'sofa')
    assert.equal(p.pose,'sitCode')
    assert.equal(p.dir,seat.dir)
    const later=positions(thinking,settled+65_000).get(p.team+p.index)
    assert.ok(at(later,p))
    assert.equal(later.pose,'sitThink')
  }
})

test('a full perimeter stroll and a west gate outing each follow a mansion visit',()=>{
  const state=reconcile(initial(),jobs(4,4),-90_000)
  const {west,back,east,clearing}=gardenStops
  const visited=new Set()
  for(let t=0;t<8*roundTime;t+=stagger){
    for(const w of state.workers){
      const p=daytime(w,t+35_000)
      if(!at(p,west)&&!at(p,clearing))continue
      if(daytime(w,t).pose!=='walk')continue
      assert.equal(daytime(w,t-1).place,'mansion')
      const stops=at(p,west)?[west,back,east]:[clearing]
      for(const [i,spot] of stops.entries()){
        const depart=t+i*slotTime
        const arrived=daytime(w,depart+32_000)
        assert.ok(at(arrived,spot))
        assert.equal(arrived.pose,spot.pose)
        assert.ok(at(daytime(w,depart+slotTime-1),spot))
        visited.add(spot)
      }
    }
  }
  assert.deepEqual(visited,new Set([west,back,east,clearing]))
})

test('the west ramp and inner courtyard host regular breaks and clear during rain',()=>{
  const state=reconcile(initial(),jobs(4,4),-90_000)
  const spots=[gardenStops.tree,courtyard]
  const owners=new Map()
  for(let t=0;t<4*roundTime;t+=stagger){
    const seated=new Set()
    for(const p of frame(state,t,'day')){
      if(p.pose==='walk'||p.pose==='run')continue
      const spot=spots.find(s=>at(s,p))
      if(!spot)continue
      assert.ok(!seated.has(spot))
      seated.add(spot)
      assert.equal(p.area,spot.area)
      assert.equal(p.pose,spot.pose)
      assert.equal(p.dir,spot.dir)
      assert.equal(p.place,undefined)
      const id=p.team+p.index
      if(!owners.has(spot))owners.set(spot,new Set())
      if(owners.get(spot).has(id))continue
      owners.get(spot).add(id)
      const wet=shelter(state,true,t)
      assert.ok(at(positions(wet,t).get(id),p))
      const inside=positions(wet,t+60_000).get(id)
      assert.equal(inside.place,'mansion')
      assert.ok(at(inside,mansionVisits[p.team][p.index]))
    }
  }
  assert.deepEqual(owners.get(gardenStops.tree),new Set(['claude7']))
  assert.deepEqual(owners.get(courtyard),new Set(['codex2','codex9']))
})

test('staggered daytime walks reach every village stop and keep all nine shore activities',()=>{
  const state=initial()
  assert.equal(state.workers.length,20)
  const poses=new Set(),departures=new Set(),visits=new Map()
  const village=[...indoors,...places.flatMap(p=>p.outdoor)]
  for(const w of state.workers){
    const acts=new Set(),explored=new Set()
    for(let i=0;i<20;i++){
      const depart=i*stagger
      if(daytime(w,depart).pose!=='walk'||daytime(w,depart-1).pose==='walk')continue
      departures.add(depart)
      const before=daytime(w,depart-1)
      const moving=daytime(w,depart)
      if(before.pool!==undefined)assert.ok(Math.hypot(moving.x-before.x,moving.y-before.y)<1)
      else assert.deepEqual(point(moving),point(before))
      for(let cycle=0;cycle<64;cycle++){
        const time=depart+cycle*roundTime
        const p=daytime(w,time+40_000)
        const last=daytime(w,time+slotTime-1)
        assert.ok(last.elapsed>=147_999)
        if(p.pool!==undefined){
          assert.equal(last.pool,p.pool)
          assert.equal(last.pose,'swim')
          assert.ok(['swim','tread'].includes(p.pose))
          continue
        }
        assert.equal(p.pose,last.pose)
        assert.deepEqual(point(p),point(last))
        if(p.place){
          const stop=village.find(s=>s.x===p.x&&s.y===p.y)
          if(p.pose!==stop.pose){
            assert.ok(indoors.includes(stop))
            assert.ok(sleeping(p)||sleeping(stop)&&p.pose==='read')
          }
          assert.equal(p.place,stop.place)
          assert.equal(visits.get(stop)??w,w,'villagers have separate seats')
          visits.set(stop,w)
        }else if(p.seat){
          assert.ok([...beachChairs,...beachBeds].some(s=>s.seat===p.seat&&at(p,s)))
        }else if(p.area){
          const stop=grounds.find(s=>at(s,p))
          if(stop){
            assert.equal(p.area,stop.area)
            if(stop===hammock)assert.ok(['read','sleep'].includes(p.pose))
            else assert.equal(p.pose,stop.pose)
            continue
          }
          const destination=outings[w.team][w.index].find(s=>s.x===p.x&&s.y===p.y)
          assert.equal(p.area,destination.area)
          assert.notEqual(p.pose,'fish')
          explored.add(destination)
          acts.add(p.pose)
          poses.add(p.pose)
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
    assert.deepEqual(explored,new Set(outings[w.team][w.index]))
    assert.ok(acts.size>=8)
  }
  assert.equal(departures.size,20)
  assert.equal(visits.size,village.length)
  assert.deepEqual(poses,new Set(['fish','stretch','jacks','sleep','curl','read','dream','snack','lounge']))
})

test('the Work shift visits every outdoor area and pauses for at least 148 seconds',()=>{
  const state=reconcile(initial(),jobs(4,4),-90_000)
  const visited=new Set()
  for(let t=0;t<16*roundTime;t+=stagger){
    for(const w of state.workers){
      const p=single(w,t+slotTime-1)
      if(!p.area||p.place||p.pool!==undefined||single(w,t+slotTime).pose!=='walk')continue
      assert.ok(p.elapsed>=147_999,p.area)
      assert.deepEqual(point(single(w,t+32_000)),point(p))
      visited.add(p.area)
    }
  }
  const stops=[...Object.values(outings).flat(2),...beachChairs,...beachBeds,...grounds]
  assert.deepEqual(visited,new Set(stops.map(p=>p.area)))
})

test('beach chairs host breaks across each table and beds are used for lounging and naps',()=>{
  const state=initial(),furniture=[...beachChairs,...beachBeds]
  const owners=new Map(),pairs=new Set(),activities=new Set()
  for(let t=0;t<8*roundTime;t+=stagger){
    const occupied=new Set()
    for(const p of frame(state,t,'day')){
      if(!p.seat||p.place||p.pose==='walk')continue
      const seat=furniture.find(s=>at(p,s))
      assert.ok(seat&&!occupied.has(seat))
      assert.equal(p.dir,seat.dir)
      assert.equal(p.seat,seat.seat)
      const id=p.team+p.index
      assert.equal(owners.get(seat)??id,id)
      owners.set(seat,id)
      occupied.add(seat)
      const bed=beachBeds.includes(seat)
      assert.ok((bed?['lounge','sleep']:['coffee','read','snack','dream','lounge']).includes(p.pose))
      activities.add(p.pose)
    }
    for(let i=0;i<beachChairs.length;i+=2){
      if(occupied.has(beachChairs[i])&&occupied.has(beachChairs[i+1]))pairs.add(i)
    }
  }
  assert.equal(owners.size,furniture.length)
  assert.equal(pairs.size,beachChairs.length/2)
  assert.deepEqual(activities,new Set(['coffee','read','snack','dream','lounge','sleep']))
})

test('the chair stays under its sitter on approach, departure and a job starting in place',()=>{
  const state=initial()
  for(let t=0;t<4*roundTime;t+=stagger){
    const resident=state.workers.find(w=>single(w,t-1).seat==='beachChair'&&single(w,t).pose==='walk')
    if(!resident)continue
    const now=t-1,resting=single(resident,now)
    for(const p of [single(resident,now-resting.elapsed-90),single(resident,t+160)]){
      assert.equal(p.seat,resting.seat)
      assert.equal(p.dir,resting.dir)
      assert.equal(p.pose,'walk')
      assert.ok(Math.abs(p.seating-.5)<.001)
    }
    const busy=reconcile(state,jobs(10,10),now)
    const working=positions(busy,now).get(resident.team+resident.index)
    assert.ok(at(resting,working))
    assert.equal(working.pose,'sitCode')
    assert.equal(working.seating,1)
    return
  }
  assert.fail('No chair break found')
})

test('chair workers at both beaches stay seated while coding or thinking until rain sends them inside',()=>{
  for(const n of [4,10]){
    const active=jobs(n,n)
    const dry=reconcile(initial(),active,start)
    const now=Math.max(...dry.workers.filter(w=>w.agent).map(w=>w.motion.end))+120_000
    const coding=frame(dry,now).filter(p=>p.agent&&p.seat==='beachChair')
    assert.deepEqual(new Set(coding.map(p=>p.area)),new Set(beachChairs.map(s=>s.area)))
    if(n===10)assert.equal(coding.length,beachChairs.length)
    const thinking=reconcile(dry,active.map(a=>({...a,activity:'thinking'})),now)
    const reading=positions(thinking,now)
    const indoors=positions(shelter(thinking,true,now),now+60_000)
    for(const p of coding){
      const id=p.team+p.index
      assert.equal(p.pose,'sitCode')
      assert.equal(reading.get(id).pose,'sitThink')
      assert.deepEqual(point(reading.get(id)),point(p))
      assert.ok(indoors.get(id).place)
      assert.equal(indoors.get(id).pose,'sitThink')
    }
  }
})

test('night favours safe naps over swimming and exercise while preserving fishing',()=>{
  const state=initial()
  const counts={day:0,night:0}
  let swims=0,nightSwims=0,workouts=0,nightWorkouts=0
  const exercise=p=>p.pose==='stretch'||p.pose==='jacks'
  const sites=new Set()
  for(let i=0;i<480;i++){
    const t=i*slotTime+35_000
    const day=frame(state,t,'day'),night=frame(state,t,'night')
    for(const [j,d] of day.entries()){
      const n=night[j]
      if(d.pool!==undefined){
        swims++
        if(n.pool!==undefined){
          nightSwims++
          assert.deepEqual(n,d)
        }else{
          assert.ok(sleeping(n))
          assert.ok(at(n,restSpot(n.team,n.index,1)))
        }
      }else{
        assert.equal(n.pool,undefined)
        assert.deepEqual(point(d),point(n))
      }
      if(exercise(d))workouts++
      if(exercise(n)){
        nightWorkouts++
        assert.equal(n.pose,d.pose)
      }
      if(d.pose==='fish')assert.equal(n.pose,'fish')
      if(sleeping(d)){
        counts.day++
        assert.ok(sleeping(n))
      }
      if(!sleeping(n))continue
      counts.night++
      if(n.place){
        assert.ok(indoors.some(s=>s.x===n.x&&s.y===n.y))
        sites.add('inside')
      }else if(n.shadeTree!==undefined){
        const [x,y,rx,ry]=crowns[n.shadeTree]
        assert.ok(Math.hypot((n.x-x)/rx,(n.y-y)/ry)<=1)
        assert.ok(places.some(p=>Math.hypot(Math.max(0,p.left-n.x,n.x-p.left-p.width),
          Math.max(0,p.top-n.y,n.y-p.door.y))<100))
        sites.add('tree')
      }else if(n.seat==='beachBed'){
        assert.ok(beachBeds.some(p=>at(n,p)))
        sites.add('lounger')
      }else if(at(n,hammock)){
        sites.add('hammock')
      }else{
        assert.ok(onBeach(n))
        sites.add('beach')
      }
    }
  }
  assert.deepEqual(sites,new Set(['inside','tree','beach','lounger','hammock']))
  assert.ok(counts.day>0&&counts.night>counts.day*3)
  assert.ok(nightSwims>0&&nightSwims<swims*.2)
  assert.ok(nightWorkouts>0&&nightWorkouts<workouts*.2)
})

test('a skipped swim stays on dry land through a refresh, a job or a shower',()=>{
  const state=shelter(initial(),false,start,'night')
  for(let now=start;now<start+roundTime;now+=stagger){
    const day=frame(state,now,'day'),night=frame(state,now)
    const i=day.findIndex((p,j)=>p.pool!==undefined&&sleeping(night[j]))
    if(i<0)continue
    const nap=night[i]
    assert.deepEqual(frame(saved(state),now)[i],nap)
    for(const next of [reconcile(state,jobs(10,10),now),shelter(state,true,now)]){
      const first=frame(next,now)[i]
      assert.ok(at(nap,first))
      assert.equal(first.pool,undefined)
      assert.equal(first.seating,1)
    }
    return
  }
  assert.fail('No skipped swim found')
})

test('a job interrupts a nap in place and the laptop waits for an approved workstation',()=>{
  const idle=initial()
  const active=jobs(16,16)
  const beds=indoors.filter(s=>s.pose==='sleep')
  const seats=[...workSeats,...places.flatMap(p=>p.guests)]
  for(const rain of [false,true]){
    const state=shelter(idle,rain,start-90_000,'night')
    const before=frame(state,start,'night')
    const working=reconcile(state,active,start)
    const runners=frame(working,start)
    assert.ok(before.some(sleeping))
    for(const [i,p] of before.entries()){
      assert.deepEqual(point(runners[i]),point(p))
      if(sleeping(p)&&!officeSeats.some(s=>at(p,s))&&(!rain||beds.some(s=>s.x===p.x&&s.y===p.y))){
        assert.equal(runners[i].pose,'run')
        assert.equal(runners[i].seating,1)
      }
    }
    for(const w of working.workers){
      const {motion}=w
      if(motion.end>motion.start)assert.equal(single(w,motion.end-1).pose,'run')
      const p=single(w,motion.end)
      assert.ok(['sitCode','bellyCode'].includes(p.pose))
      assert.equal(p.elapsed,0)
      if(p.seat==='beachChair')assert.ok(!rain&&beachChairs.some(s=>at(p,s)))
      else if(!p.place)assert.ok(onBeach(p))
      else{
        assert.ok(['sofa','chair'].includes(p.seat))
        assert.ok(seats.some(s=>s.x===p.x&&s.y===p.y&&s.seat===p.seat))
        assert.ok(!beds.some(s=>s.x===p.x&&s.y===p.y))
      }
    }
  }
})

test('Rowan and Cinnamon stay distinct along the shared eastern trail',()=>{
  const pair=initial().workers.filter(w=>w.team==='claude'&&[3,9].includes(w.index))
  for(let t=0;t<4*roundTime;t+=1000/30){
    const [a,b]=frame({workers:pair},t)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>24)
  }
})

test('the Work shift keeps every destination active, including a shared café break',()=>{
  const shift=reconcile(initial(),jobs(4,4),start-90_000)
  const active=new Set(),poses=new Set(),rooms=new Set()
  let conversation=false
  for(let t=0;t<2*roundTime;t+=1000){
    const people=frame(shift,start+t,'day')
    const patio=places.find(p=>p.id==='cafe').outdoor
    const company=people.filter(w=>w.place==='cafe'&&patio.some(p=>p.x===w.x&&p.y===w.y))
      .sort((a,b)=>a.x-b.x)
    if(company.length===2&&company[0].dir==='right'&&company[1].dir==='left')conversation=true
    for(const w of people){
      if(w.place==='mansion')rooms.add(w.area)
      if(w.agent||!w.place)continue
      active.add(w.place)
      poses.add(w.pose)
    }
  }
  assert.ok(conversation)
  assert.deepEqual(rooms,new Set(mansion.map(s=>s.area)))
  assert.deepEqual(active,new Set([...places.map(p=>p.id),'mansion','pavilion']))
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
  // Both the trip to the office and the return to the western shore
  // can take more than 30 seconds at the catch-up speed.
  const frames=50*30
  for(const [state,time] of [[busy,start],[off,start+50_000]]){
    const original=saved(state)
    for(let i=1;i<=frames;i++){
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
      if(i===frames)assert.deepEqual(people,frame(state,now))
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
    }else if(arrived.place==='pavilion')assert.ok(at(pavilionFor(w),arrived))
    else if(arrived.seat==='sofa')assert.ok(at(mansionVisits[w.team][w.index],arrived))
    else if(arrived.seat==='beachChair')assert.ok(beachChairs.some(p=>at(p,arrived)))
    else assert.deepEqual(point(arrived),point(workSpot(w.team,w.index)))
    assert.equal(coding[i].elapsed,thinking[i].elapsed)
    assert.equal(coding[i].agent.id,thinking[i].agent.id)
    assert.deepEqual(point(coding[i]),point(thinking[i]))
    const later=single(w,w.motion.end+65_000)
    assert.equal(later.pose===arrived.pose,!!arrived.seat)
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
    const rested=single(w,w.motion.end+119_999)
    if(right.pool!==undefined)assert.equal(rested.pool,right.pool)
    else{
      assert.deepEqual(point(rested),point(right))
      assert.equal(rested.pose,right.pose)
    }
    for(let t=w.motion.end;t<w.motion.end+120_000;t+=300){
      const a=single(w,t),b=single(w,t+300)
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<65)
    }
  }
  assert.deepEqual(frame(off,end+2*slotTime),frame(initial(),end+2*slotTime))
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
  const settled=start+35_000
  const people=frame(wet,settled)
  assert.equal(new Set(people.map(p=>String(point(p)))).size,20)
  for(const p of people){
    const seat=(p.agent?workSeats:indoors).find(s=>s.x===p.x&&s.y===p.y)
    assert.equal(p.place,seat.place)
    if(p.agent)assert.equal(p.pose,'sitCode')
    else assert.ok(p.pose===seat.pose||sleeping(p)||sleeping(seat)&&p.pose==='read')
  }
  const busy=reconcile(saved(wet),jobs(10,10),settled)
  assert.deepEqual(frame(busy,settled).map(point),people.map(point))
  for(const p of frame(busy,settled)){
    const bed=indoors.some(s=>s.pose==='sleep'&&s.x===p.x&&s.y===p.y)
    assert.equal(p.pose,bed?'run':'sitCode')
  }
  assert.ok(frame(busy,settled+3000).every(p=>p.pose==='sitCode'))
  const clear=shelter(busy,false,settled+500)
  assert.deepEqual(frame(clear,settled+1000),frame(busy,settled+1000))
  const off=reconcile(wet,[],settled)
  const ending=shelter(saved(off),false,settled+1200)
  assert.equal(frame(ending,settled+2499).filter(p=>p.pose==='cheer').length,8)
  assert.equal(frame(ending,settled+2500).filter(p=>p.pose==='cheer').length,0)
  const later=settled+2*slotTime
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

test('moving the villa seats clears old walks and keeps assignments and revision',()=>{
  const state=reconcile(initial(),jobs(11,5),start)
  state.layout='villa-garden-walks'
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
