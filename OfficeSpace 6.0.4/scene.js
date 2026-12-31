import {terrain} from './atlas.js'
import {lightAt,glow,atmosphere,weather} from './climate.js'
import {animateWater} from './water.js'
import {drawPerson} from './people.js'
import {residents,teams,bed} from './world.js'
import {station} from './paths.js'
import {rooms,tiles} from './site.js'
import {labelFont,palette} from './hud.js'

export const activities = {
  coding:'Writing code', reading:'Reading', testing:'Running tests', thinking:'Thinking',
  approval:'Needs approval', working:'Working', sleep:'Sleeping', idle:'Relaxing',
  read:'Reading', coffee:'Coffee break', walk:'On a stroll', sit:'Relaxing', lift:'Working out',
  cheer:'Task complete', think:'Daydreaming',
}
export const label = w => w.agent ? activities[w.agent.activity] :
  w.index>=residents && w.pose!=='cheer' ? 'Heading home' : activities[w.pose]
const names = {
  codex:['Kai','June','Ollie','Mina','Beau','Finn','Sage','Luna','Nico','Ivy'],
  claude:['Maple','Jasper','Pip','Ember','Alfie','Remy','Sunny','Peach','Hazel','Leo']
}
export const key = w=>w.team+w.index
export const nickname = w=>names[w.team][w.index] ?? 'Guest '+(w.index-residents+1)
export function nightAt(now,lighting) {
  if(lighting==='day') return 0
  if(lighting==='night') return 1
  const date=new Date(now)
  const hour=date.getHours()+date.getMinutes()/60
  return Math.min(1,Math.max(0,(7-hour)/1.5,(hour-17)/2))
}

export function backdrop(c,images,night,view,rain=false){
  terrain(c,images,view)
  atmosphere(c,view,night,rain)
}

const {PI,sin,cos,abs,min,max}=Math

// A painting can span multiple large source tiles. Keep smaller, already-lit
// sections in the compositor so crossing an edge never copies the screen.
const side=400
function sections(area,visit){
  const start=n=>Math.floor((n+side/2)/side)*side-side/2
  for(let x=start(area.x);x<area.x+area.width;x+=side){
    for(let y=start(area.y);y<area.y+area.height;y+=side){
      visit(x+','+y,x,y)
    }
  }
}

export function createLandscape(root,images,place){
  const cache=new Map()
  function update(area,night,rain,reset,loaded){
    const spare=[]
    for(const [id,{canvas,x,y}] of cache){
      if(x+side<area.x-120 || x>area.x+area.width+120 ||
         y+side<area.y-120 || y>area.y+area.height+120){
        cache.delete(id)
        spare.push(canvas)
      }
    }
    sections(area,(id,x,y)=>{
      if(cache.has(id))return
      const canvas=spare.pop()||root.ownerDocument.createElement('canvas')
      if(!canvas.parentNode)root.append(canvas)
      cache.set(id,{canvas,x,y,width:side,height:side,dirty:true})
    })
    for(const canvas of spare)canvas.remove()
    for(const block of cache.values()){
      if(!reset && !block.dirty &&
        (!loaded.size || ![...tiles(block)].some(t=>loaded.has(t.id))))continue
      const {canvas,x,y}=block
      place(canvas,block)
      const c=canvas.getContext('2d',{alpha:false})
      const scale=canvas.width/side
      c.setTransform(scale,0,0,scale,-x*scale,-y*scale)
      if(!images.has('overview')){
        c.fillStyle='#34433b'
        c.fillRect(x,y,side,side)
      }
      backdrop(c,images,night,block,rain)
      block.dirty=false
    }
  }
  // Desks and bed covers are cut from the very same lit sections. A
  // rectangle crossing a section boundary samples both halves.
  function sample(c,x,y,width,height){
    sections({x,y,width,height},(id,a,b)=>{
      const block=cache.get(id)
      if(!block)return
      const scale=block.canvas.width/side
      const u=max(a,x),v=max(b,y),w=min(a+side,x+width)-u,h=min(b+side,y+height)-v
      c.drawImage(block.canvas,(u-a)*scale,(v-b)*scale,w*scale,h*scale,u,v,w,h)
    })
  }
  return {update,sample}
}

