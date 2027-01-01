import test from 'node:test'
import assert from 'node:assert/strict'
import {createCamera} from '../extension/camera.js'
import {north} from '../extension/mansion.js'

const map={width:3888,height:2880,north,storageKey:'officespace.camera.shore'}
function tab(storage=new Map(),scale=1){
  const localStorage={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}
  const win=Object.assign(new EventTarget(),{localStorage})
  const stage=Object.assign(new EventTarget(),{
    clientWidth:1280,clientHeight:800,ownerDocument:{defaultView:win},style:{},
    getBoundingClientRect:()=>({left:20,top:30}),setPointerCapture(){},
  })
  const camera=createCamera(stage,()=>{},stage,{...map,scale})
  const view=()=>camera.view(1280,800)
  function send(target,type,fields){
    const e=Object.assign(new Event(type,{cancelable:true}),fields)
    target.dispatchEvent(e)
    return e.defaultPrevented
  }
  const wheel=(deltaY,x=640,y=400)=>send(stage,'wheel',{ctrlKey:true,deltaY,clientX:x+20,clientY:y+30})
  const pointer=(type,pointerId,x)=>send(stage,type,{pointerId,clientX:x+20,clientY:430,button:0})
  const at=x=>camera.point({clientX:x+20,clientY:430})
  return {camera,stage,view,win,send,wheel,pointer,at}
}

test('pinching anchors the map, clamps both limits, and Command+0 restores the default scale',()=>{
  const storage=new Map()
  const {camera,wheel,send,win,at,view}=tab(storage,.70)
  const before=at(510)
  assert.ok(wheel(-120,510))
  assert.equal(camera.scale,.84)
  assert.ok(Math.abs(at(510).x-before.x)<1e-8)
  assert.equal(view().width,Math.ceil(1280/.84))
  assert.ok(wheel(-10,510))
  assert.equal(camera.scale,.84)
  assert.ok(wheel(150))
  assert.equal(camera.scale,.49)
  assert.equal(view().height,Math.ceil(800/.49))
  const reopened=tab(storage,.70)
  assert.equal(reopened.camera.scale,.49)
  assert.deepEqual(reopened.view(),view())
  const center=at(640)
  assert.ok(!send(win,'keydown',{key:'0'}))
  assert.ok(send(win,'keydown',{key:'0',metaKey:true}))
  assert.equal(camera.scale,.7)
  assert.ok(Math.abs(at(640).x-center.x)<1)
  assert.equal(tab(storage,.7).camera.scale,.7)
})

test('two fingers zoom and pan together, then one resumes dragging at the new scale',()=>{
  const {camera,pointer,at}=tab(new Map(),.70)
  const anchor=at(600)
  pointer('pointerdown',1,500)
  pointer('pointerdown',2,700)
  pointer('pointermove',2,740)
  assert.ok(Math.abs(camera.scale-.84)<1e-10)
  assert.ok(Math.abs(at(620).x-anchor.x)<1e-8)
  pointer('pointerup',2,740)
  pointer('pointermove',1,584)
  assert.ok(Math.abs(at(704).x-anchor.x)<1e-8)
  pointer('pointerup',1,584)
  assert.ok(camera.moved())
  pointer('pointerdown',1,500)
  pointer('pointerup',1,500)
  assert.ok(!camera.moved())
})

test('WebKit gestures use cumulative scale and suppress browser zoom over controls',()=>{
  const {camera,send,win}=tab(new Map(),.70)
  for(const [type,scale] of [['gesturestart',1],['gesturechange',.9],['gesturechange',.8],['gestureend',.8]]){
    assert.ok(send(win,type,{scale,clientX:660,clientY:430}))
  }
  assert.ok(Math.abs(camera.scale-.56)<1e-10)
  assert.ok(send(win,'wheel',{ctrlKey:true,deltaY:120}))
  assert.equal(camera.scale,.49)
  assert.ok(!send(win,'wheel',{deltaY:120}))
})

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
  assert.deepEqual(camera.view(2880,2160),{x:0,y:-36,width:3888,height:2916})
  assert.equal(camera.scale,2880/map.width)
  camera.view(1440,900)
  assert.equal(camera.scale,.7)
})

test('shore camera uses native pixels and clamps all edges',()=>{
  const {camera,view}=tab()
  assert.deepEqual(view(),{x:1304,y:1040,width:1280,height:800})
  for(const x of [-1,1])for(const y of [-1,1]){
    camera.center(x*1e5,y*1e5)
    assert.deepEqual(view(),{x:x<0?0:2608,y:y<0?north:2080,width:1280,height:800})
  }
})

test('zooming out, panning and resetting always cover both axes of a resized tab',()=>{
  const {camera,wheel,send,win}=tab(new Map(),.7)
  for(const [w,h] of [[1920,1080],[2560,1800],[800,2700],[4096,800],[1540,4660],[1280,800]]){
    const cover=Math.max(w/map.width,h/(map.height-map.north))
    camera.view(w,h)
    wheel(400)
    assert.equal(camera.scale,Math.max(.49,cover))
    for(const x of [-1,1])for(const y of [-1,1]){
      camera.center(1e5*x,1e5*y)
      const p=camera.origin()
      assert.ok(p.x>=0&&p.y>=map.north)
      assert.ok(p.x+w/camera.scale<=map.width+1e-9)
      assert.ok(p.y+h/camera.scale<=map.height+1e-9)
    }
    send(win,'keydown',{key:'0',metaKey:true})
    assert.equal(camera.scale,Math.max(.7,cover))
  }
})

test('the mansion extends the map north without shifting Home or pointer coordinates',()=>{
  const storage=new Map()
  const {camera,view,at}=tab(storage)
  const home=view()
  camera.center(2240,-1e5)
  assert.equal(view().y,north)
  assert.equal(map.height-view().y,5472)
  assert.deepEqual(at(640),{x:2240,y:north+400})
  const reopened=tab(storage)
  assert.deepEqual(reopened.view(),view())
  reopened.send(reopened.win,'keydown',{key:'Home'})
  assert.deepEqual(reopened.view(),home)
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
