// Register the expanded shore texture to the painted 72 px squares.
// Keep the supplied centre tile at 1:1, with a local trail connection
// to the east. These are build coordinates, never CSS.
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
import {W,H,left,top,panels,central,crowns} from './shore-layout.mjs'
import {paintDetails,villageTerrain} from './shore-details.mjs'
import {enrichColors,removeSourceGrid,sharpen} from './shore-finish.mjs'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
export {W,H,left,top}
const clamp=(a,b,t)=>Math.max(a,Math.min(b,t))
const fade=t=>{t=clamp(0,1,t);return t*t*(3-2*t)}
export function surface(w,h){
  const canvas=createCanvas(w,h),ctx=canvas.getContext('2d')
  return {canvas,ctx,pixels:ctx.createImageData(w,h)}
}
export async function read(path){
  const tile=await loadImage(path)
  const {ctx}=surface(tile.width,tile.height)
  ctx.drawImage(tile,0,0)
  return ctx.getImageData(0,0,tile.width,tile.height)
}

// Find a join through similar colours in overlapping paintings. A winding
// path through open ground keeps fine lines crisp at the transition.
function seam(a,b,n,depth,offset){
  const from=new Int16Array(n*depth),path=new Int16Array(n)
  let last=new Float64Array(depth),row=new Float64Array(depth)
  for(let i=0;i<n;i++){
    for(let j=0;j<depth;j++){
      const [p,q]=offset(i,j)
      let best=last[j],k=j
      if(j>0&&last[j-1]+4<best){k=j-1;best=last[k]+4}
      if(j+1<depth&&last[j+1]+4<best){k=j+1;best=last[k]+4}
      from[i*depth+j]=k
      row[j]=best+Math.abs(a[p]-b[q])+Math.abs(a[p+1]-b[q+1])+Math.abs(a[p+2]-b[q+2])
        +16*(j/depth-.5)**2
    }
    const tmp=last;last=row;row=tmp
  }
  let k=last.indexOf(Math.min(...last))
  for(let i=n-1;i>=0;i--){path[i]=k;k=from[i*depth+k]}
  return path
}

async function terrain(){
  const {canvas,ctx}=surface(W,H)
  ctx.imageSmoothingQuality='high'
  const pixels=ctx.createImageData(W,H)
  const out=pixels.data
  for(let i=3;i<out.length;i+=4)out[i]=255
  for(const [name,p] of Object.entries(panels)){
    const brush=await loadImage('paintings/Shore-'+name+'.png')
    const k=p.span*p.scale/brush.width
    const w=brush.width*k,h=brush.height*k
    const x0=Math.max(0,Math.ceil(p.x)),y0=Math.max(0,Math.ceil(p.y))
    const x1=Math.min(W,Math.floor(p.x+w)),y1=Math.min(H,Math.floor(p.y+h))
    ctx.drawImage(brush,p.x,p.y,w,h)
    const tile=ctx.getImageData(x0,y0,x1-x0,y1-y0).data
    const cuts=(vertical,start)=>seam(tile,out,vertical?y1-y0:x1-x0,66,(i,j)=>{
      const x=vertical?start+j:x0+i,y=vertical?y0+i:start+j
      return [4*((y-y0)*(x1-x0)+x-x0),4*(y*W+x)]
    })
    const west=name==='N'&&cuts(true,1190),east=name==='N'&&cuts(true,2580)
    const south=(name==='West'||name==='East')&&cuts(false,1293)
    const beach=name==='East'&&cuts(true,2390)
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const i=4*((y-y0)*(x1-x0)+x-x0),j=4*(y*W+x)
      let mix=1
      if(name==='N')mix=fade(.5+Math.min(x-1190-west[y],2580+east[y]-x)/7)
      if(south){
        mix=fade(.5+(y-1293-south[x-x0])/7)
        mix*=name==='West'?fade((1490-x)/200):fade(.5+(x-2390-beach[y-y0])/14)
      }
      const light=tile[i]*.22+tile[i+1]*.65+tile[i+2]*.13
      for(let c=0;c<3;c++){
        const value=tile[i+c]
        // Match the muted pigments of the original meadow.
        const colour=value*.85+light*.055+[7,10,16][c]
        out[j+c]+=(colour-out[j+c])*mix
      }
    }
  }
  return {canvas,ctx,pixels}
}

