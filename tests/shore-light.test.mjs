import test from 'node:test'
import assert from 'node:assert/strict'
import {createLighting} from '../extension/shore-light.js'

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
