import {drawCrown} from './breeze.js'
import {props} from './shore-props.js'
import {trails} from './village-paths.js'

// Anchor depth to the roots, independent of sway, pose and direction.
// At the back the actual leaf outline clips the head first. Around the
// front and sides, ease out of cover over the last few steps to the rim.
export function crownRim({cx,cy,rx,ry},feet){
  const u=(feet.x-cx)/rx,v=Math.max(0,(feet.y-cy)/ry)
  const radius=Math.hypot(u,v)
  if(radius>=1.08)return null
  const t=Math.max(0,(radius-.68)/.4)
  const reveal=t*t*(3-2*t)
  return {dx:-49*u*reveal,dy:-105*v*reveal}
}

// A bridge carries the entire walker above the undergrowth, even where
// their head projects beyond the deck. The near railing stays in front.
const bridges=trails.filter(p=>p.type==='steps')
function onBridge({x,y}){
  return bridges.some(({points:[a,b]})=>{
    const dx=b.x-a.x,dy=b.y-a.y
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)))
    return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<18
  })
}

// Small masks, reused immediately for each visible Wildling. Work in
// world coordinates even when the camera pans or changes pixel density.
function mask(){
  let c
  return (left,top,size)=>{
    c??=new OffscreenCanvas(size,size).getContext('2d')
    c.setTransform(1,0,0,1,-left,-top)
    c.clearRect(left,top,size,size)
    return c
  }
}

export function createDepth({trees,details},atlas,{foreground,paving,furniture=[]}){
  const coverMask=mask(),shadeMask=mask(),scratch=mask()
  const scenery=[
    ...trees.map(tree=>({...tree,sway:true,drop:tree.ry*.29})),
    ...details.map(p=>({...p,drop:p.h*.06,rise:p.h*(p.rx ? .5 : .17)})),
    ...props.map(p=>({...p,path:new Path2D(p.path),drop:p.h*.13})),
    ...furniture,
  ]
  const overDeck=scenery.filter(p=>p.overDeck)
  return (time,{lean,reach,strength})=>{
    function paint(c,p){
      if(p.sway)drawCrown(c,atlas,p,time)
      else if(p.tile)c.drawImage(p.tile,p.x,p.y,p.w,p.h)
      else if(p.path)c.fill(p.path)
      else c.drawImage(atlas,p.sx,p.sy,p.w,p.h,p.x,p.y,p.w,p.h)
    }
    function foliage(c,p,rim,left,top,size){
      if(!rim.dx&&!rim.dy)return paint(c,p)
      // Intersect the crown with an inset copy of its leaf edge.
      // Reveal feet, then shoulders, without fading the whole body
      // or clipping a character where there are no leaves.
      const edge=scratch(left,top,size)
      paint(edge,p)
      edge.save()
      edge.globalCompositeOperation='destination-in'
      edge.translate(rim.dx,rim.dy)
      paint(edge,p)
      edge.restore()
      c.drawImage(edge.canvas,left,top)
    }
    return (person,left,top,size)=>{
      const {y}=person
      const elevated=onBridge(person),far=(y-top)*reach
      let cover,shade
      const overlap=(p,pad=0)=>p.x-pad<left+size&&p.x+p.w+pad>left&&
        p.y-pad<top+size&&p.y+p.h+pad>top
      function occlude(p){
        if(!overlap(p,8))return
        if(p.rx){
          const rim=crownRim(p,person)
          if(!rim)return
          cover??=coverMask(left,top,size)
          foliage(cover,p,rim,left,top,size)
        }else if(y<p.base){
          cover??=coverMask(left,top,size)
          paint(cover,p)
        }
      }
      for(const p of elevated?overDeck:scenery){
        // The sitter is on top of their seat, still under the parasol.
        if(p.seat&&p.base===y&&p.x+p.w/2===person.x)continue
        if(!p.overDeck)occlude(p)
        // Project the painted southeast shadow back up the upright sprite.
        // At the feet it matches the ground. Higher pixels sample farther
        // down the light ray, so a face can emerge before the feet do.
        const dx=lean*(p.offset??p.drop)
        if(y>p.y+p.h+p.drop+8||y+far<p.y+p.drop-8||
          left+size+lean*far<p.x+dx-8||left>p.x+p.w+dx+8)continue
        shade??=shadeMask(left,top,size)
        // A log only shades ankles. Feather the top of short shadows so
        // they don't leave a horizontal seam across a face or shirt.
        const height=p.rise??p.h*.65
        const layer=height>y-top+15?shade:scratch(left,top,size)
        layer.save()
        layer.transform(1,0,-lean,-1/reach,0,y)
        layer.translate(dx,p.drop-y)
        paint(layer,p)
        layer.restore()
        if(layer!==shade){
          layer.save()
          layer.setTransform(1,0,0,1,0,0)
          const end=y-top-height
          const fade=layer.createLinearGradient(0,end,0,end+Math.min(14,height))
          fade.addColorStop(0,'transparent')
          fade.addColorStop(1,'black')
          layer.globalCompositeOperation='destination-in'
          layer.fillStyle=fade
          layer.fillRect(0,0,size,size)
          layer.restore()
          shade.drawImage(layer.canvas,left,top)
        }
      }
      // The paving was laid on top of the original terrain. Subtract its
      // exact ragged edge before adding the posts and foreground shrubs.
      if(cover){
        cover.save()
        cover.setTransform(1,0,0,1,0,0)
        cover.globalCompositeOperation='destination-out'
        for(const p of paving)if(overlap(p)){
          cover.drawImage(p.tile,p.x-left,p.y-top,p.w,p.h)
        }
        cover.restore()
      }
      for(const p of overDeck)occlude(p)
      for(const p of foreground){
        if(!overlap(p))continue
        if(y<p.base){
          cover??=coverMask(left,top,size)
          if(p.draw)p.draw(cover)
          else cover.drawImage(p.tile,p.x,p.y,p.w,p.h)
        }else if(p.shadow){
          // In front of a post, continue its projected ground shadow up
          // the walker instead of masking the walker with the post itself.
          const d=y-p.base
          shade??=shadeMask(left,top,size)
          shade.drawImage(p.shadow,p.x+lean*d,p.y+d*(1+1/reach),p.w,p.h)
        }
      }
      if(shade){
        // Tint the union once so touching crowns never black out a walker.
        shade.setTransform(1,0,0,1,0,0)
        shade.globalCompositeOperation='source-in'
        shade.fillStyle='#102f49'
        shade.fillRect(0,0,size,size)
        shade.globalCompositeOperation='source-over'
      }
      return {cover:cover?.canvas,shade:shade?.canvas,strength,lean,reach}
    }
  }
}
