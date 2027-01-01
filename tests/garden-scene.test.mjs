import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {estateAt,north,wall,mansionStops} from '../extension/mansion.js'
import {cushions,gardenApproaches} from '../extension/garden-paths.js'
import {gardenFrames} from '../extension/garden-art.js'
import {gardenViews,gardenMotion,gardenLamps,shelterPavilion} from '../extension/garden-scene.js'
import {gardenLight} from '../extension/garden-light.js'
import {weatherAt} from '../extension/shore-weather.js'

test('all garden destinations and lamp bases stay in the walled grounds and out of the house',()=>{
  const ids=new Set(mansionStops.map(p=>p.id))
  for(const {id,x,y} of gardenViews){
    assert.ok(!ids.has(id))
    ids.add(id)
    assert.ok(x>wall.west&&x<wall.east&&y>wall.back&&y<wall.front)
    assert.equal(estateAt(x,y),undefined)
  }
  for(const [x,y] of gardenLamps){
    const base=north+y+43
    assert.equal(estateAt(x,base),undefined)
    for(const path of Object.values(gardenApproaches)){
      for(const [i,b] of path.slice(1).entries()){
        const a=path[i],dx=b.x-a.x,dy=b.y-a.y
        const f=Math.min(1,Math.max(0,((x-a.x)*dx+(base-a.y)*dy)/(dx*dx+dy*dy)))
        assert.ok(Math.hypot(x-a.x-f*dx,base-a.y-f*dy)>24)
      }
    }
  }
})

let canvas
try{canvas=createRequire(import.meta.url)('@napi-rs/canvas')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
const options={skip:!canvas&&'requires @napi-rs/canvas'}

test('pavilion keeps both cushions dry without masking the surrounding garden',options,()=>{
  const c=canvas.createCanvas(390,390).getContext('2d')
  const view={x:2848,y:north+1780,width:390,height:390}
  c.translate(-view.x,-view.y)
  shelterPavilion(c,view)
  c.fillRect(view.x,view.y,390,390)
  const wet=(x,y)=>c.getImageData(x-view.x,y-view.y,1,1).data[3]
  for(const p of cushions){
    assert.equal(wet(p.x,p.y),0)
    assert.equal(wet(p.x,p.y-70),0)
    assert.equal(wet(p.x,p.y+120),255)
  }
})

test('the garden animation sheet and lighting reproduce a frame from the same shared clock',options,async()=>{
  const sheet=await canvas.loadImage(readFileSync(new URL('../extension/shore/mansion-garden.webp',import.meta.url)))
  for(const [x,y,w,h] of Object.values(gardenFrames)){
    assert.ok(x>=0&&y>=0&&x+w<=sheet.width&&y+h<=sheet.height)
  }
  const view={x:970,y:north+140,width:2530,height:2400}
  function snapshot(ms,lighting,weather){
    const c=canvas.createCanvas(506,480).getContext('2d')
    c.scale(.2,.2)
    c.translate(-view.x,-view.y)
    const sky=weatherAt(ms,{lighting,weather})
    gardenMotion(c,sheet,ms,view,sky)
    gardenLight(c,ms,view,sky)
    assert.equal(c.globalAlpha,1)
    assert.equal(c.globalCompositeOperation,'source-over')
    return c.getImageData(0,0,506,480).data
  }
  const day=snapshot(22000,'day','clear')
  assert.deepEqual(day,snapshot(22000,'day','clear'))
  assert.notDeepEqual(day,snapshot(23000,'day','clear'))
  const night=snapshot(22000,'night','clear')
  assert.notDeepEqual(day,night)
  assert.notDeepEqual(night,snapshot(22000,'night','rain'))
})
