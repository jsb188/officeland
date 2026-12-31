import test from 'node:test'
import assert from 'node:assert/strict'
import {createCamera,home,worldScale,actorSize,bufferView} from '../extension/camera.js'
import {bounds,rooms,tiles,tileWidth,tileHeight} from '../extension/site.js'

const storage = () => {
  const data = new Map()
  return {getItem:key => data.get(key), setItem:(key,value) => data.set(key,value)}
}

// Use the public input API so these checks include inset canvas coordinates,
// pointer capture, and events from other controls in addition to the math.
function scene(store=storage()) {
  const win = Object.assign(new EventTarget(), {localStorage:store})
  const canvas = Object.assign(new EventTarget(), {
    style:{touchAction:'auto'}, ownerDocument:{defaultView:win},
    clientWidth:1280, clientHeight:800,
    getBoundingClientRect:() => ({left:52, top:70, width:1280, height:800}),
    setPointerCapture(id){ this.captured=id },
  })
  let paints=0
  const camera = createCamera(canvas, () => paints++)
  const view = () => camera.view(1280,800)
  view()
  function send(type, fields) {
    const target = type === 'keydown' ? win : canvas
    const event = Object.assign(new Event(type, {cancelable:true}), fields)
    target.dispatchEvent(event)
    return event.defaultPrevented
  }
  const point = (type,x,y,id=1) => send(type,{pointerId:id, button:0, clientX:x+52, clientY:y+70})
  const at = (x,y) => {
    const v=camera.origin()
    return [v.x + x/worldScale, v.y + y/worldScale]
  }
  return {camera, view, canvas, win, send, point, at, paints:()=>paints}
}
const near = (a,b) => a.forEach((v,i)=>assert.ok(Math.abs(v-b[i]) <= .5, a+' differs from '+b))
const origin = {x:-640, y:-400, width:1280, height:800}
const shifted = (dx,dy) => ({...origin,x:origin.x+dx,y:origin.y+dy})

test('camera stays at 100%, clamps to all four world edges and recenters at the studio',()=>{
  const {camera,view} = scene()
  assert.equal(worldScale,1)
  assert.deepEqual([home.x,home.y],rooms.studio)
  assert.deepEqual(view(),origin)
  for(const dx of [-1,1])for(const dy of [-1,1]){
    camera.center(dx*1e5,dy*1e5)
    assert.deepEqual(view(),{
      ...origin,
      x:dx<0?-bounds.x:bounds.x-origin.width,
      y:dy<0?-bounds.y:bounds.y-origin.height,
    })
  }
  camera.center()
  assert.deepEqual(view(),origin)
})

test('every room can be centered, fully covered with tiles and revisited in a fresh tab',()=>{
  const shared=storage()
  const {camera,view}=scene(shared)
  for(const [room,[x,y]] of Object.entries(rooms)){
    camera.center(x,y)
    const v=view()
    assert.deepEqual(v,shifted(x,y),room)
    assert.deepEqual(scene(shared).view(),v,room)
    let area=0
    for(const {left,top} of tiles(v)){
      const width=Math.min(left+tileWidth,v.x+v.width)-Math.max(left,v.x)
      const height=Math.min(top+tileHeight,v.y+v.height)-Math.max(top,v.y)
      assert.ok(width>0&&height>0,room)
      area+=width*height
    }
    assert.equal(area,v.width*v.height,room)
  }
})

test('resizing fills the viewport at a fixed scale, rounding up to whole world pixels',()=>{
  const {camera} = scene()
  for (const [w,h] of [[1280,800],[2560,720],[480,1080],[1440,1080],[3840,2160],[375,680],[1279.25,800.5]]) {
    const v = camera.view(w,h)
    assert.ok(Object.values(v).every(Number.isInteger))
    assert.equal(v.width, Math.ceil(w/worldScale))
    assert.equal(v.height, Math.ceil(h/worldScale))
    near([v.x + v.width/2, v.y + v.height/2],rooms.studio)
  }
})

test('a screen larger than the world can still pan into the surrounding landscape',()=>{
  const {camera} = scene()
  const w=2*bounds.x+400,h=2*bounds.y+400
  camera.view(w,h)
  for (const sign of [-1,1]) {
    camera.center(sign*1e5,sign*1e5)
    const v = camera.view(w,h)
    near([v.x+v.width/2, v.y+v.height/2],[sign*150,sign*116])
  }
})

