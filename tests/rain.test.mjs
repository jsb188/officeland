import test from 'node:test'
import assert from 'node:assert/strict'
import {weather,outside} from '../extension/climate.js'
import {gardenRain} from '../extension/rain.js'
import {location,places} from '../extension/site.js'

const time=1798679417423
const forest={x:-320,y:-2948,width:640,height:448}
const studio={x:-720,y:-450,width:1440,height:900}

// Read the geometry sent to Canvas, without depending on its rasterizer.
function capture(view,t,night=0,moving=false){
  const strokes=[]
  let path
  const c={
    save(){},restore(){},
    beginPath(){path=[]},
    moveTo(x,y){path.push([x,y])},
    lineTo(x,y){path.push([x,y])},
    ellipse(x,y,r){path.push([x,y,r])},
    stroke(){strokes.push({path,alpha:this.globalAlpha,color:this.strokeStyle})}
  }
  if(moving)gardenRain(c,t,night,view,outside,true)
  else weather(c,t,night,true,view)
  return strokes
}
const streaks=list=>list.filter(({path:p})=>p.length===2 && Math.abs(p[1][1]-p[0][1])>9)

test('panning keeps every falling drop and water ripple with fewer strokes',()=>{
  for(const view of [studio,forest]){
    const full=capture(view,time,1),pan=capture(view,time,1,true)
    const trails=list=>streaks(list).map(s=>s.path)
    const rings=list=>list.filter(s=>s.path[0].length===3)
    assert.deepEqual(trails(pan),trails(full))
    assert.ok(rings(full).length>0)
    assert.deepEqual(rings(pan),rings(full))
    assert.ok(pan.length<full.length*.6)
    assert.deepEqual(capture(view,time,1),full)
  }
})

test('rain travels down its own streak, both day and night',()=>{
  for(const [view,night] of [[forest,0],[studio,1]]){
    const first=streaks(capture(view,time,night)),next=streaks(capture(view,time+33,night))
    let tracked=0
    for(const {path:[[x,y],[u,v]]} of first){
      assert.ok(v>y && u<x)
      // The slope and length identify the same streak in flight.
      const following=next.find(({path:[[a,b],[p,q]]})=>
        Math.abs((p-a)-(u-x))<1e-7 && Math.abs((q-b)-(v-y))<1e-7)
      if(!following)continue
      const [, [p,q]]=following.path
      assert.ok(q>v && q-v<26 && p<u)
      assert.ok(Math.abs((p-u)/(q-v)-(u-x)/(v-y))<1e-7)
      tracked++
    }
    assert.ok(first.length>40 && tracked>first.length*.7)
  }
})

test('the same rain is visible across tabs and at all viewport boundaries',()=>{
  const wide={x:forest.x-180,y:forest.y-210,width:forest.width+360,height:forest.height+420}
  const visible=({path})=>path.some(([x,y])=>x>=forest.x&&x<forest.x+forest.width&&
    y>=forest.y&&y<forest.y+forest.height)
  for(const t of [time,time+217,time+18672]){
    const original=capture(forest,t)
    assert.deepEqual(capture(wide,t).filter(visible),original.filter(visible))
    assert.deepEqual(capture(forest,t),original)
  }
})

test('the studio path catches rain while desks and covered rooms stay dry',()=>{
  for(const room of ['codex','claude','park','cafe','library','board','sunroom','lobby','gym']){
    const [x,y]=places[room]
    assert.deepEqual(capture({x:x-100,y:y-60,width:200,height:120},time),[],room)
  }
  for(const x of [326,1247])for(const y of [327,494,668])
    assert.equal(outside(...location('studio',x,y)),false)
  for(const point of [[779,144],[607,340],[919,591],[704,830]])
    assert.equal(outside(...location('studio',...point)),true)
  for(const {path:[[a,b],[x,y]]} of streaks(capture(studio,time)))
    assert.ok(outside(a,b)&&outside(x,y))
})

test('puddle ripples start on impact, expand and fade in place',()=>{
  const [x,y]=location('studio',704,830)
  const view={x:x-25,y:y-25,width:50,height:50}
  const ripple=t=>capture(view,t).find(({path:[[a,b,r]]})=>r && Math.hypot(a-x,b-y)<7)
  let t=time
  while(t<time+1500 && (ripple(t)?.path[0][2]??Infinity)>1.5)t+=10
  const first=ripple(t),later=ripple(t+300)
  assert.ok(first && later)
  const [a,b,r]=first.path[0],[u,v,s]=later.path[0]
  assert.ok(streaks(capture(view,t-25)).some(({path:[,[p,q]]})=>
    q<b && b-q<19 && p>a && p-a<4))
  assert.deepEqual([u,v],[a,b])
  assert.ok(s>r && later.alpha<first.alpha)
})
