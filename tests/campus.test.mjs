import test from 'node:test'
import assert from 'node:assert/strict'
import {rainGarden} from '../scripts/preview.mjs'
import {readFileSync} from 'node:fs'
import {setImmediate} from 'node:timers/promises'
import {currentLayout,desk,frame,initial,reconcile,teams} from '../extension/world.js'
import {bounds,names,places,doors,tiles,tileWidth,tileHeight} from '../extension/site.js'
import {at,journey,lanes} from '../extension/paths.js'
import {createAtlas,terrain} from '../extension/atlas.js'
import {lightAt,outside} from '../extension/climate.js'
import {createLandscape,nightAt,visibleWorkers} from '../extension/scene.js'
import {waterArea} from '../extension/water.js'

const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const campus={x:-bounds.x,y:-bounds.y,width:2*bounds.x,height:2*bounds.y}
const studio={x:-720,y:-450,width:1440,height:900}

test('migration from the detached offices keeps active residents and guests but retires old walks',()=>{
  const agents=teams.flatMap(team=>Array.from({length:13},(_,i)=>({id:String(i),team,activity:'coding'})))
  const old={...reconcile(initial(),agents,1000),layout:5,revision:84,connected:true}
  old.workers.push({team:'codex',index:13,dest:'door',motion:{end:3000}})
  const next=currentLayout(old)
  assert.equal(next.layout,initial().layout)
  assert.equal(next.revision,84)
  assert.equal(next.connected,true)
  assert.equal(currentLayout(next),next)
  assert.ok(next.workers.every(w=>!w.motion))
  const workers=frame(next,1500)
  assert.equal(workers.length,agents.length)
  assert.equal(new Set(workers.map(w=>[w.x,w.y].join(','))).size,agents.length)
  for(const w of workers){
    assert.equal(w.agent.id,String(w.index))
    assert.equal(w.agent.team,w.team)
    assert.equal(w.pose,'work')
    assert.deepEqual([w.x,w.y],desk(w.team,w.index))
  }
})

test('local time fades at dawn and dusk and respects fixed lighting modes',()=>{
  const time=(h,m=0)=>new Date(2026,5,1,h,m).getTime()
  for(const [h,m,expected] of [[5,30,1],[6,15,.5],[7,0,0],[12,0,0],[17,0,0],[18,0,.5],[19,0,1]]){
    assert.equal(nightAt(time(h,m),'auto'),expected)
  }
  assert.equal(nightAt(time(12),'night'),1)
  assert.equal(nightAt(time(22),'day'),0)
})

test('rain softens sunlight while the north studio lantern casts a local glow at night',()=>{
  const [x,y]=at('studio',348,44)
  const sun=lightAt(x,y,0,false)
  assert.ok(sun>lightAt(x,y,0,true))
  assert.equal(lightAt(x,y,1,true),1)
  assert.equal(lightAt(x,y,1,false),1)
  const nearby=lightAt(x,y+75,1,false)
  assert.ok(nearby>0&&nearby<1)
  assert.equal(lightAt(0,0,1,false),0)
  assert.equal(lightAt(x,y,.5,false),(sun+1)/2)
  for(const [u,v] of Object.values(places)){
    for(const night of [0,.5,1]){
      const intensity=lightAt(u,v,night,false)
      assert.ok(intensity>=0&&intensity<=1)
    }
  }
})

test('the tile grid covers the whole campus, including the four edge retreats',()=>{
  const all=[...tiles(campus)]
  assert.equal(all.length,25)
  assert.equal(new Set(all.map(t=>t.id)).size,all.length)
  assert.equal(all.length*tileWidth*tileHeight,campus.width*campus.height)
  for(const {left,top,id} of all){
    // A viewport exactly aligned to a tile must exclude all adjoining edges.
    const view={x:left,y:top,width:tileWidth,height:tileHeight}
    assert.deepEqual([...tiles(view)],[{left,top,id}])
  }
  assert.equal(Object.keys(places).length,16)
  assert.deepEqual(new Set(Object.keys(names)),new Set(Object.keys(places)))
  for(const [id,[x,y]] of Object.entries(places)){
    assert.equal([...tiles({x,y,width:1,height:1})].length,1,id)
  }
  assert.deepEqual([...tiles(studio)].map(t=>t.id),['tile-22'])
  assert.equal([...tiles(studio,110)].length,3)
})

