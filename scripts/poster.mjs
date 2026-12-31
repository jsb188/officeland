// Render the extension's actual scene with local demo jobs for inspection.
import {writePreview} from './preview-output.mjs'
import {createRequire} from 'node:module'
import {frame,initial,reconcile,teams} from '../extension/world.js'
import {foreground,backdrop} from '../extension/scene.js'
import {tiles,places} from '../extension/site.js'
import {hud,palette} from '../extension/hud.js'
const {createCanvas,loadImage,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas')
globalThis.Path2D=Path2D
globalThis.OffscreenCanvas=createCanvas
const visitor=await loadImage(new URL('../extension/visitor.png',import.meta.url).pathname)
const [place='studio',output='OfficeSpace.jpg',...values]=process.argv.slice(2)
const [night=0,n=5,rain=0,labels=1,minute=27,width=1440,height=900,zoom=1,offset=0]=values.map(Number)
const [cx,cy]=places[place]||place.split(',').map(Number)
const view={x:cx-width/2,y:cy-height/2,width,height}
const images=new Map()
await Promise.all([...tiles(view)].map(async ({id})=>{
  images.set(id,await loadImage(new URL('../extension/tiles/'+id+'.webp',import.meta.url).pathname))
}))
const time=new Date(2026,11,30,10,minute).getTime()+offset
const activities=['coding','thinking','testing','approval','reading','working']
const agents=teams.flatMap(team=>Array.from({length:team==='claude'?Math.max(n-2,0):n},(_,i)=>({
  id:String(i),team,activity:activities[i%activities.length],since:time-60000,project:'Demo'
})))
const workers=frame(reconcile(initial(),agents,time-60000),time)
const base=createCanvas(width*zoom,height*zoom),b=base.getContext('2d')
b.scale(zoom,zoom)
b.translate(-view.x,-view.y)
backdrop(b,images,night,view,rain)
const canvas=createCanvas(width*zoom,height*zoom),c=canvas.getContext('2d')
c.drawImage(base,0,0);c.scale(zoom,zoom)
c.save()
c.translate(-view.x,-view.y)
foreground(c,workers,time,night,null,view,base,rain,visitor)
c.restore()
if(labels){
  const count=team=>workers.filter(w=>w.agent&&w.team===team).length
  hud(c,width,height,palette(night,rain),{codex:count('codex'),claude:count('claude'),preview:true})
}
writePreview(output,output.endsWith('.png')?canvas.toBuffer('image/png'):canvas.toBuffer('image/jpeg',95))
