// Lay the garden out in native pixels from the north edge. All scenery
// stays on the lawn side of the curb, including when the villa is open.
import {createRequire} from 'node:module'
import {gardenFrames,birdhouses} from '../extension/garden-art.js'
import {gardenLamps} from '../extension/garden-scene.js'
import {gardenApproaches} from '../extension/garden-paths.js'
import {north,woodlandTrail,kitchenSteps} from '../extension/mansion.js'
import {lantern} from '../extension/village-ground.js'
import {hash} from '../extension/shore-weather.js'
import {detailBrush} from './shore-details.mjs'
import {sharpen} from './shore-finish.mjs'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
const [dining,rest,veg,play,meadow,aviary,tulips,borders]=await Promise.all(
  ['Supper','Retreats','Harvest','Pastimes','Meadow','Aviary','Tulips','Borders']
  .map(id=>loadImage('paintings/Shore-Garden-'+id+'.png')))

// Crops include the painted edge, but no neighbouring objects.
const crops={
  white:[borders,146,69,423,319],yellow:[borders,733,100,493,276],
  pink:[borders,144,419,432,326],blue:[borders,704,432,521,307],
  gold:[borders,137,770,447,320],daisy:[borders,736,793,478,294],
  bamboo:[meadow,627,397,616,449],
  step:[meadow,51,908,461,310],bank:[meadow,560,849,687,401],
  bath:[rest,627,0,627,627],pavilion:[rest,0,0,627,627],
  hammock:[rest,627,627,627,627],
  boat:[play,69,0,282,421],duck:[play,469,90,358,259],chick:[play,898,99,267,239],
  birdbath:[play,36,435,346,410],easel:[play,442,392,378,447],telescope:[play,886,414,335,423],
  bench:[play,12,905,411,323],swing:[play,426,847,400,381],picnic:[play,830,863,415,386],
  dining:[dining,0,0,dining.width,dining.height],
}
// Individual trim lines follow the transparent gutters of each sheet.
for(let i=0;i<9;i++){
  const col=i%3,row=Math.floor(i/3)
  const y=[0,410,819,1254]
  crops['nest'+i]=[aviary,418*col,y[row],418,y[row+1]-y[row]]
  const x=[0,411,827,1254],v=[0,382,787,1254]
  crops['flower'+i]=[tulips,x[col],v[row],x[col+1]-x[col],v[row+1]-v[row]]
}
const rows=[0,266,501,779,1011,1242]
for(const [i,name] of ['berry','tomato','pumpkin','herbs','workbench','barrow','pear','roses','blueberry'].entries()){
  const row=i>>1
  crops[name]=[veg,i%2*627,rows[row],627,rows[row+1]-rows[row]]
}

// Reduce the pencil drawings once, sharpening the graphite at its final
// scale, and cool the shaded side of the wood to match the forest atlas.
const cache=new Map()
function sprite(id,w,h){
  const key=id+'-'+w+'-'+h
  if(cache.has(key))return cache.get(key)
  const tile=createCanvas(w,h),c=tile.getContext('2d')
  c.imageSmoothingQuality='high'
  c.drawImage(...crops[id],0,0,w,h)
  const img=c.getImageData(0,0,w,h)
  sharpen(img)
  const a=img.data
  for(let i=0;i<a.length;i+=4){
    const shade=1-a[i+1]/255
    a[i]=a[i]*.94+shade*6
    a[i+1]=a[i+1]*.95+shade*10
    a[i+2]=a[i+2]*.94+shade*22
  }
  c.putImageData(img,0,0)
  cache.set(key,tile)
  return tile
}

export function gardenSheet(){
  const c=createCanvas(600,575).getContext('2d')
  for(const [name,[x,y,w,h]] of Object.entries(gardenFrames)){
    if(name.startsWith('nest')){
      c.save()
      shadow(c,w,h)
      c.drawImage(sprite(name,w-10,h-14),x+2,y+2)
      c.restore()
    }else c.drawImage(sprite(name,w,h),x,y)
  }
  return c
}

function shadow(c,w,h){
  c.shadowColor='rgba(17,44,55,.46)'
  c.shadowBlur=Math.min(7,w*.026)
  c.shadowOffsetX=Math.min(12,w*.043)
  c.shadowOffsetY=Math.min(17,h*.078)
}

