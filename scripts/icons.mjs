// The water lily from the garden pond, redrawn at each toolbar resolution.
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')

function lily(c,size) {
  c.scale(size/128,size/128)
  function wash(y1,y2,light,dark) {
    const g=c.createLinearGradient(0,y1,0,y2)
    g.addColorStop(0,light)
    g.addColorStop(1,dark)
    return g
  }
  function ellipse(x,y,w,h,tilt,color) {
    c.beginPath()
    c.ellipse(x,y,w,h,tilt,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
  }
  ellipse(64,64,63,63,0,'#28413c')
  if(size>16) {
    ellipse(64,64,60,60,0,wash(5,122,'#f9e8a2','#bc854b'))
    ellipse(64,64,56,56,0,wash(8,120,'#468b87','#153e47'))
    for (const [x,y,w] of [[31,36,8],[92,32,11],[100,87,10],[48,106,6],[73,110,12]]){
      ellipse(x,y,w,1.5,0,'#b7dcca96')
    }
  }
  // Slit in the lily pad, lit on the upper edge.
  c.beginPath()
  c.ellipse(61,80,44,19,-.12,.83,Math.PI*2+.57)
  c.lineTo(61,80)
  c.closePath()
  c.fillStyle=wash(61,99,'#a9c34e','#669751')
  c.fill()
  function petal(angle,height,width) {
    c.save()
    c.translate(64,81)
    c.rotate(angle)
    c.beginPath()
    c.moveTo(0,0)
    c.bezierCurveTo(-width,-height*.18,-width*.8,-height*.58,0,-height)
    c.bezierCurveTo(width*.8,-height*.58,width,-height*.18,0,0)
    c.fillStyle=wash(-height,0,'#fffef0','#f3b878')
    c.fill()
    c.strokeStyle='#b368435c'
    c.lineWidth=1.2
    c.stroke()
    c.restore()
  }
  petal(0,62,22)
  for(const side of [-1,1])petal(side*.6,61,22)
  for(const side of [-1,1])petal(side*1.18,51,17)
  ellipse(64,64,15,9,0,'#d77828')
  ellipse(64,62,13,7,0,'#ffd660')
  for(const side of [-1,1])petal(side*.94,33,14)
  petal(0,25,18)
}

for(const size of [16,48,128]){
  const icon=createCanvas(size,size)
  lily(icon.getContext('2d'),size)
  writeFileSync(new URL('../extension/icon'+size+'.png',import.meta.url),icon.toBuffer('image/png'))
}
