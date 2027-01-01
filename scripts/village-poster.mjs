// Printable views of the live scene. Keep Shoreline.png as the terrain
// source so rebuilding the water and trees can't bake a second set of roofs.
import {writePreview} from './preview-output.mjs'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {createLandscape} from '../extension/shore-scene.js'
import {landTiles} from '../extension/shore-land.js'
import {north} from '../extension/mansion.js'
import {createRoofs,houseAt} from '../extension/village-scene.js'
import {frame,initial,reconcile,shelter} from '../extension/wild-routine.js'
import {weatherAt} from '../extension/shore-weather.js'
const {createCanvas,loadImage,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas')
globalThis.Path2D=Path2D
globalThis.OffscreenCanvas=class {constructor(w,h){return createCanvas(w,h)}}

const file=name=>readFileSync(new URL('../extension/shore/'+name,import.meta.url))
const map=JSON.parse(file('sprites.json'))
const [atlas,sea,crests,roofs,rooms,bath,grounds,interior,garden]=await Promise.all([
  'trees.png','water.webp','foam.png','village-roofs.webp','village-rooms.webp','village-bath.webp',
  'mansion-grounds.webp','mansion-rooms.webp','mansion-garden.webp',
].map(name=>loadImage(file(name))))
const land=await Promise.all(landTiles.map(({name})=>loadImage(file(name))))
const water={...map.water,image:sea},foam={...map.water,image:crests}
const canvas=createCanvas(map.width,map.height-north)
const ctx=canvas.getContext('2d')
ctx.translate(0,-north)
ctx.imageSmoothingQuality='high'
const area={x:0,y:north,width:map.width,height:map.height-north}
const time=192000*9000000+152000
const jobs=['codex','claude'].flatMap(team=>Array.from({length:4},(_,i)=>({
  id:team+i,team,since:time-85000,activity:i%2?'coding':'reading',
})))
const work=reconcile(initial(),jobs,time-85000)

function print(filename,people,lighting,weather){
  const draw=createLandscape({map,land,atlas,water,foam,roofs:createRoofs(),art:{roofs,rooms,bath},estate:{grounds,interior,garden}})
  draw(ctx,time,area,weatherAt(time,{lighting,weather}),people.sort((a,b)=>a.y-b.y))
  writePreview(filename,canvas.toBuffer('image/jpeg',95))
}

// The overview shows all roofs in place. The rainy view shows the rooms.
print('Village.jpg',frame(work,time,'day').filter(p=>!houseAt(p.x,p.y)),'day','clear')
print('Village at Night.jpg',frame(shelter(work,true,time-45000),time,'night'),'night','rain')

// Frame the gardens at supper and by moonlight, and the fishing pier
// during a swim. Use the same clock for residents, water and wildlife.
function detail(filename,lighting,at,view,weather='clear'){
  const tile=createCanvas(view.width,view.height),c=tile.getContext('2d')
  c.translate(-view.x,-view.y)
  c.imageSmoothingQuality='high'
  const draw=createLandscape({map,land,atlas,water,foam,roofs:createRoofs(),art:{roofs,rooms,bath},estate:{grounds,interior,garden}})
  const residents=frame(initial(),at,lighting).filter(p=>!houseAt(p.x,p.y)).sort((a,b)=>a.y-b.y)
  draw(c,at,view,weatherAt(at,{lighting,weather}),residents)
  writePreview(filename,tile.toBuffer('image/jpeg',96))
}
const gardens={x:830,y:north+78,width:2816,height:2512}
detail('Villa Gardens.jpg','day',1541000,gardens)
detail('Villa Gardens at Night.jpg','night',2904000,gardens)
detail('Fishing Dock.jpg','day',198000,{x:0,y:1150,width:1180,height:1110})
detail('Forest Garden.jpg','day',1541000,{x:2790,y:north+180,width:800,height:2080})
detail('Cove Lake.jpg','day',28200,{x:2420,y:1760,width:1468,height:1040})
detail('Duck Walk.jpg','day',642000,{x:2470,y:2050,width:840,height:675})
detail('West Road.jpg','day',1541000,{x:140,y:north+695,width:1500,height:785})
detail('Garden Border.jpg','day',1541000,{x:2224,y:north+2065,width:1300,height:404},'rain')