// Space the stones by distance travelled, carrying the stride around
// bends instead of starting a new row of stones at each turn.
function steppingStones(place){
  let seed=4009
  const roll=()=>hash(seed++)/4294967296
  function trail(points,start,finish){
    let stride=start,foot=1
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y
      const d=Math.hypot(dx,dy),end=i===points.length-1?d-finish:d
      const across=Math.abs(dx/d)
      while(stride<end){
        const offset=foot*(2+roll()*4)
        const x=a.x+(dx*stride-dy*offset)/d,y=a.y-north+(dy*stride+dx*offset)/d
        const w=41+Math.round(roll()*5-5*across)
        place('step',x,y,w,26+Math.round(roll()*4),roll()*.9-.45)
        foot=-foot
        stride+=34+9*across+roll()*4
      }
      stride-=d
    }
  }
  trail(woodlandTrail,70,63)
  trail(kitchenSteps,33,10)
  trail(gardenApproaches.bath,64,0)
  trail(gardenApproaches.hammock,64,0)
  trail(gardenApproaches.swing,44,48)
  trail(gardenApproaches.bench,37,50)
}

// Tulips in sweeps of one or two colours, with smaller scatterings of
// iris, daffodils and snowdrops at the shady edges. Each group has its
// own patch of darker grass and a few strokes from the original atlas.
function forestGarden(place,border,mark,wash){
  let seed=27088
  const roll=()=>hash(seed++)/4294967296
  // Set the petals back a blade or two from each stone. Keep a
  // consistent gap even where the walk veers in around the easel.
  function edge(x,y,gap){
    let best=gap,shiftX=0,shiftY=0
    for(let i=1;i<woodlandTrail.length;i++){
      const a=woodlandTrail[i-1],b=woodlandTrail[i]
      const dx=b.x-a.x,dy=b.y-a.y
      const t=Math.min(1,Math.max(0,((x-a.x)*dx+(y+north-a.y)*dy)/(dx*dx+dy*dy)))
      const u=x-a.x-t*dx,v=y+north-a.y-t*dy,d=Math.hypot(u,v)
      if(d&&d<best){
        best=d
        shiftX=u*(gap/d-1)
        shiftY=v*(gap/d-1)
      }
    }
    return [x+shiftX,y+shiftY]
  }
  const clumps=[]
  function flowers(x,y,width,colors,angle=0){
    const count=colors.length
    const dx=width*Math.cos(angle),dy=width*Math.sin(angle)
    border(x,y,Math.abs(dx)/2+11,Math.abs(dy)/2+15,count*3)
    for(const [i,color] of colors.entries()){
      const u=(i+.5)/count-.5
      const w=Math.round((width/count)*(1.42+roll()*.31))
      const px=x+dx*u+roll()*9-5,py=y+dy*u+12*Math.sin(6*u+seed)
      const [cx,cy]=edge(px,py,w*.43+30)
      clumps.push(['flower'+color,cx,cy,w,Math.round(w*.86),.27*roll()-.13])
    }
  }
  // The first few beds mark the private way in from the pavilion.
  flowers(3216,1990,92,[1,5],.22)
  flowers(3400,1971,84,[7,2],-.74)
  flowers(3154,1891,159,[3,2,0],.69)
  flowers(3074,1736,140,[1,8,8],1.3)
  flowers(2920,1595,92,[4,3],.8)
  flowers(3022,1648,135,[7,4,2],.48)
  flowers(3380,1590,167,[2,6,0,1],-.6)
  flowers(3376,1410,174,[8,1,5,5],1.09)
  flowers(3171,1397,147,[2,0,0],.19)
  flowers(3067,1358,152,[6,6,2],-.24)
  flowers(3032,1266,150,[1,5,0],1.1)
  flowers(2976,1167,127,[3,4,7],.5)
  flowers(3230,1244,149,[4,2,3],.2)
  flowers(3366,1148,114,[3,7],-.48)
  flowers(3195,1000,125,[8,1,1],1.35)
  flowers(3310,955,98,[2,0],-.5)
  flowers(3150,818,144,[3,2,2],1.08)
  flowers(3174,682,178,[1,0,6,2],-.47)
  flowers(3411,640,106,[4,7],1.32)
  flowers(3098,545,127,[7,4,3],1.17)
  flowers(3240,310,126,[2,5,1],-.1)
  flowers(3417,781,149,[7,4,1],1.17)
  flowers(3141,971,140,[4,3,7],1.32)
  flowers(3161,1287,129,[4,2,4],.47)
  flowers(3205,561,136,[8,5,1],-.39)
  flowers(2918,1703,169,[2,6,7],1.18)
  flowers(3328,1810,103,[2,6],.24)
  flowers(3410,2017,94,[0,5],.95)
  // A few echoes of the east garden along the kitchen and bath walk.
  flowers(2619,423,85,[6,2],-.48)
  flowers(1471,438,106,[5,0],.13)
  flowers(1215,469,101,[3,7],-.56)
  flowers(1195,702,104,[1,3],.98)
  flowers(1069,632,94,[2,6],1.05)
  flowers(1207,996,92,[7,3],-.1)
  for(const args of clumps.sort((a,b)=>a[2]-b[2]))place(...args)

  for(const [,x,y,w] of birdhouses){
    wash(x+7,y+w*.4,w*.48,w*.19,'#123041aa')
    mark('fern',x-w*.3,y+w*.39,w*.57,-20)
  }
}

