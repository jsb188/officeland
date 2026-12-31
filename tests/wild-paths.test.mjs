import test from 'node:test'
import assert from 'node:assert/strict'
import {entrySpot,restSpot,route,workSpot} from '../extension/wild-paths.js'

const teams=['codex','claude']
const residents=teams.flatMap(team=>Array.from({length:10},(_,i)=>[
  workSpot(team,i),...[0,1,2].map(slot=>restSpot(team,i,slot)),
])).flat()

test('resident stops leave room to stretch, open a laptop, or cast toward the bay',()=>{
  for(const [i,a] of residents.entries()){
    for(const b of residents.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=32)
  }
  for(const i of [0,4,8]){
    assert.equal(restSpot('codex',i,0).dir,'right')
    assert.equal(restSpot('claude',i,0).dir,'left')
  }
})

test('resident walks and work trips stay clear of the guest entrance canopy',()=>{
  function check(trip){
    for(const [i,p] of trip.entries()){
      assert.ok(p.y>=1224 || p.x>=2067)
      if(!i)continue
      const a=trip[i-1]
      if((a.y<1224)===(p.y<1224))continue
      const x=a.x+(p.x-a.x)*(1224-a.y)/(p.y-a.y)
      assert.ok(x>=2067,'Route crosses underneath the northern tree')
    }
  }
  for(const team of teams){
    for(let i=0;i<10;i++){
      const work=workSpot(team,i)
      for(let slot=0;slot<3;slot++){
        const stop=restSpot(team,i,slot)
        check(route(stop,restSpot(team,i,(slot+1)%3)))
        check(route(stop,work))
        check(route(work,stop))
      }
    }
  }
})

test('growing visitor groups have distinct reachable places and keep existing seats',()=>{
  const occupied=new Set(residents.map(p=>[p.x,p.y].join()))
  const first=teams.map(team=>({...workSpot(team,10)}))
  for(const team of teams){
    for(let i=10;i<150;i++){
      const p=workSpot(team,i)
      const key=[p.x,p.y].join()
      assert.ok(!occupied.has(key))
      occupied.add(key)
      const start=entrySpot(team,i)
      const trip=route(start,p)
      assert.deepEqual(trip[0],start)
      assert.deepEqual(trip.at(-1),p)
      assert.deepEqual(route(p,start).at(-1),start)
    }
  }
  assert.deepEqual(teams.map(team=>workSpot(team,10)),first)
})

test('cross-bay walks go around the water and can be redirected mid-stride',()=>{
  const west=restSpot('codex',8,0),east=restSpot('claude',8,0)
  const trip=route(west,east)
  const i=trip.findIndex(p=>p.x>=1990)
  const a=trip[i-1],b=trip[i]
  const y=a.y+(b.y-a.y)*(1990-a.x)/(b.x-a.x)
  assert.ok(y<1457,'The water starts at y=1457 at the head of the bay')
  for(const [j,end] of trip.entries()){
    if(!j)continue
    const start=trip[j-1]
    const mid={x:(start.x+end.x)/2,y:(start.y+end.y)/2}
    for(const to of residents){
      const redirected=route(mid,to)
      assert.deepEqual(redirected[0],mid)
      assert.deepEqual(redirected.at(-1),to)
    }
  }
})
