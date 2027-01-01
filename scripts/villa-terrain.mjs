// The meadow, forest trails and paved walks share one ground layer.
// All distances here are native map pixels.
import {createRequire} from 'node:module'
import {north,southApproach,perimeter,frontWalk,wingWalks,gardenJunctions,westTrail,westApproach,
  wall,gate,sideGate,courtWalk,courtPoint,westGarden,eastGarden} from '../extension/mansion.js'
import {detailBrush} from './shore-details.mjs'
import {sharpen} from './shore-finish.mjs'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const clamp=x=>Math.min(1,Math.max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
function smooth(t){
  const x=clamp(t)
  return x*x*(3-2*x)
}
function randomSequence(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}

// The standard width includes both rows of edging. Keep the full walk
// to the bases of the herons, then wear it away over three map squares.
export const stonePathWidth=88
export const curbWidth=7
const curbRun=145,blockPitch=curbRun/11
const pavingEnd=wall.front+72
const transitionLength=3*72
const outsideWall=(x,y,front=wall.front)=>Math.max(wall.west-x,x-wall.east,wall.back-y,y-front)
const beyondStone=(x,y)=>outsideWall(x,y,pavingEnd)

// A single distance field for the network leaves no interior outlines
// or overlapping strips of curb where the paths meet.
function roads(width,height){
  const field=new Float32Array(width*height).fill(90)
  // Distance along the closest walk lets the individual curb blocks
  // turn with it. Measure over the whole walk, including the bends.
  const along=new Uint16Array(width*height)
  let length
  // Broaden the through walk into a pair of landings. Ease out the
  // extra courses at either end so there is no curb across the steps.
  const roundover=32,reach=stonePathWidth/2+roundover
  const landings=[gardenJunctions.supper,gardenJunctions.pavilion]
  function flare(x){
    for(const point of landings){
      const u=(x-point.x)/243
      if(Math.abs(u)<1)return 30*(1-u*u)**2
    }
    return 0
  }
  function segment(x,y,dx,dy,landing=false){
    const step=Math.hypot(dx,dy)
    if(!step)return
    const terrace=landing&&y+dy/2>1800
    const pad=reach+(terrace?30:0)+2
    const x0=Math.max(0,Math.floor(x+Math.min(dx,0)-pad)),x1=Math.min(width-1,x+Math.max(dx,0)+pad)
    const y0=Math.max(0,Math.floor(y+Math.min(dy,0)-pad)),y1=Math.min(height-1,y+Math.max(dy,0)+pad)
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
      const index=j*width+i
      const t=clamp(((i-x)*dx+(j-y)*dy)/(step*step))
      const d=Math.hypot(x+t*dx-i,y+t*dy-j)-stonePathWidth/2-(terrace?flare(i):0)
      if(d<field[index]){
        field[index]=d
        // At a convex corner the whole fan projects to a single point.
        // Give it the face of a curb block, avoiding a stretched seam.
        const s=length+t*step
        along[index]=t===0||t===1?(Math.floor(s/blockPitch)+.5)*blockPitch:Math.round(s)
      }
    }
    length+=step
  }
  // The two dirt trails still follow the natural curves of the forest.
  function near(p,q){
    const f=Math.min(.35,44/(Math.hypot(q.x-p.x,q.y-p.y)||1))
    return {x:mix(p.x,q.x,f),y:mix(p.y,q.y,f)}
  }
  function curve(a,b,c){
    const n=Math.ceil((Math.hypot(a.x-b.x,a.y-b.y)+Math.hypot(b.x-c.x,b.y-c.y))/8)
    let px=a.x,py=a.y
    for(let i=1;i<=n;i++){
      const t=i/n
      const x=mix(mix(a.x,b.x,t),mix(b.x,c.x,t),t)
      const y=mix(mix(a.y,b.y,t),mix(b.y,c.y,t),t)
      segment(px,py-north,x-px,y-py)
      px=x;py=y
    }
  }
  function path(walk){
    length=0
    let last=walk[0]
    for(let i=1;i<walk.length;i++){
      const p=walk[i]
      const round=i+1<walk.length&&beyondStone(p.x,p.y)>0
      const a=round?near(p,walk[i-1]):p
      const b=round?near(p,walk[i+1]):p
      segment(last.x,last.y-north,a.x-last.x,a.y-last.y,walk===frontWalk)
      if(round)curve(a,p,b)
      last=b
    }
  }
  // Roll a circular curb around the inside of each front junction.
  // Use the distance to the curved walk before adding the straight
  // approaches. Only the center drive continues across the south lawn.
  function soften({x,y},direction){
    const cy=y-north
    for(let j=cy-2*reach;j<=cy+2*reach;j++)for(let i=x-reach;i<=x+reach;i++){
      const index=j*width+i,across=field[index]
      if(across>=roundover||across< -curbWidth-2)continue
      // Work southwards and sample the untouched row ahead.
      if(direction*(across-field[index+width])>0)continue
      const alongSide=reach-Math.abs(i-x)
      const d=roundover-Math.hypot(roundover-across,alongSide)
      field[index]=d
      along[index]=Math.round(roundover*Math.atan2(alongSide,roundover-across))
    }
  }
  path(westTrail)
  path(westApproach)
  soften(westApproach[0],1)
  path(frontWalk)
  soften(perimeter[0],0)
  path(southApproach)
  for(const walk of wingWalks){
    soften(walk[0],-1)
    path(walk)
  }
  path([courtPoint(0,226),...courtWalk])
  path(westGarden)
  path(eastGarden)
  // The seated reader stops in the clearing. The dirt road winds
  // on between the boulders and disappears under the northwest canopy.
  const trace=[[385,1125],[347,1090],[330,1030],[331,964],[323,928],
    [319,873],[340,815],[462,748],[482,693],[476,636],[425,552],
    [439,493],[484,444],[489,380],[458,294],[395,207],[269,124],[200,61]]
  path([westTrail[0],...trace.map(([x,y])=>({x,y:y+north}))])
  return {field,along}
}

