import test from 'node:test'
import assert from 'node:assert/strict'
import {drawTrees,fallingLeaf,treePose} from '../extension/breeze.js'

const time=1798679417423
const tree={x:100,y:40,w:200,h:200,sx:250,sy:500}

test('crowns move gently and return to the same pose at the same timestamp',()=>{
  const first=treePose(tree,time)
  let maxDrift=0,previous=first,swings=0
  for(let i=1;i<=1800;i++){
    const pose=treePose(tree,time+i*1000/30)
    maxDrift=Math.max(maxDrift,Math.hypot(pose.dx,pose.dy))
    assert.ok(Math.abs(pose.angle)<Math.PI/180) // less than one degree
    assert.ok(Math.hypot(pose.dx-previous.dx,pose.dy-previous.dy)<.26)
    if(previous.dx<0&&pose.dx>=0)swings++
    previous=pose
  }
  assert.ok(maxDrift>3.8 && maxDrift<4.3)
  assert.ok(swings>=14&&swings<=15)
  assert.notDeepEqual(treePose({...tree,x:400},time),first)
  assert.deepEqual(treePose(tree,time),first)
})

test('leaf releases are occasional, varied by branch and shared across tabs',()=>{
  const starts=[]
  const palettes=new Set()
  let previous,frames=0
  for(let i=0;i<30*180;i++){
    const now=time+i*1000/30
    const p=fallingLeaf(tree,now)
    if(p){
      frames++
      assert.deepEqual(fallingLeaf({...tree},now),p)
      assert.ok(p.opacity>0&&p.opacity<1)
      if(!previous){
        starts.push(p.x)
        palettes.add(p.palette.front)
        assert.ok(p.opacity<.06)
        assert.ok(p.x>tree.x&&p.x<tree.x+tree.w&&p.y>tree.y&&p.y<tree.y+tree.h)
        assert.notDeepEqual(fallingLeaf({...tree,x:420},now),p)
      }else{
        assert.deepEqual(p.palette,previous.palette)
        assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y)<3)
        assert.ok(Math.abs(p.angle-previous.angle)<.1)
      }
    }else if(previous){
      assert.ok(previous.opacity<.04)
      assert.ok(previous.y>tree.y+tree.h)
    }
    previous=p
  }
  assert.ok(starts.length>=5&&starts.length<=7)
  assert.equal(new Set(starts).size,starts.length)
  assert.equal(palettes.size,3)
  assert.ok(frames>30*24&&frames<30*50)
})

test('a tumbling leaf shows the two sides of its chosen palette',()=>{
  const view={x:0,y:0,width:500,height:500}
  const c=Object.fromEntries(['save','translate','rotate','scale','beginPath','moveTo','quadraticCurveTo',
    'fill','stroke','restore','drawImage'].map(op=>[op,()=>{}]))
  const colors=new Set()
  for(let t=time;t<time+300_000;t+=250){
    const leaf=fallingLeaf(tree,t)
    if(!leaf)continue
    c.fillStyle=null
    drawTrees(c,{},[tree],t,view)
    assert.equal(c.fillStyle,leaf.roll<0?leaf.palette.back:leaf.palette.front)
    colors.add(c.fillStyle)
  }
  assert.equal(colors.size,6)
})

test('a drifting leaf is still painted after its tree leaves the viewport',()=>{
  let now=time,p
  while(now<time+70_000){
    p=fallingLeaf(tree,now)
    if(p&&p.y>tree.y+tree.h+24)break
    now+=100
  }
  assert.ok(p&&p.y>tree.y+tree.h+24)
  const calls=[]
  const c=Object.fromEntries(['save','translate','rotate','scale','beginPath','moveTo','quadraticCurveTo',
    'fill','stroke','restore','drawImage'].map(op=>[op,(...args)=>calls.push([op,...args])]))
  const view={x:p.x-10,y:p.y-10,width:20,height:20}
  drawTrees(c,{},[tree],now,view)
  assert.ok(!calls.some(([op])=>op==='drawImage'))
  assert.deepEqual(calls[1],['translate',p.x,p.y])
  assert.ok(calls.some(([op])=>op==='fill'))
  assert.deepEqual(calls.at(-1),['restore'])
  calls.length=0
  drawTrees(c,{},[tree],now,{...view,x:600})
  assert.equal(calls.length,0)
})

test('drawing keeps the original atlas crop and skips only fully offscreen trees',()=>{
  const atlas={},calls=[]
  const c=Object.fromEntries(['save','translate','rotate','drawImage','restore'].map(op=>
    [op,(...args)=>calls.push([op,...args])]))
  drawTrees(c,atlas,[tree,{...tree,x:600}],time,{x:301,y:40,width:90,height:100})
  assert.deepEqual(calls.map(call=>call[0]),['save','translate','rotate','drawImage','restore'])
  assert.deepEqual(calls[3].slice(1,6),[atlas,250,500,200,200])
  assert.deepEqual(calls[3].slice(-2),[200,200])
})
