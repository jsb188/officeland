import {trails,lanterns} from './village-paths.js'
import {bridge} from './village-bridge.js'
import {places} from './village.js'
import {hash} from './shore-weather.js'

const ink='#293648'
const full=Math.PI*2
function ellipse(c,x,y,w,h,color){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,full)
  c.fill()
}

// Paint each stretch of trail once. Broken ochre edges and gravel blend the
// new sections into the winding tracks in the underlying shoreline painting.
function path(c,points){
  let seed=points[0].x*73+points[0].y
  const random=()=>hash(seed++)/4294967296
  const edge=[[],[]],gravel=[]
  // Sample the centerline as a quadratic spline. Independent jitter on
  // the two verges avoids a hard, constant-width stripe across the grass.
  const middle=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
  const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
  let length=0
  for(let i=0;i<points.length;i++){
    const q=points[i]
    const a=i?middle(points[i-1],q):q
    const b=i+1<points.length?middle(q,points[i+1]):q
    const n=Math.ceil((distance(a,q)+distance(q,b))/3)
    for(let j=0;j<n;j++){
      const t=(j+.5)/n,v=1-t
      const x=v*v*a.x+2*v*t*q.x+t*t*b.x,y=v*v*a.y+2*v*t*q.y+t*t*b.y
      const dx=(q.x-a.x)*v+(b.x-q.x)*t,dy=(q.y-a.y)*v+(b.y-q.y)*t
      const d=Math.hypot(dx,dy)
      length+=2*d/n
      const offset=r=>[x-r*dy/d,y+r*dx/d]
      const width=16+Math.sin(length/32)+Math.sin(length/11)*.65
      edge[0].push(offset(width+random()*3))
      edge[1].push(offset(-width-random()*3))
      gravel.push(offset((random()-.5)*31))
    }
  }
  c.lineJoin='round'
  c.lineWidth=2.6
  c.strokeStyle='#53572fba'
  for(const side of edge){
    c.beginPath()
    for(const [x,y] of side)c.lineTo(x,y)
    c.stroke()
  }
  c.beginPath()
  for(const [x,y] of edge[0].concat(edge[1].reverse()))c.lineTo(x,y)
  c.closePath()
  c.fillStyle='#d9b97e'
  c.fill()
  for(const [x,y] of gravel){
    ellipse(c,x,y,1+random()*5,1+random()*3,random()<.5?'#f7d59463':'#b58e573d')
    if(random()<.048){
      ellipse(c,x,y,3,2.1,'#796e57')
      ellipse(c,x-.2,y-.6,2.5,1.8,'#e7d2a4')
    }
  }
  // Feather joins with existing paths and intersections. Stair landings
  // and the thresholds of buildings keep their full inked edge.
  c.globalCompositeOperation='destination-out'
  for(const p of [points[0],points.at(-1)]){
    if(trails.some(t=>t.type==='steps'&&t.points.some(q=>distance(q,p)<1)))continue
    if(places.some(h=>distance(p,h.door)<25))continue
    const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,35)
    g.addColorStop(0,'#000')
    g.addColorStop(.42,'#000b')
    g.addColorStop(1,'#0000')
    c.fillStyle=g
    c.fillRect(p.x-36,p.y-36,72,72)
  }
}

export function lantern(c,{x,y},bath){
  c.save()
  c.translate(x,y)
  c.strokeStyle=ink
  c.lineWidth=2
  c.lineJoin='round'
  function wood(x,y,w,h,color){
    c.fillStyle=color
    c.fillRect(x,y,w,h)
    c.strokeRect(x,y,w,h)
  }
  wood(-4,-43,8,43,'#9a7149')
  wood(-6,-10,12,10,'#626578')
  c.fillStyle='#dbc286'
  c.fillRect(-3,-40,2.3,29)
  // Use the same cap and glass as the stone lamps at the springs.
  c.translate(-20,-72)
  c.scale(.31,.31)
  c.translate(-401,-22)
  c.beginPath()
  for(const [px,py] of [[400,82],[423,24],[508,22],[538,70],[522,93],
    [505,102],[505,130],[515,140],[506,156],[446,158],[429,139],[441,130],[441,101]])c.lineTo(px,py)
  c.closePath()
  c.clip()
  c.drawImage(bath,398,20,145,146,398,20,145,146)
  c.restore()
}

// Trim the cache to each local cluster instead of allocating a second
// landscape-sized texture for a handful of narrow walkways.
function stamp(points,paint){
  const x=Math.min(...points.map(p=>p.x))-56,y=Math.min(...points.map(p=>p.y))-72
  const w=Math.max(...points.map(p=>p.x))-x+56,h=Math.max(...points.map(p=>p.y))-y+48
  const tile=new OffscreenCanvas(Math.ceil(w*1.5),Math.ceil(h*1.5))
  const c=tile.getContext('2d')
  c.scale(tile.width/w,tile.height/h)
  c.translate(-x,-y)
  paint(c,points)
  return {tile,x,y,w,h}
}

function layer(c,view,marks){
  for(const {tile,x,y,w,h} of marks){
    if(x+w<view.x||y+h<view.y||x>view.x+view.width||y>view.y+view.height)continue
    c.drawImage(tile,x,y,w,h)
  }
}

export function silhouette(tile){
  const canvas=new OffscreenCanvas(tile.width,tile.height)
  const ctx=canvas.getContext('2d')
  ctx.drawImage(tile,0,0)
  ctx.globalCompositeOperation='source-in'
  ctx.fillStyle='#102e48'
  ctx.fillRect(0,0,tile.width,tile.height)
  return canvas
}

export function createGround(bath){
  const marks=[],foreground=[]
  for(const {type,points} of trails)if(type==='path')marks.push(stamp(points,path))
  for(const {door,gate} of places){
    // Let the doorstep cover the end of the trail at each threshold.
    marks.push(stamp([gate,{x:door.x,y:door.y-24}],path))
  }
  for(const trail of trails)if(trail.type==='steps'){
    const {deck,front}=bridge(trail)
    marks.push(stamp(trail.points,deck))
    if(front)foreground.push({...stamp(trail.points,front),base:trail.points[0].y})
  }
  for(const post of lanterns){
    const lamp=stamp([post],c=>lantern(c,post,bath))
    foreground.push({...lamp,base:post.y,shadow:silhouette(lamp.tile)})
  }
  function drawGround(c,view,{lean,reach,strength}){
    layer(c,view,marks)
    for(const {shadow,x,y,w,h,base} of foreground){
      if(!shadow||x+w<view.x||base+40<view.y||x>view.x+view.width||base-4>view.y+view.height)continue
      c.save()
      ellipse(c,x+w/2+5,base+2,12,4,'#15273d61')
      c.globalAlpha=strength*.76
      c.transform(1,0,-lean*reach,-reach,0,base)
      c.drawImage(shadow,x,y-base,w,h)
      c.restore()
    }
    layer(c,view,foreground)
  }
  return {drawGround,foreground,paving:marks}
}
