import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {dockMotion,duckPose,grassVisit} from '../extension/dock-scene.js'
import {pools} from '../extension/swimming.js'
import {hash} from '../extension/shore-weather.js'

let canvas
try{canvas=createRequire(import.meta.url)('@napi-rs/canvas')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
const options={skip:!canvas&&'requires @napi-rs/canvas'}
const view={x:0,y:1260,width:1000,height:900}
const epoch=1728000152000
async function snapshotAt(view){
  const sheet=await canvas.loadImage(readFileSync(new URL('../extension/shore/mansion-garden.webp',import.meta.url)))
  const c=canvas.createCanvas(250,225).getContext('2d')
  c.scale(.25,.25)
  c.translate(-view.x,-view.y)
  return (time,night=0,rain=0)=>{
    c.clearRect(view.x,view.y,view.width,view.height)
    dockMotion(c,sheet,time,view,{night,rain})
    assert.equal(c.globalAlpha,1)
    return (x,y,w,h)=>c.getImageData((x-view.x)/4,(y-view.y)/4,w/4,h/4).data
  }
}

test('the moored boat stays at the dock and the ducks have left the western shallows',options,async()=>{
  const snapshot=await snapshotAt(view)
  const {bounds:[l,t,r,b]}=pools.find(p=>p.name==='Fishing Shack')
  for(let ms=0;ms<40000;ms+=250){
    const pixels=snapshot(epoch+ms)
    assert.ok(!pixels(0,1852,300,300).some(Boolean),'former duck route')
    assert.ok(pixels(780,1740,200,220).some(Boolean),'boat')
    assert.ok(!pixels(l-20,t-20,r-l+40,b-t+40).some(Boolean),'swimming lane')
  }
})

test('one 4% roll per 48-second circuit sends the entire family out and back',()=>{
  for(let lap=0;lap<10000;lap++)assert.equal(grassVisit(lap),hash(lap+688)/2**32<.04)
  for(const lap of [12,13,14,106,107]){
    for(let i=0;i<4;i++){
      const {x,y,walk}=duckPose(lap*48000+18000,i)
      assert.equal(walk,+grassVisit(lap))
      assert.equal(x<2800&&y>2400,grassVisit(lap))
      assert.equal(duckPose(lap*48000+46000,i).walk,0)
    }
  }
})

test('duck routes stay outside the swimming lane and round the cove boulders without jumping',()=>{
  const {bounds:[west]}=pools.find(p=>p.name==='Cove lake')
  for(let time=620000;time<=730000;time+=100){
    for(let i=0;i<4;i++){
      const {x,y,angle,walk}=duckPose(time,i)
      const previous=duckPose(time-100,i)
      assert.ok(Number.isFinite(angle))
      assert.ok(Math.hypot(x-previous.x,y-previous.y)<2.5)
      assert.ok(x<west-40&&x>2650&&y>2280&&y<2530)
      assert.ok(Math.hypot(x-2840,y-2425)>55)
      assert.ok(Math.hypot(x-2820,y-2574)>65)
      if(x<2740||x<2800&&y>2410)assert.equal(walk,1)
      if(x>2840)assert.equal(walk,0)
    }
  }
})

test('the southeast lake and meadow draw the family on the same clock as the dock',options,async()=>{
  const snapshot=await snapshotAt({x:2500,y:1980,width:1000,height:900})
  const shore=(t)=>snapshot(t)(2600,2388,200,160)
  assert.ok(!shore(28000).some(Boolean))
  assert.ok(shore(642000).some(Boolean))
  assert.deepEqual(shore(642000),shore(642000))
  assert.notDeepEqual(shore(642000),shore(642300))
  assert.ok(snapshot(28000)(2800,2280,200,184).some(Boolean))
})

test('butterflies fly over the dock approach in dry daylight',options,async()=>{
  const snapshot=await snapshotAt(view)
  const approach=(...args)=>snapshot(...args)(200,1360,600,320)
  const day=approach(epoch)
  assert.ok(day.some(Boolean))
  assert.deepEqual(day,approach(epoch))
  assert.notDeepEqual(day,approach(epoch+500))
  assert.ok(!approach(epoch,1,0).some(Boolean))
  assert.ok(!approach(epoch,0,1).some(Boolean))
})
