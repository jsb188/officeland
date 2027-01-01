// Painted ground details are compiled into the shore once.
// No extra textures, randomness or per-frame drawing in a new tab.
import {createRequire} from 'node:module'
import {W,H,left,top} from './shore-layout.mjs'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')

// These paintings were made from the finished shoreline. Register only
// the changed contours after colour grading, before separating moving leaves.
export async function villageTerrain(ctx){
  const painting=name=>loadImage('paintings/Shore-'+name+'.png')
  function bank(image,x,y,w,h,edge,source=[0,0,image.width,image.height]){
    const patch=createCanvas(w,h),c=patch.getContext('2d')
    c.filter='blur(3px)'
    c.beginPath()
    for(const p of edge)c.lineTo(...p)
    c.closePath()
    c.fill()
    c.filter='none'
    c.globalCompositeOperation='source-in'
    c.imageSmoothingQuality='high'
    c.drawImage(image,...source,0,0,w,h)
    ctx.drawImage(patch,x,y)
  }
  // Join the east meadow at its original height, then fit the cliff below
  // the west landing without moving the path, the bridge or the east tree.
  const meadow=await painting('Bridge-Meadow')
  bank(meadow,2624,1360,475,400,[
    [145,196],[184,107],[207,76],[236,81],[245,98],[279,113],[286,113],
    [315,115],[349,140],[376,168],
    [395,196],[393,228],[401,249],[390,275],[373,283],[362,301],[310,302],
    [244,283],[199,289],[155,290],
  ])
  bank(meadow,2633,1414,480,344,[
    [22,183],[72,170],[108,159],[127,140],[126,126],[110,91],[108,64],
    [140,57],[163,37],[185,39],[202,52],[215,91],[246,99],[261,159],
    [257,204],[221,232],[152,233],[134,251],[142,276],[188,326],[171,338],
    [76,337],[71,296],[52,276],[27,269],[6,271],[6,215],
  ])
  bank(await painting('Bridge-Shrubs'),1317,1012,400,400,[
    [177,183],[231,184],[294,197],[319,219],[308,274],[269,306],
    [235,343],[180,342],[134,311],[139,249],[169,232],
  ])
  bank(await painting('Honey-Garden'),1360,690,560,448,[
    [55,143],[116,107],[193,80],[259,57],[360,78],[406,159],
    [448,270],[529,323],[536,385],[506,420],[469,439],[404,441],[369,430],[335,360],
    [294,335],[228,337],[170,315],[94,329],[55,298],[45,224],
  ])
  // Clear the cove boulder and its shadow down to the wet sand.
  bank(await painting('Cove-Sand'),2880,1880,480,400,[
    [160,201],[196,173],[239,139],[306,127],[320,177],[290,231],
    [259,265],[225,278],[204,269],[186,239],[162,238],
  ])
  // Both swimming patches share one sheet. Keep the shoreline and the
  // small stones outside the edited areas in their original positions.
  const bays=await painting('Swimming')
  const side=bays.width
  bank(bays,260,1670,400,400,[
    [70,70],[149,72],[168,147],[220,208],[332,238],[345,320],
    [265,348],[127,350],[46,289],[39,190],
  ],[0,0,side,side])
  bank(bays,1610,1556,400,400,[
    [139,121],[243,120],[280,191],[265,250],[227,290],[124,252],[104,188],
  ],[0,side,side,side])
}

// Register the new trail across the join, retaining the original trees and
// both ends of the existing roads. Coordinates are local to the pass painting.
function pass(ctx,image){
  const patch=createCanvas(1152,720),c=patch.getContext('2d')
  c.filter='blur(6px)'
  c.beginPath()
  for(const [x,y] of [
    [243,417],[267,368],[330,348],[392,384],[449,401],[473,392],
    [538,365],[589,329],[607,267],[671,213],[733,158],[832,189],
    [900,230],[923,290],[899,347],[981,387],[998,456],[952,483],
    [881,494],[823,532],[764,531],[725,478],[637,441],[593,470],
    [505,512],[438,468],[345,469],[286,477],[224,465],
  ])c.lineTo(x,y)
  c.closePath()
  c.fill()
  c.filter='none'
  c.globalCompositeOperation='source-in'
  c.imageSmoothingQuality='high'
  c.drawImage(image,0,0,1152,720)
  ctx.drawImage(patch,1920,216)
}

