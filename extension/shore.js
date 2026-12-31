import {createCamera,bufferView} from './camera.js'
import {createLandscape} from './shore-scene.js'
import {createSettings} from './shore-settings.js'
import {initial,currentLayout,createPlayback,shelter,forage,canForage} from './wild-routine.js'
import {fruitAt,ripeTrees,reserve} from './orchard.js'
import {places,placeById} from './village.js'
import {createRoofs} from './village-scene.js'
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

const [map,land,atlas,sea,crests,exteriors,rooms,bath]=await Promise.all([
  fetch(url('sprites.json')).then(response=>response.json()),
  image('land.webp'),image('trees.png'),image('water.webp'),image('foam.png'),
  image('village-roofs.webp'),image('village-rooms.webp'),image('village-bath.webp'),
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
const roofs=createRoofs()
const art={roofs:exteriors,rooms,bath}
const draw=createLandscape({map,land,atlas,water,foam,art,roofs})
world.style.width=map.width+'px'
world.style.height=map.height+'px'

const scale=0.70
let moved=true,area,lastFrame,density
let sampleCast=createPlayback(),wet
function checkRain(sky,time){
  const raining=sky.rain>.1
  if(wet===raining)return
  wet=raining
  if(window.shoreDemo)window.shoreDemo.shelter(raining)
  else if(globalThis.chrome?.runtime?.sendMessage){
    chrome.runtime.sendMessage({type:'shelter',raining}).catch(()=>{
      // The service worker may have restarted while this tab slept.
      setTimeout(()=>{wet=undefined},2000)
    })
  }else shift=shelter(shift,raining,time)
}
// Returning to a hidden tab should immediately show the shared positions.
document.addEventListener('visibilitychange',()=>{
  wet=undefined
  sampleCast=createPlayback()
  lastFrame=undefined
})
function invalidate(){moved=true}
const camera=createCamera(stage,invalidate,stage,{
  width:map.width,height:map.height,scale,storageKey:'officespace.camera.shore',
})
let lastRequest=-Infinity
function requestFruit(tree){
  const now=Date.now()
  lastRequest=now
  const request=tree===undefined?{view:camera.view(stage.clientWidth,stage.clientHeight)}:{tree}
  if(window.shoreDemo)window.shoreDemo.forage(request)
  else if(globalThis.chrome?.runtime?.sendMessage){
    chrome.runtime.sendMessage({type:'forage',...request}).catch(()=>{})
  }else shift=forage(shift,now,request)
}
// Only schedule snacks while someone is watching. The saved clock still
// grows fruit overnight. Never queue up missed meals on the next visit.
function checkOrchard(time){
  if(document.hidden||time-lastRequest<5000)return
  if(!shift.orchard)return requestFruit()
  if(wet||time<shift.orchard.next||!canForage(shift,time))return
  if(ripeTrees(shift.orchard,time).length>reserve)requestFruit()
  else lastRequest=time
}
const inspect=createInspector(stage,controls,camera,scale,roofs,{
  find(x,y){
    const now=Date.now()
    const tree=fruitAt(map.trees,shift.orchard,now,x,y)
    if(tree===undefined||wet)return
    if(shift.orchard?.picked[tree]>now)return tree
    if(canForage(shift,now)&&ripeTrees(shift.orchard,now).length>reserve)return tree
  },
  pick:requestFruit,
})
const destinations=controls.querySelector('#destinations')
for(const p of places){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=p.name
  button.dataset.place=p.id
  destinations.append(button)
}
destinations.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  roofs.toggle()
  const place=placeById[button.dataset.place]
  if(place)camera.center(place.gate.x,place.top+place.height*.66+(place.id==='shack'?100:0))
  else camera.center()
  controls.querySelector('#settings').click()
  stage.focus({preventScroll:true})
})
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
  const sky=skyAt(time)
  checkRain(sky,time)
  checkOrchard(time)
  const people=sampleCast(shift,time).sort((a,b)=>a.y-b.y)
  const selected=inspect(people,time)
  draw(c,time,area,sky,people,selected,shift.orchard)
}

function tick(){
  paint()
  requestAnimationFrame(tick)
}
tick()
stage.setAttribute('aria-busy','false')
controls.hidden=false