const panned=(dx,dy)=>({...origin,x:Math.round(origin.x+dx/worldScale),y:Math.round(origin.y+dy/worldScale)})

test('trackpad and wheel pan horizontally, vertically and diagonally at fixed scale',()=>{
  const {send,view,canvas} = scene()
  const wheel = (deltaX,deltaY) => assert.ok(send('wheel',{deltaX,deltaY,deltaMode:0}))
  wheel(150,0)
  assert.deepEqual(view(),panned(150,0))
  wheel(0,-300)
  assert.deepEqual(view(),panned(150,-300))
  wheel(-150,300)
  assert.deepEqual(view(),origin)
  for (let i=0;i<30;i++) wheel(.5,-.5)
  assert.deepEqual(view(),panned(15,-15))
  canvas.closest = query => query === 'aside'
  assert.equal(send('wheel',{deltaY:145,deltaX:0,deltaMode:0}),false)
  assert.deepEqual(view(),panned(15,-15))
})

test('wheel lines use 16 CSS pixels and pages use the corresponding axis',()=>{
  const {send,view} = scene()
  for (const [deltaMode,deltaX,deltaY,x,y] of [[1,3,-1.5,48,-24],[2,-.25,.5,-320,400]]) {
    assert.ok(send('wheel',{deltaX,deltaY,deltaMode}))
    assert.deepEqual(view(),panned(x,y))
    send('wheel',{deltaX:-deltaX,deltaY:-deltaY,deltaMode})
    assert.deepEqual(view(),origin)
  }
})

test('Ctrl-wheel pinch is prevented and ignored on both axes',()=>{
  const {send,view} = scene()
  assert.ok(send('wheel',{deltaX:20,deltaY:-45,deltaMode:0,clientX:182,clientY:270,ctrlKey:true}))
  assert.deepEqual(view(),origin)
})

test('a drag blocks a worker click until the next tap, a small jitter does not',()=>{
  const {point,canvas,view,camera,paints} = scene()
  point('pointerdown',180,280)
  assert.equal(canvas.captured,1)
  point('pointermove',182,281)
  assert.equal(paints(),0)
  assert.equal(camera.moved(),false)
  point('pointermove',330,130)
  point('pointerup',330,130)
  assert.deepEqual(view(),panned(-150,150))
  assert.ok(camera.moved())
  point('pointerdown',100,50)
  point('pointerup',100,50)
  assert.equal(camera.moved(),false)
  camera.dispose()
  assert.equal(canvas.style.touchAction,'auto')
  point('pointerdown',100,50)
  point('pointermove',300,50)
  assert.deepEqual(view(),panned(-150,150))
})

test('two touch pointers pan by their midpoint at fixed scale and resume single-finger drag',()=>{
  const {point,view,at,camera} = scene()
  const before = at(400,300)
  point('pointerdown',300,300)
  point('pointerdown',500,300,2)
  point('pointermove',700,300,2)
  near(before,at(500,300))
  assert.equal(view().width,origin.width)
  point('pointermove',100,300)
  assert.deepEqual(view(),origin)
  point('pointermove',700,590,2)
  near(before,at(400,445))
  point('pointerup',700,590,2)
  point('pointermove',120,300)
  near(before,at(420,445))
  point('pointerup',120,300)
  assert.equal(view().height,origin.height)
  assert.ok(camera.moved())
})

test('WASD, arrows and Home pan and recenter without capturing zoom keys or nav controls',()=>{
  const {send,win,view} = scene()
  const key = (key,fields) => send('keydown',{key,...fields})
  for (const [left,up,right,down] of [['a','w','d','s'],['ArrowLeft','ArrowUp','ArrowRight','ArrowDown']]) {
    assert.ok(key(left))
    assert.ok(key(up))
    assert.ok(view().x<origin.x && view().y<origin.y)
    assert.ok(key('Home'))
    assert.deepEqual(view(),origin)
    assert.ok(key(right))
    assert.ok(key(down))
    assert.ok(view().x>origin.x && view().y>origin.y)
    assert.ok(key('Home'))
  }
  for (const shortcut of ['+','=','-','0']) assert.equal(key(shortcut),false)
  assert.equal(key('w',{metaKey:true}),false)
  assert.equal(key('0',{ctrlKey:true}),false)
  win.closest=()=>true
  assert.equal(key('ArrowRight'),false)
  assert.deepEqual(view(),origin)
})

