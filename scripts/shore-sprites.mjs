// Compile the painted map into world-space sprite layers. Run after shore-map.mjs.
import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {surface,read} from './shore-map.mjs'
import {detailMasks} from './shore-details.mjs'
import {W,H,central,crowns,bridgeShrubs,honeyGrove} from './shore-layout.mjs'
import {waterMask,clearCrests,featherShallows} from './shore-water.mjs'
import {landTiles} from '../extension/shore-land.js'
import {beachSprites} from '../extension/beach.js'
const dest='extension/shore/'
const {min,max,round,ceil,sin,cos,PI}=Math
const clip=t=>min(1,max(0,t))
const {data:ink}=await read('Shoreline.png')
const ground=surface(W,H)
const plate=ground.pixels.data
const trees=[]
const water={x:0,y:1440,w:W,h:H-1440}
const sea=surface(water.w,water.h),foam=surface(water.w,water.h)

function png(layer){
  layer.ctx.putImageData(layer.pixels,0,0)
  return layer.canvas.toBuffer('image/png')
}
function webp(input,name,...options){
  writeFileSync(dest+name,execFileSync('cwebp',
    ['-quiet','-m','6','-mt',...options,'-o','-','--','-'],{input,maxBuffer:64*1024*1024}))
}
plate.set(ink)

const coverage=new Uint8Array(W*H)

// Trace each crown along the strongest outward change in foliage or ink.
// The radius prior disambiguates the touching trees of the northern forest.
function contour(x,y,a,b,outer){
  const n=ceil(PI*(a+b))
  const curve=new Float32Array(n)
  const at=(x,y)=>4*(min(H-1,max(0,round(y)))*W+min(W-1,max(0,round(x))))
  function leaf(i){
    const r=ink[i],g=ink[i+1],b=ink[i+2]
    return clip((g-r-8)/22)*clip((g-b+13)/25)*clip((168-r)/50)
  }
  // In a sunlit clearing the distant rim of a rock can be darker than the
  // leaf outline. Stop following that ray as soon as it exits the crown.
  const middle=at(x,y)
  const green=outer && ink[middle+1]>=ink[middle]
  const beyond=i=>{
    const r=ink[i],g=ink[i+1],b=ink[i+2]
    return r>146 || (r>86 && g-r<13) || (g>68 && b>g+8)
  }
  for(let j=0;j<n;j++){
    const angle=j*2*PI/n,dx=cos(angle)*a,dy=sin(angle)*b
    const sample=d=>at(x+dx*d,y+dy*d)
    let best=-Infinity,limit=1.22*a
    if(green){
      for(let k=round(.54*a);k<limit;k++){
        if(beyond(sample(k/a))&&beyond(sample((k+2)/a))&&beyond(sample((k+4)/a))){
          limit=k
          break
        }
      }
    }
    curve[j]=limit/a
    for(let k=round(.6*a);k<limit;k++){
      const r=k/a,i=sample(r),inside=sample(r-4/a),outside=sample(r+3/a)
      const edge=leaf(inside)-leaf(outside)
      const line=clip((128-ink[i+1])/74)
      const contrast=clip((ink[outside+1]-ink[i+1])/69)
      const score=edge+line*.85+contrast*.85-23*(r-.97)**2
      if(score>best){best=score;curve[j]=min(limit,k+1)/a}
    }
  }
  const edge=curve.map((v,i)=>{
    const window=[]
    for(let j=-3;j<=3;j++)window.push(curve[(i+n+j)%n])
    return .2*v+.8*window.sort((a,b)=>a-b)[3]
  })
  // Keep neighbouring rays together where the ink outline continues into a
  // second tree. Isolated spikes here would drag grass along with the leaves.
  for(let j=0;j<2*n;j++){
    const i=j%n
    edge[i]=min(edge[i],edge[(i+n-1)%n]+1.45/a)
  }
  for(let j=2*n-1;j>=0;j--){
    const i=j%n
    edge[i]=min(edge[i],edge[(i+1)%n]+1.45/a)
  }
  return edge
}

