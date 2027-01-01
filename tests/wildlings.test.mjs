import test from 'node:test'
import assert from 'node:assert/strict'
import {wildlings} from '../scripts/wild-gallery.mjs'
import {readFileSync} from 'node:fs'
import {initial} from '../extension/wild-routine.js'
import {harvest,drawFruit} from '../extension/fruit-art.js'
import {drawWildling,poseLabels,residentNames,wildHeight,createCast} from '../extension/wildlings.js'

// Record paths so the motion and cache tests work without a native canvas.
globalThis.Path2D=class {constructor(d){this.d=d}}
function surface(){
  const ops=[]
  let depth=0
  const record=op=>(...args)=>{
    for(const v of args)if(typeof v!=='string')assert.ok(Number.isFinite(v),op)
    ops.push([op,...args])
  }
  const ctx={
    globalAlpha:1,
    save(){depth++},
    restore(){assert.ok(--depth>=0)},
    beginPath(){},closePath(){},clip(){},
    fill(p){ops.push(['fill',p?.d,this.fillStyle])},
    stroke(p){ops.push(['stroke',p?.d,this.strokeStyle,this.lineWidth])},
    createLinearGradient(){return {addColorStop:record('stop')}},
    drawImage(tile,...args){record('drawImage')(...args)},
    ops,balanced(){assert.equal(depth,0)},
  }
  for(const op of ['translate','rotate','scale','transform','lineTo','moveTo','quadraticCurveTo',
    'bezierCurveTo','ellipse','arc','clearRect'])ctx[op]=record(op)
  return ctx
}
function draw(w){
  const ctx=surface()
  drawWildling(ctx,w,5,8)
  ctx.balanced()
  return JSON.stringify(ctx.ops)
}
const cast=initial().workers

test('the twenty residents have unique names and designs at the enlarged map size',()=>{
  assert.ok(Math.abs(wildHeight-54*1.25*.93)<1e-9)
  assert.equal(new Set(cast.map(w=>residentNames[w.team][w.index])).size,20)
  assert.equal(new Set(cast.map(w=>draw({...w,pose:'walk',seed:0}))).size,20)
})
test('all twenty-four poses animate deterministically on every body',()=>{
  assert.equal(Object.keys(poseLabels).length,24)
  for(const w of cast){
    const poses=new Set()
    for(const pose of Object.keys(poseLabels)){
      const actor={...w,pose,elapsed:1040}
      const shot=draw(actor)
      assert.equal(draw({...actor}),shot)
      assert.notEqual(draw({...actor,elapsed:755}),shot,pose)
      poses.add(shot)
    }
    assert.equal(poses.size,24)
  }
})

