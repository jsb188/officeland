import {createAtlas} from './atlas.js'
import {names,places} from './site.js'
import {createCamera,worldScale,actorSize,bufferView} from './camera.js'
import {frame,initial,teams,title,residents,duration,currentLayout,rooms} from './world.js'
import {drawPortrait} from './people.js'
import {weather} from './climate.js'
import {waterArea,animateWater} from './water.js'
import {createLandscape,drawActors,drawEffects,visibleWorkers,key,label,nickname,nightAt} from './scene.js'
import {layout,hud,palette} from './hud.js'

const $=query=>document.querySelector(query)
const stage=$('main')
const world=$('#world'),office=$('#office')
const actors=$('#actors'),water=$('#water'),sky=$('#weather'),chromeLayer=$('#hud')
const preview=window.officePreview
const api=globalThis.chrome
const extension=!!api?.runtime?.id && !!api.storage
const panel=$('aside'), content=$('#content')
const loaded=new Set()
const atlas=createAtlas(preview?.art,id=>loaded.add(id))
const ground=createLandscape(office,atlas.ready,place)
const defaults={lighting:preview?'day':'auto',privacy:false}
let state=initial(), prefs=defaults, workers=[], screen=null, selected, focus, hover
let rain=false,night,colors,lastHUD,lastPanel=0
let controlsDirty=true
let cssWidth,cssHeight,uiWidth,uiHeight,density,resolution
let view,waterView,animation,pool,offsetX,offsetY,visible=[]
let changed=true,agentsDirty=true,pan=false,panUntil=0
let actorsAt=0,waterAt=0,weatherAt=0,lastFocus
const camera=createCamera(office,moving=>{
  focus=null
  office.style.cursor=''
  changed=true
  pan=moving
},stage)
const find=k=>workers.find(w=>key(w)===k)
const project=w=>prefs.privacy?'Private project':w.agent.project
const active=team=>workers.filter(w=>w.team===team && w.agent).length

function resize(){
  cssWidth=stage.clientWidth || innerWidth
  cssHeight=stage.clientHeight || innerHeight
  const scale=Math.min(cssWidth/340,1)
  uiWidth=Math.round(cssWidth/scale)
  uiHeight=Math.round(cssHeight/scale)
  density=window.devicePixelRatio||1
  const size=actorSize(camera.view(cssWidth,cssHeight),density)
  // Each 100-unit step of the painting grid uses whole device pixels.
  resolution=Math.round(size.scaleX*100)/100
  const uiResolution=Math.min(2,density)
  chromeLayer.width=Math.ceil(cssWidth*uiResolution)
  chromeLayer.height=Math.ceil(cssHeight*uiResolution)
  chromeLayer.getContext('2d').setTransform(chromeLayer.width/uiWidth,0,0,chromeLayer.height/uiHeight,0,0)
  for(const [id,[x,y,w,h]] of Object.entries(layout(uiWidth,uiHeight))){
    Object.assign($('#'+id).style,{left:x*100/uiWidth+'%',top:y*100/uiHeight+'%',width:w*100/uiWidth+'%',height:h*100/uiHeight+'%'})
  }
  waterView=animation=lastHUD=null
  changed=true
  paint(performance.now())
}

// All scene surfaces share one transform. Their positions in the world
// change only when more drawing area is needed, not on every input event.
function place(layer,area){
  if(!area){
    layer.hidden=true
    layer.width=layer.height=1
    return
  }
  layer.hidden=false
  const {x,y,width,height}=area
  const w=Math.round(width*resolution),h=Math.round(height*resolution)
  if(layer.width!==w)layer.width=w
  if(layer.height!==h)layer.height=h
  Object.assign(layer.style,{left:x*worldScale+'px',top:y*worldScale+'px',
    width:width*worldScale+'px',height:height*worldScale+'px'})
}

function moveCamera(t){
  view=camera.view(cssWidth,cssHeight)
  const {x,y}=camera.origin()
  offsetX=Math.round(-x*worldScale*density)/density
  offsetY=Math.round(-y*worldScale*density)/density
  world.style.transform='translate3d('+offsetX+'px,'+offsetY+'px,0)'
  atlas.show(view)
  panUntil=pan?t+125:0
  changed=false
}