const stations=teams.flatMap(team=>Array.from({length:11},(_,index)=>({...station(team,index),index,team})))
const pillows=teams.flatMap(team=>Array.from({length:10},(_,i)=>bed(team,i)))
function shape(c,x,y,w,h,r,fill){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
}
function oval(c,x,y,w,h,color,angle=0){
  c.beginPath();c.ellipse(x,y,w,h,angle,0,2*PI);c.fillStyle=color;c.fill()
}
// Draw the chair, desk or quilt in front of an actor using the exact same
// daylight as the rest of the room. drawImage takes source pixels even when
// the destination context is transformed to world coordinates.
function cover(c,base,view,x,y,w,h,r){
  c.save()
  c.beginPath();c.roundRect(x,y,w,h,r);c.clip()
  if(base.sample)base.sample(c,x,y,w,h)
  else{
    const sx=base.width/view.width,sy=base.height/view.height
    c.drawImage(base,(x-view.x)*sx,(y-view.y)*sy,w*sx,h*sy,x,y,w,h)
  }
  c.restore()
}
function monitor(c,w,rect,time,night){
  const [x,y,width,height]=rect,t=time/1000
  const approval=w.agent.activity==='approval'
  const hue=approval?'#ffc264':w.team==='codex'?'#89f7fa':'#ffcca0'
  const col=approval?'#573a27':'#193344'
  c.save()
  c.globalAlpha=.15+.85*night
  glow(c,x+width/2,y+height/2,73,approval?'#ffbc6680':'#7bd4ff72')
  c.globalAlpha=1
  const glass=c.createLinearGradient(x,y,x+width*.6,y+height)
  glass.addColorStop(0,approval?'#856142':'#355867')
  glass.addColorStop(.6,col)
  glass.addColorStop(1,approval?'#402b26':'#1c303e')
  shape(c,x,y,width,height,2,glass)
  const speed=w.agent.activity==='coding'?125:486
  const step=Math.floor(time/speed+w.seed)
  for(let i=0;i<Math.min(6,Math.floor((height-3)/4));i++){
    const count=10+abs(Math.floor(sin((Math.floor(step/12)+i)*17+w.seed)*20))
    let u=x+5+(i%3)*3
    const v=y+4+i*4,last=i===5
    const limit=min(x+width-18,u+count,last?u+(step%12)*3:Infinity)
    for(let j=0;u<limit;j++){
      const length=min(limit-u,3+(w.seed+i*3+j*5)%7)
      c.fillStyle=j%2?'#e7e1cd':i%3===1?'#ffcd96':i%3?'#a1e1be':hue
      c.fillRect(u,v,length,1.3)
      u+=length+1.5
    }
    if(last&&sin(t*5)>0)c.fillRect(limit+1,v,1,2.5)
  }
  c.fillStyle='#9ecbdf33';c.fillRect(x+width-16,y+3,1,height-6)
  for(let i=0;i<4;i++){
    c.fillStyle=i%2?hue:'#658e96';c.fillRect(x+width-13,y+5+i*4,5+i,1)
  }
  c.restore()
}
function chair(c,base,view,s){
  const [x,y]=s.chair,w=s.width
  cover(c,base,view,x-w/2,y,w,w*.83,8)
}
function guestDesk(c,w,time,night,image){
  if(image){
    const {x,y}=w
    oval(c,x+8,y,72,14,'#201b264d')
    c.save()
    c.globalAlpha=1-.43*night
    c.drawImage(image,x-80,y-125,160,160)
    c.restore()
    monitor(c,w,[x-27,y-104,51,23],time,night)
    return
  }
  const {x,y}=w
  oval(c,x+4,y,53,13,'#35283750')
  for(const a of [-42,37])shape(c,x+a,y-49,7,47,2,'#64412e')
  shape(c,x-52,y-69,104,38,5,'#533628')
  shape(c,x-52,y-71,104,34,5,night>.6?'#856049':'#bb8460')
  shape(c,x-30,y-70,60,22,3,'#b3a992')
  shape(c,x-32,y-105,64,41,4,'#29343d')
  monitor(c,w,[x-29,y-102,58,35],time,night)
}
function effects(c,w,time,selected,colors){
  const {x,y,pose}=w
  if(selected){
    const name=nickname(w)+'  ·  '+label(w)
    c.font=labelFont
    const width=c.measureText(name).width+24
    const top=pose==='sleep'?y-67:y-151
    shape(c,x-width/2,top,width,28,14,colors.edge+'c9')
    shape(c,x-width/2,top-2,width,28,14,colors.paper)
    c.strokeStyle=colors.rim;c.lineWidth=1;c.stroke()
    c.textAlign='center'
    c.fillStyle=colors.ink;c.fillText(name,x,top+16)
  }else if(pose==='approval'){
    const b=y-144+sin(time/280)*3
    oval(c,x,b,12,12,'#735334');oval(c,x,b,10.5,10.5,'#fdd072')
    c.fillStyle='#633c26';c.textAlign='center';c.font=labelFont;c.fillText('!',x,b+4)
  }else if(pose==='sleep'){
    const f=(time/3100+w.index*.41)%1
    c.save()
    c.font=labelFont;c.globalAlpha=sin(f*PI)
    c.fillStyle='#fff5dc';c.shadowColor='#372c29';c.shadowBlur=4
    c.fillText('z',x+20+8*f,y-18-f*27)
    c.restore()
  }else if(pose==='cheer'){
    for(let i=0;i<6;i++){
      const f=(i*.32+time/700)%1
      oval(c,x+cos(i)*42,y-84-f*40,1.8,2.6,i%2?'#ffc986':'#fff8cc')
    }
  }
}
let shadowStamp
function softShadow(c,x,y,rx,ry,angle,strength){
  if(!shadowStamp){
    shadowStamp=new OffscreenCanvas(192,192)
    const brush=shadowStamp.getContext('2d')
    const shade=brush.createRadialGradient(96,96,0,96,96,96)
    shade.addColorStop(0,'#201424')
    shade.addColorStop(.46,'#281729bf')
    shade.addColorStop(1,'#28172900')
    brush.fillStyle=shade
    brush.fillRect(0,0,192,192)
  }
  c.save()
  c.translate(x,y);c.rotate(angle)
  c.globalAlpha=strength
  c.drawImage(shadowStamp,-rx,-ry,2*rx,2*ry)
  c.restore()
}
function shadow(c,w,light,night,desk){
  const {x,y,pose}=w
  if(desk){
    // Elbows and sleeves cast a soft shadow onto the keyboard.
    softShadow(c,x+3,y-44,37,15,.08,.5)
  }else if(pose==='sleep'){
    softShadow(c,x+3,y+6,32,23,0,.41)
  }else{
    const sun=light*(1-night)
    softShadow(c,x+10+sun*16,y+4+sun*9,34+sun*20,14+sun*3,.46,.26+sun*.13)
    softShadow(c,x,y,pose==='walk'?28:22,7,0,.45)
  }
}

