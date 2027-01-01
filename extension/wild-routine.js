import {workSpot,restSpot,entrySpot,route,onBeach} from './wild-paths.js'
import {placeById} from './village.js'
import {outings} from './village-walks.js'
import {mansionVisits,gardenStop} from './mansion-paths.js'
import {hammock,pavilionFor} from './garden-paths.js'
import {beachChairs,beachBeds} from './beach.js'
import {harvest} from './fruit-art.js'
import {newOrchard,branch,bookFruit,ripeFruit,reserve} from './orchard.js'
import {hash,weatherAt} from './shore-weather.js'
import {swimStop,swimRoute,swimming,inWater} from './swimming.js'

export const teams=['codex','claude']
export const residents=10
// A saved return walk must end at a stop in the current rotation.
const layout='villa-long-table-forest-garden'
// Allow two minutes to settle between long trips to the estate.
export const slotTime=180_000
const cheerTime=2500,returnLimit=32_000,minBreak=120_000
const leisure=['sleep','stretch','read','snack','curl','jacks','dream','lounge']
const mod=(n,d)=>((n%d)+d)%d

function identity(team,index){
  return {team,index,seed:(index*997+(team==='codex'?57:491))%10007}
}

export function initial(){
  return {layout,raining:false,workers:teams.flatMap(team=>Array.from({length:residents},(_,i)=>identity(team,i)))}
}

// Retain the agent assignments on upgrade, never the old office's coordinates.
export function currentLayout(state){
  if(state.layout===layout)return state
  const workers=state.workers.filter(w=>w.agent||w.index<residents)
    .map(w=>({...identity(w.team,w.index),agent:w.agent??null}))
  return {...state,workers,layout,raining:false}
}

// Waypoint times are absolute in storage. Rendering is a pure sample of the
// same route in each tab, including after a restart or hidden-tab suspension.
const seated=new Set(['sleep','curl','lounge','read','snack','dream','fish','coffee','tackle','dangle'])
function travel(from,to,start,speed,limit=Infinity,animate=true){
  const path=swimRoute(from,to,route)
  let distance=0
  const points=path.map(({x,y,pool},i)=>{
    if(i)distance+=Math.hypot(x-path[i-1].x,y-path[i-1].y)
    return pool===undefined?{x,y,t:distance}:{x,y,t:distance,pool}
  })
  // Get up at the original seat before taking the first stride. Avoid
  // adding a pause when changing direction halfway through a walk.
  const rise=animate&&distance&&seated.has(from.pose)?320:0
  const duration=Math.min(limit-rise,distance*1000/speed)
  const first=start+rise
  for(const p of points)p.t=first+duration*(distance?p.t/distance:0)
  const walk={start,end:first+duration,points,dir:from.dir}
  if(rise&&from.seat)walk.riseFrom=from.seat
  if(animate&&seated.has(to.pose)){
    walk.seatDir=to.dir
    if(to.seat)walk.sitOn=to.seat
  }
  return walk
}

function moving({start,end,points,dir,seatDir,riseFrom,sitOn},now,pose){
  const first=points[0]
  if(now<first.t){
    return {x:first.x,y:first.y,dir,pose,elapsed:now-start,seat:riseFrom,seating:(first.t-now)/(first.t-start)}
  }
  const i=points.findIndex(p=>p.t>now)
  const a=points[i-1],b=points[i]
  const f=(now-a.t)/(b.t-a.t)
  const dx=b.x-a.x,dy=b.y-a.y
  const p={x:a.x+dx*f,y:a.y+dy*f,dir:dx<0?'left':'right',
    away:dy<-Math.abs(dx)*.5,pose,elapsed:now-start}
  const pool=a.pool??b.pool
  if(pool!==undefined){
    return inWater(p,pool,a.pool===undefined||b.pool===undefined)
  }
  if(seatDir&&pose==='walk'&&end-now<180){
    p.seating=1-(end-now)/180
    p.seat=sitOn
    p.dir=seatDir
    p.away=false
  }
  return p
}

