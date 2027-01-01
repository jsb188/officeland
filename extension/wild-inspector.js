import {bath} from './garden-paths.js'
import {houseAt} from './village-scene.js'
import {placeById} from './village.js'
import {drawWildling,poseLabels,residentNames,wildHeight} from './wildlings.js'
import {harvest} from './fruit-art.js'

const label={codex:'Codex',claude:'Claude'}
const key=w=>w.team+w.index
const write=(el,value)=>{if(el.textContent!==value)el.textContent=value}
function duration(ms){
  let s=Math.max(0,Math.floor(ms/1000))
  const parts=[]
  for(const [unit,n] of [['d',86400],['h',3600],['m',60],['s',1]]){
    const amount=Math.floor(s/n)
    if(amount)parts.push(amount+unit)
    s%=n
    if(parts.length===2)break
  }
  return parts.join(' ')||'0s'
}

export function createInspector(stage,root,camera,roofs,orchard,beach){
  const $=s=>root.querySelector(s)
  const profile=$('#profile'),canvas=$('#portrait canvas')
  const ctx=canvas.getContext('2d')
  let people=[],selected,opener,previousTime,requested
  const win=stage.ownerDocument.defaultView
  function at({x,y}){
    let nearest,distance=Math.max(13/camera.scale,wildHeight*.72)
    for(const w of people){
      if(roofs.hidden(w))continue
      const d=Math.hypot(x-w.x,y-w.y+wildHeight/2)
      if(d<distance){distance=d;nearest=w}
    }
    return nearest
  }
  function dismiss(focus=false){
    if(!selected)return
    selected=null
    profile.hidden=true
    if(focus)opener?.focus({preventScroll:true})
  }
  function choose(w,center){
    if(!w)return
    if(!$('#panel').hidden)$('#settings').click()
    selected=w
    profile.hidden=false
    previousTime=undefined
    if(center)camera.center(w.x,w.y-wildHeight/2)
  }
  function roster(team){
    return people.filter(w=>w.team===team)
      .sort((a,b)=>Number(!!b.agent)-Number(!!a.agent)||a.index-b.index)
  }
  function step(delta){
    if(!selected)return
    const list=roster(selected.team)
    const i=list.findIndex(w=>key(w)===key(selected))
    choose(list[(i+delta+list.length)%list.length],true)
  }
  for(const button of root.querySelectorAll('[data-team]')){
    button.addEventListener('click',()=>{
      const team=button.dataset.team
      opener=button
      if(selected?.team===team)step(1)
      else choose(roster(team)[0],true)
    })
  }
  $('#prev').addEventListener('click',()=>step(-1))
  $('#next').addEventListener('click',()=>step(1))
  $('#dismiss').addEventListener('click',()=>dismiss(true))
  $('#settings').addEventListener('click',()=>dismiss())
  win.addEventListener('keydown',e=>{if(e.key==='Escape'){dismiss(true);roofs.toggle()}})
  stage.addEventListener('pointermove',e=>{
    const p=camera.point(e)
    stage.classList.toggle('over',!e.buttons&&!!(at(p)||houseAt(p.x,p.y)||orchard?.find(p.x,p.y)!==undefined))
  })
  stage.addEventListener('click',e=>{
    if(camera.moved())return
    const p=camera.point(e)
    const w=at(p)
    requested=undefined
    if(!w){
      const fruitId=orchard?.find(p.x,p.y)
      if(fruitId!==undefined){
        requested={fruitId,until:Date.now()+3000}
        orchard.pick(fruitId)
        return
      }
      roofs.toggle(houseAt(p.x,p.y))
      return dismiss()
    }
    opener=$('[data-team="'+w.team+'"]')
    choose(w,false)
  })
  return (next,time)=>{
    people=next
    if(requested){
      const picker=people.find(w=>w.fruitId===requested.fruitId)
      if(picker){
        opener=$('[data-team="'+picker.team+'"]')
        choose(picker,false)
      }
      if(picker||time>requested.until)requested=undefined
    }
    if(!selected)return
    const w=people.find(person=>key(person)===key(selected))
    if(!w)return dismiss()
    selected=w
    if(previousTime!==undefined&&time-previousTime<48&&time>=previousTime)return w
    previousTime=time
    const who=residentNames[w.team][w.index]??'Guest '+(w.index-9)
    write($('#who'),label[w.team]+' · '+who)
    const picking=w.pose==='harvest'
    const activity=w.agent&&w.pose==='run'?'Heading to work':
      w.pose==='soak'&&w.area===bath.area?'Soaking in the cedar bath':poseLabels[w.pose]
    const action=!picking?'Walking to':w.elapsed<harvest.pluck?'Picking':'Eating'
    write($('#doing'),w.fruit?action+' '+(w.fruit==='apple'?'an ':'a ')+w.fruit:activity)
    write($('#where'),placeById[w.place]?.name??w.area??'')
    write($('#tenure'),w.agent?'Active for '+duration(time-w.agent.since):'')
    ctx.clearRect(0,0,canvas.width,canvas.height)
    const fishing=w.pose==='fish'
    const x=fishing?(w.dir==='left'?210:110):160
    const y=fishing?123:w.seat==='beachBed'?188:215
    const h=fishing?104:picking?120:w.pose==='cheer'?149:179
    ctx.beginPath()
    ctx.ellipse(x,y,h*.31,h*.055,0,0,Math.PI*2)
    ctx.fillStyle='#0b19372b'
    ctx.fill()
    if(w.seat)beach.portrait(ctx,w,x,y,h/wildHeight)
    drawWildling(ctx,picking?{...w,showBranch:true}:w,x,y,h)
    return w
  }
}
