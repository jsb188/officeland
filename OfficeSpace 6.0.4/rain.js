import {location} from './site.js'
import {rings} from './water.js'

// Landing zones in the paintings. Small puddles catch a drop near their
// centre, while open water allows the point of impact to roam more widely.
const water=[]
function targets(room,spread,points){
  for(const [x,y,r] of points)water.push([...location(room,x,y),r,spread])
}
targets('studio',5,[
  [779,144,11],[646,276,10],[639,472,13],[919,591,11],[851,639,14],
  [704,830,15],[721,545,15],[751,562,12],[689,213,9],[607,340,11],[721,715,11]
])
targets('spring',37,[
  [476,485,17],[558,421,15],[810,490,21],[592,529,20],[683,582,16],
  [753,649,17],[858,432,17],[749,392,15],[877,567,18],[694,463,22]
])
targets('cove',72,[
  [340,666,19],[495,583,17],[595,745,21],[481,868,24],[326,816,16],
  [614,548,17],[788,767,21],[715,904,22],[981,793,18],[1168,884,16],
  [1043,636,22],[1227,719,21],[1310,845,20],[1099,940,19]
])
// The three puddles on the path just west of the café.
targets('cafe',4,[[-348,482,7],[-257,513,16],[5,493,11]])

// Use world coordinates and the drop's cycle instead of a frame-local RNG.
// Each pass lands somewhere new, even after a pan or a long background pause.
function hash(n){
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return (n^(n>>>16))>>>0
}
const cell=300,maxFall=290,trail=28,maxLean=.21
const sprayTime=145,rippleTime=630

function splash(c,x,y,u,depth,light){
  const w=(2+4*u)*depth
  const h=16*depth*u*(1-u)
  c.globalAlpha=light*(1-u)*.55
  c.lineWidth=1.15
  c.beginPath()
  c.moveTo(x-w,y-h)
  c.lineTo(x-w*.7,y-h*.72)
  c.moveTo(x+w*.72,y-h*.52)
  c.lineTo(x+w*1.2,y-h*.75)
  c.moveTo(x-w*.55,y)
  c.lineTo(x+w*.55,y)
  c.stroke()
}

export function gardenRain(c,time,night,view,outside,moving=false){
  const left=view.x-trail,right=view.x+view.width+trail
  const top=view.y-trail,bottom=view.y+view.height+trail
  const light=1-.23*night
  c.save()
  c.lineCap=moving?'butt':'round'
  c.strokeStyle='#d5ebff'
  function drop(seed,x,y,spread,radius=0){
    const depth=(seed&255)/255
    const flight=Math.round(530-110*depth)
    const contact=radius?rippleTime:sprayTime
    const period=flight+contact+25+(seed>>>8)%137
    const offset=time+seed%period
    const age=offset%period,cycle=Math.floor(offset/period)
    const hit=age-flight
    if(hit>=contact)return
    // Skip tiny ground splashes during a pan, keeping all water impacts.
    if(hit>=0 && !radius && (moving || depth<=.64))return
    const point=hash(seed+cycle)
    x+=spread*((point&65535)/32768-1)
    y+=spread*((point>>>16)/32768-1)*(radius?.55:1)
    if(hit>=0){
      if(x<left||x>right||y<top||y>bottom||!outside(x,y))return
      if(hit<sprayTime)splash(c,x,y,hit/sprayTime,depth,light)
      if(radius){
        rings(c,x,y,radius,hit/rippleTime,.78*light,true)
        c.strokeStyle='#d5ebff'
      }
      return
    }
    // Cull against the maximum wind drift before sampling the breeze.
    const speed=(170+depth*(maxFall-170))/flight
    const height=-hit*speed
    y-=height
    if(y<top||y>bottom||x>right||x+height*maxLean<left)return
    const landing=time-hit
    const lean=maxLean-.075+.046*Math.sin(landing*.00071)+.029*Math.sin(landing*.0019)
    x+=height*lean
    if(x<left||x>right||!outside(x,y))return
    const length=speed*(29+(point%11))
    if(!outside(x+length*lean,y-length))return
    const alpha=light*(.24+.27*depth)*Math.min(1,age/90)
    // One brighter stroke replaces the separate trail and tip while moving.
    c.globalAlpha=alpha*(moving?.87:.48)
    c.lineWidth=.65+.52*depth
    c.beginPath()
    c.moveTo(x+length*lean,y-length)
    c.lineTo(x,y)
    c.stroke()
    if(moving)return
    c.globalAlpha=alpha*.8
    c.lineWidth=.91+.52*depth
    c.beginPath()
    c.moveTo(x+length*lean*.31,y-length*.31)
    c.lineTo(x,y)
    c.stroke()
  }

  // Include landings below the viewport whose streaks are still on screen.
  for(let i=Math.floor((left-maxFall*maxLean)/cell);i<=right/cell;i++){
    for(let j=Math.floor(top/cell);j<=(bottom+maxFall)/cell;j++){
      const seed=hash(Math.imul(i,73856093)+Math.imul(j,19349663))
      for(let k=0;k<54;k++)drop(hash(seed+k),(i+.5)*cell,(j+.5)*cell,cell/2)
    }
  }
  for(let i=0;i<water.length;i++){
    const [x,y,radius,spread]=water[i]
    drop(hash(531+i),x,y,spread,radius)
  }
  c.restore()
}