function lighting(time){
  const light=nightAt(time,prefs.lighting)
  if(light===night && rain===!!prefs.rain)return false
  night=light
  rain=!!prefs.rain
  colors=palette(night,rain)
  for(const [name,value] of Object.entries(colors))stage.style.setProperty('--'+name,value)
  lastHUD=null
  return true
}

function refreshScene(relight){
  const next=bufferView(view,85,animation)
  if(relight || next!==animation || loaded.size){
    ground.update(next,night,rain,relight || !animation,loaded)
    if(relight || loaded.size)agentsDirty=true
    loaded.clear()
  }
  if(animation!==next){
    animation=next
    place(actors,animation)
    place(sky,animation)
    weatherAt=actorsAt=0
  }
  const bounds=bufferView(view,210,waterView)
  if(bounds!==waterView){
    waterView=bounds
    pool=waterArea(bounds)
    place(water,pool)
    waterAt=0
  }
  if(relight)waterAt=weatherAt=0
}

function clear(layer,area){
  const ctx=layer.getContext('2d')
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,layer.width,layer.height)
  const sx=layer.width/area.width,sy=layer.height/area.height
  ctx.setTransform(sx,0,0,sy,-area.x*sx,-area.y*sy)
  return ctx
}

// Carry fractional frame times forward, but never try to catch up after a
// background pause. Only the compositor needs to move at display frequency.
function deadline(t,last,fps){
  const interval=1000/fps
  return (last>0 && t>=last-1 && t<last+interval?last:t)+interval
}

function paintActors(t,time){
  workers=frame(state,time)
  if(selected && !find(selected))close()
  visible=visibleWorkers(workers,animation)
  const empty=visible.length===0
  if(actors.hidden!==empty)actors.hidden=empty
  if(visible.length)drawActors(clear(actors,animation),visible,time,night,animation,ground,rain,atlas.ready.get('visitor'))
  actorsAt=deadline(t,actorsAt,visible.some(w=>w.pose==='walk')?30:12)
  agentsDirty=false
}

function paint(t){
  const time=Date.now()
  const moved=changed
  if(moved)moveCamera(t)
  const relight=lighting(time)
  if(moved || relight || loaded.size)refreshScene(relight)
  const moving=t<panUntil
  if(pool && t>=waterAt-1){
    if(pool.x<animation.x+animation.width && pool.y<animation.y+animation.height &&
       pool.x+pool.width>animation.x && pool.y+pool.height>animation.y){
      animateWater(clear(water,pool),time,night,pool,rain)
    }
    waterAt=deadline(t,waterAt,moving?8:12)
  }
  if(agentsDirty || t>=actorsAt-1)paintActors(t,time)
  if(lastFocus!==(focus||selected) || t>=weatherAt-1){
    lastFocus=focus||selected
    const c=clear(sky,animation)
    weather(c,time,night,rain,animation,moving)
    drawEffects(c,visible,time,lastFocus,colors)
    const following=lastFocus && find(lastFocus)?.pose==='walk'
    weatherAt=deadline(t,weatherAt,rain||following?30:12)
  }
  if(controlsDirty || !lastHUD || (screen && time-lastPanel>500))paintControls(time)
}