test('forest tiles provide Retina detail in the same world space as the original rooms',()=>{
  for(const {left,top,id} of tiles(campus)){
    const file=read('extension/tiles/'+id+'.webp')
    // The extended WebP header stores pixel dimensions minus one.
    assert.equal(file.toString('ascii',12,16),'VP8X')
    const width=file.readUIntLE(24,3)+1,height=file.readUIntLE(27,3)+1
    const outer=left===campus.x||top===campus.y||left+tileWidth===bounds.x||top+tileHeight===bounds.y
    const density=outer?2:id==='tile-22'?1:1.5
    assert.deepEqual([width,height],[density*tileWidth,density*tileHeight],id)
    const image={width,height}
    const calls=[]
    terrain({drawImage:(...args)=>calls.push(args)},new Map([[id,image]]),campus)
    assert.deepEqual(calls,[[image,left,top,tileWidth,tileHeight]])
  }
})

test('both manifest entry points start the same local office with the same extension key',()=>{
  const root=JSON.parse(read('manifest.json'))
  const nested=JSON.parse(read('extension/manifest.json'))
  assert.equal(root.manifest_version,3)
  assert.ok(root.key)
  assert.equal(nested.key,root.key)
  assert.equal(nested.version,root.version)
  assert.deepEqual(nested.permissions,root.permissions)
  const files=m=>[m.background.service_worker,m.chrome_url_overrides.newtab,...Object.values(m.icons)]
  assert.deepEqual(files(root),files(nested).map(s=>'extension/'+s))
  for(const file of [...files(root),'extension/main.js','extension/office.css','extension/visitor.png']){
    assert.ok(read(file).length>0,file)
  }
})

test('offline preview embeds every painting, both overview levels and the visitor artwork',()=>{
  const html=rainGarden
  assert.doesNotMatch(html,/<link rel="preload"|<script[^>]+src=/)
  for(const id of ['overview','fallback',...[...tiles(campus)].map(t=>t.id)]){
    const bytes=read('extension/tiles/'+id+'.webp')
    assert.equal(bytes.toString('ascii',0,4),'RIFF',id)
    assert.equal(bytes.toString('ascii',8,12),'WEBP',id)
    assert.ok(html.includes('"'+id+'":"data:image/webp;base64,'+bytes.toString('base64')+'"'),id)
  }
  assert.ok(html.includes('data:image/png;base64,'+read('extension/visitor.png').toString('base64')))
})

// Stand in for browser decoding so a pan can finish before an old request.
function mockImages(t,decode){
  const original=globalThis.Image
  const requests=[]
  globalThis.Image=class {
    async decode(){
      requests.push(this.src)
      await decode(this.src)
    }
  }
  t.after(()=>{
    if(original===undefined)delete globalThis.Image
    else globalThis.Image=original
  })
  return requests
}

test('panning evicts distant tiles, coalesces requests and ignores late decodes',async t=>{
  let release
  const pending=new Promise(resolve=>{release=resolve})
  const requests=mockImages(t,src=>src==='tiles/tile-21.webp'?pending:null)
  let paints=0
  const atlas=createAtlas(null,()=>paints++)
  await atlas.start(studio)
  assert.ok(atlas.ready.has('tile-22'))
  const west={...studio,x:studio.x-tileWidth}
  const east={...studio,x:studio.x+tileWidth}
  atlas.show(west,0)
  atlas.show(west,0)
  assert.equal(requests.filter(src=>src==='tiles/tile-21.webp').length,1)
  assert.ok(!atlas.ready.has('tile-22'))
  atlas.show(east,0)
  await setImmediate()
  assert.deepEqual(new Set(atlas.ready.keys()),new Set(['overview','visitor','tile-23']))
  const before=paints
  release()
  await setImmediate()
  assert.equal(paints,before)
  assert.ok(!atlas.ready.has('tile-21'))
  atlas.show(west,0)
  await setImmediate()
  assert.ok(atlas.ready.has('tile-21'))
  assert.ok(paints>before)
})