const width=2048
let sx=2,sy=2,row=0
function pack(w,h){
  if(sx+w+2>width){sy+=row+4;sx=2;row=0}
  const origin={sx,sy}
  sx+=w+4
  row=max(row,h)
  return origin
}
for(const [cx,cy,a,b] of crowns){
  const x=max(0,cx-ceil(a*1.32)),y=max(0,cy-ceil(b*1.32))
  const w=min(W,cx+ceil(a*1.32))-x,h=min(H,cy+ceil(b*1.32))-y
  // Preserve the root and radii even when the atlas crop hits a map edge.
  trees.push({x,y,w,h,...pack(w,h),cx,cy,rx:a,ry:b})
}
// The two overlapping cottage shrubs have deep notches between their
// crowns. Trace the outer leaves so the moving cutout carries no grass or
// cliff pixels onto the timber. Coordinates are relative to the painting.
function shrubMask({x,y,w,h}){
  const {ctx}=surface(w,h)
  ctx.translate(1317-x,1012-y)
  ctx.beginPath()
  for(const [u,v] of [
    [219,215],[225,213],[222,208],[233,209],[230,200],[243,203],
    [243,191],[250,195],[254,191],[261,199],[266,193],[269,198],
    [275,193],[277,198],[282,196],[282,202],[291,198],[289,204],
    [302,207],[299,214],[305,218],[297,222],[302,228],[294,230],
    [301,236],[297,242],[302,246],[296,247],[302,253],[287,257],
    [289,264],[278,263],[275,267],[274,260],[266,269],[266,265],
    [252,277],[260,284],[253,286],[259,292],[249,292],[253,304],
    [247,303],[248,308],[239,305],[235,320],[228,319],[222,323],
    [216,321],[211,309],[207,312],[208,302],[195,305],[193,301],
    [198,294],[186,295],[192,288],[183,285],[189,276],[182,269],
    [190,266],[188,258],[201,257],[203,255],[211,256],[212,246],
    [217,250],[221,243],[229,247],[230,241],[223,237],[228,233],
    [224,231],[227,227],[220,226],[225,220],
  ])ctx.lineTo(u,v)
  ctx.closePath()
  ctx.fill()
  return ctx.getImageData(0,0,w,h).data
}
trees[bridgeShrubs].overDeck=true
const leaves=shrubMask(trees[bridgeShrubs])
const marks=await detailMasks(pack)
// Append after the cutouts to preserve orchard indices and atlas crops.
const grove=honeyGrove.map(([,cx,cy,rx,ry])=>{
  const w=rx*2,h=ry*2
  return {x:cx-rx,y:cy-ry,w,h,...pack(w,h),cx,cy,rx,ry}
})
trees.push(...grove)
const atlas=surface(width,sy+row+2)
const details=marks.map(({mask,...p})=>{
  for(let v=0;v<p.h;v++)for(let u=0;u<p.w;u++){
    atlas.pixels.data[4*((p.sy+v)*width+p.sx+u)+3]=mask.data[4*(v*p.w+u)+3]
  }
  return p
})
for(const [index,[cx,cy,a,b]] of crowns.entries()){
  const {x,y,w,h,sx,sy}=trees[index]
  const radius=contour(cx,cy,a,b,index>=central.length)
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const dx=(x+u-cx)/a,dy=(y+v-cy)/b
    const angle=Math.atan2(dy,dx)/(2*PI)
    const j=round((1+angle)*radius.length)%radius.length
    const distance=(radius[j]-Math.hypot(dx,dy))*a
    const alpha=index===bridgeShrubs?leaves[4*(v*w+u)+3]:round(255*clip(.5+distance/2.3))
    const k=(y+v)*W+x+u
    if(!alpha)continue
    const q=((sy+v)*width+sx+u)*4
    atlas.pixels.data.set(ink.subarray(4*k,4*k+3),q)
    atlas.pixels.data[q+3]=alpha
    coverage[k]=max(coverage[k],alpha)
  }
}

// Extend the stationary background a few pixels underneath moving edges.
// The hidden centre stays filled so a cropped crown can also sway at a map edge.
function bleed(mask,base,width,height,radius){
  const filled=mask.map(a=>a>128?0:1)
  let queue=[]
  for(let i=width+1;i<mask.length-width-1;i++){
    if(!filled[i]&&(filled[i-1]||filled[i+1]||filled[i-width]||filled[i+width]))queue.push(i)
  }
  for(let pass=0;pass<radius&&queue.length;pass++){
    const next=[]
    for(const i of queue){
      if(filled[i])continue
      let r=0,g=0,b=0,n=0
      for(const j of [i-1,i+1,i-width,i+width]){
        if(filled[j]===1){
          r+=base[4*j];g+=base[4*j+1];b+=base[4*j+2];n++
        }else if(!filled[j]&&j>width&&j<width*(height-1))next.push(j)
      }
      if(!n)continue
      const p=i*4
      base[p]=r/n;base[p+1]=g/n;base[p+2]=b/n
      filled[i]=2
    }
    for(const i of queue)filled[i]=1
    queue=next
  }
}
bleed(coverage,plate,W,H,10)