function paintControls(time){
  controlsDirty=false
  const codex=active('codex'),claude=active('claude')
  const status=[codex,claude,state.connected,hover,screen,!!preview].join('/')
  if(lastHUD!==status) {
    lastHUD=status
    const ui=chromeLayer.getContext('2d')
    ui.clearRect(0,0,uiWidth+1,uiHeight+1)
    hud(ui,uiWidth,uiHeight,colors,{codex,claude,connected:state.connected,hover,active:screen,preview})
    for(const t of teams) {
      const control=$('#'+t)
      control.title=control.textContent=title[t]+' roster, '+(state.connected||preview?active(t)+' working':'offline')
    }
    $('#link').textContent=preview?'Demo controls':state.connected?'Connected to local agents':'Set up live sync'
  }
  if(time-lastPanel>500 && screen) {
    lastPanel=time
    updatePanel()
  }
}
function animate(t){
  if(!document.hidden && (changed || loaded.size || agentsDirty || !lastHUD || lastFocus!==(focus||selected) ||
    t>=actorsAt-1 || t>=weatherAt-1 || (pool && t>=waterAt-1)))paint(t)
  requestAnimationFrame(animate)
}
function hit(e) {
  const x=(e.clientX-offsetX)/worldScale,y=(e.clientY-offsetY)/worldScale
  const center=w=>w.y-(w.pose==='sleep'?0:w.dest==='desk'?47:56)
  const w=workers.filter(w=>Math.abs(x-w.x)<30 && Math.abs(y-center(w))<(w.pose==='sleep'?27:56))
    .sort((a,b)=>Math.hypot(a.x-x,center(a)-y)-Math.hypot(b.x-x,center(b)-y))[0]
  return w && key(w)
}
office.addEventListener('pointermove',e=>{
  focus=e.buttons?null:hit(e)
  office.style.cursor=focus?'pointer':''
})
office.addEventListener('pointerleave',()=>{focus=null})
office.addEventListener('click',e=>{
  if(camera.moved())return
  const id=hit(e)
  if(id) open('person',id)
  else close()
})
for(const button of document.querySelectorAll('nav button')){
  button.addEventListener('pointerenter',()=>{hover=button.id;lastHUD=null})
  button.addEventListener('pointerleave',()=>{hover=null;lastHUD=null})
  button.addEventListener('click',()=>{
    if(button.id===screen){close();button.blur()}
    else open(button.id)
  })
}
$('#close').onclick=close
document.addEventListener('keydown',e=>{if(e.key==='Escape') close()})
function close(){
  lastHUD=null
  selected=null
  screen=null
  panel.hidden=true
}
function element(tag,str,cls){
  const el=document.createElement(tag)
  if(str) el.textContent=str
  if(cls) el.className=cls
  return el
}
function button(name,action,cls){
  const b=element('button',name,cls)
  b.onclick=action
  return b
}
function face(w){
  const portrait=element('canvas')
  portrait.width=portrait.height=120
  portrait.getContext('2d').scale(5,5)
  drawPortrait(portrait.getContext('2d'),{...w,x:12,y:12,size:24,time:123456})
  return portrait
}
function roster(team){
  content.append(element('p',null,'summary'))
  for(const w of workers.filter(w=>w.team===team)){
    const b=button('',()=>{
      const current=find(key(w))
      if(current) {
        camera.center(current.x,current.y-32)
        open('person',key(w))
      }
    },'row person')
    b.dataset.team=team
    b.dataset.key=key(w)
    const info=element('span')
    info.append(element('strong',nickname(w)),element('small'))
    b.append(face(w),info,element('i'))
    content.append(b)
  }
}
function detail(w){
  const top=element('div',null,'row profile')
  const info=element('div')
  info.append(element('strong',title[w.team]),element('small',w.index<residents?'Resident '+(w.index+1):'Visiting agent'))
  top.append(face(w),info)
  content.append(top,element('dl'),button('View '+title[w.team]+' team',()=>open(w.team)))
}
function updatePanel(){
  if(teams.includes(screen)){
    const team=workers.filter(w=>w.team===screen)
    const rows=content.querySelectorAll('.person')
    if(team.length!==rows.length || [...rows].some((b,i)=>b.dataset.key!==key(team[i]))) {
      const pos=content.scrollTop
      content.replaceChildren();roster(screen);content.scrollTop=pos
      return updatePanel()
    }
    $('.summary').textContent=team.length+' in the office · '+(state.connected||preview?active(screen)+' working':'Live sync is offline')
    rows.forEach((b,i)=>{
      const w=team[i]
      b.querySelector('small').textContent=label(w)+(w.agent?' · '+project(w):'')
      b.querySelector('i').hidden=!w.agent
    })
  }else if(screen==='person'){
    const w=find(selected)
    if(!w) return close()
    const data=[['Activity',label(w)]]
    if(w.agent) {
      data.push(['Project',project(w)],['Active for',duration(Date.now()-w.agent.since)])
    }
    $('dl').replaceChildren(...data.flatMap(([k,v])=>[element('dt',k),element('dd',v)]))
  }
}
function changePrefs(change){
  prefs={...prefs,...change}
  if(extension) api.storage.local.set({prefs})
  paint(performance.now())
}
function settings(){
  const row=element('label','Lighting','row')
  const select=element('select')
  for(const [value,name] of [['auto','Local time'],['day','Day'],['night','Night']]){
    const option=element('option',name);option.value=value;select.append(option)
  }
  select.value=prefs.lighting
  select.onchange=()=>changePrefs({lighting:select.value})
  row.append(select)
  const rain=element('label','Garden rain','row')
  const shower=element('input')
  shower.type='checkbox';shower.checked=!!prefs.rain
  shower.onchange=()=>changePrefs({rain:shower.checked})
  rain.append(shower)
  const privacy=element('label','Hide project names','row')
  const check=element('input');check.type='checkbox';check.checked=prefs.privacy
  check.onchange=()=>changePrefs({privacy:check.checked})
  privacy.append(check)
  const visit=element('label','Go to','row')
  const destination=element('select')
  const choose=element('option','Choose a place')
  choose.disabled=true
  choose.selected=true
  destination.append(choose)
  for(const [id,name] of Object.entries(names)){
    const option=element('option',name)
    option.value=id
    destination.append(option)
  }
  destination.onchange=()=>{
    const id=destination.value
    const [x,y]=places[id]
    camera.center(x,y)
    close()
  }
  visit.append(destination)
  content.append(row,rain,privacy,visit,element('small','Swipe with two fingers, drag, or use arrow keys to move. Press Home to return to the studio. Select a team, then a worker to find them.'),
    button('Center studio',()=>{camera.center();close()}),
    button('Visit the cove',()=>{camera.center(...rooms.cove);close()}),
    button('Visit the indoor park',()=>{camera.center(...rooms.park);close()}),
    button(preview?'Demo controls':'Agent connection',()=>open('link')))
}
function connection(){
  if(preview){
    content.append(element('p','This standalone preview uses sample agents. Try a busy shift to see extra workers come through the doors.'))
    for(const [name,a,b] of [['Everyone on break',0,0],['Normal shift · 5 + 3',5,3],['Busy shift · 13 + 12',13,12]])
      content.append(button(name,()=>{preview.shift(a,b);close()}))
    return
  }
  if(state.connected) {
    content.append(element('p','Connected to the local companion. Each working character represents an active local session or subagent.'),
      element('small','Updates arrive about once a second. Cloud-only chats and sessions without local activity records may be missing.'))
  }else{
    content.append(element('p','The local companion is offline. To see active agents, run this command from the OfficeSpace project folder on your Mac.'),
      element('code','python3 native/setup.py'),
      element('small', state.error || 'Waiting for the companion…'),
      button('Reconnect',e=>{
        api?.runtime?.sendMessage({type:'connect'})?.catch(()=>{})
        e.currentTarget.textContent='Checking…'
        setTimeout(()=>{if(screen==='link')open('link')},1800)
      }))
  }
  content.append(button('Office settings',()=>open('settings')))
}
function open(name,id){
  lastHUD=null
  selected=id
  screen=name
  panel.hidden=false
  content.replaceChildren()
  content.scrollTop=0
  $('#panel-title').textContent=teams.includes(name)?title[name]+' team':
    name==='person'?nickname(find(id)):name==='settings'?'Office settings':preview?'Demo controls':state.connected?'Live sync':'Set up live sync'
  if(teams.includes(name)) roster(name)
  else if(name==='person') detail(find(id))
  else if(name==='settings') settings()
  else connection()
  updatePanel()
  $('#close').focus({preventScroll:true})
}

