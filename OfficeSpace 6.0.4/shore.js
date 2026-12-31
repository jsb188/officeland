import {createCamera,bufferView} from './camera.js'
import {createLandscape} from './shore-scene.js'
import {createSettings} from './shore-settings.js'
import {initial,currentLayout,createPlayback} from './wild-routine.js'
import {createInspector} from './wild-inspector.js'

// Read the existing shift while the landscape decodes so a refresh rejoins
// even a half-finished walk. Only the background worker assigns real jobs.
const controls=document.querySelector('#controls')
let shift,markCastReady
const firstCast=new Promise(resolve=>{markCastReady=resolve})
const skyAt=createSettings(controls,snapshot=>{
  shift=snapshot?currentLayout(snapshot):initial()
  markCastReady()
})

const url=name=>window.shoreAssets?.[name] ?? 'shore/'+name
async function image(name){
  const sprite=new Image()
  sprite.src=url(name)
  await sprite.decode()
  return sprite
}

const [map,land,atlas,sea,crests]=await Promise.all([
  fetch(url('sprites.json')).then(response=>response.json()),
  image('land.webp'),image('trees.png'),image('water.webp'),image('foam.png'),
  firstCast,
])
const water={...map.water,image:sea}
const foam={...map.water,image:crests}
const stage=document.querySelector('main')
const world=document.querySelector('#world')
window.addEventListener('keydown',event=>{
  if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.isComposing)return
  if(event.key==='g'||event.key==='G')world.classList.toggle('show-grid')
})
const canvas=world.querySelector('canvas')
const c=canvas.getContext('2d')
const draw=createLandscape({map,land,atlas,water,foam})
world.style.width=map.width+'px'
world.style.height=map.height+'px'

const scale=0.70
let moved=true,area,lastFrame,density
let sampleCast=createPlayback()
// Returning to a hidden tab should immediately show the shared positions.
document.addEventListener('visibilitychange',()=>{
  sampleCast=createPlayback()
  lastFrame=undefined
})
function invalidate(){moved=true}
const camera=createCamera(stage,invalidate,stage,{
  width:map.width,height:map.height,scale,storageKey:'officespace.camera.shore',
})
const inspect=createInspector(stage,controls,camera,scale)
window.addEventListener('resize',invalidate)

// Pan the lit scene at display refresh rate.
// Reuse a little extra painted area so small pans cost just a translation.
function position(){
  const view=camera.view(stage.clientWidth,stage.clientHeight)
  const {x,y}=camera.origin()
  const snap=n=>Math.round(-n*scale*devicePixelRatio)/devicePixelRatio
  world.style.transform=`translate3d(${snap(x)}px,${snap(y)}px,0) scale(${scale})`
  moved=false
  // Limit the animation buffer to the visible map and the display resolution.
  if(view.width>map.width){view.x=0;view.width=map.width}
  if(view.height>map.height){view.y=0;view.height=map.height}
  const next=bufferView(view,90,area)
  // Match the display's pixel grid on Retina so CSS doesn't stretch an
  // already rasterized sprite. Bound the cost on large external displays.
  // bufferView uses multiples of 100. One shared density per 100 world
  // pixels keeps both dimensions integral with identical scale on both axes.
  const limit=Math.sqrt(10_000_000/(next.width*next.height))
  const d=Math.min(Math.round(100*scale*Math.min(devicePixelRatio,2)),Math.floor(100*limit))/100
  if(next===area && density===d)return
  area=next
  density=d
  const w=Math.round(area.width*d),h=Math.round(area.height*d)
  if(canvas.width!==w)canvas.width=w
  if(canvas.height!==h)canvas.height=h
  canvas.style.width=area.width+'px'
  canvas.style.height=area.height+'px'
  canvas.style.left=area.x+'px'
  canvas.style.top=area.y+'px'
  c.setTransform(d,0,0,d,-area.x*d,-area.y*d)
  c.imageSmoothingQuality='high'
  lastFrame=undefined
}

function paint(){
  if(moved)position()
  // All tabs sample the same 30 fps clock, including after a hidden tab resumes.
  const frame=Math.floor(Date.now()*30/1000)
  if(lastFrame===frame)return
  lastFrame=frame
  const time=frame*1000/30
  const people=sampleCast(shift,time).sort((a,b)=>a.y-b.y)
  const selected=inspect(people,time)
  draw(c,time,area,skyAt(time),people,selected)
}

function tick(){
  paint()
  requestAnimationFrame(tick)
}
tick()
stage.setAttribute('aria-busy','false')
controls.hidden=false
