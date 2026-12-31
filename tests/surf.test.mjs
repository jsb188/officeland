import test from 'node:test'
import assert from 'node:assert/strict'
import {drawSurf,runup} from '../extension/surf.js'

const time=1798679417423
const water={image:'water',x:0,y:1440,w:3888,h:1440}
const foam={...water,image:'foam'}
const view={x:0,y:1360,width:1200,height:750}

function render(area,t=time,sky={}){
  const calls=[]
  const c=Object.fromEntries(['save','restore','beginPath','rect','clip','fill','fillRect',
    'stroke','drawImage'].map(op=>
    [op,(...args)=>calls.push([op,...args,c.globalAlpha,c.globalCompositeOperation])]))
  c.globalAlpha=1
  c.globalCompositeOperation='source-over'
  c.createLinearGradient=()=>({addColorStop(){}})
  c.moveTo=c.lineTo=c.quadraticCurveTo=(...coords)=>assert.ok(coords.every(Number.isFinite))
  drawSurf(c,foam,water,t,area,sky)
  return calls
}

test('skip land views and mask the moving crests and reflections with the fixed shoreline',()=>{
  assert.deepEqual(render({...view,y:0}),[])
  const calls=render(view)
  assert.deepEqual(calls[2].slice(0,5),['rect',0,1440,1200,670])
  assert.deepEqual(calls[4],['drawImage','water',0,1440,3888,1440,1,'source-over'])
  assert.ok(calls.some(c=>c[0]==='stroke'))
  assert.ok(calls.some(c=>c[0]==='fill'))
  for(const call of calls.slice(5,-1)){
    assert.equal(call.at(-1),'source-atop')
    assert.ok(call.at(-2)>=0&&call.at(-2)<=1)
  }
  assert.equal(calls.at(-1)[0],'restore')
})

test('the two inlets move independently and time is continuous across pans and reloads',()=>{
  const crests=(area,t)=>render(area,t).filter(c=>c[1]==='foam')
  const both=crests({...view,width:3888})
  assert.equal(both.length,2)
  assert.deepEqual(crests(view),[both[0]])
  assert.deepEqual(crests({...view,x:2750}),[both[1]])
  assert.notEqual(both[0][7],both[1][7])
  assert.notDeepEqual(crests(view,time+1400),[both[0]])
  assert.deepEqual(crests(view,time),[both[0]])
})

test('the surf travels about 3.5 times farther and retreats more slowly than it runs up',()=>{
  const cycle=Array.from({length:361},(_,i)=>runup(i*Math.PI/180))
  const travel=Math.max(...cycle)-Math.min(...cycle)
  assert.ok(travel>41&&travel<44)
  const advancing=cycle.filter((v,i)=>i&&v>cycle[i-1]).length
  assert.ok(advancing>120&&advancing<170)
  assert.ok(Math.abs(cycle[0]-cycle.at(-1))<1e-10)
})

test('rain softens glints without resetting the ripples',()=>{
  const light=sky=>render(view,time,sky).filter(c=>c[0]==='stroke').map(c=>c[1])
  const clear=light({}),rain=light({rain:1,clouds:1})
  assert.equal(clear.length,rain.length)
  assert.ok(Math.max(...rain)<Math.max(...clear)*.6)
  assert.ok(rain.every((value,i)=>value<=clear[i]))
})
