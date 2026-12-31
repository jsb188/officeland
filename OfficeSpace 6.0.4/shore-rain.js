import {hash} from './shore-weather.js'

// All positions are world pixels. A drop's destination and wind stay fixed
// through its flight, even if another tab starts halfway through the shower.
const cell=256, splashTime=145, ringTime=580

// Clear stretches of both inlets, inset from the foam and exposed stones.
// No texture readback is needed to decide where a ring can expand.
const pools=[
  [0,2310,1540,2880],[0,2510,2080,2880],[1850,2710,2350,2880],
  [600,1820,990,2350],[600,1920,1490,2350],[420,2100,600,2350],[1400,1920,2090,2080],
  [1900,1750,2080,2500],[10,1920,185,2080],
  [3320,1960,3480,2160],[3200,2120,3660,2160],[3050,2200,3320,2400],
  [2850,2280,3280,2350],[2960,2260,3150,2440],[3320,2360,3560,2480],
]

function impact(c,x,y,age,light){
  if(y>1700){
    for(const [left,top,right,bottom] of pools){
      if(x<left||x>right||y<top||y>bottom)continue
      const u=age/ringTime,r=1+16*u*(1.45-.45*u)
      c.globalAlpha=light*.64*(1-u)**1.5
      c.lineWidth=1.3-u*.5
      c.beginPath()
      c.ellipse(x,y,r,r*.74,0,0,2*Math.PI)
      c.stroke()
      return
    }
  }
  if(age>=splashTime)return
  const u=age/splashTime,w=1+5*u,h=15*u*(1-u)
  c.globalAlpha=light*.52*(1-u)
  c.lineWidth=1.2
  c.beginPath()
  for(const sign of [-1,1]){
    c.moveTo(x+sign*w,y-h)
    c.lineTo(x+sign*w*.65,y-h*.55)
  }
  c.stroke()
}

export function drawRain(c,time,view,intensity,night){
  if(intensity<=0)return
  const light=intensity*(1-.46*night)
  const left=view.x-32,right=view.x+view.width+32
  const top=view.y-32,bottom=view.y+view.height+32
  const tips=[],hits=[]
  c.save()
  c.lineCap='round'
  c.strokeStyle='#d5edff'
  // Batch streaks by depth. Only the nearest plane leaves visible impacts.
  for(let depth=0;depth<3;depth++){
    tips.length=0
    c.beginPath()
    // Include landings just beyond the view whose drops are still in flight.
    for(let j=Math.floor(top/cell);j<=(bottom+320)/cell;j++){
      for(let i=Math.floor((left-72)/cell);i<=right/cell;i++){
        const tile=hash(i*73856093+j*19349663+depth*83492791)
        for(let k=0;k<15-depth*2;k++){
          const seed=hash(tile+k)
          const flight=480-35*depth+(seed>>>8)%64
          const period=flight+(depth===2?ringTime:45)+(seed>>>16)%124
          const clock=time+seed%period,age=clock%period,remaining=flight-age
          if(remaining<=0 && (depth!==2||remaining<=-ringTime))continue
          const point=hash(seed+Math.floor(clock/period))
          const x=i*cell+(point&65535)/256,y=j*cell+(point>>>16)/256
          if(remaining<=0){
            if(x>=left&&x<=right&&y>=top&&y<=bottom)hits.push(x,y,-remaining)
            continue
          }
          const speed=.32+.13*depth+(seed%127)*.0007
          const height=remaining*speed,headY=y-height
          if(headY<top||headY>bottom||x>right||x+72<left)continue
          const lean=.14+.045*Math.sin((time+remaining)*.00081)+(point%31-15)*.002
          const headX=x+height*lean,length=speed*Math.min(age,35+point%8)
          c.moveTo(headX+lean*length,headY-length)
          c.lineTo(headX,headY)
          if(depth)tips.push(headX,headY,lean*length*.3,length*.3)
        }
      }
    }
    c.lineWidth=.84+.26*depth
    c.globalAlpha=light*(.14+.065*depth)
    c.stroke()
    if(!tips.length)continue
    c.beginPath()
    for(let i=0;i<tips.length;i+=4){
      c.moveTo(tips[i]+tips[i+2],tips[i+1]-tips[i+3])
      c.lineTo(tips[i],tips[i+1])
    }
    c.lineWidth+=.32
    c.globalAlpha=light*(.1+.12*depth)
    c.stroke()
  }
  for(let i=0;i<hits.length;i+=3)impact(c,hits[i],hits[i+1],hits[i+2],light)
  c.restore()
}