// Individual ink cutouts in the reference sheet. The visible extents vary
// within the cells so use the artwork bounds when centering a small accent.
const frames={
  log:[60,109,244,124],root:[363,77,206,184],limb:[666,105,235,133],twig:[974,101,215,122],
  bush:[72,372,225,209],shoot:[365,392,202,165],fern:[651,376,247,203],bloom:[964,381,238,194],
  chips:[71,697,196,160],shale:[369,691,197,184],flint:[678,714,205,156],gravel:[970,689,226,186],
  petals:[60,1004,195,191],blades:[375,1013,186,174],daisies:[668,1000,224,186],grass:[965,1011,228,175],
}

// World anchors, footprint width and rotation in degrees. Large branches sit
// on the banks and at the foot of the canopy, clear of the walking surface.
const placements={
  log:[[988,1179,140,-35],[3228,928,128,16],[3587,1810,131,-12]],
  root:[[325,1251,78,7],[3113,303,83,18],[2848,1790,80,-49],[3643,2611,85,29]],
  limb:[[574,1500,135,6],[3775,1097,121,-16],[3397,220,107,12],[1967,159,100,2]],
  twig:[[753,759,125,-4],[358,835,77,42],[318,1290,72,31],[1088,1049,73,-24],
    [2408,219,86,42],[2855,458,73,-4],[3446,475,65,24],[2958,726,94,47],
    [2946,1520,76,82],[3290,1828,107,27],[2864,2186,93,8],[3109,2573,88,44],
    [3555,2853,104,12],[3809,1822,83,-69]],
  bush:[[248,1197,69,-21],[763,873,59,9],[1010,1106,68,20],[624,1344,64,4],
    [1864,248,61,-15],[2607,80,55,8],[2959,298,57,15],[3320,474,70,-12],
    [3566,711,63,12],[2829,1154,64,24],[3373,1323,69,5],[2998,1557,66,-5],
    [3481,1727,70,21],[3102,2670,57,-19],[3730,2601,67,22]],
  shoot:[[524,975,44,8],[252,1441,39,12],[1016,1305,44,-5],[1682,176,39,10],
    [2507,64,41,-18],[2840,445,37,11],[3080,279,38,-5],[3160,841,41,17],
    [3383,778,46,1],[3570,801,45,2],[3798,1149,47,26],[2938,1724,43,-21],
    [3321,1637,45,-9],[3643,1738,46,8],[2773,2630,39,2],[3583,2765,45,20]],
  fern:[[160,1186,71,0],[701,882,53,-11],[786,1490,70,25],[1079,1173,68,-10],
    [2028,183,52,21],[2803,94,71,-15],[3033,231,53,7],[3455,276,72,-11],
    [3662,655,62,8],[3200,980,71,9],[3494,1226,67,18],[2810,1850,60,-25],
    [3290,1565,72,21],[3780,1860,60,19],[2810,2478,51,0],[3264,2641,61,-14],
    [3811,2834,60,8]],
  bloom:[[622,1020,52,12],[901,966,57,0],[1109,1546,60,-19],[1899,201,60,-14],
    [2333,129,61,17],[3015,382,54,-17],[3484,570,59,9],[3150,1113,62,21],
    [2852,925,56,-14],[3691,1418,56,4],[2790,1904,46,-20],[3026,2739,61,11],
    [3423,2651,59,4]],
  chips:[[70,1254,69,41],[230,1515,68,-11],[650,1120,72,-6],[685,935,55,5],
    [1995,212,76,12],[2518,167,55,-11],[2954,164,68,-8],[3184,284,65,27],
    [3343,589,68,-28],[3498,772,54,3],[3060,906,74,-17],[2792,951,73,14],
    [3353,1141,64,55],[3838,1120,63,-21],[3058,1581,66,8],[3178,1856,63,-11],
    [3498,1803,56,2],[2797,2230,52,-23],[3593,2675,83,-5]],
  shale:[[132,1280,60,15],[463,782,65,-25],[504,1448,57,-9],[869,1158,54,25],
    [1099,1262,80,-19],[2095,108,68,4],[2357,234,70,-15],[2854,600,53,-13],
    [3344,284,69,18],[3518,75,63,38],[3037,742,54,-14],[3124,895,63,-10],
    [3313,962,48,16],[3748,780,70,-10],[3275,1279,74,7],[2816,1674,68,24],
    [3355,1814,68,-11],[3790,2585,66,24],[3117,2627,58,-11]],
  flint:[[699,1270,55,43],[916,1224,62,21],[759,1534,53,28],[2113,237,75,10],
    [2384,86,70,-36],[2897,682,72,-11],[3072,338,63,24],[3218,771,58,22],
    [3506,201,73,-14],[3479,947,49,-17],[3044,1214,56,3],[3550,1297,70,7],
    [3121,1539,72,-9],[3600,1774,54,8],[2789,1948,66,5],[3320,2851,58,20]],
  gravel:[[517,807,53,3],[851,804,59,11],[353,1531,69,-22],[584,1288,59,25],
    [952,1549,65,27],[2172,181,54,3],[3082,185,58,-8],[3366,97,70,-25],
    [3623,692,63,-17],[3458,712,47,0],[3017,969,63,19],[2970,1354,57,12],
    [3245,1465,53,-23],[3213,1543,75,-8],[3667,1856,57,24],[3048,2122,63,35]],
}