export function plantGarden(c,details,bath){
  c.save()
  c.translate(0,north)
  let seed=73009
  const roll=()=>hash(seed++)/4294967296
  const mark=detailBrush(c,details)
  function place(name,x,y,w,h=Math.round(w*crops[name][4]/crops[name][3]),angle=0){
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    shadow(c,w,h)
    c.drawImage(sprite(name,w,h),-w/2,-h/2)
    c.restore()
  }
  function wash(x,y,w,h,ink){
    c.save()
    c.translate(x,y)
    c.scale(w,h)
    const gradient=c.createRadialGradient(0,0,0,0,0,1)
    gradient.addColorStop(0,ink)
    gradient.addColorStop(1,'#20413400')
    c.fillStyle=gradient
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  // Keep the meadow's little pencil marks visible between the shrubs.
  // The foreground leaves and the ground behind them have different scales.
  function border(x,y,rx,ry,count){
    wash(x,y,rx+31,ry+22,'#284e2e78')
    for(let i=0;i<count;i++){
      const a=roll()*6.28,r=Math.sqrt(roll())
      const u=x+rx*r*Math.cos(a),v=y+ry*r*Math.sin(a)
      const kind=i%7===0?'daisies':i%3?'grass':'blades'
      mark(kind,u,v,26+roll()*18,roll()*74-37,kind==='daisies'?1:.75)
    }
  }
  // Low, overlapping clumps with a stronger shadow on the cool side.
  // Leave space between clumps for the loose wildflowers on the lawn.
  function shrub(name,x,y,w,angle=0){
    wash(x+5,y+7,w*.77,w*.49,'#103f43a6')
    place(name,x,y,w,undefined,angle)
  }
  // Follow the curve of each terrace without mirroring the beds.
  for(const args of [
    ['blue',1102,2287,79,-.2],['gold',1168,2281,103],['white',1215,2313,72],
    ['daisy',1421,2321,73,-.16],['yellow',1524,2311,89,.21],
    ['pink',1706,2284,78],['gold',1768,2302,86,-.12],['daisy',1827,2312,72],
    ['blue',1964,2316,90,-.2],['white',2021,2303,72,.14],
    ['yellow',2115,2252,79,-.28],['daisy',2133,2019,70],['blue',2142,1796,78],
    ['white',2362,1799,70],['blue',2378,2231,84,.16],['gold',2432,2266,90],
    ['daisy',2479,2298,77,.11],['pink',2546,2313,69],
    ['daisy',2653,2168,72,.16],['blue',2714,2170,85,-.13],
    ['white',2768,2281,68,-.18],['yellow',2823,2310,84,.14],
    ['gold',2989,2294,94],['blue',3043,2320,81],['white',3111,2318,61,-.2],
    ['daisy',3266,2302,78,.13],['pink',3347,2288,79],['yellow',3404,2308,87,.19],
  ])shrub(...args)
  for(const sign of [-1,1]){
    for(let i=0;i<60;i++){
      const x=2259+sign*(82+roll()*237),y=1954+roll()*367
      mark(i%4?'grass':'petals',x,y,22+roll()*24,roll()*140,.76)
    }
  }
  // Ferns along the private bath, grove, pergola and reading nook.
  for(const args of [
    [1363,514,133,54,48],[1227,643,34,98,28],[1256,804,54,79,37],
    [1497,797,60,55,36],[1556,705,29,114,27],[1455,493,77,29,18],
    [1386,1186,170,44,47],[1538,1361,40,118,25],[1218,1414,28,71,18],
    [1284,1507,82,25,23],[1264,1767,55,74,33],[1579,1613,39,76,16],
    [1210,1916,15,105,17],[1710,1847,23,77,15],[1610,1769,78,22,13],
    [3028,1844,156,44,29],[2856,1930,26,75,20],[3219,1926,42,111,32],
    [3094,559,141,56,29],[2956,679,21,118,21],[3256,697,25,72,12],
    [3058,946,127,65,29],[2966,1093,23,79,17],[3214,1017,55,39,14],
    [2977,1431,38,69,18],[3247,1497,31,27,9],[3246,1797,27,48,16],
  ])border(...args)
  // Occasional spill of foliage at the foot of the wall.
  for(const x of [1047,3431])for(const y of [461,702,897,1387,1691,1880,2122]){
    border(x,y+roll()*79,9,69,13)
  }
  for(const [x,y,w] of [[1227,590,116],[1437,525,154],[1515,681,138],[1216,736,94]]){
    place('bamboo',x,y,w)
  }
  for(const args of [
    ['blue',1242,809,84],['white',1449,791,78],['yellow',1554,727,86,.2],
    ['daisy',1215,875,72],['blue',1538,869,74,-.23],['gold',1222,1222,72],
    ['pink',1259,1458,76],['white',1460,1198,82],['yellow',1228,1740,83],
    ['white',2855,1884,79],['blue',3240,1960,83],['gold',3034,533,92],
    ['daisy',2976,1069,76],['blue',3215,1183,77],['white',2974,1817,72],
    ['yellow',2922,1622,81],['white',3370,864,62],['daisy',2969,805,77],
    ['gold',3261,1315,78],['blue',2966,1538,74],
  ])shrub(...args)

  // Keep the low kitchen beds in the sunny gaps between the trees.
  for(const [i,id] of ['pear','berry','herbs','tomato','pumpkin','workbench'].entries()){
    const x=[1771,1905,2040,2420,2530,2809][i]
    place(id,x,453,id==='workbench'?148:131,id==='workbench'?72:64)
  }
  place('barrow',2912,442,97,46,.12)
  place('blueberry',1293,843,99,48,.36)
  place('roses',1497,832,131,52,-.18)
  place('blueberry',1275,1204,148,56,.14)
  place('roses',1628,1741,137,61,.23)
  place('blueberry',2893,1808,139,59,-.19)

  // Pencil flecks showing through the gaps in the canopy.
  for(let i=0;i<90;i++){
    mark(i%5?'grass':'daisies',2950+roll()*324,587+roll()*1190,24+roll()*19,roll()*130,.73)
  }
  for(const [x,y,w] of [[3397,718,92],[2951,983,89],[3013,1470,95],[3283,1780,112],
    [1216,875,77],[1538,869,120]])place('bank',x,y,w)
  // Soft green washes and loose flora connect the groves along the trail.
  for(const [x,y,rx,ry] of [
    [1197,468,229,204],[1624,427,260,65],[2053,376,170,81],[2700,358,278,93],
    [3048,590,218,337],[3380,893,169,461],[3001,954,176,282],[3383,1355,194,377],
    [3056,1439,205,206],[3359,1785,160,331],[2938,1737,176,140]]){
    wash(x,y,rx,ry,'#1c504b80')
  }
  for(const args of [
    [1255,325,74,19,27],[1396,428,62,31,31],[1646,432,91,41,28],
    [1847,311,76,12,15],[2061,307,80,12,14],[2176,444,31,33,10],
    [2471,315,74,16,17],[2642,447,51,32,15],[2842,313,89,17,18],
    [3052,325,69,14,22],[3140,656,94,33,26],[3366,868,50,97,21],
    [3014,1288,74,66,33],[3402,1446,42,160,41],[3342,1797,60,99,31],
    [3395,1980,40,87,23],[3010,1682,103,44,19],[2941,892,19,162,22],
  ])border(...args)
  forestGarden(place,border,mark,wash)
  steppingStones(place)
  place('bath',1367,653,280,280)
  place('dining',1478,1946.5,542,361)
  place('pavilion',3035,1968,344,344)
  place('birdbath',1276,912,87)
  place('easel',2955,1256,100,118,-.09)
  place('bench',3100,1114,140,105)
  place('picnic',2024,2136,184,170,.13)
  wash(2534,2128,143,119,'#e2e57646')
  // Only the shadows of the moving furniture are static.
  for(const [name,x,y] of [['hammock',1380,1402],['swing',3084,1568]]){
    const [,,w,h]=gardenFrames[name]
    const s=createCanvas(w,h).getContext('2d')
    s.drawImage(sprite(name,w,h),0,0)
    s.globalCompositeOperation='source-in'
    s.fillStyle='#15394a75'
    s.fillRect(0,0,w,h)
    c.save()
    c.filter='blur(2px)'
    c.drawImage(s.canvas,x-w/2,y-h/2)
    c.restore()
  }
  shadow(c,61,69)
  for(const [x,y] of gardenLamps){
    lantern(c,{x:x-2.5,y:y+43},bath)
  }
  c.restore()
}