const area=waterMask(sea.ctx,water)
const seaData=sea.pixels.data,crest=foam.pixels.data
const seaOffset=water.y*W*4
const froth=new Uint8Array(area.length/4)
for(let p=0;p<area.length;p+=4){
  if(!area[p+3])continue
  const i=p+seaOffset,r=ink[i],g=ink[i+1],b=ink[i+2]
  const amount=clip((r-169)/23)*clip((g-179)/21)*clip((b-139)/24)*clip((g-r+20)/15)
  if(!amount)continue
  crest[p]=r;crest[p+1]=g;crest[p+2]=b;crest[p+3]=255*amount
  froth[p/4]=min(255,amount*800)
}
// Fill just under the moving crests with the immediate shallow-water colour.
clearCrests(plate.subarray(seaOffset),area,froth,W)
featherShallows(area,W)
for(let p=0;p<area.length;p+=4){
  if(!area[p+3])continue
  const i=seaOffset+p
  seaData[p]=plate[i];seaData[p+1]=plate[i+1];seaData[p+2]=plate[i+2];seaData[p+3]=area[p+3]
}
// Pack the new cottage next to the original roofs so the loader still
// decodes a single sheet. Preserve the old sprite rectangles.
const roofs=surface(1822,1254)
roofs.ctx.putImageData(await read('paintings/Shore-village-roofs.png'),0,0)
const gold=surface(1254,1254)
gold.ctx.putImageData(await read('paintings/Shore-Honey-Cottage.png'),0,0)
roofs.ctx.imageSmoothingQuality='high'
roofs.ctx.drawImage(gold.canvas,52,59,1112,1112,1260,6,556,556)
// Share the village bitmap with the beach. Trim the transparent margins
// so a mirrored chair still lines up with the same sitting position.
const beach=surface(1536,1024)
beach.ctx.putImageData(await read('paintings/Shore-Beach.png'),0,0)
const beachCuts={
  red:[58,55,402,406],gold:[562,54,402,406],table:[1091,85,350,339],
  tealChair:[85,548,350,428],coralChair:[582,547,350,424],bed:[1043,551,460,432],
}
for(const [name,rect] of Object.entries(beachCuts)){
  roofs.ctx.drawImage(beach.canvas,...rect,...beachSprites[name])
}
webp(roofs.canvas.toBuffer('image/png'),'village-roofs.webp','-q','95')
// Only a single joined shadow goes on the terrain. The transparent
// crowns sway independently behind the roof, including at its edges.
ground.ctx.putImageData(ground.pixels,0,0)
atlas.ctx.putImageData(atlas.pixels,0,0)
const sheet=surface(1254,1254)
sheet.ctx.putImageData(await read('paintings/Shore-Honey-Grove.png'),0,0)
const cells=[[26,45,614,549],[672,60,542,518],[52,670,540,519],[649,735,560,406]]
const shade=surface(680,550)
const left=1340,top=550
atlas.ctx.imageSmoothingQuality='high'
for(const [i,{x,y,w,h,sx,sy,rx,ry}] of grove.entries()){
  const [cell]=honeyGrove[i]
  atlas.ctx.drawImage(sheet.canvas,...cells[cell],sx,sy,w,h)
  shade.ctx.drawImage(atlas.canvas,sx,sy,w,h,x-left+round(rx*.19),y-top+round(ry*.29),w,h)
}
shade.ctx.globalCompositeOperation='source-in'
shade.ctx.fillStyle='#123849'
shade.ctx.fillRect(0,0,shade.canvas.width,shade.canvas.height)
ground.ctx.globalAlpha=.39
ground.ctx.drawImage(shade.canvas,left,top)
const land=ground.canvas.toBuffer('image/png')
// Near-lossless moves a colour by a couple of levels at most. Regular WebP
// halves the colour resolution, which smudges the ink outlines.
for(const {name,image:{x,y,w,h}} of landTiles)webp(land,name,'-near_lossless','60','-crop',...[x,y,w,h].map(String))
// PNG decodes the tree sheet faster than WebP does, and stays lossless.
writeFileSync(dest+'trees.png',atlas.canvas.toBuffer('image/png'))
writeFileSync(dest+'foam.png',png(foam))
// The water is a soft, moving wash, so it can take regular compression.
webp(png(sea),'water.webp','-q','92','-sharp_yuv')
writeFileSync(dest+'sprites.json',JSON.stringify({width:W,height:H,trees,water,details},null,2)+'\n')
console.log(trees.length+' crowns on '+width+' × '+atlas.canvas.height+' atlas')
