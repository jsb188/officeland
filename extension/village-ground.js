import {trails,lanterns} from './village-paths.js'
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

function steps(c,[a,b]){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
  c.save()
  c.translate(a.x,a.y)
  c.rotate(Math.atan2(dx,-dy))
  c.lineJoin='round'
  c.fillStyle='#12233857'
  c.fillRect(-32,-d,72,d+8)
  c.fillStyle=ink
  c.fillRect(-30,-d,60,d)
  const n=Math.round(d/14),h=d/n
  for(let i=0;i<n;i++){
    const y=-d+i*h
    c.fillStyle=i%3===2?'#965f3d':'#a87c4c'
    c.fillRect(-29,y,58,h-1.8)
    c.fillStyle='#ceaa6b'
    c.fillRect(-28,y,56,h-5)
    c.fillStyle='#f1ce89'
    c.fillRect(-28,y+h-7,56,2)
    c.fillStyle='#764738'
    c.fillRect(i%2?-20:4,y+2,10+i%5,1)
    for(const s of [-1,1])ellipse(c,s*22,y+4,1.2,1.1,'#514442')
  }
  for(const s of [-1,1]){
    const x=s*29
    c.fillStyle=ink
    c.fillRect(x-5,-d,10,d)
    c.fillStyle='#885037'
    c.fillRect(x-3,-d,6,d)
    c.fillStyle='#e3c483'
    c.fillRect(x-3,-d,2,d)
    for(let i=0;i<=4;i++){
      const y=-d*i/4
      ellipse(c,x,y,7,7,ink)
      ellipse(c,x,y-2,5.5,5.5,'#9d5a37')
      ellipse(c,x,y-4,5,3.5,'#f6c480')
      ellipse(c,x,y-4,3,1.8,'#b77848')
    }
  }
  c.restore()
}

function lantern(c,{x,y},bath){
  c.save()
  c.translate(x,y)
  ellipse(c,5,2,12,4,'#15273d61')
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
  const w=Math.max(...points.map(p=>p.x))-x+56,h=Math.max(...points.map(p=>p.y))-y+40
  const tile=new OffscreenCanvas(Math.ceil(w*1.5),Math.ceil(h*1.5))
  const c=tile.getContext('2d')
  c.scale(tile.width/w,tile.height/h)
  c.translate(-x,-y)
  paint(c,points)
  return {tile,x,y,w,h}
}

export function createGround(bath){
  const marks=[]
  for(const {type,points} of trails)if(type==='path')marks.push(stamp(points,path))
  for(const {door,gate} of places){
    // Let the doorstep cover the end of the trail at each threshold.
    marks.push(stamp([gate,{x:door.x,y:door.y-24}],path))
  }
  for(const {type,points} of trails)if(type==='steps')marks.push(stamp(points,steps))
  for(const post of lanterns)marks.push(stamp([post],c=>lantern(c,post,bath)))
  return (c,view)=>{
    for(const {tile,x,y,w,h} of marks){
      if(x+w<view.x||y+h<view.y||x>view.x+view.width||y>view.y+view.height)continue
      c.drawImage(tile,x,y,w,h)
    }
  }
}