// Everyone has a different seat to retreat to in a downpour. Pair each
// interior with a nearby outdoor activity along the same branch of the trail.
function visit(place,seat,phase,outside,beach){
  const desk=seat<2 && (place===cafe||place===library)
  return {inside:place.indoor[seat],workSeat:place.workSeats[seat],outside,beach,desk,offset:phase*4*slotTime/20}
}
const {library,cafe,springs,shack,red,gold}=placeById
// Each chair has one owner across breaks and work. Pair residents whose
// shore breaks overlap so they can share a table in each part of the bay.
const visits={
  codex:[
    visit(library,0,2),visit(cafe,0,19,springs.outdoor[0]),
    visit(library,2,9,undefined,beachChairs[4]),visit(red,0,4,red.outdoor[0],beachChairs[0]),
    visit(shack,0,3,shack.outdoor[0]),visit(cafe,2,0,cafe.outdoor[0],beachChairs[3]),
    visit(library,4,16,library.outdoor[0]),visit(shack,2,13,shack.outdoor[1],beachBeds[0]),
    visit(gold,0,8,gold.outdoor[0]),visit(cafe,4,15,springs.outdoor[2],beachBeds[2]),
  ],
  claude:[
    visit(cafe,1,10,springs.outdoor[1]),visit(library,1,6),
    visit(library,3,18,undefined,beachChairs[2]),visit(gold,1,11,gold.outdoor[1],beachChairs[5]),
    visit(shack,1,7,shack.outdoor[2]),visit(cafe,3,1,cafe.outdoor[1]),
    visit(library,5,12,library.outdoor[1],beachBeds[1]),visit(red,1,14,red.outdoor[1],beachBeds[3]),
    visit(shack,3,17,shack.outdoor[3]),visit(cafe,5,5,springs.outdoor[3],beachChairs[1]),
  ],
}
const visitFor=w=>visits[w.team][w.index]
const mansionFor=w=>mansionVisits[w.team][w.index]
function shelterSeat(w){
  if(w.pavilion)return pavilionFor(w)
  const room=mansionFor(w)
  return w.stayInside||room?.seat==='sofa'?room:visitFor(w).inside
}
const indoorWorker=w=>visitFor(w)?.desk||mansionFor(w)?.seat==='sofa'
// After the indoor seats, spread the next pair across the two beaches.
const firstChairs=new Set([beachChairs[0],beachChairs[5]])
const workRank=w=>indoorWorker(w)?2:Number(firstChairs.has(visitFor(w).beach))
const guestSeats={
  codex:[library.guests[0],cafe.guests[0],shack.guests[0],cafe.guests[2]],
  claude:[cafe.guests[1],library.guests[1],shack.guests[1],cafe.guests[3]],
}
const indoorSeat=w=>w.index<residents?visitFor(w).workSeat:guestSeats[w.team][w.guestSeat]
const turnAt=(w,now)=>Math.floor((now+visitFor(w).offset)/slotTime)
const rounds=4
function stop(w,turn,lighting){
  const {inside,outside,beach,offset}=visitFor(w)
  const slot=mod(turn,4),cycle=Math.floor(turn/4)
  const swim=swimStop(w,slot,cycle)
  if(swim){
    // Decide before setting out. A saved return walk has already committed
    // to its destination, even if the lighting preset changes on the way.
    const mode=w.returnTurn===turn?w.returnLighting??'day':lighting
    const night=weatherAt(turn*slotTime-offset,{lighting:mode}).night
    if(hash(turn+w.seed*73856093)/4294967296<.9*night){
      return {...restSpot(w.team,w.index,1),pose:'sleep'}
    }
    return swim
  }
  const outing=gardenStop(w,slot,cycle)
  if(outing)return outing
  // Alternate the two indoor visits. Stagger by resident so both the
  // village and mansion stay busy and every original stop remains in use.
  if(slot===2&&mod(cycle+w.seed,2))return mansionFor(w)??inside
  if(slot===2)return inside
  if(slot===3&&outside)return outside
  const pose=slot===0&&w.index%4===0?'fish':leisure[mod(w.seed+cycle+slot,leisure.length)]
  if(slot<2&&pose!=='fish'){
    const choices=outings[w.team][w.index]
    const round=mod(cycle+w.seed,rounds)
    // Visit a pair in opposite directions on successive outings. Keep
    // fishing and the first shore break on shorter excursions.
    const destination=slot===1?choices[round]:round<2?choices[1-round]:null
    if(destination?.shadeTree!==undefined&&mod(Math.floor(cycle/rounds),2)===0){
      return {...destination,pose:'sleep'}
    }
    if(destination)return {...destination,pose}
    // The first stop on shorter outings is a seated shore break. Leave
    // the next stop free for the usual stroll or a nap on the sand.
    if(slot===0&&beach){
      if(beach.seat==='beachBed')return {...beach,pose:pose==='dream'?'sleep':'lounge'}
      return {...beach,pose:pose==='snack'&&beach.dir==='right'?'coffee':pose}
    }
  }
  return {...restSpot(w.team,w.index,slot===3?2:slot),pose}
}

