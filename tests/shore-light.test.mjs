import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {north,pathLamps} from '../extension/mansion.js'
import {lanterns} from '../extension/village-paths.js'
import {createLighting,lightingFor} from '../extension/shore-light.js'
import {weatherAt} from '../extension/shore-weather.js'

let canvas
try{canvas=createRequire(import.meta.url)('@napi-rs/canvas')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
test('night lanterns emit through the glass and preserve contrast in the pool below',
  {skip:!canvas&&'requires @napi-rs/canvas'},t=>{
    const original=globalThis.OffscreenCanvas
    globalThis.OffscreenCanvas=class {constructor(w,h){return canvas.createCanvas(w,h)}}
    t.after(()=>{
      if(original)globalThis.OffscreenCanvas=original
      else delete globalThis.OffscreenCanvas
    })
    const paint=createLighting({width:3888,height:2880},north)
    for(const {x,y} of [lanterns[0],pathLamps[1]]){
      const c=canvas.createCanvas(240,120).getContext('2d')
      const view={x:x-120,y:y-90,width:240,height:120}
      c.translate(-view.x,-view.y)
      const red=(dx,dy)=>c.getImageData(120+dx,90+dy,1,1).data[0]
      for(const lighting of ['day','night']){
        c.fillStyle='#aaa'
        c.fillRect(view.x,view.y,240,120)
        c.fillStyle='#111'
        c.fillRect(x-21,y-4,3,8)
        paint(c,0,view,weatherAt(0,{lighting,weather:'rain'}))
        if(lighting==='day')assert.ok(Math.abs(red(2,-43)-red(2,-54))<30)
        else{
          assert.ok(red(2,-43)>235)
          assert.ok(red(2,-43)-red(2,-54)>80)
          assert.ok(red(20,0)-red(110,0)>55)
          assert.ok(red(20,0)-red(-20,0)>65)
        }
      }
    }
  })

test('Twilight reproduces the old cloudy light without triggering any weather',()=>{
  const twilight=weatherAt(0,{lighting:'twilight',weather:'clear'})
  assert.equal(twilight.clouds,0)
  assert.deepEqual(lightingFor(twilight),{hour:12,night:0,clouds:1,rain:0})
  const cloudy=weatherAt(0,{lighting:'day',weather:'cloudy'})
  assert.ok(lightingFor(cloudy).clouds<.2)
  const wet=lightingFor(weatherAt(0,{lighting:'twilight',weather:'rain'}))
  assert.ok(wet.night>0&&wet.night<1)
  for(const lighting of ['day','night']){
    for(const weather of ['clear','rain']){
      const sky=weatherAt(0,{lighting,weather})
      assert.deepEqual(lightingFor(sky),sky)
    }
  }
})

test('both halves of twilight change continuously at dawn and dusk',()=>{
  for(const weather of ['clear','cloudy','rain']){
    let previous
    for(let i=0;i<=150;i++){
      const at=(hour,minute)=>lightingFor(weatherAt(new Date(2026,11,30,hour,minute).getTime(),{weather}))
      const dusk=at(17,45+i),dawn=at(7,45-i)
      for(const key of ['night','clouds','rain']){
        assert.ok(Math.abs(dusk[key]-dawn[key])<1e-9)
        if(previous)assert.ok(Math.abs(dusk[key]-previous[key])<.025)
      }
      if(previous)assert.ok(dusk.night>=previous.night)
      previous=dusk
    }
  }
})

// Record the gradients in each transformed fan, excluding the shrine
// glow, the water sparkles and the fireflies.
test('moonbeams keep their individual colors across tabs and the main clearing stays blue',t=>{
  const original=globalThis.OffscreenCanvas
  t.after(()=>{
    if(original)globalThis.OffscreenCanvas=original
    else delete globalThis.OffscreenCanvas
  })
  globalThis.OffscreenCanvas=class {
    constructor(){this.fans=[];this.stack=[]}
    getContext(){return this}
    save(){this.stack.push(this.active)}
    restore(){this.active=this.stack.pop()}
    translate(){} scale(){} fillRect(){} clearRect(){}
    transform(a,b,c,d,x,y){
      this.active={y,colors:[]}
      this.fans.push(this.active)
    }
    createRadialGradient(){
      const fan=this.active
      return {addColorStop:(offset,color)=>{
        if(fan&&offset===0)fan.colors.push(color)
      }}
    }
    get canvas(){return this}
  }
  function capture(night,x){
    const lighting=createLighting({width:3888,height:2880})
    let rays
    const ctx={save(){},restore(){},drawImage(layer){rays=layer}}
    lighting(ctx,0,{x,y:1760,width:50,height:10},{night,hour:night?23:12,clouds:0,rain:0})
    return rays.fans
  }
  const fans=capture(1,0)
  assert.deepEqual(fans,capture(1,2500))
  const colors=fans.flatMap(fan=>fan.colors)
  assert.equal(new Set(colors).size,colors.length)
  for(const color of fans.find(fan=>fan.y===1150).colors){
    const [r,g,b]=color.match(/\d+/g).map(Number)
    assert.ok(b>r&&b>g)
  }
  assert.deepEqual(new Set(capture(0,0).flatMap(f=>f.colors)),new Set(['rgb(255,246,153)']))
})