export function foreground(c,workers,time,night,focused,view,base,rain=false,visitor,colors=palette(night,rain)){
  animateWater(c,time,night,view,rain)
  const visible=visibleWorkers(workers,view)
  drawActors(c,visible,time,night,view,base,rain,visitor)
  weather(c,time,night,rain,view)
  drawEffects(c,visible,time,focused,colors)
}

export function visibleWorkers(workers,view){
  return workers.filter(w=>w.x>=view.x-128 && w.x<=view.x+view.width+128 &&
    w.y>=view.y-65 && w.y<=view.y+view.height+165).sort((a,b)=>a.y-b.y)
}

export function drawActors(c,sorted,time,night,view,base,rain,visitor){
  c.save()
  const seats=stations.filter(({chair:[x,y]})=>x>=view.x-225 && x<=view.x+view.width+225 &&
    y>=view.y-225 && y<=view.y+view.height+225)
  // In an empty studio the screens rest. Only a worker who has reached the
  // matching seat turns on the display.
  for(const s of seats){
    const w=sorted.find(w=>w.team===s.team&&w.index===s.index&&w.agent&&w.pose!=='walk')
    if(w)monitor(c,w,s.screen,time,night)
  }
  for(const w of sorted){
    const {x,y,pose}=w
    const desk=!!w.agent&&pose!=='walk',seat=desk&&station(w.team,w.index)
    const light=lightAt(x,y-40,night,rain)
    if(desk&&!seat)guestDesk(c,w,time,night,visitor)
    shadow(c,w,light,night,desk)
    // A nearby lamp lifts the warm local colour out of the blue dusk tint.
    drawPerson(c,{...w,time,light,night:night*(1-.48*light),desk,dir:desk?'up':w.dir})
    if(seat)chair(c,base,view,seat)
    if(desk&&!seat&&visitor){
      c.save()
      c.beginPath();c.roundRect(x-32,y-35,58,34,9);c.clip()
      c.drawImage(visitor,x-80,y-125,160,160)
      if(night){
        c.fillStyle='rgba(21,27,62,'+night*.58+')'
        c.fillRect(x-32,y-35,58,35)
      }
      c.restore()
    }
    if(pose==='sleep')cover(c,base,view,x-35,y+(w.team==='claude'?18:25),70,39,3)
    if(pose==='walk'){
      for(const s of seats){
        const [a,b]=s.chair
        if(abs(x-a)>122||y>b+10||y<b-99)continue
        if(y<b-45)cover(c,base,view,a-91,b-53,182,46,5)
        chair(c,base,view,s)
      }
      for(const [a,b] of pillows)if(abs(x-a)<70&&y<b-33&&y>b-69)
        cover(c,base,view,a-44,b-35,88,40,6)
      // Near railing of the greenhouse bridge.
      const [px,py]=rooms.park
      if(x>px-265&&x<px+232){
        const top=py-19+.00081*(x-px+22)**2
        if(y<top+18&&y>top-69)cover(c,base,view,x-36,Math.round(top),72,41,3)
      }
    }
  }
  c.restore()
}

// Keep worker labels legible above both drifting pollen and rain.
export function drawEffects(c,sorted,time,focused,colors){
  c.save()
  for(const w of sorted)if(key(w)!==focused)effects(c,w,time,false)
  const focus=sorted.find(w=>key(w)===focused)
  if(focus)effects(c,focus,time,true,colors)
  c.restore()
}
