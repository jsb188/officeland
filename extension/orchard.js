import {hash} from './shore-weather.js'
import {treePose} from './breeze.js'
import {fruitTrees,fruitCrown} from './fruit-trees.js'
import {fruitBranches} from './fruit-branches.js'
import {drawFruit,harvest} from './fruit-art.js'

const hour=3_600_000
export const reserve=Math.ceil(fruitBranches.length/3)
const branches=new Map(fruitBranches.map(spot=>[spot.id,spot]))
export const branch=id=>branches.get(id)

export function newOrchard(now){
  return {started:now,picked:{},next:now,turn:0}
}

// Keep the existing crop and its saved harvests on the original branches.
// Each extra fruit starts at its own stage of growth.
const firstCrop=new Map(fruitBranches.map(({id,tree})=>{
  const seed=hash(id+37)
  const ripe=id===tree?fruitTrees.findIndex(p=>p.tree===tree)%5<3:(seed>>>16)%4!==0
  const start=ripe?-12:((seed%1600)/100-5)
  return [id,{start:start*hour,duration:(6+(seed>>>16)%4)*hour}]
}))

// Use elapsed wall time, including time asleep. After a whole day of rest,
// each branch gets an independent one-in-four chance to bud each hour.
// The same branch and harvest yield the same timeline in every tab.
export function nextCrop(id,picked){
  const seed=hash(picked+id*73856093)
  let hours=24
  while(hours<48&&hash(seed+hours)%4!==0)hours++
  return {
    start:picked+harvest.duration-harvest.pluck+hours*hour,
    duration:(6+seed%4)*hour,
  }
}

export function ripeness(id,orchard,now){
  const picked=orchard?.picked[id]
  // A visit reserves its fruit in advance. Keep it visible right up to
  // the frame where the hand takes it.
  if(picked!==undefined&&now<picked)return 1
  const crop=picked===undefined?firstCrop.get(id):nextCrop(id,picked)
  const age=picked===undefined?now-(orchard?.started??now):now
  return Math.max(0,Math.min(1,(age-crop.start)/crop.duration))
}

export function ripeFruit(orchard,now){
  return fruitBranches.filter(({id})=>ripeness(id,orchard,now)===1)
}

// Pace visits against the fruit supply. Near the reserve, spread visits
// out to give the next crop time to mature.
export function bookFruit(orchard,id,at,count,turn){
  const supply=fruitBranches.length-reserve
  const fraction=(count-1-reserve)/supply
  const delay=34*hour/supply*(2-1.65*fraction)
  const jitter=.8+hash(id+at)%401/1000
  return {...orchard,picked:{...orchard.picked,[id]:at},turn,next:Math.ceil(at+delay*jitter)}
}

// Each fruit follows its own point on the rotating crown. At the jump,
// just the selected fruit shakes loose and drops into the waiting paw.
export function fruitPoint(spot,trees,orchard,time){
  const {tree,id,dir,dx,dy}=spot
  const handX=spot.x+(dir==='left'?-1:1)*harvest.x,handY=spot.y+harvest.y
  const crown=fruitCrown(trees,tree)
  const pose=treePose(crown,time)
  const u=handX+dx-crown.x-crown.w*.5,v=handY+dy-crown.y-crown.h*.57
  const s=Math.sin(pose.angle),a=Math.cos(pose.angle)-1
  const x=handX+dx+pose.dx+a*u-s*v,y=handY+dy+pose.dy+s*u+a*v
  const remaining=orchard?.picked[id]-time
  if(!(remaining>=0&&remaining<=1200))return {x,y}
  if(!dx&&!dy){
    const sway=Math.min(1,remaining/450)
    return {x:handX+(x-handX)*sway,y:handY+(y-handY)*sway}
  }
  const flight=440+Math.hypot(dx,dy)*2.5
  if(remaining>flight){
    const t=Math.max(0,1-(remaining-flight)/310)
    return {x:x+3*Math.sin(4*Math.PI*t)*t,y:y-2*Math.sin(Math.PI*t)}
  }
  // Curve past the low fruit, which may still be hanging on the tree.
  const f=remaining/flight,arc=4*f*(1-f)
  const bend=Math.sign(dx)*(35-dy*.3-Math.abs(dx)*.09)
  const catchY=handY+harvest.catchDrop
  return {
    x:handX+(x-handX)*f+arc*bend*(1-f)**2,
    y:catchY+(y-catchY)*f-arc*(8+.16*Math.abs(dx)),
  }
}

export function fruitAt(trees,orchard,time,x,y){
  let nearest,distance=18
  for(const spot of fruitBranches){
    if(ripeness(spot.id,orchard,time)<1)continue
    const p=fruitPoint(spot,trees,orchard,time)
    const d=Math.hypot(x-p.x,y-p.y)
    if(d<distance){nearest=spot.id;distance=d}
  }
  return nearest
}

export function drawOrchard(c,trees,orchard,time,view){
  for(const spot of fruitBranches){
    const {id,kind}=spot
    const growth=ripeness(id,orchard,time)
    if(!growth)continue
    const p=fruitPoint(spot,trees,orchard,time)
    if(p.x<view.x-16||p.x>view.x+view.width+16||p.y<view.y-16||p.y>view.y+view.height+16)continue
    drawFruit(c,kind,p.x,p.y,.2+.8*Math.sqrt(growth),0,growth,spot.dir==='left')
  }
}
