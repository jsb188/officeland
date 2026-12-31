// Two printable views of the live scene. Keep Shoreline.png as the terrain
// source so rebuilding the water and trees can't bake a second set of roofs.
import {writePreview} from './preview-output.mjs'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {createLandscape} from '../extension/shore-scene.js'
import {createRoofs,houseAt} from '../extension/village-scene.js'
import {frame,initial,reconcile,shelter} from '../extension/wild-routine.js'
import {weatherAt} from '../extension/shore-weather.js'
const {createCanvas,loadImage,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas')
globalThis.Path2D=Path2D
globalThis.OffscreenCanvas=class {constructor(w,h){return createCanvas(w,h)}}

const file=name=>readFileSync(new URL('../extension/shore/'+name,import.meta.url))
const map=JSON.parse(file('sprites.json'))
const [land,atlas,sea,crests,roofs,rooms,bath]=await Promise.all([
  'land.webp','trees.png','water.webp','foam.png','village-roofs.webp','village-rooms.webp','village-bath.webp',
].map(name=>loadImage(file(name))))
const water={...map.water,image:sea},foam={...map.water,image:crests}
const canvas=createCanvas(map.width,map.height)
const ctx=canvas.getContext('2d')
ctx.imageSmoothingQuality='high'
const area={x:0,y:0,width:map.width,height:map.height}
const time=192000*9000000+152000
const jobs=['codex','claude'].flatMap(team=>Array.from({length:4},(_,i)=>({
  id:team+i,team,since:time-85000,activity:i%2?'coding':'reading',
})))
const work=reconcile(initial(),jobs,time-85000)

function print(filename,people,lighting,weather){
  const draw=createLandscape({map,land,atlas,water,foam,roofs:createRoofs(),art:{roofs,rooms,bath}})
  draw(ctx,time,area,weatherAt(time,{lighting,weather}),people.sort((a,b)=>a.y-b.y))
  writePreview(filename,canvas.toBuffer('image/jpeg',95))
}

// The overview shows all roofs in place. The rainy view shows the rooms.
print('Village.jpg',frame(work,time).filter(p=>!houseAt(p.x,p.y)),'day','clear')
print('Village at Night.jpg',frame(shelter(work,true,time-45000),time),'night','rain')
