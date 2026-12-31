import {rooms} from './site.js'

// Points below are local to each 1536 × 1024 painting. The image stays
// still. Only moving reflections, spray, fish and fire are drawn here.
const {sin,cos,PI,max,abs}=Math
const frac=x=>x-Math.floor(x)
const pools=[
  ['studio',590,125,1030,855],
  ['park',380,150,1020,806],
  ['spring',450,50,872,685],
  ['cove',130,412,1400,1024],
  ['cafe',1120,196,1260,320]
]

// Keep the water canvas tight around the moving details. It can be
// completely absent in a bedroom or on most forest paths.
export function waterArea(view){
  let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity
  for(const [name,l,t,r,b] of pools){
    const a=rooms[name][0]-768,o=rooms[name][1]-512
    if(a+r<=view.x||o+b<=view.y||a+l>=view.x+view.width||o+t>=view.y+view.height)continue
    x=Math.min(x,a+l)
    y=Math.min(y,o+t)
    right=Math.max(right,a+r)
    bottom=Math.max(bottom,o+b)
  }
  if(!Number.isFinite(x))return null
  x=Math.max(view.x,x);y=Math.max(view.y,y)
  return {x,y,width:Math.min(view.x+view.width,right)-x,height:Math.min(view.y+view.height,bottom)-y}
}
const golden='#fffad6',foam='#efffff'

function oval(c,x,y,w,h,color){
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,2*PI)
  c.fill()
}

// Stagger two broken arcs on the surface. The second ring trails the
// first and disappears before reaching the bank.
export function rings(c,x,y,radius,phase,opacity,single=false){
  c.strokeStyle=foam
  c.lineWidth=.95
  for(const delay of [0,.2]){
    // A raindrop has no preceding wave. Let both rings fade before the
    // next drop hits a different spot.
    if(single && phase<delay)continue
    const u=single?(phase-delay)/(1-delay):frac(phase-delay),r=1+radius*u
    c.globalAlpha=opacity*(1-u)*(delay ? .58 : 1)
    const a=u*.54+x
    c.beginPath()
    c.ellipse(x,y,r,r*.46,0,a,a+2.22)
    c.moveTo(x+cos(a+2.62)*r,y+sin(a+2.62)*r*.46)
    c.ellipse(x,y,r,r*.46,0,a+2.62,a+5.81)
    c.stroke()
  }
}

function sheen(c,x,y,w,h,count,t,day){
  for(let i=1;i<=count;i++){
    const a=t*(.87+i%11*.095)+i*25.7
    const amount=max(0,sin(a))**6
    if(amount<.02)continue
    const u=x+(frac(i*.618034)-.5)*w+sin(a*.44)*3
    const v=y+(frac(i*.43771)-.5)*h+cos(a*.63)*2
    c.globalAlpha=amount*day*.79
    c.strokeStyle=i%3?foam:golden
    c.lineWidth=1.24
    const r=1+(i%5+1)*amount
    c.beginPath()
    c.moveTo(u-r,v+.7)
    c.quadraticCurveTo(u-1,v-1,u+r,v-.7)
    if(i%4===0){
      c.moveTo(u-.4,v-r*.58)
      c.lineTo(u+.4,v+r*.58)
      c.moveTo(u+3,v+2.5)
      c.lineTo(u+6,v+2)
    }
    c.stroke()
  }
}

// Small crests follow the direction of the two gently sloping shores,
// leaving a gap in the middle for the mooring and the rowboat.
const surf=[
  [311,523,-.23],[363,547,-.31],[449,480,-.23],[526,501,-.22],
  [597,464,-.19],[660,461,-.2],[878,449,.05],[961,465,.28],
  [1025,495,.33],[1102,528,.29],[1191,576,.42],[1245,605,.21]
]
function tide(c,t,day){
  c.strokeStyle=foam
  for(const [x,y,angle] of surf){
    const u=frac(t*.23+x*.004)
    c.save()
    c.translate(x+6*u,y-17*u)
    c.rotate(angle)
    c.globalAlpha=day*.72*sin(PI*u)
    c.lineWidth=1.36
    const w=12+27*u
    c.beginPath()
    c.moveTo(-w,-1)
    c.bezierCurveTo(-w*.6,4,-w*.56,-4,-3,-1)
    c.quadraticCurveTo(5,2,w*.63,-1)
    c.moveTo(w*.7,-1)
    c.lineTo(w-.7,0)
    c.stroke()
    oval(c,8,2,3,.8,foam)
    oval(c,-12,2,1.6,.9,foam)
    c.restore()
  }
}

