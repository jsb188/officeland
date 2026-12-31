// Each tab keeps only its nearby full-resolution paintings. A small single
// overview spans the entire map during an abrupt jump or a fast pan.
import {bounds,tiles,tileWidth,tileHeight} from './site.js'

// Look up to 20 frames ahead. Large jumps (e.g. the Go to menu) aren't
// evidence of continuing motion.
const lead=delta=>Math.abs(delta)>512?0:Math.max(-352,Math.min(352,delta*20))
function neighbors(view,previous,visible,ready,loading,failed){
  const {x,y,width,height}=view
  const sameSize=previous && previous.width===width && previous.height===height
  const px=x+(sameSize?lead(x-previous.x):0)
  const py=y+(sameSize?lead(y-previous.y):0)
  const margin=px===x&&py===y?96:32
  const candidates=[]
  for(const {id,left,top} of tiles(view,512)){
    if(visible.has(id)||failed.has(id))continue
    const gap=Math.max(left-px-width,px-left-tileWidth,top-py-height,py-top-tileHeight)
    // Prefer retaining a recently visible neighbor over decoding another
    // one at a similar distance, especially during small reversals.
    const warm=ready.has(id)||loading.has(id)
    if(gap<margin || warm)candidates.push({id,score:gap-(warm?80:0)})
  }
  // A diagonal pan can uncover three tiles at one corner. Each outer
  // tile costs 29 MiB decoded, so cap extra neighbors on wide screens.
  const corner=visible.size<=2 && px!==x && py!==y
  const limit=visible.size>4?1:corner?3:2
  return candidates.sort((a,b)=>a.score-b.score).slice(0,limit)
}

export function createAtlas(sources,invalidate) {
  const ready=new Map(),loading=new Map(),failed=new Set()
  let needed=new Set(),previous,queue=[]
  function prefetch(){
    if(loading.size)return
    while(queue.length){
      const {id}=queue.shift()
      if(!ready.has(id)&&!failed.has(id)){
        load(id)
        break
      }
    }
  }
  function load(id){
    if(ready.has(id)||failed.has(id))return
    if(loading.has(id))return loading.get(id)
    const image=new Image()
    image.decoding='async'
    image.src=sources?.[id]||(id==='visitor'?'visitor.png':'tiles/'+id+'.webp')
    const task=image.decode().then(()=>{
      if(!id.startsWith('tile-')||needed.has(id)){
        const key=id==='fallback'?'overview':id
        ready.set(key,image)
        invalidate(key)
      }
    }).catch(()=>{
      failed.add(id)
      console.warn('Missing office artwork:',id)
    }).finally(()=>{
      loading.delete(id)
      prefetch()
    })
    loading.set(id,task)
    return task
  }
  function show(view,margin) {
    if(previous && previous.margin===margin && previous.x===view.x && previous.y===view.y &&
      previous.width===view.width && previous.height===view.height)return
    const visible=[...tiles(view,margin)]
    needed=new Set(visible.map(t=>t.id))
    // Replace stale predictions rather than piling up requests. A caller
    // specifying a margin wants exactly that area, with no extra neighbors.
    queue=margin===undefined?neighbors(view,previous,needed,ready,loading,failed):[]
    for(const {id} of queue)needed.add(id)
    previous={...view,margin}
    for(const id of ready.keys())if(id.startsWith('tile-')&&!needed.has(id))ready.delete(id)
    for(const {id} of visible)load(id)
    prefetch()
  }
  async function start(view){
    previous={...view,margin:0}
    const visible=[...tiles(view)]
    needed=new Set(visible.map(t=>t.id))
    // Decode the whole visible area together. A saved view across tile
    // boundaries should never start with one sharp square on a blurry map.
    const detail=Promise.all(visible.map(t=>load(t.id)))
    load('visitor')
    await load('overview')
    if(!ready.has('overview'))await load('fallback')
    await detail
    if(!ready.has('overview')&&!visible.every(t=>ready.has(t.id)))
      throw Error('Missing starter artwork')
  }
  return {start,show,ready}
}

// The full-map underlay is redundant when opaque tiles meet exactly on
// device pixels. Keep it behind fractional seams and beyond the world.
function covered(c,images,view,visible){
  const {x,y,width,height}=view
  if(x < -bounds.x || y < -bounds.y || x+width>bounds.x || y+height>bounds.y)return false
  if(!visible.every(tile=>images.has(tile.id)))return false
  // An individual cache section usually sits entirely within one painting.
  if(visible.length===1)return true
  const m=c.getTransform?.()
  return m && !m.b && !m.c && Number.isInteger(m.a*tileWidth/2) && Number.isInteger(m.d*tileHeight/2) &&
    Number.isInteger(m.e) && Number.isInteger(m.f)
}

export function terrain(c,images,view){
  const {x,y,width,height}=view
  const {x:w,y:h}=bounds
  const visible=[...tiles(view)]
  const overview=images.get('overview')
  if(overview && !covered(c,images,view,visible)){
    // Continue the forest under extra-wide displays without scaling the world.
    for(let row=Math.floor((y+h)/(2*h));row<Math.ceil((y+height+h)/(2*h));row++)
      for(let col=Math.floor((x+w)/(2*w));col<Math.ceil((x+width+w)/(2*w));col++){
        c.save()
        c.translate(2*w*col,2*h*row)
        c.scale(col%2?-1:1,row%2?-1:1)
        c.drawImage(overview,-w,-h,2*w,2*h)
        c.restore()
      }
  }
  for(const {id,left,top} of visible){
    const image=images.get(id)
    if(image)c.drawImage(image,left,top,tileWidth,tileHeight)
  }
}