test('fallback stays visible across jumps and missing tiles without repeated decode attempts',async t=>{
  t.mock.method(console,'warn',()=>{})
  const requests=mockImages(t,src=>{
    if(src==='missing-map'||src==='missing-tile')throw Error('decode failed')
  })
  const atlas=createAtlas({overview:'missing-map',fallback:'small-map','tile-22':'missing-tile'},()=>{})
  await atlas.start(studio)
  const draws=[]
  const c={save(){},restore(){},translate(){},scale(){},drawImage(image,...args){draws.push([image.src,...args])}}
  const underlay=['small-map',campus.x,campus.y,campus.width,campus.height]
  atlas.show(studio,0)
  terrain(c,atlas.ready,studio)
  assert.deepEqual(draws,[underlay])
  assert.equal(requests.filter(src=>src==='missing-tile').length,1)
  const east={...studio,x:studio.x+tileWidth}
  atlas.show(east,0)
  draws.length=0
  terrain(c,atlas.ready,east)
  assert.deepEqual(draws,[underlay])
  await setImmediate()
  draws.length=0
  terrain(c,atlas.ready,east)
  // Once the entire view has detail, the fallback isn't drawn underneath it.
  assert.deepEqual(draws,[['tiles/tile-23.webp',tileWidth/2,-tileHeight/2,tileWidth,tileHeight]])
})

test('when both overviews fail startup requires all visible tiles',async t=>{
  t.mock.method(console,'warn',()=>{})
  const view={...studio,x:0}
  mockImages(t,src=>{
    if(src.includes('overview')||src.includes('fallback')||src==='missing')throw Error('decode failed')
  })
  const atlas=createAtlas(null,()=>{})
  await atlas.start(view)
  for(const {id} of tiles(view))assert.ok(atlas.ready.has(id),id)
  const broken=createAtlas({'tile-23':'missing'},()=>{})
  await assert.rejects(broken.start(view),/Missing starter artwork/)
})

test('an off-center startup decodes both sides of a tile boundary before reveal',async t=>{
  let release
  const waiting=new Promise(resolve=>{release=resolve})
  const requests=mockImages(t,src=>src==='tiles/tile-23.webp'?waiting:null)
  const atlas=createAtlas(null,()=>{})
  let revealed=false
  const start=atlas.start({...studio,x:0}).then(()=>{revealed=true})
  await setImmediate()
  assert.ok(requests.includes('tiles/tile-23.webp'))
  assert.ok(atlas.ready.has('tile-22'))
  assert.equal(revealed,false)
  release()
  await start
  assert.ok(atlas.ready.has('tile-23'))
})

test('indoor routes cross the three covered openings in both directions',()=>{
  for(const [team,i,passage] of [
    ['codex',1,[doors.west]],['claude',0,[doors.east]],
    ['codex',4,[doors.galleryLeft,doors.galleryRight]],
  ]){
    const path=journey(team,i,'bed','break')
    const gates=path.filter(([x,y])=>passage.some(([u,v])=>u===x&&v===y))
    assert.deepEqual(gates,passage)
    assert.deepEqual(journey(team,i,'break','bed'),path.toReversed())
    for(const [x,y] of gates)assert.equal(outside(x,y),false)
  }
  for(let x=doors.galleryLeft[0];x<=doors.galleryRight[0];x+=10)
    assert.equal(outside(x,places.sunroom[1]),false)
  assert.equal(outside(places.sunroom[0],places.sunroom[1]-300),true)
  assert.ok(lanes.every(([[x,y],[u,v]])=>Math.hypot(u-x,v-y)<435))
})

