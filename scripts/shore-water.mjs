import {left,top,panels} from './shore-layout.mjs'

// The new coastal panels are square. Trace the foam and offshore stones on
// each native 1254 px plate so they follow the same transform as its art.
const local=([x,y])=>[x+left,y+top]
const onPanel=panel=>points=>{
  const k=panel.span*panel.scale/1254
  return points.map(([x,y,...radii])=>[
    panel.x+x*k,panel.y+y*k,...radii.map(r=>r*k),
  ])
}
const west=onPanel(panels.West),east=onPanel(panels.East)

export function waterMask(mask,water){
  function bay(points){
    mask.beginPath()
    for(const [x,y] of points)mask.lineTo(x-water.x,y-water.y)
    mask.closePath()
    mask.fill()
  }
  // Extend a few pixels above high tide to accommodate the crest's travel.
  bay([
    ...west([[0,431],[66,411],[92,410],[131,420],[171,406],[219,390],[249,350],
      [284,295],[335,243],[364,225],[412,216],[486,217],[533,222],[578,248],
      [634,291],[698,335],[751,342],[814,336],[844,345],[894,402],[919,421],[952,432]]),
    ...[[0,1447],[92,1448],[143,1457],[177,1503],[214,1501],[277,1538],[324,1560],[392,1562],[454,1544],
      [529,1465],[594,1442],[653,1409],[677,1320],[704,1248],[786,1196],[842,1171],
      [885,1200],[922,1255],[983,1270],[1057,1376],[1109,1504],[1104,1626],
      [1081,1746],[1068,1823],[1107,1903],[1076,1967],[1023,2068],[1095,2199],[1106,2304]].map(local),
    [2300,2595],[2322,2616],[2380,2633],
    ...east([[92,1084],[152,1114],[207,1154],[251,1182],[273,1212],[293,1254]]),
    [0,water.y+water.h],
  ])
  bay(east([[330,829],[343,797],[360,776],[389,765],[457,756],[514,717],[592,689],[653,635],
    [709,580],[771,512],[832,466],[876,452],[937,455],[986,473],[1020,499],
    [1049,535],[1034,603],[1061,637],[1154,666],[1177,695],[1174,732],[1189,756],
    [1187,767],[1174,782],[1154,792],[1120,798],[1070,830],[1045,861],[1023,879],
    [1006,926],[999,951],[989,960],[932,961],[892,972],[876,980],[859,1001],[835,1014],
    [746,1019],[709,1004],[686,976],[665,967],[615,962],[577,950],[531,955],
    [493,942],[453,907],[411,866],[380,880],[354,861],[342,852]]))
  const area=mask.getImageData(0,0,water.w,water.h).data
  function rock(x,y,a,b){
    x-=water.x
    y-=water.y
    for(let j=Math.max(0,Math.floor(y-b-2));j<=Math.min(water.h-1,y+b+2);j++){
      for(let i=Math.max(0,Math.floor(x-a-2));i<=Math.min(water.w-1,x+a+2);i++){
        const d=Math.hypot((j-y)/b,(i-x)/a)
        area[4*(j*water.w+i)+3]*=Math.max(0,Math.min(1,(d-1)*Math.min(a,b)/2))
      }
    }
  }
  for(const [x,y,a,b] of [
    [33,1450,56,50],[4,1505,13,16],[661,1468,57,57],[686,1523,28,23],[706,1323,22,23],[735,1328,11,12],
    [720,1302,15,15],[742,1261,12,10],[912,1295,16,16],[898,1298,9,10],[931,1316,12,15],
    [621,2075,65,57],[497,1919,38,43],[981,2082,23,26],[981,2055,13,12],[1045,2200,18,22],
    [1038,2120,13,14],[1092,1514,18,18],[1082,1545,9,10],[1061,1669,8,10],
  ])rock(...local([x,y]),a,b)
  for(const point of west([
    [209,418,47,43],[337,397,20,19],[356,485,55,49],[389,542,20,16],
    [422,518,21,17],[471,526,23,20],[110,685,22,17],[179,734,37,34],
    [232,748,19,15],[274,728,22,20],[946,380,23,15],[973,406,17,13],
  ]))rock(...point)
  for(const point of east([
    [233,1213,25,22],[629,629,43,44],[942,588,14,13],[980,611,31,28],
    [1025,586,19,16],[870,752,33,28],[833,782,12,11],[854,794,7,7],
    [1026,793,32,28],[1071,780,10,10],[674,953,8,7],[703,943,25,19],
    [731,978,35,29],[777,997,6,6],[408,899,39,30],
  ]))rock(...point)
  return area
}

