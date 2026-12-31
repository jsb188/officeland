// The map builder prepares these brushes once at the resolution of the
// paintings. Browser tabs only ever decode the finished local map tiles.
import {createRequire} from 'node:module'
import {rooms,retreats,bounds} from '../extension/site.js'
import {lanes} from '../extension/paths.js'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')

// A leaf catching the light sticks out farther than its dark background.
// Follow that contour so the overlap doesn't ghost an entire second crown.
function brush(source,edgeX,edgeY,crop=[0,0,source.width,source.height]){
  const [u,v,w,h]=crop
  const stamp=createCanvas(w,h),c=stamp.getContext('2d')
  c.drawImage(source,u,v,w,h,0,0,w,h)
  const pixels=c.getImageData(0,0,w,h)
  const {data}=pixels
  const ripple=t=>.11*Math.sin(t*.023)+.066*Math.sin(t*.051)+.037*Math.sin(t*.111)
  const along=Array.from({length:w},(_,x)=>ripple(x))
  for(let y=0;y<h;y++){
    const dy=Math.min(y,h-1-y)/edgeY,side=ripple(y)
    for(let x=0;x<w;x++){
      const dx=Math.min(x,w-1-x)/edgeX
      if(dx>=1 && dy>=1)continue
      const i=(y*w+x)*4
      const d=Math.min(dx+side,dy+along[x])
      const leaf=(data[i+1]-125)/560
      const t=Math.min(1,Math.max(0,(d+leaf-.32)/.36))
      data[i+3]=Math.round(255*t*t*(3-2*t)*Math.min(1,dx*8,dy*8))
    }
  }
  c.putImageData(pixels,0,0)
  return stamp
}

export function woodland(textures){
  let seed=682
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const layers=[]
  function place(image,x,y,w,h,angle=0,mirror=false){
    const radius=(Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*h)/2
    layers.push({image,x:Math.round(x),y:Math.round(y),w,h,angle,mirror,radius})
  }
  // Stagger and vary the stands. Even the smallest stamp has enough
  // overlap for the full width of the masked edges on both sides.
  const stands=['grove','birch','canopy'].map(id=>brush(textures[id],160,135))
  for(let j=-8;j<=8;j++){
    for(let i=-6;i<=6;i++){
      const x=i*692+(j%2)*301+random()*22,y=j*442+random()*14
      const w=906+Math.round(random()*58)
      const index=((i+j*2)%3+3)%3
      place(stands[index],x,y,w,Math.round(w*2/3),0,random()<.38)
    }
  }
  const glade=brush(textures.woodland,236,180)
  const thickets=['oak','rowan','bank'].map(id=>brush(textures[id],270,220))
  for(const [i,[x,y]] of [[-3270,-180],[3370,195],[-3000,-2750],[3130,-2770],
    [-920,-776],[992,788],[1160,-744],[-1160,803],[1860,2690],[-1760,2608],
    [1458,-2744],[-1580,-2530],[-3370,-1530],[3370,-1480],[3350,1610],[-3380,1620],
    [2820,-2140],[-2510,1960],[400,1930],[-500,-1910]].entries()){
    const w=755+Math.round(254*random())
    place(glade,x,y,w,Math.round(w*2/3),random()*.24-.12,random()<.5)
    // A nearer branch, bank or cluster of roots at the edge of the glade.
    const size=386+Math.round(random()*72)
    place(thickets[i%3],x+(i%2?1:-1)*w*.36,y+w*.19,size,Math.round(size*2/3),0,i%2===0)
  }

  // Use the walking graph for the actual path centers. Each section has a
  // grassy verge, then a narrower pass keeps the dirt continuous at forks.
  const paths=[]
  function path([a,b],[x,y],width=1,deadEnd=false){
    const length=Math.round(Math.hypot(x-a,y-b))+150
    const span=Math.min(1536,Math.round(length*1.85))
    const start=Math.round(random()*(1536-span))
    const angle=Math.atan2(y-b,x-a)
    const mirror=random()<.5
    for(const bank of [true,false]){
      // The second pass contains only dirt. A fringe of grass carried into
      // this pass would divide the two branches of a T junction.
      const h=bank?676:138
      const image=brush(textures.bracken,deadEnd?235:120,bank?202:26,[start,512-h/2,span,h])
      const args=[image,(x+a)/2,(y+b)/2,length,Math.round(h*width*.6),angle,mirror]
      if(bank)place(...args)
      else paths.push(args)
    }
  }
  for(const [a,b] of lanes)path(a,b)
  for(const s of [-1,1]){
    const [dorm,office,wing,top,bottom]=s<0
      ?['codex','library','cafe','camper','potager']
      :['claude','board','gym','ruins','gazebo']
    const col=s*2760
    for(const id of [dorm,office,wing]){
      const [x,y]=rooms[id]
      path([x+s*762,y],[col,y],.91)
    }
    const [u,v]=retreats[top],[a,b]=retreats[bottom]
    path([col,rooms[dorm][1]],[u,v+24],.76)
    path([u,v+28],[col,rooms[office][1]],.78)
    path([col,rooms[office][1]],[a,b],.78)
    path([a,b],[col,rooms[wing][1]],.76)
    for(const [room,dy] of [[dorm,-1],[wing,1]]){
      const [x,y]=rooms[room]
      path([x,y+dy*508],[x,y+dy*680],.82,true)
    }
  }
  for(const [north,south] of [['spring','park'],['lobby','cove']]){
    path([0,rooms[north][1]+512],[0,rooms[south][1]-512],.93)
  }
  for(const args of paths)place(...args)
  for(const [id,[x,y]] of Object.entries(retreats)){
    place(brush(textures[id],138,id==='gazebo'?78:138),x,y,970,970)
  }
  return (c,top,bottom)=>{
    c.fillStyle='#475632'
    c.fillRect(-bounds.x,top,2*bounds.x,bottom-top)
    for(const {image,x,y,w,h,angle,mirror,radius} of layers){
      if(y-radius>bottom||y+radius<top)continue
      c.save()
      c.translate(x,y)
      c.rotate(angle)
      if(mirror)c.scale(-1,1)
      c.drawImage(image,-w/2,-h/2,w,h)
      c.restore()
    }
  }
}
