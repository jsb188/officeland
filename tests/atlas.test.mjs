import test from 'node:test'
import assert from 'node:assert/strict'
import {setImmediate} from 'node:timers/promises'
import {createAtlas,terrain} from '../extension/atlas.js'
import {tileWidth,tiles} from '../extension/site.js'

const studio={x:-720,y:-450,width:1440,height:900}
const tileIds=atlas=>[...atlas.ready.keys()].filter(id=>id.startsWith('tile-'))

function fixture(t,delay){
  const original=globalThis.Image,requests=[],updates=[]
  globalThis.Image=class {
    async decode(){
      const id=this.src.replace(/^tiles\//,'').replace(/\.\w+$/,'')
      requests.push(id)
      await delay?.(id)
    }
  }
  t.after(()=>{
    if(original===undefined)delete globalThis.Image
    else globalThis.Image=original
  })
  const atlas=createAtlas(null,id=>updates.push(id))
  return {atlas,requests,updates}
}

test('prediction looks ahead in the direction of motion and reuses tiles on reversal',async t=>{
  const {atlas,requests,updates}=fixture(t)
  const start={x:-400,y:-300,width:800,height:600}
  await atlas.start(start)
  const right={...start,x:-370}
  atlas.show(right)
  await setImmediate()
  assert.deepEqual([...tiles(right)].map(tile=>tile.id),['tile-22'])
  assert.deepEqual(tileIds(atlas),['tile-22','tile-23'])
  assert.ok(updates.includes('tile-23'))
  // The west edge of 23 is at x=768. Cross it, reverse 200 px and repeat.
  for(const x of [20,-180,20,-180,20]){
    atlas.show({...start,x})
    await setImmediate()
  }
  assert.equal(requests.filter(id=>id==='tile-23').length,1)
  atlas.show({...start,x:2*tileWidth+start.x+200})
  await setImmediate()
  assert.deepEqual(tileIds(atlas),['tile-24'])
})

test('only one neighbor decodes at a time and new visible tiles bypass old predictions',async t=>{
  const pending=Promise.withResolvers()
  const {atlas,requests,updates}=fixture(t,id=>id==='tile-21'?pending.promise:null)
  await atlas.start(studio)
  requests.length=updates.length=0
  atlas.show(studio)
  atlas.show(studio)
  await setImmediate()
  assert.deepEqual(requests,['tile-21'])
  const north={...studio,y:-2946}
  atlas.show(north)
  await setImmediate()
  assert.ok(atlas.ready.has('tile-02'))
  assert.deepEqual(requests,['tile-21','tile-02'])
  pending.resolve()
  await setImmediate()
  assert.ok(!updates.includes('tile-21'))
  assert.ok(!requests.includes('tile-23'))
  assert.deepEqual(new Set(tileIds(atlas)),new Set(['tile-01','tile-02','tile-03']))
})

test('direction changes and resizes retain a bounded number of offscreen paintings',async t=>{
  const {atlas}=fixture(t)
  await atlas.start(studio)
  for(const width of [1440,2760]){
    for(let i=0;i<=110;i++){
      const view={x:Math.round(1600*Math.cos(i/11)-width/2),y:i*39-2600,width,height:1000}
      atlas.show(view)
      await setImmediate()
      const visible=[...tiles(view)]
      assert.ok(visible.every(({id})=>atlas.ready.has(id)))
      const extra=visible.length>4?1:visible.length<=2?3:2
      assert.ok(tileIds(atlas).length<=visible.length+extra)
    }
  }
})

test('opaque detail covers the viewport without a second full-map draw, except at fractional seams',()=>{
  const view={...studio,x:0}
  const images=new Map([['overview','map'],['tile-22','studio'],['tile-23','office']])
  const calls=[]
  const matrix={a:2,b:0,c:0,d:2,e:0,f:900}
  const c={
    save(){},restore(){},translate(){},scale(){},
    getTransform(){return matrix},
    drawImage(image){calls.push(image)}
  }
  terrain(c,images,view)
  assert.deepEqual(calls.splice(0),['studio','office'])
  matrix.e=.5
  terrain(c,images,view)
  assert.deepEqual(calls.splice(0),['map','studio','office'])
  matrix.e=0
  images.delete('tile-23')
  terrain(c,images,view)
  assert.deepEqual(calls.splice(0),['map','studio'])
})
