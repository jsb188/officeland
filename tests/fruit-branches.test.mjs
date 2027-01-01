import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fruitCrown,fruitTrees} from '../extension/fruit-trees.js'
import {capacity,fruitBranches} from '../extension/fruit-branches.js'
import {fruitPoint} from '../extension/orchard.js'
import {houseAt} from '../extension/village-scene.js'

const {trees}=JSON.parse(readFileSync(new URL('../extension/shore/sprites.json',import.meta.url)))

test('each crown supports one to five fruits by size and retains its original picking spot',()=>{
  const counts=new Set()
  assert.equal(new Set(fruitBranches.map(p=>p.id)).size,fruitBranches.length)
  for(const spot of fruitTrees){
    const branches=fruitBranches.filter(p=>p.tree===spot.tree)
    assert.equal(branches.length,capacity(fruitCrown(trees,spot.tree)),'tree '+spot.tree)
    assert.deepEqual(branches[0],{...spot,id:spot.tree,dx:0,dy:0})
    counts.add(branches.length)
  }
  assert.deepEqual(counts,new Set([1,2,3,4,5]))
})

test('swaying fruit stays on the crown and remains distinct and clear of roofs',()=>{
  for(let i=0;i<60;i++){
    const points=[]
    for(const spot of fruitBranches){
      const {x,y}=fruitPoint(spot,trees,null,i*500)
      const t=fruitCrown(trees,spot.tree)
      assert.ok(x>=t.x+8&&x<=t.x+t.w-8&&y>=t.y+12&&y<=t.y+t.h-8)
      for(const dx of [-10,10])for(const dy of [-12,8])assert.ok(!houseAt(x+dx,y+dy))
      assert.ok(points.every(p=>Math.hypot(p.x-x,p.y-y)>=30))
      points.push({x,y})
    }
  }
})
