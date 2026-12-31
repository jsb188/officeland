import test from 'node:test'
import assert from 'node:assert/strict'
import {drawPerson,drawPortrait} from '../extension/people.js'
import {identity,teams,residents} from '../extension/world.js'

// Record the geometry passed to the canvas. Running these tests doesn't
// require a browser or the optional native renderer used for the posters.
globalThis.Path2D=class {constructor(path){this.path=path}}
function drawing(w,portrait=false){
  const marks=[]
  const record=op=>(...args)=>marks.push([op,...args])
  const gradient=op=>(...args)=>{
    marks.push([op,...args])
    return {addColorStop:record('stop')}
  }
  const paint=style=>typeof style==='string'?style:'gradient'
  let depth=0
  const c={
    save(){depth++},
    restore(){assert.ok(--depth>=0)},
    beginPath(){},clip(){},
    translate:record('move'),rotate:record('rotate'),scale:record('scale'),
    moveTo:record('start'),lineTo:record('end'),ellipse:record('ellipse'),
    createLinearGradient:gradient('linear'),createRadialGradient:gradient('radial'),
    fill(d){marks.push(['fill',d?.path||'',paint(this.fillStyle)])},
    stroke(d){marks.push(['stroke',d?.path||'',paint(this.strokeStyle),this.lineWidth])}
  }
  if(portrait)drawPortrait(c,w)
  else drawPerson(c,w)
  assert.equal(depth,0)
  assert.deepEqual(marks[0],['move',w.x,w.y])
  assert.ok(marks.length>20)
  assert.ok(marks.every(args=>args.every(x=>typeof x==='string'||Number.isFinite(x))))
  for(const [op,t,color] of marks)if(op==='stop'){
    assert.ok(t>=0&&t<=1)
    assert.match(color,/^#[0-9a-f]{6}([0-9a-f]{2})?$/i)
  }
  return marks
}
const worker={...identity('claude',1),time:345617,x:332,y:394}
test('portrait artwork is stable per resident across animations and lighting changes',()=>{
  const pictures=new Set()
  for(const team of teams)for(let i=0;i<residents;i++){
    const w={...worker,...identity(team,i)}
    const portrait=drawing(w,true)
    pictures.add(JSON.stringify(portrait))
    const updated={...w,pose:'walk',dir:'up',away:true,time:w.time+700,night:1,light:.1}
    assert.deepEqual(drawing(updated,true),portrait)
  }
  assert.equal(pictures.size,teams.length*residents)
})
test('all twenty seated back views remain distinct in reflected screen light',()=>{
  const views=new Set()
  for(const team of teams)for(let i=0;i<residents;i++){
    const still=drawing({...worker,team,index:i,seed:0,pose:'work',dir:'up',desk:true,
      time:43000-i*712,night:1})
    assert.ok(still.some(([op])=>op==='radial'))
    views.add(JSON.stringify(still))
  }
  assert.equal(views.size,teams.length*residents)
})
test('walks, working poses and breaks animate from the shared timestamp',()=>{
  for(const pose of ['idle','sit','coffee','cheer','walk','lift','sleep','read','think','work','approval']){
    const w={...worker,pose,dir:'up',desk:pose==='work'||pose==='approval'}
    const frame=drawing(w)
    assert.deepEqual(frame,drawing({...w}))
    assert.notDeepEqual(frame,drawing({...w,time:w.time+343}),pose)
  }
})
test('the two desk diagonals and straight-on view have distinct silhouettes',()=>{
  const desk={...worker,pose:'work',desk:true}
  const right=drawing({...desk,dir:'right'})
  const left=drawing({...desk,dir:'left'})
  const up=drawing({...desk,dir:'up'})
  assert.notDeepEqual(left,right)
  assert.notDeepEqual(up,left)
  assert.notDeepEqual(up,right)
  assert.notDeepEqual(up,drawing({...desk,dir:'up',night:1}))
  assert.notDeepEqual(up,drawing({...desk,dir:'up',light:1}))
})