// Overlap differently placed samples of the original shoreline instead
// of tiling a single repeating rectangle. Keep the brush marks at 1:1.
function surfaceSamples(shore,samples,size,width,height){
  const random=randomSequence(810)
  const plate=createCanvas(width,height).getContext('2d')
  const tiles=samples.map(([x,y,w,h])=>{
    const tile=createCanvas(w,h),c=tile.getContext('2d')
    c.drawImage(shore,x,y,w,h,0,0,w,h)
    return tile
  })
  const step=Math.floor(size*.5)
  const stamp=createCanvas(size,size),s=stamp.getContext('2d')
  const mask=createCanvas(size,size),m=mask.getContext('2d')
  const r=size/2,edge=m.createRadialGradient(r,r,r*.5,r,r,r)
  edge.addColorStop(0,'#fff')
  edge.addColorStop(1,'#fff0')
  m.fillStyle=edge
  m.fillRect(0,0,size,size)
  for(let y=-step;y<height;y+=step)for(let x=-step;x<width;x+=step){
    const tile=tiles[Math.floor(random()*tiles.length)]
    s.globalCompositeOperation='copy'
    s.drawImage(tile,Math.floor(random()*(tile.width-size)),Math.floor(random()*(tile.height-size)),size,size,0,0,size,size)
    s.globalCompositeOperation='destination-in'
    s.drawImage(mask,0,0)
    plate.save()
    plate.translate(x+r+Math.round((random()-.5)*step*.44),y+r+Math.round((random()-.5)*step*.44))
    plate.rotate(Math.floor(random()*4)*Math.PI/2)
    plate.drawImage(stamp,-size/2,-size/2)
    plate.restore()
  }
  return plate.getImageData(0,0,width,height)
}

// Low washes, then little overlapping scallops at the grass edge.
// Vary both sides independently without moving the road's centerline.
function noise(step,seed){
  const roll=randomSequence(seed)
  const grid=Float32Array.from({length:65536},()=>roll()*2-1)
  return (x,y)=>{
    const u=x/step,v=y/step,i=Math.floor(u),j=Math.floor(v)
    const a=smooth(u-i),b=smooth(v-j)
    const k=(i+j*257)&65535
    return mix(mix(grid[k],grid[k+1&65535],a),mix(grid[k+257&65535],grid[k+258&65535],a),b)
  }
}

