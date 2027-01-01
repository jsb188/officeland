import test from 'node:test'
import assert from 'node:assert/strict'
import {landTiles} from '../extension/shore-land.js'

// The module starts loading as soon as it runs, so import a fresh copy.
let copies=0
function load(t,{assets,missing}={}){
  const before={window:globalThis.window,fetch:globalThis.fetch,createImageBitmap:globalThis.createImageBitmap}
  t.after(()=>Object.assign(globalThis,before))
  const requests=[]
  globalThis.window={shoreAssets:assets}
  globalThis.fetch=async url=>{
    requests.push(url)
    if(url===missing)throw new TypeError('Failed to fetch')
    return {json:async()=>({from:url}),blob:async()=>url}
  }
  globalThis.createImageBitmap=async blob=>({from:blob})
  return import('../extension/shore-art.js?copy='+copies++).then(({art})=>({art,requests}))
}

test('every sheet loads once and each land tile keeps its place',async t=>{
  const {art,requests}=await load(t)
  const {map,land,village,estate,...sheets}=await art
  assert.deepEqual(land.map(i=>i.from),landTiles.map(tile=>'shore/'+tile.name))
  assert.equal(map.from,'shore/sprites.json')
  assert.deepEqual(Object.entries({...sheets,...village}).map(([name,{from}])=>[name,from]),[
    ['trees','shore/trees.png'],['water','shore/water.webp'],['foam','shore/foam.png'],
    ['roofs','shore/village-roofs.webp'],['rooms','shore/village-rooms.webp'],['bath','shore/village-bath.webp'],
  ])
  assert.equal(estate.grounds.from,'shore/mansion-grounds.webp')
  assert.equal(estate.interior.from,'shore/mansion-rooms.webp')
  assert.equal(estate.garden.from,'shore/mansion-garden.webp')
  assert.equal(requests.length,landTiles.length+10)
  assert.equal(new Set(requests).size,requests.length)
})

test('the offline preview supplies its own copies of the artwork',async t=>{
  const {art}=await load(t,{assets:{'land-00.webp':'data:land'}})
  assert.equal((await art).land[0].from,'data:land')
})

test('a missing tile is reported instead of leaving a hole in the map',async t=>{
  const {art}=await load(t,{missing:'shore/land-12.webp'})
  await assert.rejects(art,/Failed to fetch/)
})
