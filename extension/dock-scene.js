import {gardenFrames} from './garden-art.js'
import {hash} from './shore-weather.js'

const {sin,cos,PI}=Math
const flowers=[[300,1449],[450,1601],[695,1595]]
const wings=['#ffe585','#ffeada','#92dcff','#ff9854']

// Each pair of wings folds about the body. Follow the tangent of the
// flight so the butterflies bank as they turn above the flowers.
export function butterflies(c,t,centers){
  for(const [i,[x,y]] of centers.entries()){
    const u=t*(.83+.04*i)+i*17+x*.01
    const dx=56*cos(u)-30.6*sin(1.7*u),dy=38*cos(2*u)-45.6*sin(1.2*u)
    c.save()
    c.translate(x+56*sin(u)+18*cos(1.7*u),y+38*cos(1.2*u)+19*sin(2*u))
    c.rotate(Math.atan2(dx,-dy))
    c.lineWidth=1.35
    c.strokeStyle='#263949'
    c.fillStyle=wings[i%wings.length]
    const w=2+3.6*Math.abs(sin(13*u))
    for(const s of [-1,1]){
      c.beginPath()
      c.ellipse(s*w,-2,w,4.7,-.4*s,0,2*PI)
      c.fill()
      c.stroke()
      c.beginPath()
      c.ellipse(s*w*.69,3,w*.66,2.8,.35*s,0,2*PI)
      c.fill()
      c.stroke()
    }
    c.beginPath()
    c.moveTo(0,-4)
    c.lineTo(0,4)
    c.stroke()
    c.restore()
  }
}

function sprite(c,sheet,frame){
  const [,,w,h]=frame
  c.drawImage(sheet,...frame,-w/2,-h/2,w,h)
}

// The bow swings on a short painter tied around the southeast post.
// Keep the line below both bobbers and the hull east of the swimming lane.
function rowboat(c,sheet,t){
  const swing=.37+.045*sin(.51*t)
  const x=850+2.5*cos(.66*t),y=1843+3*sin(.88*t)+2*cos(1.51*t)
  c.save()
  c.translate(x,y)
  c.rotate(swing-PI/2)
  c.fillStyle='#0f405957'
  c.beginPath()
  c.ellipse(-6,0,44,77,0,0,2*PI)
  c.fill()
  for(const side of [-1,1]){
    const f=(t*.44+.25*side+1)%1
    const reach=side*(45+13*f)
    c.beginPath()
    c.moveTo(reach*.77,-57)
    c.quadraticCurveTo(1.24*reach,-6,reach*.82,54)
    c.strokeStyle='#edfff9'
    c.lineWidth=2-f
    c.globalAlpha=.68*sin(PI*f)
    c.stroke()
  }
  c.globalAlpha=1
  sprite(c,sheet,gardenFrames.boat)
  c.restore()
  c.beginPath()
  c.moveTo(649,1789)
  c.quadraticCurveTo(708,1822+4*sin(.88*t),x-68*cos(swing),y-68*sin(swing))
  c.strokeStyle='#2a3b46'
  c.lineWidth=3.8
  c.stroke()
  c.strokeStyle='#e5c38d'
  c.lineWidth=1.9
  c.stroke()
}

// Round the bends of the cove inlet. Measure distance along the two
// possible circuits once, so the ducklings stay close even on a longer
// walk through the daisies. Both circuits share a start and a return.
function circuit(turns){
  const points=[[2900,2310],[2840,2324],...turns,
    [2854,2361],[2917,2410],[2967,2444],[2950,2298]]
  const path=[]
  let distance=0
  for(let j=0;j<points.length;j++){
    const [ax,ay]=points[j],[bx,by]=points[(j+1)%points.length]
    const [cx,cy]=points[(j+2)%points.length]
    for(let k=0;k<=16;k++){
      if(j&&k===0)continue
      const t=k/16,a=.5*(1-t)**2,b=.5*t*t
      const x=bx+a*(ax-bx)+b*(cx-bx),y=by+a*(ay-by)+b*(cy-by)
      const dx=(bx-ax)*(1-t)+(cx-bx)*t,dy=(by-ay)*(1-t)+(cy-by)*t
      const last=path.at(-1)
      if(last)distance+=Math.hypot(x-last.x,y-last.y)
      path.push({x,y,dx,dy,distance})
    }
  }
  return {path,distance}
}
const lake=circuit([[2770,2332],[2797,2365]])
const meadow=circuit([[2734,2337],[2670,2362],[2694,2476],[2750,2521],
  [2794,2474],[2730,2436],[2700,2380],[2750,2363]])

