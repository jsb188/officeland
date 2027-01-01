import {places,placeById} from './village.js'
import {createGround,silhouette} from './village-ground.js'
import {createBeach} from './beach-scene.js'
import {estateAt,estateBuildings} from './mansion.js'

const {sin,PI}=Math
const houseArt={
  cafe:{roof:[62,81,547,517],room:[24,126,578,478],windows:[[165,107,39,41],[368,317,29,39]]},
  library:{roof:[650,80,562,500],room:[648,126,582,478],windows:[[356,93,76,75]],fire:.237},
  shack:{roof:[44,663,573,496],room:[24,674,578,486],windows:[[167,143,45,49]]},
  red:{roof:[652,633,550,550],room:[648,674,582,486],windows:[[370,307,65,66]],fire:.23},
}
houseArt.gold={...houseArt.red,roof:[1260,6,556,556],windows:[[386,273,73,68]]}

function sprite(image,rect){
  const [,,width,height]=rect
  const canvas=new OffscreenCanvas(width,height)
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,...rect,0,0,width,height)
  return canvas
}

// Keep the painted reflections and dark muntins. Sample just the cool
// glass in each small roof crop once, before the first frame.
function skylight(roof,rect){
  const [x,y,w,h]=rect
  const glass=sprite(roof,rect),ctx=glass.getContext('2d')
  const image=ctx.getImageData(0,0,w,h),pixels=image.data
  const limit=v=>Math.max(0,Math.min(1,v))
  for(let i=0;i<pixels.length;i+=4){
    const red=pixels[i],blue=pixels[i+2]
    pixels[i]=255
    pixels[i+1]=161+blue*.23
    pixels[i+2]=blue*.5
    pixels[i+3]=245*limit((blue-125)/34)*limit((blue-red+28)/23)
  }
  ctx.putImageData(image,0,0)
  return {x,y,w,h,glass}
}

const buildings=places.filter(p=>p.indoor.length)
function contains(p,x,y){
  return x>=p.left&&x<=p.left+p.width&&y>=p.top&&y<=p.door.y
}
export function houseAt(x,y){
  return estateAt(x,y)??buildings.find(p=>contains(p,x,y))
}

// Face the table at the edge of the seat and bend the knees instead of
// marching onto it. Distance also plays the motion backwards on departure.
export function terracePose(w){
  const moving=w.pose==='walk'||w.pose==='run'
  if(!moving&&w.pose!=='chat')return w
  for(const seat of placeById.cafe.outdoor){
    const gap=w.y-seat.y
    if(w.x!==seat.x||gap<0||gap>=24)continue
    return {...w,dir:seat.dir,away:false,seating:1-gap/24}
  }
  return w
}

// Once past the submerged steps, show only the head and ripples during
// the last few strides to a bathing spot. Keep the route clock intact.
export function wading(w){
  const {door}=placeById.springs
  return (w.pose==='walk'||w.pose==='run')&&Math.abs(w.x-door.x)<110&&
    w.y<=door.y-52&&w.y>=door.y-155
}

// Village cottages open on the first step. At Forest Villa the paths
// hug the walls, so each room opens only when a resident steps inside.
function occupiedBy({x,y}){
  return houseAt(x,y)??buildings.find(({door,gate})=>
    Math.abs(x-door.x)<15&&y>door.y&&y<gate.y-3)
}

