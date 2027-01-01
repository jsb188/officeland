import test from 'node:test'
import assert from 'node:assert/strict'
import {north,estateAt,gate,outdoorWalks,perimeter,gardenJunctions} from '../extension/mansion.js'
import {gardenApproaches,gardenSeats,gardenSpurs,supper,cushions} from '../extension/garden-paths.js'
import {route} from '../extension/wild-paths.js'
import {initial,frame,reconcile,shelter,slotTime} from '../extension/wild-routine.js'

const xy=({x,y})=>[x,y]
const at=(a,b)=>a.x===b.x&&a.y===b.y

test('every garden spur branches from the stone walk and can be retraced mid-stride',()=>{
  for(const [name,approach] of Object.entries(gardenApproaches)){
    assert.ok(outdoorWalks.some(path=>path.includes(approach[0])),name)
    const walk=route(gate,approach.at(-1))
    assert.deepEqual(walk.slice(-approach.length).map(xy),approach.map(xy),name)
  }
  for(const path of gardenSpurs){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i]
      const middle={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
      assert.equal(estateAt(middle.x,middle.y),undefined)
      assert.ok(at(route(middle,gate)[1],a))
      assert.ok(at(route(middle,b)[1],b))
    }
  }
})

test('four Wildlings can share a meal without cutting through the table or the other diners',()=>{
  for(const seat of supper){
    const path=route(gate,seat)
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i]
      const length=Math.hypot(b.x-a.x,b.y-a.y)
      for(let j=0;j<=length;j+=4){
        const x=a.x+(b.x-a.x)*j/length,y=a.y+(b.y-a.y)*j/length
        assert.ok(x<1382||x>1654||y<north+1915||y>north+2010)
        for(const p of supper)if(p!==seat)assert.ok(Math.hypot(x-p.x,y-p.y)>=32)
      }
    }
  }
  const state=initial(),visited=new Set()
  let shared=false
  for(let t=0;t<32*slotTime;t+=10_000){
    const seated=new Set()
    for(const w of frame(state,t,'day')){
      const seat=gardenSeats.find(s=>s.area===w.area&&at(w,s))
      if(!seat)continue
      assert.ok(!seated.has(seat))
      seated.add(seat)
      visited.add(seat)
    }
    if(supper.every(s=>seated.has(s)))shared=true
  }
  assert.ok(shared)
  assert.deepEqual(visited,new Set(gardenSeats))
})

test('readers keep their own pavilion cushions through rain, shared work and clearing',()=>{
  const dry={...initial(),lighting:'day'}
  const readers=(state,time)=>frame(state,time).filter(w=>w.place==='pavilion')
  function check(state,time,pose){
    const people=readers(state,time)
    assert.deepEqual(people.map(xy),cushions.map(xy))
    assert.ok(people.every(p=>p.pose===pose))
  }
  check(dry,0,'read')
  const rain=shelter(dry,true,0)
  check(rain,60_000,'read')
  const jobs=dry.workers.map(({team,index})=>({team,id:team+index,activity:'coding'}))
  const busy=reconcile(rain,jobs,60_000)
  check(busy,60_000,'sitCode')
  const clear=shelter(busy,false,61_000)
  check(JSON.parse(JSON.stringify(clear)),62_000,'sitCode')
  const sleepers=readers({...initial(),lighting:'night'},0)
  assert.ok(sleepers.some(w=>w.pose==='sleep'))
})

test('the supper and reading landings sit on a single through walk',()=>{
  const {supper:west,pavilion:east}=gardenJunctions
  for(const [point,seats] of [[west,supper],[east,cushions]]){
    assert.ok(perimeter.includes(point))
    for(const seat of seats)assert.ok(route(gate,seat).some(p=>at(p,point)))
  }
  const path=route(west,east)
  assert.ok(path.every(p=>perimeter.some(q=>at(p,q))))
  assert.ok(path.every((p,i)=>!i||p.x>=path[i-1].x))
  assert.ok(path.some(p=>p.x===gate.x&&p.y<west.y-200))
})