// At the gates, let whole flagstones survive at different distances.
// Follow the dark grout in the painting at three times map resolution,
// then grow each stone out to the middle of its surrounding joint.
function stoneWear(pixels,size){
  const wear=new Float32Array(size*size),queue=[]
  const random=randomSequence(117)
  const grout=183
  function spread(start,level){
    for(let i=start;i<queue.length;i++){
      const p=queue[i]
      for(const q of [p-1,p+1,p-size,p+size]){
        if(wear[q]!==0||pixels[q*4+1]<=level||Math.abs(q%size-p%size)>1)continue
        wear[q]=wear[p]
        queue.push(q)
      }
    }
  }
  for(let p=0;p<wear.length;p++){
    if(wear[p]||pixels[p*4+1]<=grout)continue
    wear[p]=random()*2-1
    queue.push(p)
    spread(queue.length-1,grout)
  }
  spread(0,-1)
  return wear
}

// Keep the limestone courses continuous at every fork. Map just the
// slate border along the outside of the union of the walks.
function paving(pavers,coping){
  function sample(image,w,h,sx=0,sy=0,sw=image.width,sh=image.height){
    const c=createCanvas(w,h).getContext('2d')
    c.imageSmoothingQuality='high'
    c.drawImage(image,sx,sy,sw,sh,0,0,w,h)
    return c.getImageData(0,0,w,h).data
  }
  const size=173,depth=curbWidth
  const stone=sample(pavers,size,size)
  const wear=stoneWear(sample(pavers,size*3,size*3),size*3)
  const curb=sample(coping,curbRun,depth,30,294,2112,143)
  return (grass,p,x,y,d,s,u,v,chip,trail=0)=>{
    const edge=d+chip*.5
    const cover=smooth(.55-edge)
    const rim=smooth(edge+depth+.5)
    // Let individual courses wander slightly without bending the drive.
    const i=(x+4*u+5*v)%size,j=(y+4*v-2*u)%size
    let opacity=1
    if(trail>0){
      const block=wear[Math.floor(j*3)*size*3+Math.floor(i*3)]
      const loss=trail+.36*block+.045*u+.05*chip+.14*smooth(1+edge/25)
      const border=1-smooth((trail-.14+.1*u+.06*chip)/.21)
      // Round off the exposed fragments along the verge.
      const inset=smooth((-edge-depth+chip*3)/7)
      const slabs=(1-smooth((loss-.49)/.17))*(1-smooth(trail)*.29)
      opacity=mix(slabs*mix(inset,1,border),border,rim)*smooth((1-trail)/.15)
      if(!opacity)return
    }
    const a=4*(Math.floor(j)*size+Math.floor(i))
    const dx=i%1,dy=j%1
    const next=i>=size-1?4*(1-size):4,below=j>=size-1?4*size*(1-size):4*size
    const b=4*(Math.min(depth-1,Math.max(0,Math.floor(edge+depth)))*curbRun+s%curbRun)
    const shadow=clamp(1-Math.max(0,edge)/4)
    const joint=clamp(1-Math.abs(edge+depth))*.47
    const outline=clamp(1-Math.abs(edge))*.79
    for(let k=0;k<3;k++){
      const top=mix(stone[a+k],stone[a+k+next],dx)
      const bottom=mix(stone[a+k+below],stone[a+k+below+next],dx)
      const face=mix(mix(top,bottom,dy)-13,curb[b+k],rim)+7*v+5*u
      const ink=k===0?46:k===1?57:64
      const color=mix(face,ink,joint)
      const stoneColor=mix(mix(grass[p+k]-shadow*33,color,cover),ink,outline)
      grass[p+k]=mix(grass[p+k],stoneColor,opacity)
    }
  }
}

