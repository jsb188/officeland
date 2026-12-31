import {bed,desk,entry,spot,journey,destination} from './paths.js'
export {bed,desk,entry,spot,threshold} from './paths.js'
export {rooms} from './site.js'
export const teams = ['codex', 'claude']
export const title = { codex: 'Codex', claude: 'Claude' }
export const residents = 10
const layout = 6
function clean(path) {
  return path.filter(([x,y], i) => !i || path[i-1][0] !== x || path[i-1][1] !== y)
}
const length = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])
function travel(path, start, speed,limit=37000) {
  // Keep longer cross-campus walks within their scheduled time slot.
  const distance=path.reduce((total,p,i)=>i?total+length(path[i-1],p):0,0)
  speed=Math.max(speed,1000*distance/limit)
  let end = start
  const points = path.map(([x,y], i) => {
    if (i) end += length(path[i-1],path[i]) * 1000 / speed
    return {x,y,t:end}
  })
  return {points, end}
}
function sample(motion, now) {
  const {points} = motion
  const i = points.findIndex(p => p.t > now)
  if (i < 1) return {...points[i < 0 ? points.length-1 : 0], remaining: i < 0 ? [] : points.slice(1)}
  const a = points[i-1], b = points[i]
  const f = (now-a.t)/(b.t-a.t)
  return {
    x: Math.round(a.x+(b.x-a.x)*f), y: Math.round(a.y+(b.y-a.y)*f),
    away:b.y<a.y, dir: Math.abs(b.x-a.x)>Math.abs(b.y-a.y) ? (b.x>a.x?'right':'left') : (b.y>a.y?'down':'up'),
    remaining: points.slice(i),
  }
}
export function identity(team,index) {
  return {team,index,seed: (index * 997 + (team === 'codex' ? 57 : 491)) % 10007}
}

const routines = new Map()
function rest(w,now) {
  const {team,index,seed} = w
  const [x,y,pose] = spot(team,index)
  // Offset the residents' routines. A walk always starts and ends at the
  // same personal station so even a tab opened halfway through can catch up.
  const cycle = 300000
  const phase = (now + seed*203 + index*4181) % cycle
  const nap = 101000
  const go = phase < cycle / 2
  const start = now - phase + (go ? nap : cycle-38000)
  const dest = go ? 'break' : 'bed'
  const from = go ? 'bed' : 'break'
  const key=team+index+dest
  if(!routines.has(key)){
    const path=journey(team,index,from,dest)
    routines.set(key,travel(path,0,116+seed%19))
  }
  const motion=routines.get(key),elapsed=now-start
  if(elapsed>=0 && elapsed<motion.end)return {...sample(motion,elapsed),pose:'walk',dest}
  if(phase<nap || elapsed>=motion.end && dest==='bed') {
    const [bx,by] = bed(team,index)
    return {x:bx,y:by,pose:'sleep',dest:'bed'}
  }
  return {x,y,pose,dest:'break',dir:seed%2||(team==='codex'&&index===5)?'left':'right'}
}
function drawState(w,now) {
  if (w.motion && now < w.motion.end) {
    if (w.pause && now < w.motion.points[0].t) return {...w.motion.points[0],pose:'cheer',dest:w.dest,remaining:w.motion.points.slice(1)}
    return {...sample(w.motion,now),pose:'walk',dest:w.dest}
  }
  if (w.dest === 'door') return null
  if (!w.agent) {
    // If a routine changed during the trip home, wait until it next reaches
    // this station before rejoining it.
    if (w.motion && now < w.release) {
      const [x,y] = destination(w.team,w.index,w.dest)
      return {x,y,pose:w.dest === 'bed'?'sleep':spot(w.team,w.index)[2],dest:w.dest}
    }
    return rest(w,now)
  }
  const [x,y] = desk(w.team,w.index)
  const pose = ({reading:'read',thinking:'think',approval:'approval'})[w.agent.activity] || 'work'
  return {x,y,pose,dest:'desk'}
}

export function frame(state,now) {
  const result = []
  for (const w of state.workers) {
    const p = drawState(w,now)
    if (p) result.push({...w,x:p.x,y:p.y,dir:p.dir || 'down',pose:p.pose,away:!!p.away})
  }
  return result
}

function change(w,agent,now) {
  const {team,index} = w
  const p = drawState(w,now)
  const dest = agent ? 'desk' : index >= residents ? 'door' : rest(w,now).dest
  const tail = (p.remaining || []).map(q=>[q.x,q.y])
  const path = [[p.x,p.y],...tail,...journey(team,index,p.dest,dest).slice(1)]
  // Remove backtracking when interrupted en route.
  const simple = []
  for (const point of clean(path)) {
    const i = simple.findIndex(a => !length(a,point))
    if (i >= 0) simple.length = i
    simple.push(point)
  }
  const pause = !agent && p.dest === 'desk' && p.pose !== 'walk'
  const motion = travel(simple,now + (pause ? 1200 : 0),agent ? 205 : 155,agent?18500:33000)
  let release = motion.end
  if (!agent && index < residents) {
    for (; release < motion.end + 300000; release += 500) {
      const r = rest(w,release)
      if (r.dest===dest && r.pose!=='walk') break
    }
  }
  return {...identity(team,index),agent,dest,motion,pause,release}
}

export function initial() {
  const workers = teams.flatMap(team => Array.from({length:residents},(_,i)=>identity(team,i)))
  return {workers,layout}
}

// Sole writer is the extension service worker. Tabs never allocate a worker.
export function reconcile(state,agents,now) {
  const active = new Map(agents.map(a=>[a.team+'|'+a.id,a]))
  const workers = []
  for (const w of state.workers) {
    if (!w.agent) {
      if (w.dest !== 'door' || w.motion.end > now) workers.push(w)
      continue
    }
    const key = w.team+'|'+w.agent.id
    const a = active.get(key)
    workers.push(a ? {...w,agent:a} : change(w,null,now))
    active.delete(key)
  }
  let entering = 0
  for (const a of active.values()) {
    const team = a.team
    const idle = workers.findIndex(w=>w.team===team && !w.agent && w.index<residents)
    if (idle !== -1) {
      workers[idle] = change(workers[idle],a,now)
    } else {
      let i = residents
      while (workers.some(w=>w.team===team && w.index===i)) i++
      const path = journey(team,i,'door','desk')
      // Stagger a whole shift through the doors so it's possible to see
      // each arrival, without deferring the live agent count.
      const delay = Math.min(9000,entering++*375)
      workers.push({...identity(team,i),agent:a,dest:'desk',motion:travel(path,now+delay,206,15500)})
    }
  }
  return {workers,layout}
}

// A stored walk from the previous office has invalid waypoints.
// Retain assigned identities but drop the old paths when upgrading.
export function currentLayout(state) {
  if(state.layout===layout)return state
  const workers=state.workers.filter(w=>w.agent || w.index<residents).map(w=>({
    ...identity(w.team,w.index),agent:w.agent??null,dest:w.agent?'desk':null
  }))
  return {...state,workers,layout}
}

export function duration(elapsedMs) {
  let seconds=Math.max(0,Math.floor(elapsedMs/1000))
  const parts=[]
  for(const [unit,size] of [['d',86400],['h',3600],['m',60],['s',1]]){
    const n=Math.floor(seconds/size)
    if(n) parts.push(n+unit)
    seconds%=size
  }
  return parts.join(' ') || '0s'
}