// Save the alpha of the larger ground decorations for the same walking
// masks as the trees. Leave loose twigs, flowers and pebbles underfoot.
export async function detailMasks(pack){
  const sheet=await loadImage('paintings/Shore-Details.png')
  const marks=[]
  for(const name of ['bush','fern','shoot','log','root','limb']){
    const frame=frames[name]
    const foliage=['bush','fern','shoot'].includes(name)
    for(const [cx,cy,width,degrees] of placements[name]){
      const height=Math.round(width*frame[3]/frame[2]*2)/2
      const angle=degrees*Math.PI/180
      const a=Math.abs(Math.cos(angle)),b=Math.abs(Math.sin(angle))
      const w=Math.ceil(a*width+b*height)+2,h=Math.ceil(a*height+b*width)+2
      const c=createCanvas(w,h).getContext('2d')
      c.translate(w/2,h/2)
      c.rotate(angle)
      c.drawImage(sheet,...frame,-width/2,-height/2,width,height)
      const mask=c.getImageData(0,0,w,h)
      const depth=foliage?{cx,cy,rx:width/2,ry:height/2}:{base:cy+h*.3}
      marks.push({...pack(w,h),x:cx-w/2,y:cy-h/2,w,h,...depth,mask})
    }
  }
  return marks
}

// The loose pen marks in the source meadows sit over a pale wash. Feather
// only its perimeter, leaving the fine nib strokes at their native scale.
function meadow(source){
  const samples=[[1330,611,64],[1252,671,44],[1340,676,50],[701,528,34],
    [624,536,45],[599,462,42],[539,467,60],[1315,552,35]]
  return samples.map(([x,y,w])=>{
    const tile=createCanvas(w,w),c=tile.getContext('2d')
    const r=w/2,edge=c.createRadialGradient(r,r,r*.53,r,r,r)
    edge.addColorStop(0,'#fff')
    edge.addColorStop(1,'#fff0')
    c.drawImage(source,-x+Math.floor(r),-y+Math.floor(r))
    c.globalCompositeOperation='destination-in'
    c.fillStyle=edge
    c.fillRect(0,0,w,w)
    return tile
  })
}

