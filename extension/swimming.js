import {hash} from './shore-weather.js'

// Each stretch of open water is convex. The short approach to its first
// turn keeps swimmers clear of the dock, fishing lines and shoreline rocks.
export const pools=[
  {name:'Fishing Shack',path:[[400,1547],[369,1597],[359,1668]],
    turn:[350,1890],bounds:[310,1865,745,2090]},
  {name:'Central beach',path:[[1943,1432],[1981,1509]],
    turn:[1988,1680],bounds:[1880,1690,2110,2085]},
  {name:'Cove lake',path:[[3062,2136],[3095,2182]],
    turn:[3120,2275],bounds:[3005,2260,3310,2410]},
].map(({name,path,turn,bounds},pool)=>{
  const points=path.map(([x,y])=>({x,y}))
  const shore=points.at(-1)
  return {name,points,shore,turn:{x:turn[0],y:turn[1],pool},bounds}
})

// Stagger visits across residents. Leave the fishing and furniture slots
// intact, and alternate which walks become swimming trips each round.
export function swimStop(w,slot,cycle){
  const round=(cycle+w.seed)&15
  if(slot===1&&w.index%4!==0&&[0,5,9,12].includes(round) ||
     slot===3&&round%4===2){
    const id=(w.index+Math.floor(round/4)+(w.team==='claude'?1:0))%pools.length
    return {...pools[id].shore,swimStop:id,area:pools[id].name}
  }
}

// A job, shower, or fruit request can interrupt any stroke. Join the
// walking graph only at the waterline, retracing the approach if necessary.
export function swimRoute(from,to,route){
  if(from.pool===undefined&&to.pool===undefined)return route(from,to)
  if(from.pool===to.pool&&from.inlet===to.inlet)return [from,to]
  const a=pools[from.pool],b=pools[to.pool]
  if(a===b)return [from,a.turn,to]
  const path=route(a?.shore??from,b?.shore??to)
  if(a)path.unshift(...(from.inlet?[from]:[from,a.turn]))
  if(b)path.push(...(to.inlet?[to]:[b.turn,to]))
  return path
}

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function inWater(p,pool,inlet){
  const {shore,name}=pools[pool]
  const immersion=inlet?Math.min(1,distance(p,shore)/36):1
  return {...p,pose:'swim',pool,inlet,area:name,immersion}
}

function laps(pool,seed,duration){
  const {shore,turn,bounds:[x0,y0,x1,y1]}=pools[pool]
  const random=()=>hash(++seed)/4294967296
  const target=()=>({x:x0+(x1-x0)*random(),y:y0+(y1-y0)*random(),pool})
  const speed=.048+.012*random()
  const approach=distance(shore,turn)/speed
  const points=[{...shore,t:0},{...turn,t:approach}]
  function add(p,ms=distance(points.at(-1),p)/speed){
    points.push({...p,t:points.at(-1).t+ms})
  }
  // Cross a different pair of points three to five times, then float
  // and catch a breath before heading off in another direction.
  while(points.at(-1).t<duration-approach-20_000){
    const a=target()
    let b=target()
    while(distance(a,b)<125)b=target()
    add(a)
    const count=3+Math.floor(random()*3)
    for(let i=0;i<count;i++)add(i%2?a:b)
    add(points.at(-1),5200+random()*4500)
  }
  add(turn)
  // Fit whole laps between the arrival and the next scheduled walk.
  const stretch=(duration-2*approach)/(points.at(-1).t-approach)
  for(const p of points.slice(2))p.t=approach+(p.t-approach)*stretch
  points.push({...shore,t:duration})
  return points
}

const trips=new Map()
export function swimming(w,pool,arrival,now,end){
  const key=w.team+w.index
  let trip=trips.get(key)
  if(!trip||trip.arrival!==arrival||trip.end!==end||trip.pool!==pool){
    const seed=hash(w.seed+Math.floor(arrival/1000))
    trip={arrival,end,pool,points:laps(pool,seed,end-arrival)}
    trips.set(key,trip)
  }
  const elapsed=Math.max(0,Math.min(now,end)-arrival)
  const {points}=trip
  const i=now>=end?points.length-1:points.findIndex(p=>p.t>elapsed)
  const a=points[i-1],b=points[i]
  const t=(elapsed-a.t)/(b.t-a.t)
  const still=a.x===b.x&&a.y===b.y
  // Ease through the turns, with a steady pace in the middle of each leg.
  const f=t+.5*t*(1-t)*(2*t-1)
  const dx=b.x-a.x,dy=b.y-a.y
  const p=inWater({x:a.x+f*dx,y:a.y+f*dy,dir:dx<0?'left':'right',
    away:dy<-Math.abs(dx)*.6,elapsed},pool,i===1||i===points.length-1)
  if(still){
    p.pose='tread'
    p.dir=a.x<points[i-2].x?'left':'right'
  }
  return p
}
