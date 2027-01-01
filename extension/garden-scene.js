// The moving pieces share a small sheet. The large stationary paintings
// are baked into the same ground as the paths, so panning costs no redraw.
import {north} from './mansion.js'
import {gardenOrchard} from './fruit-trees.js'
import {gardenFrames,birdhouses} from './garden-art.js'
import {butterflies} from './dock-scene.js'

export const gardenViews=[
  ['bath','Cedar bath',1362,650],['herbs','Kitchen garden',2040,455],
  ['forest','Forest garden',3180,1080],['pavilion','Reading pavilion',3032,1960],
  ['supper','Supper terrace',1473,1940],['grove','Hammock grove',1375,1400],
].map(([id,name,x,y])=>({id,name,x,y:north+y}))

// These are native shoreline crowns. Leave a gap above the side trail
// and frame the hammock with a pair of low branches.
export const gardenTrees=[
  [87,1262,510],[76,1411,481],[79,1517,590],[63,1220,777],[94,1524,800],
  [13,1450,875],[89,1232,625],
  [94,1255,1170],[2,1456,1197],[13,1219,1364],[12,1531,1349],
  ...gardenOrchard,[10,1559,1741],
  // Bath woods, then the low crowns between the beds and rear wall.
  [71,1106,378],[13,1052,535],[89,1061,801],[49,1068,924],[10,1234,324],
  [10,1333,466],[76,1592,453],[49,1774,305],[89,1966,301],[110,1496,301],
  [10,2137,309],[52,2364,300],[14,2544,313],[76,2699,460],
  [63,2817,302],[10,3036,309],
  // A broken canopy around the tulips. Leave the path and the
  // birdhouses in the light, with deep shade along the wall.
  [71,2993,527],[94,3113,474],[97,3385,350],[12,3420,493],
  [43,3374,808],[76,3347,913],[4,3002,692],[94,3096,741],[14,3191,593],
  [54,3039,942],[76,2951,1067],[97,3374,1043],[94,3402,1171],[6,3346,1255],
  [87,2975,1397],[10,2979,1505],[97,3390,1496],[89,3424,1367],
  [42,3347,1735],[76,3405,1879],[25,2993,1750],[94,2868,1702],[13,3386,1642],
  [94,2842,1868],[89,2874,1942],[10,3217,2058],[13,3408,2084],
]
// Each point is the glass center of a path lantern, above its base.
export const gardenLamps=[[3310,1129],[3289,751],[3200,1791],[2952,1576],[1567,1422],[3190,1994],
  [1208,881],[1261,403],[2610,430],[1695,414],[2674,2124],[1810,2116]]

const {sin}=Math
const flowers=[[3026,1299],[3241,1859],[3173,704],[3374,1441],[2950,1115],[3070,386],[2108,1968],[2440,2232],[1518,718],[1327,1720],[2025,470]]

export function gardenMotion(c,sheet,time,view,{night,rain}){
  if(!sheet||view.y>north+2370||view.x>3477||view.x+view.width<998)return
  const t=time/1000
  c.save()
  c.translate(0,north)
  function stamp(id,x,y,angle=0,width){
    const frame=gardenFrames[id],w=frame[2],h=frame[3]
    if(x+w<view.x||x-w>view.x+view.width||north+y+h<view.y||north+y-h>view.y+view.height)return
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    if(width)c.scale(width/w,width/w)
    c.drawImage(sheet,...frame,-w/2,-h/2,w,h)
    c.restore()
  }
  for(const [id,x,y,w] of birdhouses)stamp('nest'+id,x,y,0,w)
  stamp('swing',3076,1557,.029*sin(1.4*t))
  stamp('hammock',1375,1390+2.4*sin(t*1.32),.011*sin(1.32*t))
  c.globalAlpha=Math.min(1,2*night)*(1-rain)
  if(c.globalAlpha>0)stamp('telescope',2534,2128)
  c.globalAlpha=(1-night)*(1-rain)
  if(c.globalAlpha>0)butterflies(c,t,flowers)
  c.restore()
}

export function shelterPavilion(c,view){
  c.beginPath()
  c.rect(view.x,view.y,view.width,view.height)
  c.rect(2923,north+1904,222,195)
  c.clip('evenodd')
}
