import {createCamera,bufferView} from './camera.js'
import {createLandscape} from './shore-scene.js'
import {createSnapshot} from './shore-snapshot.js'
import {art as loading} from './shore-art.js'
import {createSettings} from './shore-settings.js'
import {initial,currentLayout,createPlayback,shelter,forage,canForage} from './wild-routine.js'
import {fruitAt,ripeFruit,reserve} from './orchard.js'
import {places} from './village.js'
import {north,mansionStops,fountain} from './mansion.js'
import {gardenViews} from './garden-scene.js'
import {beachTables} from './beach.js'
import {createBeach} from './beach-scene.js'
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

const [art]=await Promise.all([loading,firstCast])
const {map}=art
const water={...map.water,image:art.water}
const foam={...map.water,image:art.foam}
const stage=document.querySelector('main')
const world=document.querySelector('#world')
window.addEventListener('keydown',event=>{
  if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.isComposing)return
  if(event.key==='g'||event.key==='G')world.classList.toggle('show-grid')
})
const canvas=world.querySelector('canvas')
const c=canvas.getContext('2d')
const roofs=createRoofs()
const beach=createBeach(art.village.roofs)
const draw=createLandscape({map,land:art.land,atlas:art.trees,water,foam,art:{...art.village,beach},roofs,estate:art.estate})
// The village keeps its own cutouts. Free the full sheets.
for(const sheet of Object.values(art.village))sheet.close()
// Only the DOM starts at the new northern edge. All artwork and camera
// positions stay relative to the original shore, including saved views.
const worldHeight=map.height-north
world.style.width=map.width+'px'
world.style.height=worldHeight+'px'

const scale=0.70
let moved=true,area,lastFrame,density,zoomTimer
let lastScale=scale
let sampleCast=createPlayback(),wet,lighting
function checkWeather(sky,time){
  const raining=sky.rain>.1
  if(wet===raining&&lighting===sky.lighting)return
  wet=raining
  lighting=sky.lighting
  if(window.shoreDemo)window.shoreDemo.shelter(raining,lighting)
  else if(globalThis.chrome?.runtime?.sendMessage){
    chrome.runtime.sendMessage({type:'shelter',raining,lighting}).catch(()=>{
      // The service worker may have restarted while this tab slept.
      setTimeout(()=>{wet=undefined},2000)
    })
  }else shift=shelter(shift,raining,time,lighting)
}
// Returning to a hidden tab should immediately show the shared positions.
document.addEventListener('visibilitychange',()=>{
  wet=undefined
  sampleCast=createPlayback()
  lastFrame=undefined
})
function invalidate(){moved=true}
const camera=createCamera(stage,invalidate,stage,{
  width:map.width,height:map.height,north,scale,storageKey:'officespace.camera.shore',
})
const picture=createSnapshot(canvas,camera)
let lastRequest=-Infinity
function requestFruit(fruitId){
  const now=Date.now()
  lastRequest=now
  const request=fruitId===undefined?{view:camera.view(stage.clientWidth,stage.clientHeight)}:{fruitId}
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
  if(ripeFruit(shift.orchard,time).length>reserve)requestFruit()
  else lastRequest=time
}
const inspect=createInspector(stage,controls,camera,roofs,{
  find(x,y){
    const now=Date.now()
    const id=fruitAt(map.trees,shift.orchard,now,x,y)
    if(id===undefined||wet)return
    if(shift.orchard?.picked[id]>now)return id
    if(canForage(shift,now)&&ripeFruit(shift.orchard,now).length>reserve)return id
  },
  pick:requestFruit,
},beach)
function destinations(selector,stops,select){
  const menu=controls.querySelector(selector)
  for(const p of stops){
    const button=document.createElement('button')
    button.type='button'
    button.textContent=p.name
    button.dataset.place=p.id
    menu.append(button)
  }
  menu.addEventListener('click',e=>{
    const button=e.target.closest('button')
    if(!button)return
    const place=stops.find(p=>p.id===button.dataset.place)
    select(place)
    if(place)camera.center(place.x,place.y)
    else camera.center()
    controls.querySelector('#settings').click()
    stage.focus({preventScroll:true})
  })
}
destinations('#destinations',[
  ...places.map(p=>({id:p.id,name:p.name,x:p.gate.x,y:p.top+p.height*.66+(p.id==='shack'?100:0)})),
  {id:'beach',name:'Central beach',x:beachTables[0].x,y:beachTables[0].y-60},
  {id:'cove',name:'Cove beach',x:beachTables[2].x,y:beachTables[2].y-60},
  {id:'lake',name:'Cove lake',x:2850,y:2350},
],()=>roofs.toggle())
destinations('#garden-stops',[...mansionStops.filter(p=>!p.inside),...gardenViews],roofs.showMansion)
destinations('#room-stops',[
  {id:'all-rooms',name:'All rooms',...fountain},
  ...mansionStops.filter(p=>p.inside),
],roofs.showMansion)
window.addEventListener('resize',invalidate)

// Pan the lit scene at display refresh rate.
// Reuse a little extra painted area so small pans cost just a translation.
function position(){
  const view=camera.view(stage.clientWidth,stage.clientHeight)
  const {scale}=camera
  const {x,y}=camera.origin()
  // Pixel snapping must not pull the last row or column inside the window.
  const snap=(n,size,screen)=>Math.min(0,Math.max(screen-size*scale,
    Math.round(-n*scale*devicePixelRatio)/devicePixelRatio))
  const left=snap(x,map.width,stage.clientWidth)
  const top=snap(y-north,worldHeight,stage.clientHeight)
  world.style.transform=`translate3d(${left}px,${top}px,0) scale(${scale})`
  moved=false
  // Let the compositor scale the current painting during a pinch. Repaint
  // as soon as more ground is needed, then sharpen at the final scale.
  if(scale!==lastScale){
    lastScale=scale
    clearTimeout(zoomTimer)
    zoomTimer=setTimeout(()=>{
      zoomTimer=undefined
      invalidate()
    },120)
  }
  if(zoomTimer!==undefined && area && area.x<=view.x && area.y<=view.y &&
      area.x+area.width>=view.x+view.width && area.y+area.height>=view.y+view.height)return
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
  canvas.style.top=area.y-north+'px'
  c.setTransform(d,0,0,d,-area.x*d,-area.y*d)
  // Looks the same as 'high' here for about a third of the GPU time. 'low'
  // is no faster and roughens small sprites on a standard display.
  c.imageSmoothingQuality='medium'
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
  checkWeather(sky,time)
  checkOrchard(time)
  const people=sampleCast(shift,time,sky.lighting).sort((a,b)=>a.y-b.y)
  const selected=inspect(people,time)
  draw(c,time,area,sky,people,selected,shift.orchard)
  // Leave out what only this tab shows: a selection, or a roof opened by hand.
  if(zoomTimer===undefined&&!selected&&Array.from(roofs.states.values()).every(r=>r.alpha===Number(r.auto)))picture(time)
}

function tick(){
  paint()
  requestAnimationFrame(tick)
}
tick()
stage.setAttribute('aria-busy','false')
// Keep the picture of the last view until the scene has reached the screen.
requestAnimationFrame(()=>requestAnimationFrame(()=>window.firstView?.hide()))
controls.hidden=false
