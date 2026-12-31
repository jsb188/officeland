import test from 'node:test'
import assert from 'node:assert/strict'
import {places} from '../extension/village.js'
import {trails} from '../extension/village-paths.js'
import {entrySpot,restSpot,route,workSpot} from '../extension/wild-paths.js'

const at=(a,b)=>a.x===b.x&&a.y===b.y
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const partway=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
const legs=trails.flatMap(({points})=>points.slice(1).map((p,i)=>[points[i],p]))
const shore=workSpot('codex',1)

test('through traffic clears the seats, both on the porches and around the bay',()=>{
  const stops=places.flatMap(p=>[...p.indoor,...p.outdoor])
  for(const team of ['codex','claude'])for(let i=0;i<10;i++){
    stops.push(workSpot(team,i),...[0,1,2].map(slot=>restSpot(team,i,slot)))
  }
  for(const [a,b] of legs){
    const x=b.x-a.x,y=b.y-a.y
    for(const p of stops){
      const t=((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y)
      const nearest=partway(a,b,Math.max(0,Math.min(1,t)))
      assert.ok(distance(nearest,p)>=32,'Trail too near '+p.x+','+p.y)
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