test('Rain Garden camera data restores its center and ignores saved zoom and overview',()=>{
  const shared = storage()
  shared.setItem('officespace.camera.rain',JSON.stringify({x:150,y:300,scale:3.8,overview:true}))
  assert.deepEqual(scene(shared).view(),shifted(150,300))
})

test('new tabs restore camera independently and storage failures do not block controls',()=>{
  const shared = storage()
  const tab = scene(shared)
  tab.camera.center(150,300)
  const reopened = scene(shared)
  assert.deepEqual(reopened.view(),tab.view())
  reopened.camera.center()
  assert.notDeepEqual(tab.view(),reopened.view())
  const blocked = scene({getItem(){throw Error()},setItem(){throw Error()}})
  assert.deepEqual(blocked.view(),origin)
  blocked.camera.center(450,240)
  assert.deepEqual(blocked.view(),shifted(450,240))
  const malformed = scene({getItem:()=> '{"x":150,"y":"300","scale":-4}'})
  assert.deepEqual(malformed.view(),origin)
})

test('old village positions reset to the new studio and intentional pans to those coordinates persist',()=>{
  const shared=storage()
  shared.setItem('officespace.camera.v1',JSON.stringify({x:400,y:240}))
  const tab=scene(shared)
  assert.deepEqual(tab.view(),origin)
  tab.camera.center(400,240)
  assert.deepEqual(scene(shared).view(),shifted(400,240))
})

test('Retina actors stay aligned at odd widths, fractional densities and large display sizes',()=>{
  const {camera}=scene()
  for(const [w,h,dpr] of [[1440,900,2],[1281,787,1.5],[1366,768,3],[2560,1440,2],[1280,800,1]]){
    const v=camera.view(w,h)
    const size=actorSize(v,dpr)
    const scale=Math.min(2*worldScale,dpr*worldScale,Math.sqrt(1e7/(v.width*v.height)))
    assert.equal(size.width,Math.round(v.width*scale))
    assert.equal(size.height,Math.round(v.height*scale))
    near([size.width/size.scaleX,size.height/size.scaleY],[v.width,v.height])
    assert.deepEqual(v,camera.view(w,h))
  }
})

test('old and new views in a moved room maintain the same offset through refreshes',()=>{
  const shared=storage()
  shared.setItem('officespace.camera.rain',JSON.stringify({x:-2050,y:-1593}))
  const tab=scene(shared)
  const [x,y]=rooms.codex
  assert.deepEqual(tab.view(),shifted(x+110,y-33))
  tab.camera.center(x+112,y+100)
  assert.deepEqual(scene(shared).view(),tab.view())
})

test('small pans reuse the animation buffer and large jumps always cover the visible world',()=>{
  for(const pad of [85,210]){
    let region=bufferView(origin,pad)
    assert.equal(bufferView(shifted(6,-3),pad,region),region)
    for(const delta of [-550,-450,-176,1,310,634,1200,4200,-2250]){
      const view=shifted(delta,delta*2)
      region=bufferView(view,pad,region)
      for(const [x,size] of [['x','width'],['y','height']]){
        assert.ok(region[x]<view[x])
        assert.ok(region[x]+region[size]>view[x]+view[size])
        assert.ok(Number.isInteger(region[x]*worldScale))
      }
    }
  }
})

test('a pan writes once after settling and saves the last position when leaving',()=>{
  const shared=storage()
  const {win,send,camera,view}=scene(shared)
  let saves=0
  const write=shared.setItem
  shared.setItem=(key,value)=>{saves++;write(key,value)}
  const pending=new Set()
  win.setTimeout=fn=>{pending.add(fn);return fn}
  win.clearTimeout=fn=>pending.delete(fn)
  for(let i=0;i<25;i++)send('wheel',{deltaX:2.75,deltaY:-1.5})
  assert.equal(saves,0)
  assert.equal(pending.size,1)
  for(const save of pending)save()
  assert.equal(saves,1)
  assert.deepEqual(scene(shared).view(),view())
  send('wheel',{deltaX:40})
  win.dispatchEvent(new Event('pagehide'))
  assert.equal(saves,2)
  assert.equal(pending.size,0)
  assert.deepEqual(scene(shared).view(),view())
  camera.dispose()
})
