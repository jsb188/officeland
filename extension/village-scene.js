import {places,placeById} from './village.js'
import {lanterns} from './village-paths.js'
import {createGround} from './village-ground.js'

const {sin,PI}=Math
const houseArt={
  cafe:{roof:[62,81,547,517],room:[24,126,578,478],windows:[[.337,.25],[.70,.65]]},
  library:{roof:[650,80,562,500],room:[648,126,582,478],windows:[[.70,.266]],fire:.237},
  shack:{roof:[44,663,573,496],room:[24,674,578,486],windows:[[.33,.34]]},
  red:{roof:[652,633,550,550],room:[648,674,582,486],windows:[[.73,.615]],fire:.23},
}
houseArt.gold=houseArt.red

function sprite(image,rect,gold=false){
  const [,,width,height]=rect
  const canvas=new OffscreenCanvas(width,height)
  const ctx=canvas.getContext('2d')
  if(gold)ctx.filter='hue-rotate(34deg)'
  ctx.drawImage(image,...rect,0,0,width,height)
  return canvas
}

function silhouette(tile){
  const canvas=new OffscreenCanvas(tile.width,tile.height)
  const ctx=canvas.getContext('2d')
  ctx.drawImage(tile,0,0)
  ctx.globalCompositeOperation='source-in'
  ctx.fillStyle='#102e48'
  ctx.fillRect(0,0,tile.width,tile.height)
  return canvas
}

const buildings=places.filter(p=>p.indoor.length)
function contains(p,x,y){
  return x>=p.left&&x<=p.left+p.width&&y>=p.top&&y<=p.door.y
}
export function houseAt(x,y){
  return buildings.find(p=>contains(p,x,y))
}

// Once past the submerged steps, show only the head and ripples during
// the last few strides to a bathing spot. Keep the route clock intact.
export function wading(w){
  const {door}=placeById.springs
  return (w.pose==='walk'||w.pose==='run')&&Math.abs(w.x-door.x)<110&&
    w.y<=door.y-52&&w.y>=door.y-155
}

// Start lifting the roof as feet reach the first step. Keep it open until
// everyone clears the door. Clicking toggles a temporary view of one room.
export function createRoofs(){
  const states=new Map(buildings.map(p=>[p,{auto:false}]))
  let override,last
  function toggle(p){
    override=override===p?undefined:p
  }
  function update(people,time,selected){
    const step=last===undefined?1:Math.min(1,Math.abs(time-last)/430)
    last=time
    for(const [p,state] of states){
      const inside=w=>contains(p,w.x,w.y)||
        (Math.abs(w.x-p.door.x)<15&&w.y>p.door.y&&w.y<p.gate.y-3)
      const count=people.filter(inside).length
      if(override===p&&(count!==state.count||selected&&inside(selected)))override=undefined
      state.count=count
      state.auto=count>0
      const open=override===p?!state.auto:state.auto
      const a=state.alpha??Number(open)
      state.alpha=open?Math.min(1,a+step):Math.max(0,a-step)
    }
  }
  const hidden=w=>!!override&&states.get(override).auto&&contains(override,w.x,w.y)
  return {toggle,update,hidden,states}
}

function glow(c,x,y,w,h,alpha,color='255,162,45'){
  if(alpha<=0)return
  c.save()
  c.translate(x,y)
  c.scale(w,h)
  c.globalAlpha=alpha
  const gradient=c.createRadialGradient(0,0,0,0,0,1)
  gradient.addColorStop(0,'rgb('+color+')')
  gradient.addColorStop(.4,'rgba('+color+',.5)')
  gradient.addColorStop(1,'rgba('+color+',0)')
  c.fillStyle=gradient
  c.fillRect(-1,-1,2,2)
  c.restore()
}

function light(c,x,y,n){
  glow(c,x,y+34,75,47,n*.31)
  glow(c,x,y,36,40,n*.53)
  glow(c,x,y,11,15,n,'255,232,121')
}

function springs(c,t,p,n){
  const {gate:{x,y}}=p
  c.save()
  c.globalCompositeOperation='screen'
  light(c,x-54,y-277,n)
  light(c,x+78,y-270,n)
  // Fountain rings and slow, wind-blown curls of steam.
  c.strokeStyle='#ddffff'
  for(let i=0;i<3;i++){
    const f=(t*.68+i/3)%1
    c.globalAlpha=(1-f)*.85
    c.lineWidth=1.9-f
    c.beginPath()
    c.ellipse(x-97,y-199,6+35*f,3+16*f,0,0,2*PI)
    c.stroke()
  }
  for(let i=0;i<20;i++){
    const f=(t*.19+.217*i)%1
    const cx=x+((i*109)%280)-140+13*sin(i+4*f)+22*f
    const cy=y-94-(i*47%102)-87*f
    glow(c,cx,cy,18+34*f,22+35*f,sin(PI*f)*.31,'221,255,255')
  }
  c.restore()
}