// Draw once per arrival, not once per frame. Use the light at that
// instant so a sunrise, a refresh or another tab cannot cut a nap short.
function settled(w,p,arrival,now,lighting){
  const elapsed=now-arrival
  const nap=p.pose==='sleep'||p.pose==='curl'
  const bed=p.seat==='beachBed'
  const softSeat=p===hammock||p===pavilionFor(w)||p===mansionFor(w)&&(nap||p.pose==='lounge'||p.pose==='read')
  const safe=bed||softSeat||p===visitFor(w).inside||p.shadeTree!==undefined||(!p.area&&!p.place&&onBeach(p))
  let pose=p.pose
  const exercise=pose==='stretch'||pose==='jacks'
  if(!safe&&nap)pose=p.pose==='sleep'?'read':'lounge'
  if(exercise||safe&&seated.has(pose)&&pose!=='fish'){
    const night=weatherAt(arrival,{lighting}).night
    const roll=hash(Math.floor(arrival/1000)+w.seed*73856093)/4294967296
    if(nap&&roll<.2*(1-night))pose=bed?'lounge':'read'
    if(!nap&&roll<.9*night)pose=safe?'sleep':'read'
  }
  return {...p,pose,elapsed}
}
const walks=new Map()
function activity(w,p,turn,arrival,now,lighting){
  if(p.swimStop!==undefined){
    const end=(turn+1)*slotTime-visitFor(w).offset
    return swimming(w,p.swimStop,arrival,now,end)
  }
  return settled(w,p,arrival,now,lighting)
}
function rest(w,now,lighting){
  if(w.sheltered)return settled(w,shelterSeat(w),w.motion.end,now,lighting)
  const turn=turnAt(w,now)
  // A trip back from work replaces the scheduled walk to this stop.
  // Stay there until the next scheduled departure, even if we arrived early.
  if(w.returnTurn!==undefined && turn<=w.returnTurn){
    return activity(w,stop(w,w.returnTurn,lighting),w.returnTurn,w.motion.end,now,lighting)
  }
  const elapsed=now+visitFor(w).offset-turn*slotTime
  // Both the walk out and the walk back depend on this round's destination.
  const from=stop(w,turn-1,lighting),to=stop(w,turn,lighting)
  const key=w.team+w.index+'/'+mod(turn,4*16)+'/'+(from.swimStop??to.swimStop??'dry')
  if(!walks.has(key)){
    const pace=(from.area||to.area?87:from.place||to.place?74:40)+w.seed%10
    walks.set(key,travel(from,to,0,pace,returnLimit))
  }
  const walk=walks.get(key)
  if(elapsed<walk.end)return moving(walk,elapsed,'walk')
  return activity(w,to,turn,turn*slotTime-visitFor(w).offset+walk.end,now,lighting)
}

function workplace(w){
  if(w.pavilion)return pavilionFor(w)
  const visit=visitFor(w)
  if(visit?.desk)return {...indoorSeat(w),desk:true}
  if(mansionFor(w)?.seat==='sofa')return mansionFor(w)
  if(w.sheltered)return indoorSeat(w)
  if(visit?.beach?.seat==='beachChair')return visit.beach
  return workSpot(w.team,w.index)
}

function work(w,now){
  const elapsed=Math.max(0,now-(w.motion?.end??w.agent.since??0))
  const activity=w.agent.activity
  const thinking=activity==='thinking'||activity==='approval'||activity==='reading'||
    (activity==='working' && elapsed%40_000>=31_000)
  // The laptop opens only on arrival. A status change or a change of
  // posture should continue the work animation from the same clock.
  const period=47_000+w.seed%17*1000
  const spot=workplace(w)
  const shift=spot.seat?0:Math.floor(elapsed/period)
  const prone=!spot.seat&&(shift+w.index+(w.team==='codex'?0:1))%2
  const pose=prone?(thinking?'bellyThink':'bellyCode'):(thinking?'sitThink':'sitCode')
  const person={...spot,pose,elapsed,postureStart:shift*period}
  // If the job interrupted a break on this chair, open the laptop in place.
  if((spot.seat==='beachChair'||spot.seat==='sofa')&&w.motion?.start===w.motion?.end)person.seating=1
  return person
}

