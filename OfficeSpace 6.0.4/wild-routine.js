import {workSpot,restSpot,entrySpot,route} from './wild-paths.js'

export const teams=['codex','claude']
export const residents=10
// The larger cast uses wider spacing. Discard routes to the previous seats
// on upgrade, keeping the same active workers and their start times.
const layout='shore2'
const slotTime=48_000,cheerTime=2500,returnLimit=18_000
const leisure=['sleep','stretch','read','snack','curl','jacks','dream','lounge']
const mod=(n,d)=>((n%d)+d)%d

function identity(team,index){
  return {team,index,seed:(index*997+(team==='codex'?57:491))%10007}
}

export function initial(){
  return {layout,workers:teams.flatMap(team=>Array.from({length:residents},(_,i)=>identity(team,i)))}
}

// Retain the agent assignments on upgrade, never the old office's coordinates.
export function currentLayout(state){
  if(state.layout===layout)return state
  const workers=state.workers.filter(w=>w.agent||w.index<residents)
    .map(w=>({...identity(w.team,w.index),agent:w.agent??null}))
  return {...state,workers,layout}
}

// Waypoint times are absolute in storage. Rendering is a pure sample of the
// same route in each tab, including after a restart or hidden-tab suspension.
function travel(from,to,start,speed,limit){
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

// Each of the 20 regulars starts their own three-stop circuit at a
// different phase. Eight activities rotate independently of the stops.
function offset(w){
  // Give Rowan a head start where Cinnamon joins the same narrow trail.
  const lead=w.team==='claude'&&w.index===9?750:0
  return ((w.index*11+(w.team==='codex'?0:10))%20)*(3*slotTime/20)+lead
}
function resting(w,turn,elapsed){
  const slot=mod(turn,3)
  const pose=slot===0 && w.index%4===0?'fish':leisure[mod(w.seed+turn,leisure.length)]
  return {...restSpot(w.team,w.index,slot),pose,elapsed}
}
const walks=new Map()
function rest(w,now){
  const turn=Math.floor((now+offset(w))/slotTime)
  // A trip back from work replaces the scheduled walk to this stop.
  // Stay there until the next scheduled departure, even if we arrived early.
  if(w.returnTurn!==undefined && turn<=w.returnTurn)return resting(w,w.returnTurn,now-w.motion.end)
  const elapsed=now+offset(w)-turn*slotTime
  const slot=mod(turn,3)
  const key=w.team+w.index+'/'+slot
  if(!walks.has(key)){
    const from=restSpot(w.team,w.index,mod(slot-1,3))
    const to=restSpot(w.team,w.index,slot)
    walks.set(key,travel(from,to,0,40+w.seed%10,returnLimit))
  }
  const walk=walks.get(key)
  if(elapsed<walk.end)return moving(walk,elapsed,'walk')
  return resting(w,turn,elapsed-walk.end)
}

function work(w,now){
  const elapsed=Math.max(0,now-(w.motion?.end??w.agent.since??0))
  const activity=w.agent.activity
  const thinking=activity==='thinking'||activity==='approval'||activity==='reading'||
    (activity==='working' && elapsed%40_000>=31_000)
  // The laptop opens only on arrival. A status change or a change of
  // posture should continue the work animation from the same clock.
  const period=47_000+w.seed%17*1000
  const shift=Math.floor(elapsed/period)
  const prone=(shift+w.index+(w.team==='codex'?0:1))%2
  const pose=prone?(thinking?'bellyThink':'bellyCode'):(thinking?'sitThink':'sitCode')
  return {...workSpot(w.team,w.index),pose,elapsed,postureStart:shift*period}
}

function position(w,now){
  const {motion}=w
  if(motion && now<motion.start){
    if(w.agent && w.index>=residents)return null // waiting for a gap at the entrance
    if(!w.agent && motion.start>w.finished){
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

function finish(w,now,celebrate){
  const from=position(w,now)
  if(!from)return null // a short-lived visitor never reached the entrance
  const start=now+(celebrate?cheerTime:0)
  // Reserve the scheduled stop far enough ahead to allow for the longest
  // return walk, plus at least five seconds' rest before leaving again.
  const guest=w.index>=residents
  const returnTurn=guest?null:Math.floor((start+returnLimit+5000+offset(w))/slotTime)
  const to=guest?entrySpot(w.team,w.index):restSpot(w.team,w.index,mod(returnTurn,3))
  return {...identity(w.team,w.index),finished:now,dir:from.dir,returnTurn,
    motion:travel(from,to,start,guest?80:53,returnLimit)}
}

const key=a=>a.team+'|'+a.id
// Only the service worker assigns agents. Refreshes from a native snapshot
// keep existing trips intact even if the activity or list order changes.
export function reconcile(state,agents,now,{celebrate=true}={}){
  const pending=new Map(agents.map(a=>[key(a),a]))
  const workers=[]
  for(const w of currentLayout(state).workers){
    if(!w.agent){
      if(w.index<residents||w.motion.end>now)workers.push(w)
      continue
    }
    const id=key(w.agent)
    const agent=pending.get(id)
    pending.delete(id)
    const next=agent?{...w,agent}:finish(w,now,celebrate)
    if(next)workers.push(next)
  }
  for(const team of teams){
    const arrivals=Array.from(pending.values()).filter(a=>a.team===team)
    if(!arrivals.length)continue
    const locals=workers.filter(w=>w.team===team)
    // Rotate among residents so an uninterrupted celebratory dance is
    // possible when another agent starts immediately after a completion.
    const free=locals.filter(w=>!w.agent&&w.index<residents)
      .sort((a,b)=>(a.finished??0)-(b.finished??0))
    const used=new Set(locals.map(w=>w.index))
    const spacing=Math.min(350,4200/Math.max(1,arrivals.length-free.length-1))
    let index=residents,delay=0
    for(const agent of arrivals){
      const idle=free.shift()
      if(!idle)while(used.has(index))index++
      const w=identity(team,idle?idle.index:index++)
      const from=idle?position(idle,now):entrySpot(team,w.index)
      const motion=travel(from,workSpot(team,w.index),now+delay,98+w.seed%16,8000)
      const next={...w,agent,motion}
      if(idle)workers[workers.indexOf(idle)]=next
      else {
        workers.push(next)
        delay+=spacing
      }
    }
  }
  return {workers,layout}
}