// One roll for the whole family at the beginning of each 48-second lap.
// The decision survives refreshes and is independent of frame rate.
export const grassVisit=lap=>hash(lap+688)/4294967296<.04
const journey=lap=>grassVisit(lap)?meadow:lake
const follow=[0,56,94,132]
export function duckPose(time,i){
  const lap=Math.floor(time/48000)
  let trip=journey(lap)
  let d=(time-lap*48000)/48000*trip.distance-follow[i]
  if(d<0){
    trip=journey(lap-1)
    d+=trip.distance
  }
  const j=trip.path.findIndex(p=>p.distance>d)
  const a=trip.path[j-1],b=trip.path[j],f=(d-a.distance)/(b.distance-a.distance)
  const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f
  const angle=Math.atan2(-a.dy-(b.dy-a.dy)*f,-a.dx-(b.dx-a.dx)*f)
  // The grass line turns east just south of the shallows.
  const shore=trip===meadow?Math.max(2774-x,Math.min(2830-x,y-2370)):0
  const walk=Math.max(0,Math.min(1,shore/32))
  return {x,y,angle,walk}
}

// The original painted frames include small blue ripples in their
// transparent margins. Trim those from the silhouette on dry ground.
const bodies=[
  [[-38,6],[-22,-13],[4,-20],[27,-18],[40,-8],[29,9],[9,20],[-9,20],[-25,8],[-35,13]],
  [[-19,2],[-9,-11],[10,-11],[19,-2],[14,8],[-2,11],[-13,6],[-18,8]],
]
function duck(c,sheet,time,i){
  const {x,y,angle,walk}=duckPose(time,i)
  const t=time/1000,step=sin(8*t+2*i)
  c.save()
  c.translate(x,y)
  c.rotate(angle+.05*sin(t*2+i)+walk*step*.15)
  c.translate(0,2*sin(t*1.8+i)+walk*step*1.5)
  c.scale(.74,.74)
  const tail=i?15:31
  if(walk<1){
    const f=(t*.86+i*.61)%1
    c.strokeStyle='#e4fffb'
    c.lineWidth=1.7
    c.globalAlpha=.74*sin(PI*f)*(1-walk)
    c.beginPath()
    for(const side of [-1,1]){
      c.moveTo(tail*.4+12*f,side*tail*.52)
      c.quadraticCurveTo(tail+10*f,side*tail*.7,tail+20*f,side*(tail*.76+8*f))
    }
    c.stroke()
  }
  if(walk){
    c.globalAlpha=walk
    c.fillStyle='#20364758'
    c.beginPath()
    c.ellipse(2,3,tail,tail*.62,0,0,2*PI)
    c.fill()
    c.strokeStyle='#603b24'
    c.fillStyle='#fba637'
    c.lineWidth=1.3
    for(const side of [-1,1]){
      c.beginPath()
      c.ellipse(3+side*step*tail*.28,side*tail*.5,tail*.25,tail*.14,-.48*side,0,2*PI)
      c.fill()
      c.stroke()
    }
  }
  c.rotate(i?.12:.26)
  if(walk){
    c.beginPath()
    for(const [u,v] of bodies[i?1:0])c.lineTo(u,v)
    c.clip()
  }
  c.globalAlpha=1
  sprite(c,sheet,i?gardenFrames.chick:gardenFrames.duck)
  c.restore()
}

export function dockMotion(c,sheet,time,view,{night,rain}){
  if(!sheet)return
  const bottom=view.y+view.height,right=view.x+view.width
  const cove=right>2610&&view.x<3010&&bottom>2250&&view.y<2570
  const dock=right>210&&view.x<975&&bottom>1370&&view.y<1950
  if(!cove&&!dock)return
  const t=time/1000
  c.save()
  c.lineCap='round'
  if(cove)for(let i=0;i<follow.length;i++)duck(c,sheet,time,i)
  if(dock){
    if(right>640&&bottom>1740)rowboat(c,sheet,t)
    c.globalAlpha=(1-night)*(1-rain)
    if(c.globalAlpha>0&&view.y<1680&&view.x<790)butterflies(c,t,flowers)
  }
  c.restore()
}