function position(w,now,lighting){
  const {motion}=w
  if(motion && now<motion.start){
    if(w.outing){
      const {walk,tree,fruitId=tree}=w.outing
      const {x,y,dir,kind}=branch(fruitId)
      if(now<walk.end&&walk.start<walk.end)return {...moving(walk,Math.max(now,walk.start),'walk'),tree,fruitId,fruit:kind}
      return {x,y,dir,tree,fruitId,pose:'harvest',fruit:kind,elapsed:Math.max(0,now-walk.end)}
    }
    if(w.agent && w.index>=residents)return null // waiting for a gap at the entrance
    if(!w.agent && motion.start===w.finished+cheerTime){
      const {x,y}=motion.points[0]
      return {x,y,dir:w.dir,pose:'cheer',elapsed:Math.max(0,now-w.finished)}
    }
    // A storage update may arrive between ticks of the 30 fps clock.
    now=motion.start
  }
  if(motion && now<motion.end)return moving(motion,now,w.agent?'run':'walk')
  if(w.agent)return work(w,now)
  return w.index<residents?rest(w,now,lighting):null
}

export function frame(state,now,lighting=state.lighting){
  const result=[]
  for(const w of state.workers){
    const p=position(w,now,lighting)
    if(p)result.push({team:w.team,index:w.index,seed:w.seed,agent:w.agent??null,away:false,...p})
  }
  return result
}

// Normally every tab draws the exact shared frame. If a storage event is
// late or rendering stalls, cover the missed distance along walkable ground
// instead of jumping. This short catch-up never changes the saved schedule.
export function createPlayback(){
  let previous,last=0,synced,lastLight
  const speed=150
  return (state,now,lighting)=>{
    if(previous&&now===last)return [...previous.values()]
    const elapsed=Math.min(100,Math.max(1000/30,now-last))
    // A scheduled walk to a distant wing can be faster than catch-up
    // speed. Follow the shared waypoints directly on uninterrupted frames.
    const continuous=state===synced&&lighting===lastLight&&now>last&&now-last<=100
    lastLight=lighting
    synced=state
    const people=frame(state,now,lighting)
    const next=new Map()
    function advance(from,to){
      if(Math.hypot(to.x-from.x,to.y-from.y)<=speed*elapsed/1000+.001)return false
      const trip=travel(from,to,0,speed,Infinity,false)
      synced=undefined
      const pose=to.agent?'run':'walk'
      delete to.pool
      delete to.inlet
      delete to.immersion
      Object.assign(to,moving(trip,elapsed,pose))
      delete to.place
      delete to.area
      delete to.desk
      delete to.seat
      delete to.bringChair
      if(from.pose===pose)to.elapsed+=from.elapsed
      return true
    }
    for(const person of people){
      const id=person.team+person.index
      if(previous&&!continuous){
        const from=previous.get(id)??entrySpot(person.team)
        advance(from,person)
      }
      next.set(id,person)
    }
    // A late departure can arrive after the entire exit walk ended.
    // Keep that visitor visible until they reach the entrance.
    if(previous&&!continuous)for(const [id,w] of previous){
      if(w.index<residents||next.has(id))continue
      const guest={...w,...entrySpot(w.team),agent:null}
      if(advance(w,guest)){
        next.set(id,guest)
        people.push(guest)
      }
    }
    previous=next
    last=now
    return people
  }
}

// Vary the pace so runners don't stay on top of one another on narrow trails.
const retreat=(w,from,start)=>travel(from,w.agent?workplace(w):shelterSeat(w),start,116+w.seed%17)
function leave(w,from,start,finished,raining,lighting){
  const next={...identity(w.team,w.index),finished,dir:from.dir}
  if(w.index>=residents){
    next.motion=travel(from,entrySpot(w.team,w.index),start,80)
  }else if(raining){
    next.sheltered=true
    // Residents on a garden walk have a reserved place in one of the
    // nearby buildings. Return there without crossing the village in rain.
    if(from.place==='pavilion')next.pavilion=true
    else if(from.y<0&&mansionFor(w))next.stayInside=true
    next.motion=retreat(next,from,start)
  }else{
    // Rejoin at a departure that leaves a full break after the walk,
    // even when the job ended just before a scheduled departure.
    next.returnTurn=turnAt(w,start+returnLimit+minBreak)
    next.returnLighting=lighting??'auto'
    next.motion=travel(from,stop(next,next.returnTurn,lighting),start,76+w.seed%10,returnLimit)
  }
  return next
}