// Smooth out the small differences in ink and sunlight on either side
// of the join. Use local means along each edge, including across the bay.
function match(a,b,w,h,vertical,far){
  const n=vertical?h:w, m=vertical?w:h
  const colors=Array.from({length:n},()=>[0,0,0,0])
  for(let i=0;i<n;i++){
    for(let j=6;j<74;j+=2){
      const k=far?m-1-j:j,x=vertical?k:i,y=vertical?i:k
      if((x<241&&y<110)||(x>1400&&y>2235))continue
      const p=4*(y*w+x),q=4*((y+top)*W+x+left)
      const diff=[0,1,2].map(c=>a[p+c]-b[q+c])
      const weight=1/(1+(Math.max(...diff.map(Math.abs))/75)**4)
      for(let c=0;c<3;c++)colors[i][c]+=diff[c]*weight
      colors[i][3]+=weight
    }
  }
  return colors.map((_,i)=>{
    const s=[0,0,0,0]
    for(let j=Math.max(0,i-86);j<=Math.min(n-1,i+86);j++){
      const t=1-Math.abs(j-i)/87
      for(let c=0;c<4;c++)s[c]+=t*colors[j][c]
    }
    return s.slice(0,3).map(v=>clamp(-60,72,v/(s[3]+.01)))
  })
}

// Reuse the artist's actual pen strokes inside the extended forest. Keep
// the new silhouettes, cast shadows and points of contact between trees.
// Composite before cutting the atlas so the still and moving trees agree.
function foliage(source,ground,width=W,trees=crowns.slice(central.length)){
  const height=ground.length/(4*width)
  const size=2*Math.max(...crowns.map(([, ,r])=>r))
  const {ctx}=surface(size,size)
  ctx.imageSmoothingQuality='high'
  for(const [x,y,r] of trees){
    if(x>=width||y>=height)continue
    const i=4*(Math.max(0,y)*width+Math.max(0,x))
    if(ground[i]>ground[i+1])continue // golden shrubs
    const seed=Math.abs(31*x+17*y)
    const variants=r<55?[12,13,14,18]:r>100?[2,3,7]:[2,3,4,5,6,7]
    const [u,v,a,b]=central[variants[seed%variants.length]]
    const scale=Math.min(1.14,r/Math.min(a,b))
    ctx.save()
    ctx.translate(r,r)
    ctx.rotate((seed%83-41)*Math.PI/180)
    ctx.scale(scale,scale)
    ctx.drawImage(source,-u,-v)
    ctx.restore()
    const sprite=ctx.getImageData(0,0,r*2,r*2).data
    // Sample the local light under the canopy. This also works where the
    // shadow of the treeline falls across just part of a group.
    const tint=[0,0,0]
    let count=0
    for(let dy=-r;dy<r;dy+=3)for(let dx=-r;dx<r;dx+=3){
      if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height||dx*dx+dy*dy>.45*r*r)continue
      const p=4*((dy+r)*r*2+dx+r),q=4*((y+dy)*width+x+dx)
      for(let c=0;c<3;c++)tint[c]+=ground[q+c]-sprite[p+c]
      count++
    }
    if(!count)continue
    for(let c=0;c<3;c++)tint[c]=clamp(-32,20,.76*tint[c]/count)
    for(let dy=-r;dy<r;dy++)for(let dx=-r;dx<r;dx++){
      if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height)continue
      const p=4*((dy+r)*r*2+dx+r),q=4*((y+dy)*width+x+dx)
      // Some crowns have deep notches. Leave sunlit grass visible there.
      const alpha=fade((.74-Math.hypot(dx,dy)/r)/.22)*fade((136-ground[q])/45)
      if(!alpha)continue
      for(let c=0;c<3;c++){
        const leaf=sprite[p+c]+tint[c]
        ground[q+c]+=alpha*(leaf-ground[q+c])
      }
    }
  }
}

