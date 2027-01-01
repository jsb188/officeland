import test from 'node:test'
import assert from 'node:assert/strict'
import {cloudsInView,drawClouds} from '../extension/shore-clouds.js'
import {weatherAt} from '../extension/shore-weather.js'

const time=1798679417400
const map={x:0,y:0,width:3888,height:2880}

test('clouds vary in thickness and keep world positions across tabs and pans',()=>{
  const clouds=cloudsInView(time,map)
  assert.deepEqual(cloudsInView(time,map),clouds)
  assert.ok(clouds.some(c=>c.thickness<.25))
  assert.ok(clouds.some(c=>c.thickness>.75))
  const view={x:1030,y:868,width:1830,height:1144}
  const local=cloudsInView(time,view)
  assert.ok(local.length>0&&local.length<clouds.length)
  for(const c of local)assert.ok(clouds.some(other=>other.x===c.x&&other.y===c.y))
  for(const c of clouds){
    if(c.x+c.w/2>=view.x&&c.x-c.w/2<=view.x+view.width&&
       c.y+c.h/2>=view.y&&c.y-c.h/2<=view.y+view.height){
      assert.ok(local.some(other=>other.x===c.x&&other.y===c.y))
    }
  }
})

test('a crossing stays continuous, including at a forecast boundary',()=>{
  const boundary=Math.ceil(time/1200000)*1200000
  const after=cloudsInView(boundary+500,map)
  for(const a of cloudsInView(boundary-500,map)){
    if(a.x<0||a.x>map.width||a.y<0||a.y>map.height)continue
    const b=after.find(c=>c.angle===a.angle&&c.w===a.w&&c.thickness===a.thickness)
    assert.ok(b&&b.index===a.index)
    assert.ok(b.x-a.x>=12&&b.x-a.x<=20)
    assert.ok(Math.abs(b.y-a.y)<1.3)
  }
})

test('clear and rainy weather skip cloud artwork under every lighting preset',()=>{
  for(const lighting of ['day','twilight','night']){
    for(const weather of ['clear','rain']){
      drawClouds(null,time,map,weatherAt(time,{lighting,weather}))
    }
  }
})

test('mist is translucent, fades to zero at every edge and reuses its artwork',t=>{
  const washes=new Set()
  let strongest=0
  class Canvas{
    constructor(width,height){Object.assign(this,{width,height,canvas:this})}
    getContext(){return this}
    createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}
    putImageData({data}){this.pixels=data}
    save(){} restore(){} clearRect(){} setTransform(){} rotate(){}
    drawImage(sprite){
      assert.ok(this.globalAlpha>0&&this.globalAlpha<=.5)
      strongest=Math.max(strongest,this.globalAlpha)
      washes.add(sprite)
    }
  }
  const original=globalThis.OffscreenCanvas
  t.after(()=>{
    if(original)globalThis.OffscreenCanvas=original
    else delete globalThis.OffscreenCanvas
  })
  globalThis.OffscreenCanvas=Canvas
  const c={save(){},restore(){},drawImage(){}}
  drawClouds(c,time,map,weatherAt(time,{lighting:'day',weather:'cloudy'}))
  assert.ok(strongest>.4,'the thickest daytime mist should be clearly visible')
  const sky=weatherAt(time,{lighting:'twilight',weather:'cloudy'})
  drawClouds(c,time,map,sky)
  const count=washes.size
  assert.ok(count>1)
  drawClouds(c,time+33,map,sky)
  assert.equal(washes.size,count)
  for(const {width,height,pixels} of washes){
    let peak=0
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const a=pixels[4*(y*width+x)+3]
      if(!x||!y||x===width-1||y===height-1)assert.equal(a,0)
      peak=Math.max(peak,a)
    }
    assert.ok(peak>0)
  }
})
