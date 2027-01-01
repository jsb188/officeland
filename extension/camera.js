import {bounds,places} from './site.js'

// The original Rain Garden keeps a fixed scale.
export const worldScale = 1
export const home = {x:0,y:0}
const storageKey = 'officespace.camera.rain.connected'

// Size the visible painting in device pixels. Zoom affects the world, never
// the HUD, and revealing more ground doesn't increase the resolution budget.
export function actorSize(view,dpr) {
  const scale=Math.max(worldScale,Math.min(dpr*worldScale,2*worldScale,Math.sqrt(10000000/(view.width*view.height))))
  const width=Math.round(view.width*scale),height=Math.round(view.height*scale)
  return {width,height,scaleX:width/view.width,scaleY:height/view.height}
}

// Round the backing stores to whole grid intervals. At 100% zoom each step
// lands on a device pixel at 1x, 1.25x, 1.5x and 2x. Reuse the same buffer
// until the visible rectangle approaches one of its edges.
export function bufferView(view,padding,previous){
  const width=Math.ceil((view.width+2*padding)/100)*100
  const height=Math.ceil((view.height+2*padding)/100)*100
  const axis=(start,size,length,last)=>{
    if(last<=start-2 && last+length>=start+size+2)return last
    return 100*Math.round((start+(size-length)/2)/100)
  }
  const x=axis(view.x,view.width,width,previous?.x)
  const y=axis(view.y,view.height,height,previous?.y)
  if(previous && x===previous.x && y===previous.y && width===previous.width && height===previous.height)return previous
  return {x,y,width,height}
}

function constrain(camera, width, height, map) {
  const clamp=(n,limit)=>Math.min(Math.max(n,-limit),limit)
  // Keep the original painting's origin for saved views and Home. Extra
  // land can extend north of it.
  if(map){
    const north=map.north??0
    const axis=(n,size,screen)=>size/2+clamp(n-size/2,Math.max(0,(size-screen)/2))
    return {x:axis(camera.x,map.width,width),y:north+axis(camera.y-north,map.height-north,height)}
  }
  return {x:clamp(camera.x,Math.max(150,bounds.x-width/2)),
          y:clamp(camera.y,Math.max(116,bounds.y-height/2))}
}
function restore(win,key,start) {
  try {
    const raw = JSON.parse(win.localStorage.getItem(key))
    if (raw && Number.isFinite(raw.x) && Number.isFinite(raw.y))
      return {x:raw.x, y:raw.y, scale:raw.scale}
  } catch { /* A local preview can run without storage access. */ }
  if(key!==storageKey)return start
  // Match an existing 4.0 camera to the same spot relative to its room.
  // A view in the woods keeps its original coordinates.
  try {
    const old=JSON.parse(win.localStorage.getItem('officespace.camera.rain'))
    if(!Number.isFinite(old?.x)||!Number.isFinite(old?.y))return home
    const previous={
      library:[-2160,0],board:[2160,0],codex:[-2160,-1560],park:[0,-1560],claude:[2160,-1560],
      cafe:[-2160,1560],lobby:[0,1560],gym:[2160,1560],camper:[-3290,-751],ruins:[3290,-806],
      potager:[-3258,793],gazebo:[3290,755],
    }
    for(const [name,[x,y]] of Object.entries(previous)){
      if(Math.abs(old.x-x)<720&&Math.abs(old.y-y)<490)
        return {x:places[name][0]+old.x-x,y:places[name][1]+old.y-y}
    }
    return {x:old.x,y:old.y}
  } catch { /* A missing or corrupt saved view is optional. */ }
  return home
}

