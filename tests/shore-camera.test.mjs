import test from 'node:test'
import assert from 'node:assert/strict'
import {createCamera} from '../extension/camera.js'

const map={width:3888,height:2880,storageKey:'officespace.camera.shore'}
function tab(storage=new Map(),scale=1){
  const localStorage={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}
  const win=Object.assign(new EventTarget(),{localStorage})
  const stage=Object.assign(new EventTarget(),{
    clientWidth:1280,clientHeight:800,ownerDocument:{defaultView:win},style:{},
  })
  const camera=createCamera(stage,()=>{},stage,{...map,scale})
  const view=()=>camera.view(1280,800)
  return {camera,stage,view}
}

test('at 70% the same screen pan and saved center survive resizing and reloads',()=>{
  const storage=new Map()
  const {camera,stage,view}=tab(storage,.70)
  assert.deepEqual(view(),{x:1030,y:869,width:1829,height:1143})
  stage.dispatchEvent(Object.assign(new Event('wheel'),{deltaX:105,deltaY:-56}))
  assert.deepEqual(view(),{x:1180,y:789,width:1829,height:1143})
  assert.deepEqual(tab(storage,.70).view(),view())
  assert.deepEqual(camera.view(1440,900),{x:1065,y:717,width:2058,height:1286})
  camera.center(1e5,1e5)
  assert.deepEqual(camera.view(1440,900),{x:1830,y:1594,width:2058,height:1286})
  assert.deepEqual(camera.view(2880,2160),{x:-113,y:-103,width:4115,height:3086})
})

test('shore camera uses native pixels, clamps all edges and centers oversized axes',()=>{
  const {camera,view}=tab()
  assert.deepEqual(view(),{x:1304,y:1040,width:1280,height:800})
  for(const x of [-1,1])for(const y of [-1,1]){
    camera.center(x*1e5,y*1e5)
    assert.deepEqual(view(),{x:x<0?0:2608,y:y<0?0:2080,width:1280,height:800})
  }
  assert.deepEqual(camera.view(4096,800),{x:-104,y:2080,width:4096,height:800})
  assert.deepEqual(camera.view(4096,3000),{x:-104,y:-60,width:4096,height:3000})
})

test('new tabs restore shoreline pans without reading or writing previous landscapes',()=>{
  const saved=JSON.stringify({x:-333,y:128})
  const storage=new Map([['officespace.camera.rain',saved],['officespace.camera.rain.connected',saved]])
  const {camera,stage,view}=tab(storage)
  const home=view()
  assert.equal(home.x,1304)
  stage.dispatchEvent(Object.assign(new Event('wheel'),{deltaX:110,deltaY:-50}))
  assert.deepEqual(view(),{...home,x:1414,y:990})
  assert.deepEqual(tab(storage).view(),view())
  assert.equal(storage.get('officespace.camera.rain.connected'),saved)
  camera.center()
  assert.deepEqual(view(),home)
})