test('each fruit ripens from green to a distinct inked silhouette and changes with each bite',()=>{
  const fruit=(kind,bites,ripeness)=>{
    const c=surface()
    drawFruit(c,kind,0,0,1,bites,ripeness)
    c.balanced()
    return JSON.stringify(c.ops)
  }
  const ripe=new Set()
  for(const kind of ['apple','peach','pear']){
    const whole=fruit(kind,0)
    assert.equal(whole,fruit(kind,0,1))
    assert.equal(new Set([0,.5,1].map(u=>fruit(kind,0,u))).size,3)
    assert.equal(new Set([0,1,2].map(n=>fruit(kind,n))).size,3)
    ripe.add(whole)
  }
  assert.equal(ripe.size,3)
  const c=surface()
  drawFruit(c,'pear',10,18,1,0,1,true)
  assert.deepEqual(c.ops.find(([op])=>op==='scale'),['scale',-1/3,1/3])
  c.balanced()
})
test('all residents pluck once at the branch and finish eating without replaying',()=>{
  for(const w of cast){
    const shot=(elapsed,showBranch=false)=>JSON.parse(draw({...w,pose:'harvest',elapsed,
      dir:w.index%2?'left':'right',fruit:'apple',showBranch}))
    const count=ops=>ops.filter(([op,,color])=>op==='fill'&&color==='#ef6040').length
    assert.equal(count(shot(harvest.pluck-1)),0)
    assert.equal(count(shot(harvest.pluck-1,true)),1)
    const peak=shot(harvest.pluck)
    assert.equal(count(peak),1)
    assert.equal(count(shot(harvest.pluck,true)),1)
    const scale=peak.find(([op])=>op==='scale')
    assert.ok(peak.some(([op,x,y])=>op==='translate'&&
      Math.abs(x*Math.abs(scale[1])-harvest.x)<1e-8&&Math.abs(y*scale[2]-harvest.y)<1e-8))
    assert.equal(count(shot(4800)),1)
    assert.equal(count(shot(6100)),1)
    assert.equal(count(shot(harvest.duration-1)),0)
    assert.equal(count(shot(harvest.duration+harvest.pluck)),0)
  }
})
test('the elbow can bend but neither arm segment stretches during a pose',()=>{
  for(const w of [cast[0],cast[13]]){
    for(const pose of Object.keys(poseLabels)){
      for(let elapsed=0;elapsed<6600;elapsed+=83){
        const {ops}=surfaceFor(w,pose,elapsed)
        let arms=0
        for(let i=4;i<ops.length;i++){
          const [op,,,width]=ops[i]
          if(op!=='stroke'||width!==8||ops[i-2][0]!=='quadraticCurveTo')continue
          const [,sx,sy]=ops[i-4], [,ex,ey]=ops[i-2], [,fx,fy]=ops[i-1]
          assert.ok(Math.abs(Math.hypot(ex-sx,ey-sy)-22)<1e-6,pose+' upper arm')
          assert.ok(Math.abs(Math.hypot(fx-ex,fy-ey)-22)<1e-6,pose+' forearm')
          arms++
        }
        assert.equal(arms,pose==='sleep'?0:2,pose)
      }
    }
  }
  function surfaceFor(w,pose,elapsed){
    const ctx=surface()
    drawWildling(ctx,{...w,pose,elapsed},0,0)
    return ctx
  }
})
test('the laptop opens on arrival in each working pose and faces the worker',()=>{
  for(const pose of ['sitCode','bellyCode','sitThink','bellyThink']){
    const drawing=elapsed=>JSON.parse(draw({...cast[0],pose,elapsed}))
    assert.ok(!drawing(0).some(([op])=>op==='transform'))
    const open=drawing(1200).find(([op])=>op==='transform')
    assert.ok(open[4]>0)
  }
})
test('seated workers can use a raised laptop at a desk while keeping the same typing rhythm',()=>{
  for(const pose of ['sitCode','sitThink']){
    const actor={...cast[3],pose,elapsed:1520}
    const desk={...actor,desk:true}
    const shot=draw(desk)
    assert.notEqual(shot,draw(actor))
    assert.ok(JSON.parse(shot).some(([op,x,y])=>op==='translate'&&x===18&&y<0))
    assert.equal(shot,draw({...desk,postureStart:1390}))
    assert.notEqual(shot,draw({...desk,elapsed:1720}))
  }
})
test('beach poses fit the furniture without carrying another chair or sleeping mat',()=>{
  for(const pose of ['sitCode','sitThink','lounge','sleep','coffee']){
    const actor={...cast[2],pose,elapsed:1420}
    const beach={...actor,seat:pose==='sleep'?'beachBed':'beachChair'}
    assert.notEqual(draw(beach),draw(actor))
    assert.notEqual(draw(beach),draw({...beach,elapsed:1720}))
    if(pose==='lounge')assert.ok(!draw(beach).includes('#c96546'))
    if(pose.startsWith('sit'))assert.ok(JSON.parse(draw(beach)).some(([op])=>op==='transform'))
  }
})
test('only visible sprites are rasterized, reused for the light pass and updated on a pose change',t=>{
  const buffers=[]
  globalThis.OffscreenCanvas=class {
    constructor(width,height){
      assert.ok(Number.isInteger(width)&&Number.isInteger(height))
      this.ctx=surface()
      buffers.push(this.ctx)
    }
    getContext(){return this.ctx}
  }
  t.after(()=>delete globalThis.OffscreenCanvas)
  const paint=createCast(),ctx=surface()
  const actor={...cast[0],x:5,y:8,pose:'sitCode',elapsed:1040,dir:'right'}
  const other={...actor,index:1,x:1000}
  const frame=()=>paint(ctx,[actor,other],{x:0,y:0,width:100,height:100},{night:1})()
  frame()
  assert.equal(buffers.length,1)
  const redraws=()=>buffers[0].ops.filter(op=>op[0]==='clearRect').length
  assert.equal(redraws(),1)
  assert.equal(ctx.ops.filter(op=>op[0]==='drawImage').length,2)
  const [,x,y,width,height]=ctx.ops.find(op=>op[0]==='drawImage')
  assert.deepEqual([x+width/2,y+height/2],[actor.x,actor.y])
  actor.elapsed+=2
  frame()
  assert.equal(redraws(),1)
  actor.pose='sitThink'
  frame()
  assert.equal(redraws(),2)
  actor.elapsed+=100
  frame()
  assert.equal(redraws(),3)
  actor.desk=true
  frame()
  assert.equal(redraws(),4)
  actor.desk=false
  frame()
  actor.seat='beachChair'
  frame()
  assert.equal(redraws(),6)
  ctx.ops.length=0
  actor.pose='soak'
  actor.seat=undefined
  frame()
  // All the ripples live in the animated sprite. No dry-ground shadow.
  assert.deepEqual(ctx.ops.map(([op])=>op),['drawImage','drawImage'])
  actor.pose='harvest'
  actor.fruit='pear'
  actor.elapsed=harvest.pluck-1
  frame()
  const before=redraws()
  actor.elapsed++
  frame()
  assert.equal(redraws(),before+1)
  actor.fruit='peach'
  frame()
  assert.equal(redraws(),before+2)
  ctx.balanced()
})
test('the standalone motion gallery embeds the same sprites as the new tab',()=>{
  const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
  const html=wildlings
  const {imports}=JSON.parse(html.match(/<script type="importmap">(.+?)<\/script>/)[1])
  for(const file of ['wildlings.js','wild-heads.js','fruit-art.js']){
    const data=imports['office/'+file]
    assert.equal(Buffer.from(data.split(',')[1],'base64').toString(),
      read('extension/'+file).replaceAll("from './","from 'office/"))
  }
})
