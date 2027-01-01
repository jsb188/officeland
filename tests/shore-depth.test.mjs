import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {crownRim,createDepth} from '../extension/shore-depth.js'
import {shadowLight} from '../extension/shore-light.js'
import {fruitCrown,fruitTrees} from '../extension/fruit-trees.js'
import {entrySpot} from '../extension/wild-paths.js'
import {createGround} from '../extension/village-ground.js'
import {createBeach} from '../extension/beach-scene.js'
import {beachBeds,beachChairs,beachTables,parasols} from '../extension/beach.js'
import {createCast} from '../extension/wildlings.js'

const art=name=>readFileSync(new URL('../extension/shore/'+name,import.meta.url))
const map=JSON.parse(art('sprites.json'))
const {trees}=map
const day={hour:12,night:0,clouds:0}

test('depth follows the crown even at a cropped map edge and leaves picking spots clear',()=>{
  for(const tree of trees){
    const {cx,cy,rx,ry}=tree
    assert.ok(rx>0&&ry>0)
    const inset=(u,v)=>crownRim(tree,{x:cx+rx*u,y:cy+ry*v})
    assert.ok(inset(0,0).dx===0&&inset(0,0).dy===0)
    assert.ok(inset(0,-1).dy===0)
    assert.ok(inset(0,.95).dy<inset(0,.8).dy)
    assert.ok(inset(-.9,0).dx>0&&inset(.9,0).dx<0)
    assert.equal(inset(0,1.2),null)
  }
  for(const p of fruitTrees)assert.equal(crownRim(fruitCrown(trees,p.tree),p),null,p.kind+' '+p.tree)
  for(const team of ['codex','claude']){
    const rim=crownRim(trees[4],entrySpot(team))
    assert.equal(Math.hypot(rim.dx,rim.dy),0)
  }
})

test('shadows follow the light and soften at night and under cloud cover',()=>{
  const noon=shadowLight(day)
  assert.ok(shadowLight({...day,hour:8}).lean<noon.lean)
  assert.ok(shadowLight({...day,hour:16}).lean>noon.lean)
  assert.ok(shadowLight({...day,night:1}).strength<noon.strength)
  assert.ok(shadowLight({...day,clouds:1}).strength<noon.strength)
})

// Use the poster renderer for pixel checks when the art tools are installed.
const require=createRequire(import.meta.url)
let canvas
try{canvas=require('@napi-rs/canvas')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
test('the same cutout and shade survive the daylight and night fill passes',
  {skip:!canvas&&'requires @napi-rs/canvas'},async t=>{
    globalThis.OffscreenCanvas=class {constructor(w,h){return canvas.createCanvas(w,h)}}
    globalThis.Path2D=canvas.Path2D
    t.after(()=>{delete globalThis.OffscreenCanvas;delete globalThis.Path2D})
    const atlas=await canvas.loadImage(art('trees.png'))
    const ground=createGround(await canvas.loadImage(art('village-bath.webp')))
    const depth=createDepth(map,atlas,ground)
    const at=depth(1000,shadowLight(day))
    function sample(x,y,height,layer){
      const mask=at({x,y},x-94.5,y-94.5,189)[layer]
      return mask?.getContext('2d').getImageData(95,95-height,1,1).data[3]??0
    }
    assert.ok(sample(420,756,10,'shade')>240)
    assert.equal(sample(420,756,50,'shade'),0)
    assert.equal(sample(420,790,10,'shade'),0)
    assert.ok(sample(3519,813,10,'cover')>240) // bush below the café
    assert.ok(sample(786,1490,10,'cover')>240) // fern by the fishing trail
    assert.equal(sample(764,1490,10,'cover'),0) // paved part of that trail
    assert.ok(sample(988,1179,0,'cover')>240) // fallen log
    assert.equal(sample(988,1179,40,'shade'),0)
    assert.ok(sample(2282,1250,30,'cover')>240) // shrine
    assert.equal(sample(2282,1310,30,'cover'),0)
    assert.equal(sample(1505,1228,3,'cover'),0) // above the bridge deck

    const beach=createBeach(await canvas.loadImage(art('village-roofs.webp')))
    const masks=createDepth(map,atlas,{...beach,foreground:beach.poles,paving:[]})(1000,shadowLight(day))
    function alpha(p,h,layer){
      const canvas=masks(p,p.x-94,p.y-94,189)[layer]
      return canvas?.getContext('2d').getImageData(94,94-h,1,1).data[3]??0
    }
    for(const p of [...beachChairs,...beachBeds]){
      assert.equal(alpha(p,15,'cover'),0,'the occupant stays above the seat')
      assert.ok(alpha({...p,y:p.y-5},10,'cover')>180,'the same seat hides a passer-by')
    }
    for(const p of beachTables)assert.ok(alpha({...p,y:p.y-10},3,'cover')>180)
    for(const p of parasols){
      assert.ok(alpha({x:p.x+14,y:p.y-24},37,'cover')>180,'behind the canopy')
      assert.ok(alpha({x:p.x+20,y:p.y+15},28,'shade')>180,'beneath the canopy')
    }
    assert.ok(alpha(beachChairs[1],21,'shade')>180,'shade falls on the sitter')

    const draw=createCast(),c=canvas.createCanvas(180,180).getContext('2d')
    function body(x,y,sky,lighting=shadowLight(sky)){
      const person={team:'codex',index:3,seed:1234,x,y,pose:'walk',dir:'right',elapsed:213}
      const view={x:x-90,y:y-110,width:180,height:180}
      c.setTransform(1,0,0,1,-view.x,-view.y)
      c.clearRect(view.x,view.y,180,180)
      const fill=draw(c,[person],view,sky,null,depth(1000,lighting))
      fill()
      return c.getImageData(90,80,1,1).data
    }
    for(const sky of [day,{...day,night:1,hour:23}]){
      assert.equal(body(420,652,sky)[3],0)
      assert.ok(body(2565,519,sky)[3]<8) // filtered glass in the lamp
      assert.equal(body(2565,557,sky)[3],255)
      const lit=body(460,740,sky,{...shadowLight(sky),strength:0})
      const shaded=body(460,740,sky)
      assert.equal(shaded[3],lit[3])
      assert.ok(shaded[1]<lit[1])
    }
  })