export function createRoofs(){
  const states=new Map([...buildings,...estateBuildings].map(p=>[p,{auto:false,count:0}]))
  let last,allRooms=false
  function toggle(p){
    allRooms=false
    if(!p){
      for(const state of states.values())state.override=false
      return
    }
    // Village houses share one peek. Each villa room has its own switch.
    if(buildings.includes(p)){
      for(const q of buildings)if(p!==q)states.get(q).override=false
    }
    const state=states.get(p)
    state.override=!state.override
  }
  function showMansion(place){
    allRooms=place.id==='all-rooms'
    const target=place.inside&&estateAt(place.x,place.y)
    for(const p of estateBuildings){
      const state=states.get(p)
      // Outdoor shortcuts show the whole roof. Choosing a room opens
      // just that room and restores automatic views elsewhere.
      state.override=target?p===target&&!state.auto:state.auto
    }
  }
  function update(people,time,selected){
    const step=last===undefined?1:Math.min(1,Math.abs(time-last)/430)
    last=time
    const counts=new Map()
    for(const w of people){
      const p=occupiedBy(w)
      if(p)counts.set(p,(counts.get(p)??0)+1)
    }
    const focus=selected&&occupiedBy(selected)
    for(const [p,state] of states){
      const count=counts.get(p)??0
      if(count!==state.count||focus===p)state.override=false
      state.count=count
      state.auto=count>0
      // Keep the whole floor plan visible as residents come and go.
      if(allRooms&&p.inside)state.override=!state.auto
      const open=state.override?!state.auto:state.auto
      const a=state.alpha??Number(open)
      state.alpha=open?Math.min(1,a+step):Math.max(0,a-step)
    }
  }
  function hidden({x,y}){
    const state=states.get(houseAt(x,y))
    return !!(state?.override&&state.auto)
  }
  function shelterRain(c,view){
    c.beginPath()
    c.rect(view.x,view.y,view.width,view.height)
    // Clip each interior separately, leaving the courtyard and terraces wet.
    for(const [p,{alpha}] of states)if(alpha>.5){
      if(p.parts){
        // Villa cutaways meet exactly along shared walls,
        // so the rain mask has no gaps across thresholds.
        for(const part of p.parts)c.rect(part.left,part.top,part.width,part.height)
      }else c.rect(p.left+5,p.top+6,p.width-10,p.height-13)
    }
    c.clip('evenodd')
  }
  return {toggle,showMansion,update,hidden,shelterRain,states}
}

