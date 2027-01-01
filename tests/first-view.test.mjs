import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createSnapshot,matchingSky} from '../extension/shore-snapshot.js'
import {createCamera} from '../extension/camera.js'
import {north} from '../extension/mansion.js'
import {weatherAt} from '../extension/shore-weather.js'

const read=f=>readFileSync(new URL('../extension/'+f,import.meta.url),'utf8')
const script=read('first-view.js')
const minute=60_000,noon=new Date(2026,5,1,12).getTime()
const cameraKey='officespace.camera.shore'
const map={width:3888,height:2880,north,scale:.7,storageKey:cameraKey}

function storage(camera){
  const items=new Map(camera?[[cameraKey,JSON.stringify(camera)]]:[])
  return {items,getItem:k=>items.get(k)??null,setItem(k,v){items.set(k,String(v))}}
}
// Run the page's opening script the way a new tab does.
function open(localStorage,{now=noon,width=1600,height=900,density=2,zone=0}={}){
  const style={background:''},events={}
  const page={localStorage,innerWidth:width,innerHeight:height,devicePixelRatio:density,
    addEventListener:(type,listener)=>{events[type]=listener},
    document:{documentElement:{style}},
    Date:class {static now(){return now} getTimezoneOffset(){return zone}}}
  page.window=page
  runInNewContext(script,page)
  // CSS pixels from the corner of the window to the corner of the picture.
  const at=style.background.match(/\) (\S+)px (\S+)px\//)?.slice(1).map(Number)
  return {view:page.firstView,style,events,at,page}
}
// The live camera, with only the browser features it touches.
function live(localStorage,{width=1600,height=900}={}){
  const win={localStorage,innerWidth:width,innerHeight:height,addEventListener(){}}
  const stage={ownerDocument:{defaultView:win},style:{},clientWidth:width,clientHeight:height,addEventListener(){}}
  const camera=createCamera(stage,()=>{},stage,map)
  return {...camera,resize:(w,h)=>camera.view(w,h)}
}
// Stand in for the browser APIs that copy and encode the canvas.
const size={innerWidth:1600,innerHeight:900,devicePixelRatio:2}
function browser(t,localStorage){
  const copies=[]
  const replaced={
    localStorage,...size,
    OffscreenCanvas:class {
      constructor(width,height){copies.push(this);Object.assign(this,{width,height})}
      getContext(){return {drawImage:(...args)=>{this.args=args}}}
      async convertToBlob({type}){return type}
    },
    FileReader:class {readAsDataURL(type){this.result='data:'+type+';base64,AAAA';this.onload()}},
  }
  for(const [name,value] of Object.entries(replaced)){
    const before=Object.getOwnPropertyDescriptor(globalThis,name)
    Object.defineProperty(globalThis,name,{value,configurable:true,writable:true})
    t.after(()=>before?Object.defineProperty(globalThis,name,before):delete globalThis[name])
  }
  return copies
}
const canvas={width:4000,getBoundingClientRect:()=>({left:-90,top:-60,width:2000})}
const settle=()=>new Promise(resolve=>setTimeout(resolve,5))
function tab(localStorage){
  const camera=live(localStorage)
  const picture=createSnapshot(canvas,camera,open(localStorage).view)
  // The opening second belongs to the scene.
  picture(noon-2000)
  return {camera,check:async time=>{picture(time);await settle()}}
}
const record=local=>JSON.parse(local.getItem('officespace.first-view'))

test('the first tab starts plain and the next one opens on a picture of its view',async t=>{
  const local=storage(),copies=browser(t,local)
  assert.equal(open(local).style.background,'')
  await tab(local).check(noon)
  // Two canvas pixels per CSS pixel, cropped to the window.
  assert.deepEqual(copies[0].args.slice(1),[180,120,3200,1800,0,0,1600,900])
  const {style,view}=open(local,{now:noon+minute})
  assert.match(style.background,/url\(data:image\/webp;base64,AAAA\) 0px 0px\/1600px 900px no-repeat fixed/)
  view.hide()
  assert.equal(style.background,'')
})

test('the opening script puts the camera exactly where the scene will',()=>{
  const {width,height}=JSON.parse(read('shore/sprites.json'))
  assert.deepEqual([width,height],[map.width,map.height])
  assert.deepEqual([width,height-north],[3888,5472])
  assert.ok(read('shore.js').includes('const scale=0.70\n'))
  for(const camera of [undefined,{x:1829,y:1011.43},{x:0,y:0},{x:3888,y:2880},{x:'1',y:2},{x:2745,y:1440},
    {x:2240,y:north,scale:.7},{x:2490,y:-1870.25,scale:.758},
    {x:1870,y:1440,scale:.35},{x:2900,y:1800,scale:.875},{x:42,y:17,scale:9},{x:1222,y:1300,scale:-2}]){
    for(const [w,h] of [[1600,900],[1512,861],[3000,1300],[2560,2200],[375,667],[4096,800],[800,4660]]){
      const local=storage(camera)
      const {x,y,scale}=open(local,{width:w,height:h}).view.origin()
      const current=live(local,{width:w,height:h})
      assert.equal(scale,current.scale)
      assert.deepEqual({x,y},current.origin(),JSON.stringify([camera,w,h]))
    }
  }
})

test('a new estate painting invalidates old snapshots without resetting the camera',async t=>{
  const local=storage({x:1920,y:-1375,scale:.8})
  browser(t,local)
  await tab(local).check(noon)
  const original=record(local)
  const key=original.key.split('|').slice(0,3).concat('villa-long-table-forest-garden').join('|')
  local.setItem('officespace.first-view',JSON.stringify({...original,key}))
  const {style,view}=open(local)
  assert.equal(style.background,'')
  assert.deepEqual({...view.origin()},{x:original.x,y:original.y,scale:original.scale})
})