function apply(result) {
  const was=state.connected
  if(result.office && (result.office.revision??0)>=(state.revision??0)) state=currentLayout(result.office)
  if(result.prefs) prefs=result.prefs
  if(result.office || result.prefs)agentsDirty=true
  if(result.office)controlsDirty=true
  if(screen==='link' && state.connected!==was)open('link')
}
async function loadOffice(){
  if(extension){
    api.storage.onChanged.addListener((changes,area)=>{
      if(area==='local')apply({office:changes.office?.newValue,prefs:changes.prefs?.newValue})
    })
    // The saved roster supplies the first frame even on a cold worker start.
    api.runtime.sendMessage({type:'connect'}).catch(()=>{})
    apply(await api.storage.local.get(['office','prefs']))
  }else if(preview) preview.start(apply)
}
async function start(){
  const view=camera.view(stage.clientWidth||innerWidth,stage.clientHeight||innerHeight)
  await Promise.all([atlas.start(view),loadOffice()])
  resize()
  stage.setAttribute('aria-busy','false')
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)agentsDirty=true})
  requestAnimationFrame(animate)
}
start().catch(error=>{
  console.error('OfficeSpace could not start',error)
  stage.setAttribute('role','alert')
  stage.textContent='The office could not load. Reload OfficeSpace in chrome://extensions and open a new tab.'
  stage.setAttribute('aria-busy','false')
})
