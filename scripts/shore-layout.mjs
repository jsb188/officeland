// Positions in the simulation stay independent of the resolution of the
// source paintings. Each painting uses one scale on both axes.
export const W=3888,H=2880,left=1152,top=288
export const panels={
  NW:   {x:-28, y:-91, u:0,   v:0,   span:512, scale:2.70},
  NE:   {x:W-512*2.70,y:-91,u:936,v:0,span:512,scale:2.70},
  N:    {x:1117,y:-138,u:424, v:0,   span:600, scale:2.70},
  S:    {x:959, y:2304,u:431, v:896, span:584, scale:2.97},
  West: {x:-63, y:1278,u:0,   v:510, span:576, scale:2.78125},
  East: {x:2319,y:1278,u:872, v:510, span:576, scale:2.78125},
}
export function worldPoint(name,u,v){
  const p=panels[name]
  return [Math.round(p.x+(u-p.u)*p.scale),Math.round(p.y+(v-p.v)*p.scale)]
}

// Crown centres and approximate radii in each sheet's native coordinates.
// Keep the cast shadows, cliffs and foliage on the ground in place.
export const central=[
  [218,295,130,118],[154,440,73,68],[461,605,108,105],
  [94,837,92,96],[827,831,75,77],[1278,211,88,88],
  [1449,465,83,82],[1381,1055,101,98],[1421,1487,39,38],
  [222,1420,50,61],[321,691,39,37],[385,959,51,48],
  [675,194,39,44],[947,250,39,37],[672,776,49,42],
  [1431,730,43,46],[1299,382,54,44],[736,65,48,55],
  [885,726,43,46],[1227,999,41,41],
]
// Centres are in the layout drawing. Each new crown uses a single radius.
// shore-sprites resolves the leaf edges, even on touching trees.
const outer={
  NW:[
    [9,28,31],[88,51,46],[174,44,33],[230,73,43],[310,90,37],
    [359,77,29],[437,62,38],[8,104,33],[58,115,27],[107,135,35],
    [165,125,39],[211,149,32],[265,130,36],[352,160,39],[432,191,40],
    [44,186,46],[105,213,44],[255,241,40],[339,219,32],[369,267,31],
    [10,240,31],[63,261,33],[166,275,36],[430,309,31],
    [48,346,40],[94,381,43],[141,434,37],[202,430,32],[402,362,32],
    [229,284,16],[183,209,18],[332,343,13],[157,488,14],
  ],
  N:[[493,143,30],[580,142,40],[603,66,25],[668,85,35],[956,60,19]],
  NE:[
    [1005,97,29],[1060,96,27],[1043,135,36],[1088,116,14],
    [1196,77,40],[1212,119,16],[1366,29,28],[1412,26,33],[1390,57,14],
    [1119,214,37],[1190,230,35],[1259,171,30],[1335,174,37],
    [1351,216,32],[1404,126,33],[1437,154,30],[1385,175,34],
    [1266,223,15],[1178,274,22],[1151,261,15],[1222,259,14],
    [1093,342,27],[1426,360,46],[1209,435,26],[1027,484,27],
    [1105,433,15],[1080,435,17],[1097,397,19],[1368,502,17],
  ],
  West:[[366,537,23],[387,565,15],[97,553,12]],
  East:[
    [1331,570,26],[1425,595,30],[1384,626,36],[1145,649,26],
    [1068,730,18],[1425,923,28],[1106,1001,24],[1159,1039,24],[1427,1030,27],
    [1279,571,17],[1202,680,16],[1175,693,14],[1391,772,14],
    [1398,738,14],[1382,955,16],[1130,989,15],
  ],
}
// Keep the original sheet coordinates for sampling foliage in shore-map.
// These replacement crowns retain their IDs in the finished village.
export const bridgeShrubs=11
// Separate transparent crowns, in paint order. Sheet cell, centre and
// radii. Leave a clearing between the upper pair and the cottage for
// the ridge walk and keep both ends of the porch open.
export const honeyGrove=[
  [1,1738,640,77,72],
  [0,1640,644,65,60],
  [3,1798,686,38,28],
  [2,1523,775,59,55],
  [1,1445,833,55,53],
  [0,1564,865,79,73],
  [3,1531,949,43,32],
  [0,1910,811,65,62],
  [1,1806,822,76,70],
  [2,1874,989,43,40],
  [3,1818,992,33,25],
]
const villageCrowns={
  2:[1499,879,65,61],
  10:[1460,978,32,28],
  [bridgeShrubs]:[1560,1268,52,54],
  14:[1840,1045,35,21],
}
export const crowns=[
  ...central.map(([x,y,a,b],i)=>villageCrowns[i]??[x+left,y+top,a,b]),
  ...Object.entries(outer).flatMap(([name,locations])=>locations.map(([u,v,r])=>{
    const radius=Math.round(r*panels[name].scale)
    return [...worldPoint(name,u,v),radius,radius]
  })),
]