export function glow(c,x,y,w,h,alpha,color='255,162,45'){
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

export function windowGlow(c,left,top,width,height,strength){
  glow(c,left+width/2,top+height/2,width*.7+23,height*.68+22,strength*.34,'255,156,47')
}

function springs(c,t,p){
  const {gate:{x,y}}=p
  c.save()
  c.globalCompositeOperation='screen'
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

// Keep the entrance fixed while fitting the artwork at one uniform
// scale. The same rectangle positions its ink, shadow and lights.
function footprint(p,tile){
  const scale=Math.min(1,p.width/tile.width,p.height/tile.height)
  const width=tile.width*scale,height=tile.height*scale
  return {scale,width,height,left:p.door.x-width/2,top:p.door.y-height}
}

function buildingLights(c,p,tiles,alpha,t,night){
  const {width:w,height:h,left:x,top:y,scale}=footprint(p,tiles.outside)
  const {fire}=houseArt[p.id]
  const flicker=.83+.09*sin(t*8+x)+.055*sin(t*18)+.025*sin(t*37)
  c.save()
  c.globalCompositeOperation='screen'
  const strength=night*(1-alpha)
  if(strength)for(const pane of tiles.windows){
    const left=x+pane.x*scale,top=y+pane.y*scale
    const width=pane.w*scale,height=pane.h*scale
    c.globalAlpha=strength
    c.drawImage(pane.glass,left,top,width,height)
    windowGlow(c,left,top,width,height,strength)
  }
  glow(c,p.door.x,p.door.y,w*.24,48,night*.17)
  if(alpha&&fire){
    const room=footprint(p,tiles.inside)
    const fx=p.door.x,fy=room.top+room.height*fire
    glow(c,fx,fy,w*.2,h*.24,alpha*flicker*(.33+night*.18),'255,108,21')
    glow(c,fx+3*sin(t*9),fy-2*sin(t*14),w*.047,h*.067,alpha*flicker,'255,189,61')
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
  const {left,top,width,height}=footprint(p,tile)
  c.drawImage(tile,left,top,width,height)
  c.globalAlpha=1
}

// Paint the low two-cushion sofa once into the room so it follows the
// roof fade and stays in place when a sleeper gets up to leave.
function cottageSofa(room,p,seat){
  const c=room.getContext('2d')
  const {scale,left,top}=footprint(p,room)
  c.save()
  c.scale(1/scale,1/scale)
  c.translate(seat.x-left,seat.y-top)
  c.lineWidth=1.5
  c.strokeStyle='#384638'
  function pad(x,y,w,h,r,color){
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fillStyle=color
    c.fill()
    c.stroke()
  }
  pad(-36,-23,75,36,8,'#956439')
  pad(-38,-35,78,35,10,'#66855c')
  for(const x of [-32,0]){
    pad(x,-31,31,23,6,'#94af71')
    pad(x,-15,31,22,5,'#b9c983')
    pad(x+5,-12,20,2,1,'#f7eaa9')
  }
  for(const x of [-39,29])pad(x,-22,12,31,6,'#799954')
  c.restore()
}

export function createVillage({roofs,rooms,bath,beach=createBeach(roofs)},planner){
  const {drawGround,foreground:posts,paving}=createGround(bath)
  const {furniture,poles,drawBeach}=beach
  const foreground=[...posts,...poles]
  const tiles=new Map()
  for(const p of buildings){
    const {roof,room,windows}=houseArt[p.id]
    const outside=sprite(roofs,roof),inside=sprite(rooms,room)
    for(const seat of p.workSeats)if(seat.seat==='sofa')cottageSofa(inside,p,seat)
    tiles.set(p,{outside,inside,windows:windows.map(rect=>skylight(outside,rect)),
      roofShade:silhouette(outside),roomShade:silhouette(inside)})
    // The same roof fade must also reveal passers-by at the sides of a house.
    foreground.push({x:p.left,y:p.top,w:p.width,h:p.height,base:p.door.y,
      draw(c){
        const {alpha}=planner.states.get(p)
        drawSurface(c,p,outside,1-alpha)
        drawSurface(c,p,inside,alpha)
      }})
  }
  const deck=sprite(bath,[86,866,464,373])
  const table=sprite(bath,[641,894,536,313])
  const pool=sprite(bath,[27,18,1200,822])
  const porch=sprite(deck,[0,171,464,200])
  function approach(c,x,y){
    // Repeat the uninterrupted planks from the dock under the T junction.
    c.fillStyle='#192e43'
    c.fillRect(x-56,y-10,112,124)
    const step=55*108/395
    for(let i=0;i<8;i++)c.drawImage(deck,20,172,395,55,x-54,y-8+i*step,108,step)
  }
  function paint(c,view,light){
    drawGround(c,view,light)
    drawBeach(c,view,light)
    for(const p of places){
      const {gate:{x,y},id,width:w,height:h}=p
      if(p.left>view.x+view.width||p.left+w<view.x||p.top>view.y+view.height||y+280<view.y)continue
      c.save()
      glow(c,x+13,p.door.y-26,w*.67,h*.34,.66,'19,34,46')
      if(id==='shack'){
        // The planked approach overlaps the wider fishing platform.
        approach(c,x,y)
        glow(c,x+7,y+190,143,80,.5,'15,49,63')
        c.drawImage(deck,x-111,y+62,232,373/2)
      }
      if(id==='cafe'){
        glow(c,x+145,y+6,92,29,.57,'48,41,42')
        c.drawImage(table,x+59,y-58,164,313*164/536)
      }
      if(id==='gold'){
        // Keep the small deck centered on the cottage door.
        c.fillStyle='#293648'
        c.fillRect(x-85,y-58,170,4)
        c.drawImage(porch,x-94,y-56,196,200*196/464)
      }else if(id==='red'){
        c.fillStyle='#1f3348'
        c.fillRect(x-104,y-67,201,6)
        c.drawImage(porch,x-116,y-65,232,100)
      }
      if(id==='springs')drawSurface(c,p,pool)
      else{
        const {outside,inside,roofShade,roomShade}=tiles.get(p)
        const {alpha}=planner.states.get(p)
        c.save()
        if(id==='gold')c.translate(8,7)
        else c.translate(w*.043,h*.065)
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
    for(const p of buildings){
      if(p.left>view.x+view.width+80||p.left+p.width<view.x-80||p.top>view.y+view.height||p.door.y+80<view.y)continue
      const {alpha}=planner.states.get(p)
      drawSurface(c,p,tiles.get(p).inside,alpha*(.55*n+.12*sky.rain))
      buildingLights(c,p,tiles.get(p),alpha,t,n)
    }
    const pool=placeById.springs
    if(view.x+view.width>pool.left&&view.x<pool.left+pool.width&&
       view.y<pool.door.y&&view.y+view.height>pool.top)springs(c,t,pool)
    c.restore()
  }
  return {paint,foreground,paving,furniture,lights,shelterRain:planner.shelterRain}
}
