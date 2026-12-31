// Bake the landscape on the development machine. At runtime the camera
// can cross a clearing or a building without swapping scenes or projections.
import {writePreview} from './preview-output.mjs'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readdirSync} from 'node:fs'
import {connectRooms} from './galleries.mjs'
import {woodland} from './woodland.mjs'
import {rooms,bounds,tiles,tileWidth,tileHeight,doors} from '../extension/site.js'
import {at} from '../extension/paths.js'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
const root=new URL('../paintings/',import.meta.url)
const textures={}
await Promise.all(readdirSync(root).filter(f=>f.endsWith('.jpg')).map(async f=>{
  textures[f.slice(0,-4)]=await loadImage(new URL(f,root).pathname)
}))
const W=bounds.x*2,H=bounds.y*2
const paintForest=woodland(textures)
// Paint the original interiors on their own native pixel grid.
const interiors=createCanvas(W,H),c=interiors.getContext('2d')
c.translate(bounds.x,bounds.y)
// Keep the original stepping stones independent of the tree layout.
let seed=1512187999
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function place(texture,x,y,feather,bottom){
  const {width:w,height:h}=texture
  const stamp=createCanvas(w,h),b=stamp.getContext('2d')
  b.drawImage(texture,0,0)
  b.globalCompositeOperation='destination-in'
  // Painted foliage at the boundary of each glade blends into the woodland.
  for(const [dx,dy,f] of [[w,0,feather],[0,h,bottom]]){
    if(!f)continue
    const gradient=b.createLinearGradient(0,0,dx,dy)
    const n=Math.min(.49,f/(dx||dy))
    for(const [stop,alpha] of [[0,0],[.25,.16],[.65,.83],[1,1]]){
      gradient.addColorStop(stop*n,'rgba(0,0,0,'+alpha+')')
      gradient.addColorStop(1-stop*n,'rgba(0,0,0,'+alpha+')')
    }
    b.fillStyle=gradient
    b.fillRect(0,0,w,h)
  }
  if(texture===textures.studio){
    b.globalCompositeOperation='destination-out'
    // The shared stone walls belong to both rooms. Cross the painted
    // jambs with a narrow feather, wider out in the treetops.
    for(const side of [-1,1]){
      const seam=w/2+(side<0?doors.west[0]:doors.east[0])
      for(let row=0;row<h;row+=2){
        const feather=Math.max(2.5,Math.abs(row-h/2)-405)
        const m=b.createLinearGradient(seam-side*feather,0,seam+side*feather,0)
        m.addColorStop(0,'transparent');m.addColorStop(1,'#000')
        b.fillStyle=m;b.fillRect(0,row,w,2)
      }
    }
  }
  c.drawImage(stamp,x-w/2,y-h/2)
  stamp.width=stamp.height=1
}
for(const id of [...Object.keys(rooms).filter(id=>id!=='studio'),'studio']){
  const [x,y]=rooms[id]
  const edge=id==='cove'||id==='spring'
  place(textures[id],x,y,edge?120:65,edge?23:54)
}
connectRooms(c,textures)
// Low, worn stepping stones at the opening between the studio and garden.
c.save()
c.translate(...at('studio',273,216))
c.rotate(.05)
for(const [x,y,w,h] of [[-30,-11,18,11],[-38,10,18,11],[4,2,19,15],[35,-6,13,11],[35,13,14,8]]){
  const points=Array.from({length:13},(_,i)=>{
    const angle=i*2*Math.PI/13,r=.91+random()*.2
    return [x+Math.cos(angle)*r*w,y+Math.sin(angle)*r*h]
  })
  function stone(dy,scale,col) {
    c.fillStyle=col;c.beginPath()
    for(const [u,v] of points)c.lineTo(x+(u-x)*scale,y+(v-y)*scale+dy)
    c.closePath();c.fill()
  }
  stone(5,1.1,'#28231866')
  stone(2,1.05,'#655943')
  stone(-1,1,'#ead9b2')
  stone(0,.95,'#b4a282')
  stone(0,.84,'#c6b291')
  for(let k=0;k<19;k++){
    c.fillStyle=k%2?'#69431b2a':'#fff7d34d'
    c.fillRect(x+random()*w*1.5-w*.75,y+random()*h-h*.5,random()*3,random()*2)
  }
}
c.restore()
const out=new URL('../extension/tiles/',import.meta.url)
mkdirSync(out,{recursive:true})
function save(canvas,name,q){
  writeFileSync(new URL(name+'.webp',out),canvas.toBuffer('image/webp',q))
}
// Bake one strip at a time. At full density, a single canvas for the entire
// map would allocate over 730 MiB before any of the sources or tile copies.
const print=createCanvas(3072,2496),proof=print.getContext('2d')
const band=createCanvas(W*2,tileHeight*2),g=band.getContext('2d')
const slices=new Map()
for(const d of [1,1.5,2])slices.set(d,createCanvas(tileWidth*d,tileHeight*d))
for(let top=-bounds.y;top<bounds.y;top+=tileHeight){
  g.setTransform(2,0,0,2,2*bounds.x,-2*top)
  paintForest(g,top,top+tileHeight)
  const view={x:-bounds.x,y:top,width:W,height:tileHeight}
  for(const {id,left} of tiles(view)){
    // Preserve a light first paint in the studio. The outer woods get four
    // samples per world pixel, the mixed office/grounds tiles get 1.5x.
    const outer=Math.abs(left+tileWidth/2)>tileWidth||Math.abs(top+tileHeight/2)>tileHeight
    const d=outer?2:id==='tile-22'?1:1.5
    const slice=slices.get(d),b=slice.getContext('2d')
    const x=left+bounds.x,y=top+bounds.y
    b.drawImage(band,x*2,0,tileWidth*2,tileHeight*2,0,0,slice.width,slice.height)
    b.drawImage(interiors,x,y,tileWidth,tileHeight,0,0,slice.width,slice.height)
    save(slice,id,outer?90:95)
    // A canvas used as a draw source can still reference its next frame.
    // Build the low-resolution travel view from the final immutable tiles.
    const file=await loadImage(new URL(id+'.webp',out).pathname)
    const u=Math.round(x*.4),v=Math.round(y*.4)
    proof.imageSmoothingQuality='high'
    proof.drawImage(file,u,v,Math.round((x+tileWidth)*.4)-u,Math.round((y+tileHeight)*.4)-v)
  }
  console.log('Finished landscape row at',top)
}
writePreview('Rain Garden Map.jpg',print.toBuffer('image/jpeg',96))
const small=createCanvas(1536,1248)
small.getContext('2d').drawImage(print,0,0,1536,1248)
save(small,'overview',82)
const tiny=createCanvas(480,390)
tiny.getContext('2d').drawImage(small,0,0,480,390)
save(tiny,'fallback',73)
console.log('Baked',W,H,'into',readdirSync(out).length,'local images')