export function createCamera(canvas, onChange, surface=canvas.parentElement||canvas, map) {
  const win = canvas.ownerDocument.defaultView
  const key = map?.storageKey ?? storageKey
  const defaultScale = map?.scale ?? worldScale
  const clampScale = n => Math.max(defaultScale*70/100,Math.min(defaultScale*120/100,n))
  const start = map ? {x:map.width/2,y:map.height/2} : home
  let camera = restore(win,key,start)
  let preferred = map && Number.isFinite(camera.scale) && camera.scale>0 ? clampScale(camera.scale) : defaultScale
  let scale = preferred
  let w = canvas.clientWidth || win.innerWidth, h = canvas.clientHeight || win.innerHeight
  let width, height, dragged = false, gesture
  const pointers = new Map()
  const controller = new AbortController()
  const options = {signal:controller.signal}
  const originalTouchAction = canvas.style.touchAction
  canvas.style.touchAction = 'none'

  function measure() {
    // Fit both axes, even when the window is larger than the usual zoom
    // range. Keep the user's preference for when the window shrinks again.
    const heightLimit=map?map.height-(map.north??0):Infinity
    const widthLimit=map?.width??Infinity
    scale=Math.max(preferred,w/widthLimit,h/heightLimit)
    width=Math.min(widthLimit,Math.ceil(w/scale))
    height=Math.min(heightLimit,Math.ceil(h/scale))
  }
  function view(widthCSS, heightCSS) {
    w = Math.max(1, widthCSS)
    h = Math.max(1, heightCSS)
    measure()
    camera = constrain(camera,width,height,map)
    return {x:Math.round(camera.x - width/2), y:Math.round(camera.y - height/2), width, height}
  }
  view(w,h)

  let pending
  function save(){
    if(pending!==undefined)win.clearTimeout(pending)
    pending=undefined
    try { win.localStorage.setItem(key, JSON.stringify(map?{...camera,scale:preferred}:camera)) } catch { /* optional */ }
  }
  function flush(){if(pending!==undefined)save()}
  win.addEventListener('pagehide',flush,options)
  canvas.ownerDocument.addEventListener?.('visibilitychange',()=>{
    if(canvas.ownerDocument.hidden)flush()
  },options)
  function update(x,y,moving,rescaled=false) {
    const next = constrain({x,y}, width,height,map)
    if(!rescaled && next.x===camera.x && next.y===camera.y)return
    camera = next
    if(moving && win.setTimeout){
      if(pending!==undefined)win.clearTimeout(pending)
      pending=win.setTimeout(save,120)
    }else save()
    onChange(moving)
  }
  function center(x=start.x, y=start.y, moving=false) {
    update(x,y,moving)
  }
  function origin(){
    return {x:camera.x-width/2,y:camera.y-height/2}
  }
  function localPoint(e) {
    const rect=canvas.getBoundingClientRect?.()
    return {x:Number.isFinite(e.clientX)?e.clientX-(rect?.left??0):w/2,
      y:Number.isFinite(e.clientY)?e.clientY-(rect?.top??0):h/2}
  }
  function worldPoint({x,y}){
    const top=origin()
    return {x:top.x+x/scale,y:top.y+y/scale}
  }
  // Hold the same world point under the cursor or moving touch midpoint.
  // Measure first so rounding the viewport cannot accumulate anchor drift.
  function pinch(factor,from,to=from){
    const anchor=worldPoint(from)
    const before=preferred
    preferred=clampScale(scale*factor)
    measure()
    update(anchor.x-to.x/scale+width/2,anchor.y-to.y/scale+height/2,true,preferred!==before)
  }
  function pan(dx,dy) {
    // Keep fractional trackpad deltas until drawing a whole pixel.
    center(camera.x + dx/scale, camera.y + dy/scale,true)
  }
  function wheel(e) {
    if(!e.ctrlKey && e.target.closest?.('aside'))return
    e.preventDefault()
    const dx=e.deltaX || 0, dy=e.deltaY || 0
    // Chromium sends a trackpad pinch as Ctrl-wheel, in logarithmic steps.
    if(e.ctrlKey){
      const pixels=dy*(e.deltaMode===2?h:e.deltaMode===1?16:1)
      if(map && pixels)pinch(Math.exp(-pixels/100),localPoint(e))
      return
    }
    if (e.deltaMode===2) pan(dx*w,dy*h)
    else if (e.deltaMode===1) pan(dx*16,dy*16)
    else pan(dx,dy)
  }
  const blocking={...options,passive:false}
  surface.addEventListener('wheel',wheel,blocking)
  if(map){
    // Cover gestures over the fixed HUD too, leaving panel scrolling alone.
    win.addEventListener('wheel',e=>{
      if(e.ctrlKey&&!e.defaultPrevented)wheel(e)
    },blocking)
    // WebKit reports the cumulative scale since gesturestart.
    let lastScale=1
    for(const type of ['gesturestart','gesturechange','gestureend']){
      win.addEventListener(type,e=>{
        e.preventDefault()
        if(type==='gesturechange'&&e.scale>0&&!pointers.size){
          pinch(e.scale/lastScale,localPoint(e))
        }
        lastScale=type==='gestureend'?1:e.scale||1
      },blocking)
    }
  }
  function currentGesture() {
    const [a,b] = pointers.values()
    if (!b) return a
    return {
      x:(a.x+b.x)/2, y:(a.y+b.y)/2,
      distance:Math.hypot(a.x-b.x,a.y-b.y),
    }
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || pointers.size >= 2) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, localPoint(e))
    dragged = pointers.size > 1
    gesture = currentGesture()
  }, options)
  function move(e) {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, localPoint(e))
    const next = currentGesture()
    if (next.x === gesture.x && next.y === gesture.y && next.distance===gesture.distance) return
    if (!dragged && Math.hypot(next.x-gesture.x, next.y-gesture.y) < 4) return
    dragged = true
    if(map && next.distance && gesture.distance)pinch(next.distance/gesture.distance,gesture,next)
    else pan(gesture.x-next.x, gesture.y-next.y)
    gesture = next
  }
  function release(e) {
    if (!pointers.has(e.pointerId)) return
    if (e.type === 'pointerup') move(e)
    pointers.delete(e.pointerId)
    gesture = currentGesture()
  }
  canvas.addEventListener('pointermove', move, options)
  for (const name of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(name, release, options)

  const directions = new Map([
    ['a',[-1,0]], ['arrowleft',[-1,0]], ['d',[1,0]], ['arrowright',[1,0]],
    ['w',[0,-1]], ['arrowup',[0,-1]], ['s',[0,1]], ['arrowdown',[0,1]],
  ])
  win.addEventListener('keydown', e => {
    if(e.defaultPrevented || e.isComposing || e.altKey)return
    if(map && e.metaKey && !e.ctrlKey && !e.shiftKey && e.key==='0'){
      e.preventDefault()
      if(preferred!==defaultScale){
        preferred=defaultScale
        measure()
        update(camera.x,camera.y,false,true)
      }
      return
    }
    if (e.ctrlKey || e.metaKey ||
        e.target.closest?.('nav,aside,button,input,textarea,select,[contenteditable]')) return
    const key = e.key.toLowerCase()
    const delta = directions.get(key)
    if (delta) {
      const step = e.shiftKey ? 96 : 36
      pan(delta[0]*step, delta[1]*step)
    } else if (key === 'home') center()
    else return
    e.preventDefault()
  }, options)

  return {
    view, center, origin,
    get scale(){return scale},
    // Keep subpixel motion until the final compositor translation.
    point:e=>worldPoint(localPoint(e)),
    moved:() => dragged,
    dispose() {
      flush()
      controller.abort()
      canvas.style.touchAction = originalTouchAction
    },
  }
}
