import test from 'node:test'
import assert from 'node:assert/strict'
import {officeSpace} from '../scripts/preview.mjs'
import {readFileSync,existsSync} from 'node:fs'
import {landTiles,drawLand} from '../extension/shore-land.js'

const read=f=>readFileSync(new URL('../'+f,import.meta.url))
const sprite=f=>read('extension/shore/'+f)
const size=file=>[file.readUInt32BE(16),file.readUInt32BE(20)]
const type=file=>file.toString('ascii',12,16)
function webpSize(file){
  if(type(file)==='VP8X')return [file.readUIntLE(24,3)+1,file.readUIntLE(27,3)+1]
  assert.equal(type(file),'VP8L')
  const bits=file.readUInt32LE(21)
  return [(bits&16383)+1,(bits>>>14&16383)+1]
}

test('the extension and the offline demo share the same shoreline and Wildlings',()=>{
  assert.equal(JSON.parse(read('manifest.json')).chrome_url_overrides.newtab,'extension/index.html')
  assert.equal(JSON.parse(read('extension/manifest.json')).chrome_url_overrides.newtab,'index.html')
  const html=officeSpace
  assert.ok(html.includes('<style>'+read('extension/shore.css')+'</style>'))
  const controls=read('extension/index.html').toString().match(/<div id="controls"[\s\S]*?<\/aside>\s*<\/div>/)[0]
  assert.ok(html.includes(controls))
  assert.doesNotMatch(html,/<script[^>]+src=|officePreview|office\/people.js|office\/main.js/)
  assert.ok(html.includes('<script>'+read('extension/first-view.js')+'</script>'))
  assert.ok(html.includes('import("office/shore.js")'))
  for(const name of ['sprites.json',...landTiles.map(t=>t.name),'trees.png','water.webp','foam.png','village-roofs.webp','village-rooms.webp','village-bath.webp','mansion-grounds.webp','mansion-rooms.webp','mansion-garden.webp']){
    assert.ok(html.includes(';base64,'+sprite(name).toString('base64')+'"'),name)
  }
  const {imports}=JSON.parse(html.match(/<script type="importmap">(.+?)<\/script>/)[1])
  assert.ok(imports['office/shore-settings.js'])
  assert.ok(imports['office/shore-sync.js'])
  assert.ok(imports['office/wildlings.js'])
  assert.ok(imports['office/wild-inspector.js'])
  assert.ok(imports['office/wild-routine.js'])
  assert.ok(html.includes('window.shoreDemo='))
  assert.doesNotMatch(read('extension/index.html').toString(),/window.shoreDemo|id="shifts"/)
  for(const [name,data] of Object.entries(imports)){
    const src=read(name.replace('office/','extension/')).toString().replaceAll("from './","from 'office/")
    assert.equal(Buffer.from(data.split(',')[1],'base64').toString(),src,name)
    for(const [,path] of src.matchAll(/from ['"](office\/[^'"]+)['"]/g)){
      assert.ok(imports[path],name+' needs '+path)
    }
  }
})

test('text-only agent counts precede the settings button outside the panel',()=>{
  const html=read('extension/index.html').toString()
  const row=html.match(/<div id="counts"[^>]*>([\s\S]*?)<\/div>\s*<button id="settings"/)
  assert.ok(row)
  assert.match(row[1],/Codex\s+<strong id="codex">[\s\S]*Claude\s+<strong id="claude">/)
  assert.doesNotMatch(row[1],/<(?:svg|canvas|img)\b/)
  assert.ok(row.index<html.indexOf('<aside id="panel"'))
})

test('sprite rectangles stay inside both the atlas and the landscape',()=>{
  const {width,height,trees,water,details}=JSON.parse(sprite('sprites.json'))
  const [aw,ah]=size(sprite('trees.png'))
  assert.deepEqual([width,height],size(read('Shoreline.png')))
  assert.deepEqual([water.w,water.h],size(sprite('foam.png')))
  assert.equal(water.y+water.h,height)
  assert.equal(water.w,width)
  assert.ok(trees.length>0)
  assert.ok(details.length>0)
  for(const {x,y,w,h,sx,sy} of [...trees,...details]){
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height)
    assert.ok(sx>=0&&sy>=0&&sx+w<=aw&&sy+h<=ah)
  }
})

test('the expanded shore has uniform scale and high-resolution inputs',async()=>{
  const {panels,worldPoint}=await import('../scripts/shore-layout.mjs')
  for(const [name,p] of Object.entries(panels)){
    const [width]=size(read('paintings/Shore-'+name+'.png'))
    assert.ok(width>=.75*p.span*p.scale,name+' detail')
    const [x,y]=worldPoint(name,p.u,p.v)
    const [u,v]=worldPoint(name,p.u+100,p.v+100)
    assert.ok(Math.abs(u-x-(v-y))<=1,name+' aspect')
  }
})

test('the land tiles cover the map, share their edges and keep full colour resolution',()=>{
  const {width,height,water}=JSON.parse(sprite('sprites.json'))
  assert.ok(!existsSync(new URL('../extension/shore/land.webp',import.meta.url)))
  assert.equal(new Set(landTiles.map(t=>t.name)).size,landTiles.length)
  for(const {name,x,y,w,h,image} of landTiles){
    // Regular WebP halves the colour resolution of the ink outlines.
    assert.equal(type(sprite(name)),'VP8L',name)
    assert.deepEqual(webpSize(sprite(name)),[image.w,image.h],name)
    // Cuts land on whole device pixels at every density.
    assert.deepEqual([x%100,y%100],[0,0],name)
    for(const [end,edge,next] of [
      [x+w,width,landTiles.find(t=>t.y===y&&t.x>x)?.x],
      [y+h,height,landTiles.find(t=>t.x===x&&t.y>y)?.y],
    ])assert.equal(end,next??edge,name)
    // Smoothing at a cut reads real neighbours, never a repeated edge.
    assert.deepEqual([image.x,image.y],[Math.max(0,x-4),Math.max(0,y-4)],name)
    assert.deepEqual([image.x+image.w,image.y+image.h],[Math.min(width,x+w+4),Math.min(height,y+h+4)],name)
  }
  assert.deepEqual(webpSize(sprite('water.webp')),[water.w,water.h])
})

test('only the land tiles in view are painted',()=>{
  const painted=view=>{
    const names=[]
    drawLand({drawImage(image,sx,sy,sw,sh,x,y,w,h){
      const tile=landTiles.find(t=>t.name===image)
      assert.deepEqual([x,y,w,h],[tile.x,tile.y,tile.w,tile.h])
      assert.deepEqual([sx+tile.image.x,sy+tile.image.y,sw,sh],[x,y,w,h])
      names.push(image)
    }},landTiles.map(t=>t.name),view)
    return names
  }
  assert.equal(painted({x:0,y:0,width:3888,height:2880}).length,12)
  assert.deepEqual(painted({x:100,y:100,width:800,height:800}),['land-00.webp'])
  assert.deepEqual(painted({x:900,y:1100,width:300,height:200}),['land-10.webp','land-11.webp'])
})

test('the northern canopy and sprite atlas use the same map coordinates',async()=>{
  const {worldPoint}=await import('../scripts/shore-layout.mjs')
  const {trees}=JSON.parse(sprite('sprites.json'))
  const [x,y]=worldPoint('NE',1119,214)
  const tree=trees.find(t=>t.x+t.w/2===x&&t.y+t.h/2===y)
  assert.ok(tree)
  assert.equal(tree.w,tree.h)
  assert.ok(tree.w>=250)
})