// The daylight painting spans both the expanded forest and the shaded
// corner of the supplied tile. Join them in sunlit grass, away from the
// old shadow boundary. Trace the joins around the finer ink marks.
async function lightForest(ctx,{data},source){
  const image=await loadImage('paintings/Shore-Sunlight.png')
  const w=1920,h=1280
  if(image.width*h!==image.height*w)throw Error('Forest lighting must be 3:2')
  ctx.drawImage(image,0,0,w,h)
  const patch=ctx.getImageData(0,0,w,h).data
  // Match the softer greens and blue-black ink in the eastern grove.
  // Keep the meadow and the highlights on the trail in full sunlight.
  for(let i=0;i<patch.length;i+=4){
    const leaf=fade((patch[i+1]-patch[i]-35)/45)*fade((151-patch[i])/42)
    patch[i]=patch[i]*.84+10-leaf*12
    patch[i+1]=patch[i+1]*.83+10-leaf*16
    patch[i+2]=patch[i+2]*.86+14-leaf*4
  }
  // Two previously shaded crowns in the original tile also meet this join.
  foliage(source,patch,w,[...crowns.slice(0,2),...crowns.slice(central.length)])
  const east=y=>clamp(1395,1710,2350-y)
  const south=x=>Math.min(1216,820+Math.abs(x-780))
  const join=(x,y)=>[4*(y*w+x),4*(y*W+x)]
  const right=seam(patch,data,h,96,(y,d)=>join(east(y)+d,y))
  const bottom=seam(patch,data,w,60,(x,d)=>join(x,south(x)+d))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dist=Math.min(east(y)+right[y]-x,south(x)+bottom[x]-y)
    if(dist<=-5)continue
    const amount=fade(.5+dist/10),i=4*(y*w+x),j=4*(y*W+x)
    for(let c=0;c<3;c++)data[j+c]+=(patch[i+c]-data[j+c])*amount
  }
}

async function build(){
  const original=await read('paintings/Original-shore.jpg')
  removeSourceGrid(original)
  const {data:a,width:w,height:h}=original
  const {canvas,ctx,pixels}=await terrain(),b=pixels.data
  const source=createCanvas(w,h)
  source.getContext('2d').putImageData(original,0,0)
  foliage(source,b)
  const L=match(a,b,w,h,true,false),R=match(a,b,w,h,true,true)
  const N=match(a,b,w,h,false,false),S=match(a,b,w,h,false,true)
  const border=(vertical,far)=>seam(a,b,vertical?h:w,43,(i,j)=>{
    const d=far?(vertical?w:h)-6-j:5+j
    const x=vertical?d:i,y=vertical?i:d
    return [4*(y*w+x),4*((y+top)*W+x+left)]
  })
  const west=border(true,false),east=border(true,true)
  const north=border(false,false),south=border(false,true)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const tx=x-left,ty=y-top,px=clamp(0,w-1,tx),py=clamp(0,h-1,ty)
    const dx=Math.min(tx,w-tx-1),dy=Math.min(ty,h-ty-1)
    const hx=(dx===tx?L:R)[py],hy=(dy===ty?N:S)[px]
    const p=4*(ty*w+tx),q=4*(y*W+x)
    const r=Math.hypot(Math.min(dx,0),Math.min(dy,0))
    const ocean=fade((ty-1360)/190)*fade((1300-tx)/240)
    const influence=1-fade(r/(370+220*ocean))
    const lateral=fade(.5+(dy-dx)/145)
    const cut=Math.min(dx-(dx===tx?west:east)[py],dy-(dy===ty?north:south)[px])
    const crossing=fade((ty-1260)/160)*fade((1580-ty)/110)*fade((140-tx)/90)
    const wave=fade((ty-2120)/125)*fade((1200-tx)/150)
    const edge=fade((cut-1)/8)
    const blend=(edge+(fade(Math.min(dx,dy)/52)-edge)*Math.max(crossing,wave))
      *fade(Math.max(tx-225,ty-96)/18)
      *fade(Math.max(1418-tx,2251-ty)/17)
    if(blend===1){
      for(let c=0;c<3;c++)b[q+c]=a[p+c]
      continue
    }
    for(let c=0;c<3;c++){
      const balance=lateral*hx[c]+(1-lateral)*hy[c]
      const v=b[q+c]+influence*((1-ocean)*.52*clamp(-30,32,balance)+ocean*balance)
      b[q+c]=blend?v*(1-blend)+a[p+c]*blend:v
    }
  }
  await paintDetails(ctx,pixels,source)
  await lightForest(ctx,pixels,source)
  sharpen(pixels)
  enrichColors(pixels)
  ctx.putImageData(pixels,0,0)
  await villageTerrain(ctx)
  writeFileSync('Shoreline.png',canvas.toBuffer('image/png'))
}
if(process.argv[1]?.endsWith('shore-map.mjs'))await build()