test('a stale picture at the same origin but a different zoom is never shown',async t=>{
  const local=storage({x:0,y:0,scale:.875})
  browser(t,local)
  await tab(local).check(noon)
  assert.equal(record(local).scale,.84)
  assert.ok(open(local).at)
  local.setItem(cameraKey,JSON.stringify({x:0,y:0,scale:.7}))
  assert.equal(open(local).style.background,'')
})

test('the picture lines up with the map in a window of another size',async t=>{
  const shifts=(camera,options)=>{
    const local=storage(camera)
    local.setItem('officespace.first-view',JSON.stringify(record(shot)))
    // Views start on whole world pixels, so allow for half a CSS pixel.
    return open(local,{now:noon+minute,...options}).at?.map(n=>Math.round(n-.01)||0)
  }
  let shot=storage()
  browser(t,shot)
  await tab(shot).check(noon)
  // In the middle of the map the bookmarks bar shifts the view by half.
  assert.deepEqual(shifts(undefined,{height:860}),[0,-20])
  assert.equal(shifts(undefined,{height:940}),undefined)
  assert.deepEqual(shifts(undefined,{width:1200,height:700}),[-200,-100])
  assert.equal(shifts(undefined,{width:1800}),undefined)
  assert.equal(shifts(undefined,{height:1100}),undefined)
  assert.equal(shifts({x:1500,y:1440}),undefined)
  // A shorter window stays pinned to the edge. A taller one needs a new picture.
  const top={x:1944,y:map.north+500}
  shot=storage(top)
  globalThis.localStorage=shot
  await tab(shot).check(noon)
  assert.deepEqual(shifts(top,{height:860}),[0,0])
  assert.equal(shifts(top,{height:940}),undefined)
})

test('settings, the time zone and the sky all have to match',async t=>{
  const sky=matchingSky(noon,{lighting:'auto',weather:'clear'})
  assert.equal(sky.length,576)
  assert.deepEqual([0,2,12,24,36].map(h=>sky[h*12]),['1','1','0','1','0'])
  assert.doesNotMatch(matchingSky(noon,{lighting:'day',weather:'clear'}),/0/)
  const auto=matchingSky(noon,{}),now=weatherAt(noon)
  for(let i=0;i<576;i+=7){
    const next=weatherAt(noon+i*5*minute)
    assert.equal(auto[i]==='1',['night','clouds','rain'].every(k=>Math.abs(next[k]-now[k])<.15))
  }
  const local=storage()
  local.setItem('officespace.shore.weather','clear')
  browser(t,local)
  await tab(local).check(noon)
  const shown=(hours,options)=>open(local,{now:noon+hours*60*minute,...options}).style.background!==''
  assert.deepEqual([-1,.1,12,24,49].map(h=>shown(h)),[false,true,false,true,false])
  assert.ok(!shown(.1,{zone:180}))
  for(const [key,value] of [['officespace.shore.lighting','night'],['officespace.shore.weather','rain']]){
    const before=local.getItem(key)
    local.setItem(key,value)
    assert.ok(!shown(.1),key)
    before===null?local.items.delete(key):local.setItem(key,before)
  }
  assert.ok(shown(.1))
})

test('a tab only pictures the view that the next tab will open on',async t=>{
  const local=storage(),copies=browser(t,local)
  const first=tab(local)
  await first.check(noon-1500)
  assert.equal(copies.length,0)
  await first.check(noon)
  await first.check(noon+2*minute)
  assert.equal(copies.length,1)
  await first.check(noon+11*minute)
  assert.equal(copies.length,2)
  // Another tab moved. This one still shows the old view, so it steps back.
  const second=tab(local)
  second.camera.center(2300,1700)
  await first.check(noon+22*minute)
  assert.equal(copies.length,2)
  await second.check(noon+22*minute)
  assert.equal(copies.length,3)
  assert.deepEqual(open(local,{now:noon+23*minute}).at.map(Math.abs),[0,0])
  // A wider window pushes this camera off the edge of the map and leaves
  // it there. New tabs still open on the saved position.
  second.camera.center(3888,1440)
  await second.check(noon+24*minute)
  assert.equal(copies.length,4)
  second.camera.resize(2200,900)
  second.camera.resize(1600,900)
  await second.check(noon+40*minute)
  assert.equal(copies.length,4)
})

test('the picture never outlives a scene that fails to start',async t=>{
  const local=storage()
  browser(t,local)
  await tab(local).check(noon)
  for(const type of ['error','unhandledrejection']){
    const {style,events}=open(local)
    assert.notEqual(style.background,'')
    events[type]()
    assert.equal(style.background,'',type)
  }
})

test('damaged, blocked or full storage never stops the scene',async t=>{
  const local=storage()
  for(const bad of ['nonsense','null','{}','{"key":1}','7']){
    local.setItem('officespace.first-view',bad)
    assert.equal(open(local).style.background,'')
  }
  // A record from another version must not break the paint loop either.
  const {view}=open(storage())
  assert.ok(!view.current({key:view.key()},noon))
  const blocked={getItem(){throw new Error('blocked')},setItem(){throw new Error('full')}}
  assert.equal(open(blocked).style.background,'')
  browser(t,blocked)
  await tab(blocked).check(noon)
  assert.doesNotThrow(()=>createSnapshot(canvas,live(local),null)(noon))
})