// Idle residents take turns. A visiting Wildling can also stop for fruit
// on the way home, after celebrating and before leaving the map.
function available(w,now){
  if(w.agent||w.motion?.start>now)return false
  return w.index<residents||(!w.outing&&w.motion.end>now)
}
export function canForage(state,now){
  return !state.raining&&!state.workers.some(w=>w.outing&&now<w.motion.start)&&
    state.workers.some(w=>available(w,now))
}

// The worker books the trip and the exact pluck time together. Nobody
// needs to keep a tab open or race another tab to commit the pickup.
export function forage(state,now,{tree,fruitId=tree,view}={}){
  const orchard=state.orchard??newOrchard(now)
  const current=state.orchard?state:{...state,orchard}
  if(!canForage(current,now)||(fruitId===undefined&&now<orchard.next))return current
  const ripe=ripeFruit(orchard,now)
  if(ripe.length<=reserve)return current
  let spot=ripe.find(s=>s.id===fruitId)
  if(fruitId===undefined){
    const visible=view?ripe.filter(p=>p.x>=view.x+50&&p.x<view.x+view.width-50&&
      p.y>=view.y+110&&p.y<view.y+view.height-25):[]
    // Prefer a visit the user can see, but leave a couple of ripe
    // branches in a familiar view when the rest of the grove has plenty.
    const choices=visible.length>2||!orchard.turn&&visible.length
      ?visible:ripe.filter(p=>!visible.includes(p))
    // Give each eligible branch a visit before repeating one. Otherwise
    // a change in walking time can leave a ripe branch untouched for days.
    const unvisited=choices.filter(p=>orchard.picked[p.id]===undefined)
    const pool=unvisited.length?unvisited:choices
    spot=pool[hash(now)%pool.length]
  }
  if(!spot)return current
  const free=state.workers.filter(w=>{
    if(!available(w,now))return false
    if(fruitId!==undefined||w.index>=residents)return true
    const p=position(w,now,state.lighting)
    return p.pose==='walk'||p.elapsed>=minBreak
  })
  if(!free.length)return current
  const rank=w=>2*w.index+teams.indexOf(w.team)
  free.sort((a,b)=>rank(a)-rank(b))
  // Clicks call the nearest free Wildling by actual walking distance.
  // Automatic visits rotate across the roster, skipping busy workers.
  const turn=free.find(w=>rank(w)>=orchard.turn)??free[0]
  const candidates=fruitId===undefined?[turn]:free
  let picker,walk
  for(const w of candidates){
    const path=travel(position(w,now,state.lighting),spot,now,88)
    if(!walk||path.end<walk.end){picker=w;walk=path}
  }
  const home=leave(picker,spot,walk.end+harvest.duration,picker.finished,false,state.lighting)
  const next={...home,outing:{tree:spot.tree,fruitId:spot.id,walk}}
  const nextTurn=fruitId===undefined?rank(picker)+1:orchard.turn
  return {...current,workers:state.workers.map(w=>w===picker?next:w),
    orchard:bookFruit(orchard,spot.id,walk.end+harvest.pluck,ripe.length,nextTurn)}
}

// A new job or rain can interrupt the walk. Release an unpicked fruit,
// but keep the full regrowth clock once it has actually left the branch.
function withOrchard(state,next,now){
  const orchard=state.orchard
  if(!orchard)return next
  const canceled=state.workers.find(w=>w.outing&&now<w.motion.start&&!next.workers.includes(w))
  if(!canceled)return {...next,orchard}
  const {tree,fruitId=tree}=canceled.outing
  if(now>=orchard.picked[fruitId])return {...next,orchard}
  const picked={...orchard.picked}
  delete picked[fruitId]
  return {...next,orchard:{...orchard,picked,next:now+30_000}}
}

