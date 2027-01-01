import {north} from './mansion.js'
import {gardenLamps} from './garden-scene.js'
import {hash} from './shore-weather.js'
import {glow} from './village-scene.js'

// Measurements on the grounds painting, relative to its north edge.
const {sin,cos,PI}=Math
const bulbs=[
  [1348,1837],[1361,1847],[1377,1855],[1394,1857],[1410,1849],
  [1461,1844],[1477,1852],[1495,1858],[1515,1857],[1556,1843],
  [1592,1858],[1610,1859],[1626,1855],[1641,1852],[1657,1845],
]
const candles=[[1469,1953],[1483,1943],[1545,1939]]
const meadows=[[2020,2130,161,170],[2496,2130,151,157],[3112,1391,146,152],
  [1360,1571,152,98],[1312,799,118,126],[3131,751,124,147],
  [3071,1104,116,104],[3199,1732,142,128],[3129,475,148,88],
  [1550,383,153,55],[1360,1210,163,93],[2850,2281,231,48]]

function lantern(c,t,x,y,r,night){
  if(!night)return
  const power=night*(.95+.05*sin(3*t+x))
  glow(c,x,y,58+r,58+r,.31*power,'255,136,32')
  glow(c,x,y,1.6*r,1.7*r,.83*power,'255,179,48')
  glow(c,x,y,.8*r,.86*r,power,'255,250,182')
}

// The outer tubes swing out of phase with the striker. Use a warm
// highlight along one edge and the same indigo pencil as the terrace.
function chimes(c,t,rain){
  c.save()
  c.globalCompositeOperation='source-over'
  c.translate(1669,1835)
  const wind=(.09+.08*rain)*sin(t*1.8+.5*sin(.6*t))
  c.rotate(wind)
  c.strokeStyle='#323044'
  c.lineWidth=1.3
  c.beginPath()
  c.moveTo(-8,8)
  c.lineTo(0,0)
  c.lineTo(8,8)
  c.closePath()
  c.fillStyle='#bd792f'
  c.fill()
  c.stroke()
  for(let i=-1;i<=1;i++){
    const x=i*5
    const dx=19*wind+2*sin(t*(2.7+.2*i)+2*i)
    const y=32-i*i*6
    c.strokeStyle='#313042'
    c.lineWidth=3.6
    c.beginPath()
    c.moveTo(x,9)
    c.lineTo(x+dx,y)
    c.stroke()
    c.strokeStyle=i?'#ffca62':'#f9e7af'
    c.lineWidth=1.7
    c.stroke()
  }
  c.restore()
}

// Expand each puff as it rises. The chimney has a narrow, winding
// column while the tub releases steam all across the water.
function vapour(c,t,x,y,width,height,smoke=false){
  for(let i=0;i<10;i++){
    const u=(t*(smoke?.23:.17)+i*.3)%1
    const dx=width*sin(i*23)+u*(19+sin(5*u+t+i*.25)*14)
    const r=6+u*18+(smoke?0:8)
    glow(c,x+dx,y-height*u+width*.45*cos(i*17),r,r*1.36,
      sin(PI*u)*(smoke?.22:.27),smoke?'222,217,200':'218,251,255')
  }
}

function supper(c,t,night,rain){
  chimes(c,t,rain)
  const heat=.81+.11*sin(t*9)+.08*cos(t*16)
  glow(c,1308,1935,66,55,heat*(.22+.32*night),'255,101,13')
  glow(c,1308,1935,21,11,heat*.92,'255,158,21')
  for(let i=0;i<6;i++){
    const u=(t*1.6+i/6)%1
    glow(c,1297+i*4.4+1.5*sin(t*9+i),1940-12*u-i,3,6,1-u,'255,238,100')
  }
  vapour(c,t,1302,1867,2,85,true)
  if(!night)return
  for(const [x,y] of bulbs){
    glow(c,x,y,18,18,.47*night)
    glow(c,x,y,5.5,5.5,night,'255,251,161')
  }
  for(const [x,y] of candles){
    const flicker=night*(.87+.13*sin(10*t+x))
    glow(c,x,y,41,36,.52*flicker)
    glow(c,x+sin(8*t+y)*.7,y,4,7,flicker,'255,248,148')
  }
}

function ripples(c,t,x,y,radius){
  c.strokeStyle='#ceffff'
  for(let i=0;i<3;i++){
    const u=(t*.57+i/3)%1
    const r=4+u*radius
    c.globalAlpha=.76*(1-u)
    c.lineWidth=1.8-u
    c.beginPath()
    c.ellipse(x,y,r,r*.46,0,0,2*PI)
    c.stroke()
  }
  c.globalAlpha=1
}

function fireflies(c,t,x,y,w,h,strength){
  c.fillStyle='#fff9a3'
  for(let i=0;i<20;i++){
    const seed=hash(x*31+i)
    const flash=sin(t*(.7+.005*(seed%181))+i*17+x)
    if(flash<.48)continue
    const px=x+w*((seed&65535)/32768-1)+17*sin(.64*t+i)
    const py=y+h*((seed>>>16)/32768-1)+8*cos(t+seed)
    const alpha=strength*flash**4
    glow(c,px,py,17,17,.58*alpha,'247,199,63')
    c.globalAlpha=alpha
    c.beginPath()
    c.arc(px,py,1.8,0,2*PI)
    c.fill()
  }
}

export function gardenLight(c,time,view,{night,rain}){
  const t=time/1000,top=view.y-north
  const visible=(x,y,w,h)=>x+w>=view.x&&x-w<=view.x+view.width&&
    y+h>=top&&y-h<=top+view.height
  if(!visible(2260,1340,1160,1040))return
  c.save()
  c.translate(0,north)
  c.globalCompositeOperation='screen'
  c.lineCap='round'
  if(night)for(const [x,y] of gardenLamps)if(visible(x,y,74,74))lantern(c,t,x,y,7,night)
  if(visible(1360,648,164,182)){
    ripples(c,t,1386,622,30)
    vapour(c,t,1360,664,45,97)
    lantern(c,t,1433,726,18,night)
  }
  if(visible(1480,1910,255,182))supper(c,t,night,rain)
  if(visible(3039,1937,90,90))lantern(c,t,3039,1937,14,night)
  const strength=night*(1-rain)
  if(strength)for(const [x,y,w,h] of meadows){
    if(visible(x,y,w+36,h+26))fireflies(c,t,x,y,w,h,strength)
  }
  c.restore()
}