// The ink lip of a wave extends beyond its white fill. Move both off the
// stationary sand. Grow a small margin around the fill, then diffuse colors
// from all sides at once. Extending just the closest pixel left a striped
// imprint of every crest when the tide pulled away.
export function clearCrests(plate,area,froth,width){
  const distance=new Uint8Array(froth.length).fill(255)
  const band=[]
  for(let i=0;i<froth.length;i++)if(froth[i]>32){
    distance[i]=0
    band.push(i)
  }
  for(let j=0;j<band.length;j++){
    const i=band[j]
    if(distance[i]>=8)break
    for(const k of [i-width,i+width,i-1,i+1]){
      if(distance[k]!==255||!area[4*k+3])continue
      if(Math.abs(k%width-i%width)>1)continue
      distance[k]=distance[i]+1
      band.push(k)
    }
  }

  // A seed pixel is usable only once its color comes from outside the
  // entire band. This also clears the centers of broad, solid foam patches.
  const rgb=new Float32Array(3*distance.length)
  const offsets=[-width,-1,1,width]
  const fringe=[]
  for(const i of band){
    for(const offset of offsets){
      const k=i+offset
      if(distance[k]!==255||!area[k*4+3]||Math.abs(k%width-i%width)>1)continue
      distance[k]=254
      for(let c=0;c<3;c++)rgb[k*3+c]=plate[k*4+c]
      fringe.push(k)
    }
  }
  for(const i of fringe){
    for(const offset of offsets){
      const k=i+offset
      if(k<0||k>=distance.length||distance[k]>8||Math.abs(k%width-i%width)>1)continue
      distance[k]=254
      for(let c=0;c<3;c++)rgb[k*3+c]=rgb[i*3+c]
      fringe.push(k)
    }
  }
  // Relax the transitions without touching the original rock outlines.
  for(let pass=0;pass<42;pass++){
    for(const i of band){
      let r=0,g=0,b=0,n=0
      for(const offset of offsets){
        const k=i+offset
        if(distance[k]!==254||Math.abs(k%width-i%width)>1)continue
        r+=rgb[k*3];g+=rgb[k*3+1];b+=rgb[k*3+2];n++
      }
      if(n){rgb[i*3]=r/n;rgb[i*3+1]=g/n;rgb[i*3+2]=b/n}
    }
  }
  for(const i of band)if(distance[i]===254){
    for(let c=0;c<3;c++)plate[i*4+c]=rgb[i*3+c]
  }
}

// Soften the transition from moving water to stationary wet sand. Ignore
// the outer edge of the map so panning to the edge does not reveal a seam.
export function featherShallows(area,width){
  const size=area.length/4,depth=new Uint8Array(size)
  const range=22
  for(let i=0;i<size;i++){
    if(!area[i*4+3])continue
    depth[i]=Math.min(range,i%width?depth[i-1]+1:range,i>=width?depth[i-width]+1:range)
  }
  for(let i=size-1;i>=0;i--){
    if(!depth[i])continue
    depth[i]=Math.min(depth[i],(i+1)%width?depth[i+1]+1:range,i+width<size?depth[i+width]+1:range)
    const u=depth[i]/range
    area[i*4+3]*=u*u*(3-2*u)
  }
}
