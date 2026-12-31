import {workSpot,restSpot,entrySpot,route} from './wild-paths.js'
import {placeById} from './village.js'
import {harvest} from './fruit-art.js'
import {newOrchard,branch,bookFruit,ripeTrees,reserve} from './orchard.js'
import {hash} from './shore-weather.js'

export const teams=['codex','claude']
export const residents=10
// Keep assignments and their starting times, but discard the old beach routes.
const layout='village1'
const slotTime=48_000,cheerTime=2500,returnLimit=32_000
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
function travel(from,to,start,speed,limit=Infinity){
  const path=route(from,to)
  let distance=0
  const points=path.map(({x,y},i)=>{
    if(i)distance+=Math.hypot(x-path[i-1].x,y-path[i-1].y)
    return {x,y,t:distance}
  })
  const duration=Math.min(limit,distance*1000/speed)
  for(const p of points)p.t=start+duration*(distance?p.t/distance:0)
  return {start,end:start+duration,points}
}

function moving({start,points},now,pose){
  const i=points.findIndex(p=>p.t>now)
  const a=points[i-1],b=points[i]
  const f=(now-a.t)/(b.t-a.t)
  const dx=b.x-a.x,dy=b.y-a.y
  return {x:a.x+dx*f,y:a.y+dy*f,dir:dx<0?'left':'right',
    away:dy<-Math.abs(dx)*.5,pose,elapsed:now-start}
}

// Everyone has a different seat to retreat to in a downpour. Pair each
// interior with a nearby outdoor activity along the same branch of the trail.
function visit(place,seat,phase,outside){
  const desk=seat<2 && (place===cafe||place===library)
  return {inside:place.indoor[seat],outside,desk,offset:phase*4*slotTime/20}
}
const {library,cafe,springs,shack,red,gold}=placeById
const visits={
  codex:[
    visit(library,0,2),visit(cafe,0,19,springs.outdoor[0]),
    visit(library,2,9),visit(red,0,4,red.outdoor[0]),
    visit(shack,0,3,shack.outdoor[0]),visit(cafe,2,0,cafe.outdoor[0]),
    visit(library,4,16,library.outdoor[0]),visit(shack,2,13,shack.outdoor[1]),
    visit(gold,0,8,gold.outdoor[0]),visit(cafe,4,15,springs.outdoor[2]),
  ],
  claude:[
    visit(cafe,1,10,springs.outdoor[1]),visit(library,1,6),
    visit(library,3,18),visit(gold,1,11,gold.outdoor[1]),
    visit(shack,1,7,shack.outdoor[2]),visit(cafe,3,1,cafe.outdoor[1]),
    visit(library,5,12,library.outdoor[1]),visit(red,1,14,red.outdoor[1]),
    visit(shack,3,17,shack.outdoor[3]),visit(cafe,5,5,springs.outdoor[3]),
  ],
}
const visitFor=w=>visits[w.team][w.index]
const guestSeats={
  codex:[library.guests[0],cafe.guests[0],shack.guests[0],cafe.guests[2]],
  claude:[cafe.guests[1],library.guests[1],shack.guests[1],cafe.guests[3]],
}
const indoorSeat=w=>w.index<residents?visitFor(w).inside:guestSeats[w.team][w.guestSeat]
const turnAt=(w,now)=>Math.floor((now+visitFor(w).offset)/slotTime)
function stop(w,turn){
  const {inside,outside}=visitFor(w)
  const slot=mod(turn,4)
  if(slot===2)return inside
  if(slot===3&&outside)return outside
  const pose=slot===0&&w.index%4===0?'fish':leisure[mod(w.seed+Math.floor(turn/4)+slot,leisure.length)]
  return {...restSpot(w.team,w.index,slot===3?2:slot),pose}
}
const walks=new Map()
function rest(w,now){
  if(w.sheltered)return {...visitFor(w).inside,elapsed:now-w.motion.end}
  const turn=turnAt(w,now)
  // A trip back from work replaces the scheduled walk to this stop.
  // Stay there until the next scheduled departure, even if we arrived early.
  if(w.returnTurn!==undefined && turn<=w.returnTurn)return {...stop(w,w.returnTurn),elapsed:now-w.motion.end}
  const elapsed=now+visitFor(w).offset-turn*slotTime
  const key=w.team+w.index+'/'+mod(turn,4)
  if(!walks.has(key)){
    const from=stop(w,turn-1),to=stop(w,turn)
    const pace=(from.place||to.place?74:40)+w.seed%10
    walks.set(key,travel(from,to,0,pace,returnLimit))
  }
  const walk=walks.get(key)
  if(elapsed<walk.end)return moving(walk,elapsed,'walk')
  return {...stop(w,turn),elapsed:elapsed-walk.end}
}

