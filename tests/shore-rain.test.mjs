import test from 'node:test'
import assert from 'node:assert/strict'
import {north} from '../extension/mansion.js'
import {drawRain} from '../extension/shore-rain.js'

const now=1798679417423
const forest={x:300,y:400,width:900,height:520}
function capture(view,time=now,intensity=1,night=0){
  const lines=[],rings=[]
  let x,y
  const c={
    save(){},restore(){},beginPath(){},stroke(){},
    moveTo(a,b){x=a;y=b},
    lineTo(a,b){if(b-y>10)lines.push([x,y,a,b])},
    ellipse(a,b,r){rings.push([a,b,r,this.globalAlpha])}
  }
  drawRain(c,time,view,intensity,night)
  return {lines,rings}
}

test('showers are stable in world space across tabs, pans and changes in light',()=>{
  const inside=([,,x,y])=>x>300&&x<1200&&y>400&&y<920
  const a=capture(forest),b=capture({x:-100,y:0,width:1850,height:1500},now,.4,1)
  assert.ok(a.lines.length>80)
  assert.deepEqual(a.lines.filter(inside),b.lines.filter(inside))
  assert.deepEqual(a,capture(forest))
  assert.equal(a.rings.length,0)
  assert.deepEqual(capture(forest,now,0),{lines:[],rings:[]})
})

test('drops advance down their trails from frame to frame',()=>{
  const {lines}=capture(forest),next=capture(forest,now+33).lines
  let tracked=0
  for(const [x,y,u,v] of lines){
    assert.ok(u<x&&v>y)
    if(next.some(([a,b,p,q])=>q>v&&q-v<23&&p<u&&
      Math.abs((q-b)-(v-y))<1e-6&&Math.abs((p-u)/(q-v)-(u-x)/(v-y))<1e-6))tracked++
  }
  assert.ok(tracked>lines.length*.7)
})

test('rain rings grow and fade at fixed points in both bays',()=>{
  for(const view of [{x:400,y:2500,width:960,height:320},{x:2880,y:1990,width:820,height:510}]){
    const {rings}=capture(view),later=capture(view,now+100).rings
    assert.ok(rings.some(([x,y,r,alpha])=>later.some(([a,b,s,light])=>
      x===a&&y===b&&s>r&&light<alpha)))
  }
})

test('the east lawn receives rainfall without water rings',()=>{
  const view={x:2935,y:north+588,width:387,height:1161}
  for(let i=0;i<5;i++){
    const {lines,rings}=capture(view,now+600*i)
    assert.ok(lines.length>0)
    assert.equal(rings.length,0)
  }
})
