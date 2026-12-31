import {hash} from './shore-weather.js'
import {treePose} from './breeze.js'
import {fruitTrees} from './fruit-trees.js'
import {drawFruit,harvest} from './fruit-art.js'

const hour=3_600_000
export const reserve=Math.ceil(fruitTrees.length/3)
const branches=new Map(fruitTrees.map(spot=>[spot.tree,spot]))
export const branch=tree=>branches.get(tree)

export function newOrchard(now){
  return {started:now,picked:{},next:now,turn:0}
}

// An established grove on first visit. The remaining branches are at
// different points between dormancy and a mature first crop.
const firstCrop=new Map(fruitTrees.map(({tree},i)=>{
  const seed=hash(tree+37)
  const ripe=i%5<3
  const start=ripe?-12:((seed%1600)/100-5)
  return [tree,{start:start*hour,duration:(6+(seed>>>16)%4)*hour}]
}))

// Use elapsed wall time, including time asleep. After a whole day of rest,
// each branch gets an independent one-in-four chance to bud each hour.
// The same branch and harvest yield the same timeline in every tab.
export function nextCrop(tree,picked){
  const seed=hash(picked+tree*73856093)
  let hours=24
  while(hours<48&&hash(seed+hours)%4!==0)hours++
  return {
    start:picked+harvest.duration-harvest.pluck+hours*hour,
    duration:(6+seed%4)*hour,
  }
}

export function ripeness(tree,orchard,now){
  const picked=orchard?.picked[tree]
  // A visit reserves its fruit in advance. Keep it on the branch right
  // up to the frame where the hand takes it.
  if(picked!==undefined&&now<picked)return 1
  const crop=picked===undefined?firstCrop.get(tree):nextCrop(tree,picked)
  const age=picked===undefined?now-(orchard?.started??now):now
  return Math.max(0,Math.min(1,(age-crop.start)/crop.duration))
}

export function ripeTrees(orchard,now){
  return fruitTrees.filter(({tree})=>ripeness(tree,orchard,now)===1)
}

// When most trees are laden a snack is more likely. Near the reserve,
// spread visits out to give the next crop time to mature.
export function bookFruit(orchard,tree,at,count,turn){
  const fraction=(count-1-reserve)/(fruitTrees.length-reserve)
  const delay=34*hour/(fruitTrees.length-reserve)*(2-1.65*fraction)
  const jitter=.8+hash(tree+at)%401/1000
  return {...orchard,picked:{...orchard.picked,[tree]:at},turn,next:Math.ceil(at+delay*jitter)}
}

// Apply the crown's translation and rotation around the same pivot as the
// atlas. Ease the stem towards the paw just before it comes away.
export function fruitPoint(spot,trees,orchard,time){
  const {tree,dir}=spot
  const x=spot.x+(dir==='left'?-1:1)*harvest.x,y=spot.y+harvest.y
  const crown=trees[tree]
  const {angle,dx,dy}=treePose(crown,time)
  const u=x-crown.x-crown.w*.5,v=y-crown.y-crown.h*.57
  const untilPick=orchard?.picked[tree]-time
  const sway=untilPick>=0?Math.min(1,untilPick/450):1
  const s=Math.sin(angle),a=Math.cos(angle)-1
  return {x:x+sway*(dx+a*u-s*v),y:y+sway*(dy+s*u+a*v)}
}

export function fruitAt(trees,orchard,time,x,y){
  let nearest,distance=18
  for(const spot of fruitTrees){
    if(ripeness(spot.tree,orchard,time)<1)continue
    const p=fruitPoint(spot,trees,orchard,time)
    const d=Math.hypot(x-p.x,y-p.y)
    if(d<distance){nearest=spot.tree;distance=d}
  }
  return nearest
}

export function drawOrchard(c,trees,orchard,time,view){
  for(const spot of fruitTrees){
    const {tree,kind}=spot
    const x=spot.x,y=spot.y+harvest.y
    if(x<view.x-55||x>view.x+view.width+55||y<view.y-30||y>view.y+view.height+30)continue
    const growth=ripeness(tree,orchard,time)
    if(!growth)continue
    const p=fruitPoint(spot,trees,orchard,time)
    drawFruit(c,kind,p.x,p.y,.2+.8*Math.sqrt(growth),0,growth,spot.dir==='left')
  }
}