test('landscape, water, actors and weather move together below a stationary HUD',()=>{
  for(const html of [read('extension/rain-garden.html').toString(),rainGarden]){
    assert.deepEqual(Array.from(html.matchAll(/<canvas id="([^"]+)"/g),m=>m[1]),['water','actors','weather','hud'])
    const world=html.slice(html.indexOf('<div id="world">'),html.indexOf('<canvas id="hud"'))
    assert.match(world,/<div id="office" role="img"/)
    for(const id of ['water','actors','weather'])assert.ok(world.includes('id="'+id+'" aria-hidden="true"'))
  }
  const imports=JSON.parse(rainGarden.match(/<script type="importmap">(.+?)<\/script>/)[1]).imports
  for(const [name,data] of Object.entries(imports)){
    const embedded=Buffer.from(data.split(',')[1],'base64').toString()
    const source=read(name.replace('office/','extension/')).toString().replaceAll("from './","from 'office/")
    assert.equal(embedded,source,name)
  }
})

test('panning retains lit sections and updates only newly exposed or changed artwork',()=>{
  const nodes=new Set(),painted=[]
  const root={
    ownerDocument:{createElement(){
      const ctx={save(){},restore(){},translate(){},scale(){},setTransform(){},fillRect(){},drawImage(){}}
      return {getContext:()=>ctx,remove(){nodes.delete(this)}}
    }},
    append(node){node.parentNode=this;nodes.add(node)}
  }
  const images=new Map([['overview',{}],['tile-22',{}]])
  const ground=createLandscape(root,images,(node,area)=>{
    node.width=area.width*1.84
    painted.push([area.x,area.y])
  })
  const draw=(x,loaded=[],reset=false)=>ground.update({x,y:-100,width:750,height:200},0,false,reset,new Set(loaded))
  draw(-150)
  const original=nodes.size
  assert.equal(original,2)
  painted.length=0
  draw(-157)
  assert.equal(painted.length,0)
  draw(100)
  assert.deepEqual(painted,[[600,-200]])
  painted.length=0
  images.set('tile-23',{})
  draw(100,['tile-23'])
  assert.deepEqual(painted,[[600,-200]])
  painted.length=0
  draw(100,[],true)
  assert.equal(painted.length,nodes.size)
  for(let x=100;x<2600;x+=100)draw(x)
  assert.ok(nodes.size<=original+2)
})

test('chair samples span section edges without duplicating or dropping pixels',()=>{
  const root={ownerDocument:{createElement(){
    return {width:736,getContext:()=>({setTransform(){},save(){},restore(){},translate(){},scale(){},drawImage(){}})}
  }},append(){}}
  const ground=createLandscape(root,new Map([['overview',{}]]),()=>{})
  ground.update(studio,0,false,true,new Set())
  const samples=[]
  ground.sample({drawImage(node,x,y,w,h,a,b,width,height){
    assert.ok(x>=0 && y>=0 && x+w<=736.001 && y+h<=736.001)
    assert.ok(Math.abs(w/width-1.84)<1e-9)
    assert.ok(Math.abs(h/height-1.84)<1e-9)
    samples.push([a,b,width,height])
  }},180,185,40,30)
  assert.deepEqual(samples,[[180,185,20,15],[180,200,20,15],[200,185,20,15],[200,200,20,15]])
})

test('offscreen walking residents and empty water regions do not need animation',()=>{
  const forest={x:-3700,y:2500,width:500,height:500}
  assert.equal(waterArea(forest),null)
  const pool=waterArea(studio)
  assert.ok(pool.width*pool.height<studio.width*studio.height/2)
  const workers=[{x:0,y:390},{x:-400,y:495},{x:79,y:24},{x:2000,y:50,pose:'walk'}]
  assert.deepEqual(visibleWorkers(workers,forest),[])
  assert.deepEqual(visibleWorkers(workers,studio),[workers[2],workers[0],workers[1]])
})
