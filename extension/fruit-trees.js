import {north,gardenJunctions} from './mansion.js'

// Stable harvest IDs for the three new trees. Each borrows the foliage
// of a different shoreline crown but grows its own independent crop.
const orchard={
  201:[1,1268,1688],
  202:[53,3101,1458],
  203:[2,3228,531],
}
export const gardenOrchard=Object.values(orchard)
export function fruitCrown(trees,id){
  if(!orchard[id])return trees[id]
  const [source,cx,offset]=orchard[id],cy=north+offset
  const t=trees[source]
  return {...t,cx,cy,x:cx-t.w/2,y:cy-t.h/2}
}

// Feet on dry ground, facing a low branch on an animated crown. Each
// approach runs from an existing path to the picker, staying clear of
// buildings and ledges. Two beach trees can be reached directly on sand.
const fruit=(tree,kind,x,y,dir,...via)=>({tree,kind,x,y,dir,via})
const west=[[961,1083],[864,1038],[723,1018]]
const grove=[[3180,806],[3153,897],[3104,944],[3035,981]]
const highRoad=[[3382,853],[3422,818],[3415,751],[3424,692],[3449,626]]
const sites=[
  // Western woodland and the cottages
  fruit(42,'apple',444,792,'left',...west,[660,945],[610,878],[568,850],[485,838]),
  fruit(47,'peach',610,1131,'left',...west,[657,1056]),
  fruit(48,'pear',1133,986,'left',[1154,990]),
  fruit(43,'apple',1208,853,'left',[1236,985]),
  fruit(1,'peach',1280,842,'right',[1236,985]),
  fruit(0,'pear',1398,742,'left',[1236,985],[1308,875],[1386,827]),
  fruit(3,'apple',1151,1173,'right',[931,1144],[964,1188],[1002,1192],[1114,1182]),
  fruit(88,'pear',1072,1514,'left',[1280,1510],[1239,1543],[1150,1548]),
  fruit(87,'peach',1024,1384,'left',[931,1144],[964,1188],[1002,1192],[1034,1243],[1043,1343]),

  // Sand, shrine and northern fork
  fruit(9,'pear',1440,1768,'left'),
  fruit(18,'apple',2096,1090,'left'),
  fruit(19,'peach',2354,1365,'right',[2199,1450],[2225,1397],[2298,1397],[2332,1376]),
  fruit(7,'pear',2640,1427,'left',[2589,1610],[2618,1562],[2642,1517],[2657,1481]),
  fruit(8,'apple',2527,1840,'right',[2497,1645],[2506,1745]),
  fruit(13,'peach',2141,628,'left',[2179,643]),
  fruit(5,'apple',2368,619,'right',[2365,655]),
  fruit(16,'pear',2374,721,'right',[2365,655]),

  // Around the café and eastern springs
  fruit(67,'peach',2920,587,'right',[2914,637]),
  fruit(75,'pear',3453,592,'left',...highRoad),
  fruit(71,'apple',3577,618,'right',...highRoad,[3510,601]),
  fruit(79,'peach',2988,942,'left',...grove),
  fruit(85,'pear',2996,1063,'left',...grove),
  fruit(83,'apple',3014,1158,'left',...grove,[3045,1082]),
  fruit(84,'peach',2840,1163,'right',...grove,[3045,1082],[2989,1154],[2900,1162]),
  fruit(82,'apple',2823,1281,'left',...grove,[3045,1082],[2989,1154],[2900,1162],[2874,1202],[2872,1234]),
  fruit(81,'peach',3315,1164,'left',[3363,1171]),
  fruit(80,'pear',3700,941,'right',[3499,963]),
  fruit(86,'apple',3628,1338,'right',[3401,1387]),
  fruit(99,'peach',3408,1516,'right',[3350,1461],[3370,1493]),
  fruit(90,'pear',3672,1472,'left',[3401,1387],[3549,1360],[3699,1393],[3701,1450]),
  // The apple shades the west lawn and the peach shades the swing.
  fruit(201,'apple',1336,north+1762,'left',[1400,north+1640],[1380,north+1715]),
  fruit(202,'peach',3173,north+1538,'left',[gardenJunctions.swing.x,gardenJunctions.swing.y]),
  fruit(203,'pear',3292,north+594,'left',[gardenJunctions.pear.x,gardenJunctions.pear.y]),
]

export const fruitTrees=sites.map(({via,...tree})=>tree)
export const fruitPaths=sites.filter(p=>p.via.length).map(({via,x,y})=>({
  points:[...via.map(([x,y])=>({x,y})),{x,y}],
}))