// A fixed seed and a ground check keep fine marks off paths and water.
function smallMarks(ctx,ground,source,place){
  let seed=9127
  const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function turf(x,y,r){
    for(let u=x-r;u<=x+r;u+=5)for(let v=y-r;v<=y+r;v+=5){
      if((u-x)**2+(v-y)**2>r*r)continue
      const i=4*(v*W+u)
      if(ground[i]<112||ground[i+1]-ground[i]<17||ground[i+1]-ground[i+2]<64)return false
    }
    return true
  }
  const samples=meadow(source)
  for(let n=0;n<28900;n++){
    const x=40+Math.floor(roll()*(W-80)),y=40+Math.floor(roll()*(H-80))
    if(x>left-40&&x<left+1584+40&&y>top-40&&y<top+2304+40)continue
    const w=34+Math.floor(roll()*30)
    if(n%4){
      const dab=samples[Math.floor(roll()*samples.length)]
      if(!turf(x,y,Math.ceil(dab.width*.42)))continue
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(roll()*Math.PI*2)
      ctx.globalAlpha=.89
      ctx.drawImage(dab,-dab.width/2,-dab.height/2)
      ctx.restore()
    }else{
      if(!turf(x,y,Math.ceil(w*.4)))continue
      const flowers=n%24===0
      const name=flowers?(n%48?'petals':'daisies'):(n%12?'grass':'blades')
      place(name,x,y,w,roll()*100-50,flowers ? .94 : .68)
    }
  }
}

export function detailBrush(ctx,atlas,ground){
  // Pre-filter down to the working size before rotating the tiny sprites.
  // The thin navy edge keeps the stone fragments readable at 70% zoom.
  const ink=createCanvas(atlas.width,atlas.height),c=ink.getContext('2d')
  c.drawImage(atlas,0,0)
  c.globalCompositeOperation='source-in'
  c.fillStyle='#122442'
  c.fillRect(0,0,atlas.width,atlas.height)
  const sprite=createCanvas(360,360),s=sprite.getContext('2d')
  function place(name,x,y,width,degrees,opacity=1){
    const [u,v,w,h]=frames[name],height=width*h/w
    const tall=['log','limb','root','bush','fern','shoot','bloom','twig'].includes(name)
    const stroke=name==='grass'||name==='blades'
    s.clearRect(0,0,360,360)
    const a=width*2,b=Math.round(height*2)
    if(!stroke){
      s.globalAlpha=tall ? .75 : .92
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
        s.drawImage(ink,u,v,w,h,4+dx,4+dy,a,b)
      }
      s.globalAlpha=1
    }
    if(!tall&&!stroke)s.globalAlpha=.92
    s.drawImage(atlas,u,v,w,h,4,4,a,b)
    s.globalAlpha=1
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(degrees*Math.PI/180)
    ctx.globalAlpha=opacity
    if(ground&&ground[4*(y*W+x)+1]<125)ctx.globalAlpha*=.64
    if(tall){
      ctx.shadowColor='#0b223980'
      ctx.shadowOffsetX=Math.max(2,width*.034)
      ctx.shadowOffsetY=Math.max(3,width*.056)
      ctx.shadowBlur=1.4
    }
    ctx.drawImage(sprite,0,0,a+8,b+8,-width/2-2,-height/2-2,width+4,height+4)
    ctx.restore()
  }
  return place
}

function decorate(ctx,atlas,ground,source){
  const place=detailBrush(ctx,atlas,ground)
  smallMarks(ctx,ground,source,place)
  for(const [name,items] of Object.entries(placements)){
    for(const params of items)place(name,...params)
  }
}

export async function paintDetails(ctx,pixels,source){
  ctx.clearRect(0,0,W,H)
  const [trail,atlas]=await Promise.all(['Pass','Details'].map(name=>loadImage('paintings/Shore-'+name+'.png')))
  pass(ctx,trail)
  decorate(ctx,atlas,pixels.data,source)
  const layer=ctx.getImageData(0,0,W,H).data
  const ground=pixels.data
  for(let i=0;i<layer.length;i+=4){
    if(!layer[i+3])continue
    for(let c=i;c<i+3;c++){
      ground[c]+=(layer[c]-ground[c])*layer[i+3]/255
    }
  }
}
