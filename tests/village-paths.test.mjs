import test from 'node:test'
import assert from 'node:assert/strict'
import {places,placeById} from '../extension/village.js'
import {crowns,honeyGrove} from '../scripts/shore-layout.mjs'
import {trails} from '../extension/village-paths.js'
import {fruitPaths} from '../extension/fruit-trees.js'
import {beachBeds,beachChairs,beachTables,parasols} from '../extension/beach.js'
import {footpaths,outings} from '../extension/village-walks.js'
import {houseAt,wading} from '../extension/village-scene.js'
import {entrySpot,restSpot,route,workSpot} from '../extension/wild-paths.js'

const at=(a,b)=>a.x===b.x&&a.y===b.y
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const partway=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
const legs=trails.flatMap(({points})=>points.slice(1).map((p,i)=>[points[i],p]))
const shore=workSpot('codex',1)

function clearance(a,b,p){
  const x=b.x-a.x,y=b.y-a.y
  const t=((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y)
  return distance(partway(a,b,Math.max(0,Math.min(1,t))),p)
}

test('woodland trips pass under successive crowns while clearing their trunks',()=>{
  const {library,cafe}=placeById
  const {codex,claude}=outings
  const walks=[
    [library.gate,codex[0][0],[42,50]],
    [library.gate,codex[0][2],[47,46]],
    [restSpot('codex',1,0),codex[1][2],[4,5]],
    [claude[5][0],claude[5][1],[71,70]],
    [codex[9][1],cafe.gate,[81]],
  ]
  for(const [from,to,grove] of walks){
    const path=route(from,to)
    for(const tree of grove){
      const [x,y,radius]=crowns[tree]
      const gap=Math.min(...path.slice(1).map((p,i)=>clearance(path[i],p,{x,y})))
      assert.ok(gap>15&&gap<radius*.7,'Clearance at tree '+tree+': '+gap)
    }
  }
})

test('the Honey Cottage grove leaves room for the ridge walk, readers and porch',()=>{
  const ridge=Object.values(outings).flat(2).filter(p=>p.area==='Honey ridge')
  const {gate,door,outdoor}=placeById.gold
  assert.ok(ridge.length)
  for(const [,x,y,rx,ry] of honeyGrove){
    for(const p of [...ridge,gate,door,...outdoor]){
      assert.ok(Math.hypot((p.x-x)/rx,(p.y-y)/ry)>1.1,'Canopy over '+p.x+','+p.y)
    }
    for(const {points} of footpaths){
      for(let i=1;i<points.length;i++){
        assert.ok(clearance(points[i-1],points[i],{x,y})>15,'Walk crosses tree at '+x+','+y)
      }
    }
  }
})

test('through traffic clears all village seats, including visitor seats',()=>{
  const stops=places.flatMap(p=>[...p.indoor,...p.outdoor,...p.guests])
  const paths=[...footpaths,...fruitPaths].flatMap(({points})=>points.slice(1).map((p,i)=>[points[i],p]))
  const links=places.flatMap(v=>v.links)
  for(const p of stops){
    assert.equal(links.filter(([a,b])=>at(p,a)||at(p,b)).length,1)
    for(const [a,b] of links){
      if(!at(p,a)&&!at(p,b))assert.ok(clearance(a,b,p)>=32,'Aisle too near '+p.x+','+p.y)
    }
    for(const [a,b] of paths)assert.ok(clearance(a,b,p)>=32,'Walk too near '+p.x+','+p.y)
  }
  for(const team of ['codex','claude'])for(let i=0;i<10;i++){
    stops.push(workSpot(team,i),...[0,1,2].map(slot=>restSpot(team,i,slot)))
  }
  for(const [a,b] of legs)for(const p of stops){
    assert.ok(clearance(a,b,p)>=32,'Trail too near '+p.x+','+p.y)
  }
})

test('beach chairs and beds have a clear approach, including interruptions on the final step',()=>{
  const seats=[...beachChairs,...beachBeds]
  const gate=entrySpot('codex'),shelter=placeById.library.indoor[0]
  for(const seat of seats){
    const approach=route(gate,seat).at(-2)
    assert.ok(distance(approach,seat)>=32)
    const mid=partway(approach,seat,.75)
    assert.deepEqual(route(mid,seat),[mid,seat])
    assert.ok(at(route(mid,shelter)[1],approach))
    for(const to of [gate,shelter,...seats]){
      if(to===seat)continue
      const walk=route(seat,to)
      assert.ok(at(walk[1],approach))
      for(let i=1;i<walk.length;i++){
        const a=walk[i-1],b=walk[i]
        for(const p of seats){
          if(!at(a,p)&&!at(b,p))assert.ok(clearance(a,b,p)>=32,'Walk crosses '+p.seat)
        }
        for(const p of beachTables)assert.ok(clearance(a,b,p)>=28,'Walk crosses table')
        for(const p of parasols)assert.ok(clearance(a,b,p)>=15,'Walk crosses pole')
      }
    }
  }
})

test('open sand stops and visitor laptops stay clear of furniture and visible past the canopies',()=>{
  const stops=Object.values(outings).flat(2)
  for(const team of ['codex','claude']){
    for(let i=0;i<150;i++)stops.push(workSpot(team,i))
    for(let i=0;i<10;i++)for(let slot=0;slot<3;slot++)stops.push(restSpot(team,i,slot))
  }
  for(const p of stops){
    for(const seat of [...beachChairs,...beachBeds])assert.ok(distance(p,seat)>=40)
    for(const table of beachTables)assert.ok(distance(p,table)>=32)
    for(const pole of parasols){
      assert.ok(Math.abs(p.x-pole.x)>=80||p.y>=pole.y||p.y<=pole.y-121,'Hidden at '+p.x+','+p.y)
    }
  }
})

test('the café terrace is approached from below on arrivals, departures and reversals',()=>{
  const {gate,outdoor:[left,right]}=places.find(p=>p.id==='cafe')
  const table={x:gate.x+140,y:gate.y-6}
  for(const seat of [left,right]){
    const other=seat===left?right:left
    const approach=route(gate,seat).at(-2)
    assert.equal(approach.x,seat.x)
    assert.ok(approach.y>seat.y+50)
    assert.ok(at(route(seat,gate)[1],approach))
    const mid=partway(approach,seat,.7)
    for(const from of [gate,seat,mid]){
      const walk=route(from,other)
      if(from!==gate)assert.ok(at(walk[1],approach))
      for(let i=1;i<walk.length;i++)assert.ok(clearance(walk[i-1],walk[i],table)>=47)
    }
  }
})

test('every local stop connects to the shore through its own gate',()=>{
  for(const {gate,links,id} of places){
    assert.ok(legs.some(leg=>leg.some(p=>at(p,gate))),id)
    assert.ok(links.length,id)
    for(const p of links.flat()){
      for(const path of [route(p,shore),route(entrySpot('claude'),p)]){
        assert.ok(path.some(q=>at(q,gate)),id)
        assert.ok(path.slice(1).every((q,i)=>distance(q,path[i])>0),id)
      }
    }
  }
})

test('redirecting steps between trails and rooms keeps the partial leg intact',()=>{
  const {gate}=places.find(p=>p.id==='library')
  for(const [a,b] of [...legs,...places.flatMap(p=>p.links)]){
    const from=partway(a,b,.31),to=partway(a,b,.72)
    assert.deepEqual(route(from,to),[from,to])
    assert.deepEqual(route(to,from),[to,from])
    // A walker must finish or reverse the leg before taking another turn.
    const away=route(from,gate)
    const back=route(gate,to)
    assert.ok(at(away[1],a)||at(away[1],b))
    assert.ok(at(back.at(-2),a)||at(back.at(-2),b))
  }
})

test('the café and hot springs share the eastern path above the beach',()=>{
  const gate=id=>places.find(place=>place.id===id).gate
  const trip=route(gate('cafe'),gate('springs'))
  assert.ok(trip.every(p=>p.x>2800))
})

test('walks round the cliffs on foot and keep the original four crossings',()=>{
  assert.equal(trails.filter(t=>t.type==='steps').length,4)
  // Each of these bends is on the far side of an obstacle from the shore.
  const approaches={
    'West bluff':[542,1163],
    'Honey ridge':[1506,659],
    'Cedar grove':[1516,595],
    'Shrine terrace':[2641,1142],
    'Upper terrace':[2902,791],
    'East bluff':[3798,1030],
    'Cove bluff':[2967,1639],
    'Flower headland':[2875,2492],
  }
  for(const [area,[x,y]] of Object.entries(approaches)){
    const stops=Object.values(outings).flat(2).filter(p=>p.area===area)
    assert.ok(stops.length,area)
    for(const p of stops){
      for(const path of [route(shore,p),route(p,shore)]){
        assert.ok(path.some(q=>at(q,{x,y})),area)
      }
    }
  }
})

test('outdoor breaks stay clear of buildings and can be interrupted anywhere on the walk',()=>{
  const seats=Object.values(outings).flat(2)
  for(const [i,p] of seats.entries()){
    assert.ok(seats.slice(i+1).every(q=>distance(p,q)>=32),p.area)
    assert.equal(route(shore,p).at(-1),p)
    assert.equal(route(p,shore).at(-1),shore)
  }
  const shelter=places.find(p=>p.id==='library').indoor[0]
  for(const {points} of footpaths){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      for(let j=0;j<=10;j++){
        const p=partway(a,b,j/10)
        assert.ok(!houseAt(p.x,p.y)&&!wading({...p,pose:'walk'}),JSON.stringify(p))
      }
      const mid=partway(a,b,.5)
      const back=route(mid,shelter)
      assert.ok(at(back[1],a)||at(back[1],b))
      assert.equal(back.at(-1),shelter)
    }
  }
})