export function estateTerrain(c,shore,atlas,pavers,coping){
  const {width,height}=c.canvas
  const {field,along}=roads(width,height)
  const pave=paving(pavers,coping)
  const turf=surfaceSamples(shore,[
    [1556,401,179,80],[1238,810,92,133],[476,876,142,60],
    [1540,580,133,65],
  ],60,width,height)
  // Only the sand needs a small swatch. Displace the sample position
  // within it to keep the painterly texture continuous at intersections.
  const sand=surfaceSamples(shore,[
    [2247,95,51,45],[2260,142,30,89],[2246,94,40,38],
  ],28,512,512).data
  const light=noise(153,158),wash=noise(42,194),clump=noise(13,48)
  const leaf=noise(5,64),fine=noise(1.6,45)
  const roadInk=randomSequence(8923)
  const grass=turf.data
  // Follow the gaps in the original canopy above the Forest Library.
  // Carry the meadow furthest down the two open banks between trees.
  const bank=[[0,54],[163,96],[288,172],[374,189],[479,166],[560,119],
    [692,83],[801,144],[980,132],[1128,118],[1271,86],[1379,77],[1470,43]]
  const edgeHeight=new Float32Array(width).fill(43)
  for(let j=1;j<bank.length;j++){
    const [x0,y0]=bank[j-1],[x1,y1]=bank[j]
    for(let x=x0;x<x1;x++)edgeHeight[x]=mix(y0,y1,smooth((x-x0)/(x1-x0)))
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x,p=i*4,d=field[i]
    const v=light(x,y),u=wash(x,y)
    // Keep the source painting below the gate. Vary the seam in both
    // directions so the grassy verges weave into the old wildflowers.
    const entry=smooth((300-Math.abs(x-gate.x))/150)
    const feather=24+entry*28
    // Carry the last stones over the map seam, keeping the original
    // shoreline wildflowers and grass on either side of the trail.
    const bankEnd=Math.max(feather,edgeHeight[x]+entry*31+u*11+v*8)
    const end=mix(bankEnd,pavingEnd+transitionLength+feather/2,entry*smooth(-d/15))
    const alpha=smooth((end-y-north)/feather)
    grass[p+3]=255*alpha
    if(!alpha)continue
    const outside=outsideWall(x,y+north)
    const woodland=smooth((outside+u*49+v*90+30)/180)*(1-entry*smooth((y-2200)/175))
    const shade=v*11+u*4+clump(x,y)*1.7-woodland*(22-13*v)
    grass[p]+=shade*1.25
    grass[p+1]+=shade
    grass[p+2]+=shade*.48+woodland*12
    if(d>13)continue
    const beyond=beyondStone(x,y+north)
    if(beyond<=0){
      if(d<5)pave(grass,p,x,y,d,along[i],u,v,leaf(x,y)+fine(x,y)*.5)
      continue
    }
    const scale=(x>2160&&x<2420&&y>1710?1:.63)*smooth(beyond/85)
    const edge=d+scale*(u*6+clump(x,y)*5.5+leaf(x,y)*3.2+fine(x,y)*.45)
    const ink=clamp(1.26-Math.abs(edge)*.98)*(.73+roadInk()*.2)
    const dirt=smooth(.5-edge)
    const sx=(x+Math.round(5*v))&511,sy=(y+Math.round(7*u))&511
    const sp=4*(sy*512+sx)
    const rim=clamp(1-Math.abs(edge)/6)
    const dark=19*rim-u*4-v*5
    for(let k=0;k<3;k++){
      const tone=mix(grass[p+k]-rim*10,sand[sp+k]-dark,dirt)
      grass[p+k]=mix(tone,k===0?66:k===1?76:47,ink)
    }
    // The surface changes at the gates, but the road keeps its width.
    if(beyond<transitionLength&&d<5){
      pave(grass,p,x,y,d,along[i],u,v,leaf(x,y)+fine(x,y)*.5,beyond/transitionLength)
    }
  }
  const land=createCanvas(width,height).getContext('2d')
  land.putImageData(turf,0,0)
  land.imageSmoothingQuality='high'
  const place=detailBrush(land,atlas)
  // Keep the original tiny leaf outlines and daisy brushwork along
  // the approach, dropping the bright green wash around each mark.
  function stampFromShore([sx,sy,w,h],outline){
    const patch=createCanvas(w,h),ctx=patch.getContext('2d')
    if(outline){
      ctx.beginPath()
      for(const [x,y] of outline)ctx.lineTo(x,y)
      ctx.clip()
    }
    ctx.drawImage(shore,sx,sy,w,h,0,0,w,h)
    const ink=ctx.getImageData(0,0,w,h)
    const a=ink.data
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=4*(y*w+x),g=a[p+1],b=a[p+2]
      const green=smooth((g-110)/63)*smooth((g-b-30)/51)
      const edge=Math.min(x,y,w-1-x,h-1-y)
      a[p+3]*=(1-green)*smooth(edge/Math.min(7,w*.15))
    }
    ctx.putImageData(ink,0,0)
    return (x,y)=>land.drawImage(patch,x-(w>>1),y-(h>>1))
  }
  const tufts=[[1996,5,25,20],[2042,0,30,19],[2136,70,27,28],[2156,98,29,22],
    [2201,129,26,23],[2026,136,25,23],[2398,30,26,19]].map(rect=>stampFromShore(rect))
  const daisies=[[1964,119,27,24],[2080,47,23,21],[2122,52,20,22],
    [2166,225,29,25],[2409,173,35,35],[1995,59,46,27]].map(rect=>stampFromShore(rect))
  // Keep the meadow's seed independent of the number of road pixels.
  const random=randomSequence(805075630)
  // Meadow brush and wildflower sizes match scripts/shore-details.mjs.
  for(let i=0;i<5200;i++){
    const x=Math.floor(random()*width),y=Math.floor(random()*-north)
    const entrance=Math.abs(x-2259)<273&&y>2410
    if((x>wall.west-35&&x<wall.east+35)&&Math.abs(y-2410)<64&&!entrance)continue
    const dist=field[y*width+x]
    const angle=random()*90-45
    if(dist< -9){
      if(beyondStone(x,y+north)<transitionLength/3)continue
      if(random()<.36){
        land.fillStyle='#62563d8c'
        land.beginPath()
        land.ellipse(x,y,random()*2.2+1.2,1+random()*1.2,angle,0,Math.PI*2)
        land.fill()
        land.fillStyle='#eddaacb3'
        land.fillRect(x-1,y-1,2,1)
      }
      continue
    }
    if(dist<9)continue
    const flower=random()<(entrance ? .29 : .071)
    if(entrance||random()<.63){
      const marks=flower?daisies:tufts
      marks[Math.floor(random()*marks.length)](x,y)
      continue
    }
    const name=flower?(i%2?'petals':'daisies'):(i%3?'grass':'blades')
    place(name,x,y,(flower?35:32)+random()*24,angle,flower ? .98 : .79)
  }
  // Keep flower clusters and stone angles fixed when trails change the scatter above.
  const detailRandom=randomSequence(3635926038)
  for(const [x,y] of [[2145,2534],[2063,2508],[2400,2541],[2341,2463],[2356,2165],
    [2070,2284],[405,1070],[312,1166],[809,1189],[608,1804],[3696,1540],[2857,1763],
    [1116,2320],[1280,2298],[1382,2300],[1608,2286],[1712,2312],[1888,2300],
    [2123,2299],[2375,2178],[2492,2256],[2596,2296],[2744,2313],[2892,2306],
    [2959,2319],[3153,2293],[3325,2315],[3428,2247]]){
    for(let i=0;i<9;i++){
      const dx=x+Math.round(detailRandom()*82-41),dy=y+Math.round(detailRandom()*56-28)
      if(field[dy*width+dx]>15)daisies[i%daisies.length](dx,dy)
    }
  }
  // A few unscaled outcrops, with their painted shadows. Feather the
  // surrounding turf only. Adjacent pieces share the same light source.
  const rocks=[
    // Follow the boulder silhouettes where the library trees shade
    // the corners of their source patches.
    [1042,1021,126,124, [[832,670],[590,1980],[3668,1872],[1477,125]],
      [[0,53],[49,19],[55,0],[126,0],[126,87],[98,112],[0,104]]],
    [341,866,164,151, [[650,581],[415,1760],[3695,256],[849,2601]],
      [[3,0],[162,0],[164,112],[139,136],[91,150],[66,145],[50,132],[38,131],[20,111],[13,95],[21,71],[7,61]]],
    [2826,1368,94,102, [[382,520],[261,1088],[517,1824],[3662,1167],[3044,791]]],
    [3176,1295,63,54, [[704,663],[300,1154],[704,1466],[200,2201],[3611,826],[2772,114],[399,2548]]],
    [2648,1638,51,45, [[852,292],[445,1252],[306,1990],[1194,2591],[3745,2230],[1422,1751]]],
    [2729,510,51,40, [[896,753],[396,1202],[97,1711],[584,2195],[3731,1866],[2820,2328]]],
    [2104,227,44,41, [[253,514],[838,1037],[72,2117],[1663,131],[3233,1477]]],
    [3509,42,42,39, [[737,481],[368,711],[487,1071],[3874,541],[3130,2090]]],
    [3246,848,41,34, [[345,1820],[786,2221],[3619,1944],[2816,1893],[1300,581]]],
    [3023,1492,42,35, [[273,1014],[508,139],[936,2266],[3793,1596],[1972,2514]]],
    [3456,1332,78,64, [[707,248],[724,1056],[265,1793],[3693,322],[3262,1774]]],
    [2028,744,78,64, [[391,643],[423,1018],[714,1218],[3651,1498],[1371,1104]]],
  ]
  for(const [sx,sy,w,h,list,outline] of rocks){
    const mark=stampFromShore([sx,sy,w,h],outline)
    for(const [x,y] of list)mark(x,y)
  }
  const accents={
    log:[[540,157,123],[760,1666,121],[3739,771,140]],
    limb:[[363,1260,113],[545,628,98],[210,1877,114],[3114,90,104],[3841,1524,114]],
    root:[[200,1051,74],[521,2068,81],[1807,2499,61],[3624,2214,75]],
    twig:[[453,850,87],[926,583,84],[299,1754,74],[3741,1230,74],[238,2495,103],[1617,685,77]],
    chips:[[508,459,54],[415,1183,57],[594,1859,51],[3759,1121,58],[2951,823,49],[2103,2502,53],[2391,2555,52],[1880,2290,46],[1214,1222,52],[2951,2295,47],[2501,149,42]],
    shale:[[723,414,51],[225,995,59],[114,1537,45],[860,2237,67],[3707,1510,55],[2050,2582,58],[2465,2485,65],[1550,1864,50],[3145,903,48],[1959,318,47]],
    flint:[[1188,1537,34],[2348,2487,42],[1200,952,39],[1662,2239,44],[2884,1615,52]],
    gravel:[[2457,2583,46],[2197,2559,37],[2038,2330,46],[2430,2304,44],[2016,2010,43]],
    fern:[[360,470,61],[592,961,72],[288,1297,59],[880,1644,53],[764,2167,52],[3709,1781,70],[2065,2467,49],[2473,2560,46],[1041,1071,46],[3215,2023,47],[3451,1473,45],[1427,521,54]],
    bloom:[[379,304,57],[283,724,54],[645,1046,68],[119,1610,60],[353,1707,59],[3664,778,63],[2409,2512,37],[2113,2561,43],[1919,1815,57],[2918,1969,59],[3066,531,51],[1320,689,48]],
    bush:[[2019,2459,71],[2504,2515,74],[2552,425,62],[3289,1647,66]],
    daisies:[[2176,2468,37],[2440,2480,39],[1203,1033,35],[1502,1957,51]],
    petals:[[2095,2562,35],[2333,2516,36],[2347,2281,39]],
  }
  for(const [name,list] of Object.entries(accents)){
    for(const [x,y,w] of list)place(name,x,y,w,detailRandom()*80-40)
  }
  // Grass takes hold at the broken curbs. Smaller chips and gravel
  // continue down the beach road and out through the west gate.
  const foot=pavingEnd-north
  place('shoot',gate.x-44,foot+39,23,21)
  place('grass',gate.x-41,foot+67,34,9)
  place('shoot',gate.x+42,foot+58,24,-23)
  place('petals',gate.x+53,foot+78,26,-14)
  place('flint',gate.x-21,foot+119,20,-16,.84)
  place('chips',gate.x+21,foot+156,28,14,.85)
  place('gravel',gate.x-6,foot+191,22,12,.74)
  const trail=sideGate.y-north
  place('shoot',wall.west-50,trail-44,24,-15)
  place('bloom',wall.west-71,trail+43,32,16)
  place('petals',wall.west-86,trail-42,27,13)
  place('gravel',wall.west-112,trail-13,17,20,.74)
  place('flint',wall.west-145,trail+3,22,17,.79)
  place('chips',wall.west-183,trail-4,21,-30,.8)
  place('gravel',wall.west-207,trail+8,15,17,.64)
  // Understory along the open bank above the library.
  place('fern',293,2674,61,-13)
  place('chips',360,2573,40,18)
  place('bloom',1037,2683,56,7)
  place('shale',782,2532,49,-23)
  place('twig',1366,2529,89,-24)
  for(const [x,y] of [[317,2596],[345,2612],[284,2622],[986,2671],[1005,2657],
    [814,2515],[790,2497],[1189,2542],[1224,2531]])daisies[x%daisies.length](x,y)
  const pixels=land.getImageData(0,0,width,height)
  sharpen(pixels)
  land.putImageData(pixels,0,0)
  c.drawImage(land.canvas,0,north)
}