function buildingLights(c,p,alpha,t,night){
  const {width:w,height:h,left:x,top:y}=p
  const {windows,fire}=houseArt[p.id]
  const flicker=.83+.09*sin(t*8+x)+.055*sin(t*18)+.025*sin(t*37)
  c.save()
  c.globalCompositeOperation='screen'
  for(const [u,v] of windows){
    const strength=night*(1-alpha)
    glow(c,x+w*u,y+h*v,w*.19,h*.22,strength*.56)
    glow(c,x+w*u,y+h*v,w*.075,h*.10,strength,'255,203,69')
    glow(c,x+w*u,y+h*v,w*.044,h*.056,strength,'255,222,111')
  }
  glow(c,p.door.x,p.door.y,w*.32,80,night*.36)
  if(alpha&&fire){
    const fx=x+w/2,fy=y+h*fire
    glow(c,fx,fy,w*.25,h*.33,alpha*flicker*(.33+night*.49),'255,108,21')
    glow(c,fx+3*sin(t*9),fy-2*sin(t*14),w*.068,h*.11,alpha*flicker,'255,189,61')
    for(let i=0;i<6;i++){
      const f=(t*1.1+i/6)%1
      glow(c,fx+sin(i*15+f*2)*w*.034,fy-h*.092*f,1.7,3,alpha*(1-f),'255,244,133')
    }
  }
  c.restore()
}

function drawSurface(c,p,tile,opacity=1){
  if(!opacity)return
  c.globalAlpha=opacity
  c.drawImage(tile,p.left,p.top,p.width,p.height)
  c.globalAlpha=1
}

export function createVillage({roofs,rooms,bath},planner){
  const drawGround=createGround(bath)
  const tiles=new Map()
  for(const p of buildings){
    const {roof,room}=houseArt[p.id]
    const outside=sprite(roofs,roof,p.id==='gold'),inside=sprite(rooms,room)
    tiles.set(p,{outside,inside,roofShade:silhouette(outside),roomShade:silhouette(inside)})
  }
  const deck=sprite(bath,[86,866,464,373])
  const table=sprite(bath,[641,894,536,313])
  const pool=sprite(bath,[27,18,1200,822])
  const porch=sprite(deck,[0,171,464,200])
  function approach(c,x,y){
    // Repeat the uninterrupted planks from the dock under the T junction.
    c.fillStyle='#192e43'
    c.fillRect(x-56,y-10,112,124)
    for(let i=0;i<4;i++)c.drawImage(deck,20,172,395,55,x-54,y-8+i*30,108,30)
  }
  function paint(c,view){
    drawGround(c,view)
    for(const p of places){
      const {gate:{x,y},id,width:w,height:h}=p
      if(p.left>view.x+view.width||p.left+w<view.x||p.top>view.y+view.height||y+280<view.y)continue
      c.save()
      glow(c,x+13,p.door.y-26,w*.67,h*.34,.66,'19,34,46')
      if(id==='shack'){
        // The planked approach overlaps the wider fishing platform.
        approach(c,x,y)
        glow(c,x+7,y+190,143,80,.5,'15,49,63')
        c.drawImage(deck,x-111,y+76,232,172)
      }
      if(id==='cafe'){
        glow(c,x+145,y+6,92,29,.57,'48,41,42')
        c.drawImage(table,x+59,y-58,164,96)
      }
      if(id==='red'||id==='gold'){
        c.fillStyle='#1f3348'
        c.fillRect(x-104,y-67,201,6)
        c.drawImage(porch,x-116,y-65,236,100)
      }
      if(id==='springs')drawSurface(c,p,pool)
      else{
        const {outside,inside,roofShade,roomShade}=tiles.get(p)
        const {alpha}=planner.states.get(p)
        c.save()
        c.translate(w*.043,h*.065)
        drawSurface(c,p,roofShade,.46*(1-alpha))
        drawSurface(c,p,roomShade,.36*alpha)
        c.restore()
        drawSurface(c,p,outside,1-alpha)
        drawSurface(c,p,inside,alpha)
      }
      c.restore()
    }
  }
  function lights(c,time,sky,view){
    const t=time/1000,n=sky.night
    c.save()
    if(n>0){
      c.globalCompositeOperation='screen'
      for(const {x,y} of lanterns){
        if(x+80<view.x||x-80>view.x+view.width||y+80<view.y||y-100>view.y+view.height)continue
        light(c,x,y-43,n*(.92+.08*sin(t*5+x)))
      }
      c.globalCompositeOperation='source-over'
    }
    for(const [p,{alpha}] of planner.states){
      if(p.left>view.x+view.width+80||p.left+p.width<view.x-80||p.top>view.y+view.height||p.door.y+80<view.y)continue
      drawSurface(c,p,tiles.get(p).inside,alpha*(.55*n+.12*sky.rain))
      buildingLights(c,p,alpha,t,n)
    }
    const pool=placeById.springs
    if(view.x+view.width>pool.left&&view.x<pool.left+pool.width&&
       view.y<pool.door.y&&view.y+view.height>pool.top)springs(c,t,pool,n)
    c.restore()
  }
  function shelterRain(c,view){
    c.beginPath()
    c.rect(view.x,view.y,view.width,view.height)
    for(const [p,{alpha}] of planner.states)if(alpha>.5){
      c.rect(p.left+5,p.top+6,p.width-10,p.height-13)
    }
    c.clip('evenodd')
  }
  return {paint,lights,shelterRain}
}
