// The walking graph and renderer share these foot positions. Existing segments
// follow painted tracks or unmarked sand in the gathering area. Steps run
// from the beach or lower ledge uphill.
const point=([x,y])=>({x,y})
const trail=(type,...points)=>({type,points:points.map(point)})
const patio=[[3268,894],[3368,887]]
export const chairTurns=patio.map(point)
export const trails=[
  // Two levels of cottages above the west beach.
  trail('existing',[1639,1642],[1617,1591]),
  trail('steps',[1617,1591],[1474,1438]),
  trail('path',[1474,1438],[1430,1494],[1375,1542],[1321,1541],[1280,1510]),
  trail('path',[1474,1438],[1456,1382],[1447,1310]),
  trail('steps',[1447,1310],[1586,1113]),
  trail('path',[1586,1113],[1634,1118],[1676,1107],[1710,1080]),

  // Round the big cedar, then split for the library and fishing shack.
  trail('path',[1447,1310],[1380,1235],[1375,1082],[1314,1010],[1236,985],
    [1154,990],[1061,1032],[961,1083]),
  trail('existing',[961,1083],[942,1034],[897,996],[840,966]),
  trail('existing',[961,1083],[931,1144],[878,1180],[778,1195]),
  trail('path',[778,1195],[764,1243],[775,1295]),
  trail('steps',[766,1413],[775,1295]),
  trail('path',[766,1413],[769,1488],[740,1548],[680,1573],[560,1580]),

  // The fork north of the shrine leads to the café.
  trail('existing',[2138,1064],[2156,1019],[2185,989],[2172,884],[2142,783],[2151,713],[2179,643],
    [2301,667],[2365,655],[2414,623],[2508,613],[2601,562],[2668,551],
    [2770,579],[2914,637]),
  trail('path',[2914,637],[2931,698],[2957,742],[3004,769],[3081,771],
    [3132,790],[3180,806]),

  // From the café, the upper trail winds down to the springs. A second
  // staircase makes a loop back to the eastern side of the main beach.
  // Leave a walking lane below the terrace. Each chair has a separate turnoff.
  trail('path',[3180,806],[3214,853],patio[0],[3324,897],patio[1],[3382,853]),
  trail('existing',[3382,853],[3466,908],[3499,963],
    [3503,1018],[3456,1090],[3363,1171]),
  trail('path',[3363,1171],[3369,1230],[3410,1291],[3401,1387],[3350,1461],
    [3285,1503],[3210,1502],[3140,1485]),
  trail('existing',[2311,1712],[2364,1665],[2420,1640],[2497,1645]),
  trail('path',[2497,1645],[2589,1610],[2699,1596],[2726,1580]),
  {...trail('steps',[2726,1580],[2880,1486]),compact:true},
  trail('path',[2880,1486],[2902,1473],[2975,1482],[3053,1491],[3140,1485]),
]

export const lanterns=[
  [1528,1621],[1430,1416],[1515,1117],[1327,996],[999,1027],[916,1184],[802,1250],[820,1493],
  [2119,805],[2252,696],[2565,548],[2820,639],[2988,800],[3438,926],[3452,1135],
  [3443,1309],[3391,1456],[2931,1510],[2660,1630],
].map(point)