// Visiting workers can outlast lower-numbered guests. Reserve spare seats by
// availability, keeping existing assignments until the visitor starts home.
function shelterGuests(workers,now){
  const occupied=new Set(workers.filter(w=>w.guestSeat!==undefined).map(indoorSeat))
  return workers.map(w=>{
    if(w.index<residents||!w.agent||w.sheltered)return w
    const guestSeat=guestSeats[w.team].findIndex(p=>!occupied.has(p))
    if(guestSeat<0)return w
    const guest={...w,sheltered:true,guestSeat}
    occupied.add(indoorSeat(guest))
    // A queued visitor must still wait for the gap at the trailhead.
    const from=position(w,now)
    guest.motion=retreat(guest,from??entrySpot(w.team),from?now:w.motion.start)
    return guest
  })
}

// The worker (or the offline demo) stores these reroutes once, so a new tab
// joins a walk already in progress. After the rain, leave open laptops in
// place until the job ends. Never cancel an in-progress celebration.
export function shelter(state,raining,now,lighting=state.lighting){
  if(lighting!==state.lighting)state={...state,lighting}
  if(!!state.raining===raining)return state
  const workers=state.workers.map(w=>{
    if(w.outing&&now<w.motion.start)return leave(w,position(w,now,lighting),now,w.finished,raining,lighting)
    if(w.index>=residents)return w
    if(w.agent){
      if(!raining||w.sheltered||indoorWorker(w)||w.pavilion)return w
      const sheltered={...w,sheltered:true}
      return {...sheltered,motion:retreat(sheltered,position(w,now),now)}
    }
    const from=position(w,now,lighting)
    return leave(w,from,from.pose==='cheer'?w.motion.start:now,w.finished,raining,lighting)
  })
  return withOrchard(state,{...state,raining,workers:raining?shelterGuests(workers,now):workers},now)
}

const key=a=>a.team+'|'+a.id
// Only the service worker assigns agents. Refreshes from a native snapshot
// keep existing trips intact even if the activity or list order changes.
export function reconcile(state,agents,now,{celebrate=true}={}){
  const current=currentLayout(state)
  const {lighting='auto'}=current
  const raining=!!current.raining
  const pending=new Map(agents.map(a=>[key(a),a]))
  const workers=[]
  for(const w of current.workers){
    if(!w.agent){
      if(w.index<residents||w.motion.end>now)workers.push(w)
      continue
    }
    const id=key(w.agent)
    const agent=pending.get(id)
    pending.delete(id)
    if(agent)workers.push({...w,agent})
    else{
      const from=position(w,now)
      // A short-lived visitor may not have reached the entrance yet.
      if(from)workers.push(leave(w,from,now+(celebrate&&from.pool===undefined?cheerTime:0),now,raining,lighting))
    }
  }
  for(const team of teams){
    const arrivals=Array.from(pending.values()).filter(a=>a.team===team)
    if(!arrivals.length)continue
    const locals=workers.filter(w=>w.team===team)
    // Keep celebrations uninterrupted when possible. Prefer the café and
    // library desks and office sofas, rotating workers with indoor seats.
    const cheering=w=>w.finished+cheerTime>now
    const free=locals.filter(w=>!w.agent&&w.index<residents)
      .sort((a,b)=>cheering(a)-cheering(b)||workRank(b)-workRank(a)||
        (a.finished??0)-(b.finished??0))
    const used=new Set(locals.map(w=>w.index))
    const spacing=Math.min(350,4200/Math.max(1,arrivals.length-free.length-1))
    let index=residents,delay=0
    for(const agent of arrivals){
      const idle=free.shift()
      if(!idle)while(used.has(index))index++
      const w=identity(team,idle?idle.index:index++)
      const from=idle?position(idle,now,lighting):entrySpot(team,w.index)
      if(raining&&idle)w.sheltered=true
      // Lilac works at the pavilion in dry weather. Both readers can stay
      // at their own cushions if the job arrives while they're sheltered.
      if(from.place==='pavilion'||!raining&&team==='codex'&&w.index===6)w.pavilion=true
      const motion=travel(from,workplace(w),now+delay,122+w.seed%16)
      const next={...w,agent,motion}
      if(idle)workers[workers.indexOf(idle)]=next
      else {
        workers.push(next)
        delay+=spacing
      }
    }
  }
  return withOrchard(current,{workers:raining?shelterGuests(workers,now):workers,layout,raining,lighting},now)
}
