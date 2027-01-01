import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fruitCrown,fruitTrees,fruitPaths} from '../extension/fruit-trees.js'
import {harvest} from '../extension/fruit-art.js'
import {restSpot,workSpot,route} from '../extension/wild-paths.js'
import {places,placeById} from '../extension/village.js'
import {houseAt,wading} from '../extension/village-scene.js'

const {trees}=JSON.parse(readFileSync(new URL('../extension/shore/sprites.json',import.meta.url)))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const locals=['claude','codex'].flatMap(team=>Array.from({length:10},(_,i)=>({
  desk:workSpot(team,i),breaks:[0,1,2].map(j=>restSpot(team,i,j)),
})))

test('hand positions land on distinct crowns and leave space around the picker',()=>{
  const seats=places.flatMap(p=>[...p.indoor,...p.outdoor])
  for(const {desk,breaks} of locals)seats.push(desk,...breaks)
  assert.equal(new Set(fruitTrees.map(s=>s.tree)).size,fruitTrees.length)
  assert.deepEqual(new Set(fruitTrees.map(s=>s.kind)),new Set(['apple','pear','peach']))
  for(const spot of fruitTrees){
    const {x,y,w,h}=fruitCrown(trees,spot.tree)
    const fx=spot.x+(spot.dir==='left'?-harvest.x:harvest.x),fy=spot.y+harvest.y
    assert.ok(fx>=x+8&&fx<=x+w-8&&fy>=y+12&&fy<=y+h-8)
    assert.ok(seats.every(s=>distance(spot,s)>=32))
    assert.ok(!houseAt(spot.x,spot.y)&&!houseAt(fx,fy))
  }
})

test('every resident can walk to each tree and return to work',()=>{
  for(const spot of fruitTrees)for(const {desk,breaks} of locals){
    for(const start of breaks)assert.equal(route(start,spot).at(-1),spot)
    const back=route(spot,desk)
    assert.equal(back[0],spot)
    assert.equal(back.at(-1),desk)
    assert.ok(back.slice(1).every((p,i)=>distance(p,back[i])>0))
  }
})

test('a rain reroute can turn back partway along every unpaved branch',()=>{
  const shelter=placeById.cafe.indoor[0]
  for(const {points} of fruitPaths){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      for(let j=0;j<=10;j++){
        const x=a.x+(b.x-a.x)*j/10,y=a.y+(b.y-a.y)*j/10
        assert.ok(!houseAt(x,y)&&!wading({x,y,pose:'walk'}))
      }
      const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
      const back=route(mid,shelter)
      assert.equal(back[0],mid)
      assert.ok(distance(back[1],a)===0||distance(back[1],b)===0)
      assert.equal(back.at(-1),shelter)
    }
  }
})