function fall(c,t,day,x,y,dx,dy,w){
  const n=Math.max(3,Math.round(w*.49))
  for(let i=0;i<n;i++){
    const u=frac(t*(1.6+i%5*.21)+i*.61)
    const s=u*(.4+.6*u)
    const x0=x+(frac(i*.382)-.5)*w+dx*(2*u-u*u),y0=y+dy*s
    const reach=dy*(.03+.1*u)
    c.globalAlpha=day*.53*sin(u*PI)
    c.strokeStyle=i%3?foam:'#b2e6ff'
    c.lineWidth=.85+i%4*.48
    c.beginPath()
    c.moveTo(x0,y0)
    c.quadraticCurveTo(x0+sin(i)*1.3,y0+reach*.4,x0+dx*.12*(1-u),y0+reach)
    c.stroke()
    // Short ballistic arcs where the stream lands.
    const v=frac(t*2.21+i*.707)
    const spread=(frac(i*.147)-.5)*w
    c.globalAlpha=(1-v)*day*.83
    oval(c,x+dx+spread*(.75+v*.63),y+dy-w*.68*v*(1-v)+sin(i)*w*.05,
      .56+.15*(i%5),.76+.15*(i%5),foam)
  }
  rings(c,x+dx,y+dy+2,w*.72,t*.74,.48*day)
}

function koi(c,t,day,x,y,w,h,speed,color){
  const a=t*speed+x
  const tail=sin(t*5+y)*3.8
  c.save()
  c.translate(x+cos(a)*w,y+sin(a)*h)
  c.rotate(Math.atan2(h*cos(a),-w*sin(a)))
  c.globalAlpha=.25*day
  oval(c,1,3,10,3.3,'#153837')
  c.globalAlpha=.62*day
  c.fillStyle='#fcebc7'
  c.beginPath()
  c.moveTo(-5,0)
  c.quadraticCurveTo(-10,tail*.25,-17,tail-3)
  c.lineTo(-15,tail)
  c.lineTo(-17,tail+3)
  c.quadraticCurveTo(-11,tail,-5,1)
  c.fill()
  oval(c,1,0,9,2.7,'#fff0d7')
  oval(c,6,0,3.2,2.3,color)
  oval(c,-1,-.6,3,1.84,color)
  c.restore()
}

function hearth(c,t,night){
  const flicker=.86+.09*sin(8*t)+.05*cos(17*t)
  c.globalAlpha=flicker*(.45+night*.52)
  const light=c.createRadialGradient(1188,259,3,1188,259,58)
  light.addColorStop(0,'#ffbd57ba')
  light.addColorStop(1,'#ed722400')
  c.fillStyle=light
  c.fillRect(1130,201,116,116)
  for(let i=0;i<5;i++){
    const x=1176+i*6,y=264
    const h=12+4*sin(9*t+i*12)+4*sin(6.4*t+i)+(i===2?10:0)
    const lean=3*sin(t*5+i*.88)
    c.globalAlpha=.86*flicker
    c.fillStyle=i%2?'#ffb13f':'#fff5bf'
    c.beginPath()
    c.moveTo(x-3,y)
    c.bezierCurveTo(x-5,y-h*.6,x+lean,y-h*.6,x+lean,y-h)
    c.quadraticCurveTo(x+5,y-h*.26,x+3,y)
    c.fill()
    const u=frac(t*.8+i*.427)
    c.globalAlpha=(1-u)*.82
    oval(c,x+4*cos(5*u+i),y-10-31*u,.84,1.2,golden)
  }
}

export function animateWater(c,time,night=0,view,rain=0){
  const t=time/1000,day=1-.62*night
  const daylight=rain?day*.5:day
  for(const [name,left,top,right,bottom] of pools){
    const x=rooms[name][0]-768,y=rooms[name][1]-512
    if(view&&(x+right<view.x||y+bottom<view.y||x+left>view.x+view.width||y+top>view.y+view.height))continue
    c.save()
    c.translate(x,y)
    c.lineCap='round'
    if(name==='studio'){
      rings(c,716,535,18,t*.32,.43*day)
      rings(c,763,555,12,.21*t,.39*day)
      sheen(c,732,553,62,46,12,t,daylight)
      fall(c,t,day,837,475,-6,17,7)
      rings(c,832,492,13,t*.83,.7*day)
      sheen(c,848,501,26,8,7,t,daylight)
    }else if(name==='park'){
      fall(c,t,day,424,182,13,54,31)
      fall(c,t,day,489,250,18,51,43)
      koi(c,t,day,866,705,36,29,.31,'#ee6e28')
      koi(c,t,day,756,628,24,21,.4,'#d99532')
      rings(c,580,338,28,t*.34,.43*day)
      rings(c,780,668,31,t*.27,.37*day)
      sheen(c,572,383,255,59,23,t,day)
      sheen(c,823,667,173,208,42,t,day)
    }else if(name==='spring'){
      fall(c,t,day,746,74,-2,96,38)
      fall(c,t,day,731,195,-16,149,66)
      rings(c,709,361,96,t*.46,.46*day)
      sheen(c,699,398,207,56,32,t,daylight)
      sheen(c,690,511,302,136,56,t,daylight)
      koi(c,t,day,689,504,88,49,.21,'#ec9b49')
    }else if(name==='cove'){
      tide(c,t,day)
      rings(c,723,660,48,t*.44,.58*day)
      rings(c,819,658,38,t*.49,.6*day)
      rings(c,933,684,32,t*.37,.51*day)
      sheen(c,450,763,455,370,126,t,daylight)
      sheen(c,877,848,365,259,94,t,daylight)
      sheen(c,1110,701,250,171,48,t,daylight)
      sheen(c,1142,916,324,135,34,t,daylight)
    }else hearth(c,t,night)
    c.restore()
  }
}