function workplace(w){
  if(visitFor(w)?.desk)return {...visitFor(w).inside,desk:true}
  if(w.sheltered)return indoorSeat(w)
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
  const seat=workplace(w)
  const shift=seat.place?0:Math.floor(elapsed/period)
  const prone=!seat.place&&(shift+w.index+(w.team==='codex'?0:1))%2
  const pose=prone?(thinking?'bellyThink':'bellyCode'):(thinking?'sitThink':'sitCode')
  return {...seat,pose,elapsed,postureStart:shift*period}
}

function position(w,now){
  const {motion}=w
  if(motion && now<motion.start){
    if(w.outing){
      const {walk,tree}=w.outing
      const {x,y,dir,kind}=branch(tree)
      if(now<walk.end&&walk.start<walk.end)return {...moving(walk,Math.max(now,walk.start),'walk'),tree,fruit:kind}
      return {x,y,dir,tree,pose:'harvest',fruit:kind,elapsed:Math.max(0,now-walk.end)}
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
  return w.index<residents?rest(w,now):null
}

export function frame(state,now){
  const result=[]
  for(const w of state.workers){
    const p=position(w,now)
    if(p)result.push({team:w.team,index:w.index,seed:w.seed,agent:w.agent??null,away:false,...p})
  }
  return result
}

// Normally every tab draws the exact shared frame. If a storage event is
// late or rendering stalls, cover the missed distance along walkable ground
// instead of jumping. This short catch-up never changes the saved schedule.
export function createPlayback(){
  let previous,last=0
  const speed=150
  return (state,now)=>{
    if(previous&&now===last)return [...previous.values()]
    const elapsed=Math.min(100,Math.max(1000/30,now-last))
    const people=frame(state,now)
    const next=new Map()
    function advance(from,to){
      if(Math.hypot(to.x-from.x,to.y-from.y)<=speed*elapsed/1000+.001)return false
      const trip=travel(from,to,0,speed,Infinity)
      const pose=to.agent?'run':'walk'
      Object.assign(to,moving(trip,elapsed,pose))
      delete to.place
      delete to.desk
      if(from.pose===pose)to.elapsed+=from.elapsed
      return true
    }
    for(const person of people){
      const id=person.team+person.index
      if(previous){
        const from=previous.get(id)??entrySpot(person.team)
        advance(from,person)
      }
      next.set(id,person)
    }
    // A late departure can arrive after the entire exit walk ended.
    // Keep that visitor visible until they reach the entrance.
    if(previous)for(const [id,w] of previous){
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
const retreat=(w,from,start)=>travel(from,indoorSeat(w),start,116+w.seed%17)
function leave(w,from,start,finished,raining){
  const next={...identity(w.team,w.index),finished,dir:from.dir}
  if(w.index>=residents){
    next.motion=travel(from,entrySpot(w.team,w.index),start,80)
  }else if(raining){
    next.sheltered=true
    next.motion=retreat(w,from,start)
  }else{
    // Reserve a stop far enough ahead for the walk and a moment's rest.
    next.returnTurn=turnAt(w,start+returnLimit+5000)
    next.motion=travel(from,stop(w,next.returnTurn),start,76+w.seed%10,returnLimit)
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
export function forage(state,now,{tree,view}={}){
  const orchard=state.orchard??newOrchard(now)
  const current=state.orchard?state:{...state,orchard}
  if(!canForage(current,now)||(tree===undefined&&now<orchard.next))return current
  const ripe=ripeTrees(orchard,now)
  if(ripe.length<=reserve)return current
  let spot=ripe.find(s=>s.tree===tree)
  if(tree===undefined){
    const visible=view?ripe.filter(p=>p.x>=view.x+50&&p.x<view.x+view.width-50&&
      p.y>=view.y+110&&p.y<view.y+view.height-25):[]
    const choices=visible.length?visible:ripe
    spot=choices[hash(now)%choices.length]
  }
  if(!spot)return current
  const free=state.workers.filter(w=>available(w,now))
  const rank=w=>2*w.index+teams.indexOf(w.team)
  free.sort((a,b)=>rank(a)-rank(b))
  // Clicks call the nearest free Wildling by actual walking distance.
  // Automatic visits rotate across the roster, skipping busy workers.
  const turn=free.find(w=>rank(w)>=orchard.turn)??free[0]
  const candidates=tree===undefined?[turn]:free
  let picker,walk
  for(const w of candidates){
    const path=travel(position(w,now),spot,now,88)
    if(!walk||path.end<walk.end){picker=w;walk=path}
  }
  const home=leave(picker,spot,walk.end+harvest.duration,picker.finished,false)
  const next={...home,outing:{tree:spot.tree,walk}}
  return {...current,workers:state.workers.map(w=>w===picker?next:w),
    orchard:bookFruit(orchard,spot.tree,walk.end+harvest.pluck,ripe.length,rank(picker)+1)}
}

// A new job or rain can interrupt the walk. Release an unpicked fruit,
// but keep the full regrowth clock once it has actually left the branch.
function withOrchard(state,next,now){
  const orchard=state.orchard
  if(!orchard)return next
  const canceled=state.workers.find(w=>w.outing&&now<w.motion.start&&now<orchard.picked[w.outing.tree]&&
    !next.workers.includes(w))
  if(!canceled)return {...next,orchard}
  const picked={...orchard.picked}
  delete picked[canceled.outing.tree]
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
export function shelter(state,raining,now){
  if(!!state.raining===raining)return state
  const workers=state.workers.map(w=>{
    if(w.outing&&now<w.motion.start)return leave(w,position(w,now),now,w.finished,raining)
    if(w.index>=residents)return w
    if(w.agent){
      if(!raining||w.sheltered||visitFor(w).desk)return w
      return {...w,sheltered:true,motion:retreat(w,position(w,now),now)}
    }
    const from=position(w,now)
    return leave(w,from,from.pose==='cheer'?w.motion.start:now,w.finished,raining)
  })
  return withOrchard(state,{...state,raining,workers:raining?shelterGuests(workers,now):workers},now)
}

const key=a=>a.team+'|'+a.id
// Only the service worker assigns agents. Refreshes from a native snapshot
// keep existing trips intact even if the activity or list order changes.
export function reconcile(state,agents,now,{celebrate=true}={}){
  const current=currentLayout(state)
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
      if(from)workers.push(leave(w,from,now+(celebrate?cheerTime:0),now,raining))
    }
  }
  for(const team of teams){
    const arrivals=Array.from(pending.values()).filter(a=>a.team===team)
    if(!arrivals.length)continue
    const locals=workers.filter(w=>w.team===team)
    // Keep celebrations uninterrupted when possible. Prefer the café and
    // library desks, rotating workers with the same kind of seat.
    const cheering=w=>w.finished+cheerTime>now
    const free=locals.filter(w=>!w.agent&&w.index<residents)
      .sort((a,b)=>cheering(a)-cheering(b)||visitFor(b).desk-visitFor(a).desk||
        (a.finished??0)-(b.finished??0))
    const used=new Set(locals.map(w=>w.index))
    const spacing=Math.min(350,4200/Math.max(1,arrivals.length-free.length-1))
    let index=residents,delay=0
    for(const agent of arrivals){
      const idle=free.shift()
      if(!idle)while(used.has(index))index++
      const w=identity(team,idle?idle.index:index++)
      const from=idle?position(idle,now):entrySpot(team,w.index)
      if(raining&&idle)w.sheltered=true
      const motion=travel(from,workplace(w),now+delay,122+w.seed%16)
      const next={...w,agent,motion}
      if(idle)workers[workers.indexOf(idle)]=next
      else {
        workers.push(next)
        delay+=spacing
      }
    }
  }
  return withOrchard(current,{workers:raining?shelterGuests(workers,now):workers,layout,raining},now)
}
