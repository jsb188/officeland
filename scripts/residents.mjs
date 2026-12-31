// Group portrait on the lawn southwest of the welcome hall.
import {writePreview} from './preview-output.mjs'
import {createRequire} from 'node:module'
import {drawPerson} from '../extension/people.js'
import {identity,teams,residents} from '../extension/world.js'
import {tiles} from '../extension/site.js'
import {terrain} from '../extension/atlas.js'
const {createCanvas,loadImage,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas')
globalThis.Path2D=Path2D
const v={x:-2238,y:2413,width:916,height:390}
const images=new Map()
for(const {id} of tiles(v))
  images.set(id,await loadImage(new URL('../extension/tiles/'+id+'.webp',import.meta.url).pathname))
const canvas=createCanvas(v.width*2,v.height*2),c=canvas.getContext('2d')
c.scale(2,2)
c.save()
c.translate(-v.x,-v.y)
terrain(c,images,v)
c.restore()
const poses=[
  ['idle','coffee','idle','cheer','read','walk','idle','think','idle','coffee'],
  ['walk','think','idle','read','coffee','cheer','idle','think','idle','read']
]
for(const [j,team] of teams.entries()){
  for(let i=0;i<residents;i++){
    const x=83+i*83+(j?13:-13),y=185+j*136+Math.round(10*Math.cos(i*2+j))
    const dir=i%3===1?'down':i%2?'left':'right'
    for(const [dx,rx,ry,shade] of [[13,35,11,'#3226344b'],[0,21,7,'#24172358']]){
      c.fillStyle=shade
      c.beginPath();c.ellipse(x+dx,y+dx*.4,rx,ry,dx*.019,0,2*Math.PI);c.fill()
    }
    drawPerson(c,{...identity(team,i),x,y,pose:poses[j][i],dir,time:2600,light:.55})
  }
}
writePreview('Residents.jpg',canvas.toBuffer('image/jpeg',95))
