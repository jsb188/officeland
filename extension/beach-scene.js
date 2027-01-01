import {beachChairs,beachBeds,beachTables,parasols,beachSprites} from './beach.js'
import {silhouette} from './village-ground.js'

// A canopy is raised above its pole. Its shadow lands on the sand below,
// while the pole and the furniture have their own ground contacts.
const height=65
function pole(c){
  c.fillStyle='#35404b'
  c.beginPath()
  c.ellipse(0,-1.5,5,1.5,0,0,2*Math.PI)
  c.fill()
  c.fillRect(-3,-height,6,height)
  c.fillStyle='#d39459'
  c.fillRect(-1.5,-height,3,height-1)
  c.fillStyle='#ffe4a2'
  c.fillRect(-1.5,-height,1,height-2)
}

export function createBeach(sheet){
  const sprites=new Map()
  function item(point,name,w,h,bottom,offset,rise,lift=0){
    const {x,y,dir}=point
    const key=name+'/'+dir
    if(!sprites.has(key)){
      const tile=new OffscreenCanvas(w*2,h*2)
      const c=tile.getContext('2d')
      c.scale(2,2)
      c.translate(w/2,h-bottom)
      if(dir==='left')c.scale(-1,1)
      if(name){
        const rect=beachSprites[name]
        const scale=Math.min(w/rect[2],h/rect[3])
        const width=rect[2]*scale,height=rect[3]*scale
        c.drawImage(sheet,...rect,-width/2,bottom-height,width,height)
      }else pole(c)
      // The canopy's shadow already contains the entire pole shadow.
      sprites.set(key,{tile,shadow:name?silhouette(tile):null})
    }
    return {...sprites.get(key),x:x-w/2,y:y+bottom-h,w,h,
      base:y,drop:lift+offset,offset,rise,seat:point.seat}
  }
  const poles=parasols.map(p=>item(p,null,12,height,0,0,height))
  const canopies=parasols.map((p,i)=>item(p,i%2?'gold':'red',108,84,42-height,28,height,height))
  const seats=[
    ...beachChairs.map((p,i)=>item(p,i===2||i===3?'coralChair':'tealChair',52,56,8,8,37)),
    ...beachBeds.map(p=>item(p,'bed',80,70,19,7,21)),
    ...beachTables.map(p=>item(p,'table',44,36,7,7,22)),
  ].sort((a,b)=>a.base-b.base)
  function drawBeach(c,v,{lean,strength}){
    const visible=p=>p.x+p.w>=v.x-36&&p.x<=v.x+v.width&&
      p.y+p.h+p.drop>=v.y&&p.y<=v.y+v.height
    function layer(items){
      c.globalAlpha=strength*.76
      for(const p of items)if(visible(p)){
        c.drawImage(p.shadow,p.x+lean*p.offset,p.y+p.drop,p.w,p.h)
      }
      c.globalAlpha=1
      for(const p of items)if(visible(p))c.drawImage(p.tile,p.x,p.y,p.w,p.h)
    }
    // Shade the furniture under the canopy as well as the bare sand.
    c.save()
    layer(seats)
    for(const p of poles)if(visible(p))c.drawImage(p.tile,p.x,p.y,p.w,p.h)
    layer(canopies)
    c.restore()
  }
  function portrait(c,w,x,y,scale){
    const p=seats.find(p=>p.seat===w.seat&&p.base===w.y&&p.x+p.w/2===w.x)
    if(p)c.drawImage(p.tile,x-scale*p.w/2,y+scale*(p.y-p.base),scale*p.w,scale*p.h)
  }
  return {furniture:[...seats,...canopies],poles,drawBeach,portrait}
}
