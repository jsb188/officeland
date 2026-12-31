// Compile the painted map into world-space sprite layers. Run after shore-map.mjs.
import {writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {surface,read} from './shore-map.mjs'
import {W,H,central,crowns} from './shore-layout.mjs'
import {waterMask,clearCrests,featherShallows} from './shore-water.mjs'
const dest='extension/shore/'
const {min,max,round,ceil,sin,cos,PI}=Math
const clip=t=>min(1,max(0,t))
const {data:ink}=await read('Shoreline.png')
const ground=surface(W,H)
const plate=ground.pixels.data
const trees=[]
const water={x:0,y:1440,w:W,h:H-1440}
const sea=surface(water.w,water.h),foam=surface(water.w,water.h)

function save(layer,name){
  layer.ctx.putImageData(layer.pixels,0,0)
  const input=layer.canvas.toBuffer('image/png')
  const file=name.endsWith('png') ? input : execFileSync('cwebp',
    ['-quiet','-lossless','-m','3','-mt','-o','-','--','-'],{input,maxBuffer:64*1024*1024})
  writeFileSync(dest+name,file)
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
for(const [cx,cy,a,b] of crowns){
  const x=max(0,cx-ceil(a*1.32)),y=max(0,cy-ceil(b*1.32))
  const w=min(W,cx+ceil(a*1.32))-x,h=min(H,cy+ceil(b*1.32))-y
  if(sx+w+2>width){sy+=row+4;sx=2;row=0}
  trees.push({x,y,w,h,sx,sy})
  sx+=w+4
  row=max(row,h)
}
const atlas=surface(width,sy+row+2)
for(const [index,[cx,cy,a,b]] of crowns.entries()){
  const {x,y,w,h,sx,sy}=trees[index]
  const radius=contour(cx,cy,a,b,index>=central.length)
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const dx=(x+u-cx)/a,dy=(y+v-cy)/b
    const angle=Math.atan2(dy,dx)/(2*PI)
    const j=round((1+angle)*radius.length)%radius.length
    const distance=(radius[j]-Math.hypot(dx,dy))*a
    const alpha=round(255*clip(.5+distance/2.3))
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
save(ground,'land.webp')
save(atlas,'trees.png')
save(foam,'foam.png')
save(sea,'water.webp')
writeFileSync(dest+'sprites.json',JSON.stringify({width:W,height:H,trees,water},null,2)+'\n')
console.log(trees.length+' crowns on '+width+' × '+atlas.canvas.height+' atlas')
