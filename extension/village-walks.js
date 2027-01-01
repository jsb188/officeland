import {beachBeds,beachChairs} from './beach.js'

// Feet follow these unpaved links across the painting. Shared coordinates
// join the main trails and approaches to the fruit trees.
export const footpaths=[]
function link(...coords){
  const points=coords.map(([x,y])=>({x,y}))
  footpaths.push({points})
  return points.at(-1)
}
function seat(area,...coords){
  const p=link(...coords)
  return {...p,area,dir:p.x<coords.at(-2)[0]?'right':'left'}
}

// West of the library, around the apple tree and into the woods.
link([485,838],[390,816],[359,760],[299,713])
link([485,838],[508,757],[533,695],[525,608],[490,556],[416,521],[405,465])
// Cut under the apple tree and through the small shrub on the way north.
link([485,838],[469,739],[461,658],[490,556],[474,500],[405,465])
link([660,945],[600,953],[522,932],[424,886],[390,816])
link([723,1018],[710,1097],[758,1142],[778,1195])
link([1002,1192],[1034,1243],[1059,1274],[1077,1309],[1114,1400],[1130,1491],[1150,1548])

// Reach the wildflowers from the library side of the ridge. The beach
// below is a separate walk along the sand from the shack.
link([710,1097],[691,1149],[641,1161],[597,1165],[542,1163],[490,1156],[446,1157],
  [391,1179],[347,1201],[278,1236],[212,1266],[142,1240])
// The woodland trail divides above the bluff. Go west of the boulder
// for the library meadow or under the peach branches for the orchard.
link([390,816],[288,888],[273,969],[297,1044],[317,1110],[278,1236])
link([657,1056],[552,1095],[471,1108],[380,1125],[317,1110])
link([560,1580],[534,1543],[489,1539],[400,1547],[296,1567])
link([296,1567],[266,1651],[191,1702])

// Wind around the west end of the big boulder, then behind Honey Cottage.
// The eastern cliff has no exit down to the shrine.
link([1506,659],[1526,677],[1561,694],[1596,721],[1641,729],[1711,739],
  [1784,759],[1859,820])
link([1578,573],[1568,504],[1600,433],[1691,378])
link([1578,573],[1516,595],[1506,659],[1450,690],[1427,721],[1398,742])
link([1600,433],[1530,407],[1452,396],[1401,353],[1408,245],[1407,167])

// Approach the shrine terraces separately from the east. Follow the
// grassy strip under the peach trees or round the upper grove by the café.
link([2900,1162],[2863,1128],[2822,1122],[2776,1127],[2737,1134],[2691,1135],[2641,1142],
  [2569,1116],[2524,1094],[2504,1043])
link([2409,922],[2472,923],[2520,945])
link([2409,922],[2378,988],[2438,1059],[2504,1043],[2520,945])
link([2931,698],[2923,735],[2925,771],[2902,791],[2865,809],[2835,827],[2809,855])
link([2722,915],[2746,892],[2809,855])
link([2179,643],[2216,535],[2217,428],[2224,309],[2257,200],[2271,107])
link([2224,309],[2135,287],[2051,323],[1991,374],[1935,451])
link([2271,107],[2157,97],[2051,124],[1977,90])
link([2179,643],[2128,689],[2072,662],[2040,733],[2073,825],[2172,884])

// A loop around the café via the woods, its back lawn and the east fork.
link([2601,562],[2611,484],[2566,448],[2453,397],[2408,388],[2401,268],[2257,200])
// Cross the apple grove and pass behind the lantern below the cliff.
link([2179,643],[2290,540],[2360,499],[2433,461],[2508,478],[2565,519],[2611,484])
link([2401,268],[2434,222],[2482,157],[2572,130],[2667,72],[2823,63],[2961,105],
  [3059,131],[3046,251],[3001,305],[3046,365],[3165,376],[3250,323])
link([2611,484],[2713,456],[2821,446],[2909,409],[3001,305])
link([3250,323],[3350,282],[3456,294],[3473,339],[3469,385],[3474,426],[3509,498],[3522,579],[3510,601])
link([3473,339],[3540,407],[3572,486],[3614,554],[3683,603])
link([3510,601],[3614,554])
link([3350,282],[3500,201],[3533,121],[3481,65],[3361,60])
link([3449,626],[3506,705],[3564,740],[3519,813],[3422,818])
link([3104,944],[3184,948],[3274,1010],[3368,1023],[3456,1090])
link([3045,1082],[3094,1149],[3219,1167],[3318,1116],[3363,1171])
link([3184,948],[3248,1017],[3276,1082],[3219,1167])
link([2874,1202],[2916,1252],[2920,1332],[2921,1403],[2902,1473])
// Pass between the pear tree and the rocks above the eastern bluff.
link([3499,963],[3556,981],[3620,959],[3662,908],[3704,894],[3741,905],
  [3773,961],[3798,1030],[3839,1067],[3849,1107],[3832,1144])

// Down the long beach, around the cove and onto the flower headland.
link([2420,1640],[2430,1704],[2398,1755],[2382,1832],[2305,1843],[2264,1877],
  [2264,1936],[2306,1964],[2365,2012],[2418,2125],[2524,2217])
link([2975,1482],[2942,1520],[2963,1570],[2996,1594],[2967,1639],
  [2913,1668],[2851,1706],[2824,1793],[2787,1877])
link([2524,2217],[2586,2255],[2716,2234],[2841,2239],[2962,2179],[3062,2136],
  [3068,2088],[3068,2034],[3101,1985],[3158,1996],[3174,1956],[3163,1912],
  [3140,1857],[3193,1824],[3241,1806],[3292,1810],[3289,1865],
  [3337,1883],[3386,1868],[3451,1836],
  [3491,1787],[3556,1740],[3541,1643],[3432,1576],[3362,1526],[3350,1461])
link([3491,1787],[3538,1843],[3576,1879],[3652,1905],[3704,1920],[3677,1970])

// Only the occupant takes the final turn off the beach walk. Keep the
// approaches on the open sides of the chairs, away from the coffee tables.
function turnOff({x,y},...via){
  link(...via,[x,y])
}
turnOff(beachChairs[2],[2306,1964])
turnOff(beachChairs[3],[2306,1964],[2424,1964])
turnOff(beachBeds[1],[2418,2125],[2328,2121])
turnOff(beachChairs[4],[3068,2088])
turnOff(beachChairs[5],[3158,1996])
turnOff(beachBeds[2],[3337,1883])
turnOff(beachBeds[3],[3652,1905])

link([2524,2217],[2431,2272],[2363,2367],[2377,2482],[2444,2569],
  [2559,2628],[2677,2694])
link([2444,2569],[2576,2570],[2678,2536],[2722,2454],[2685,2320],[2640,2272],[2586,2255])
link([2678,2536],[2727,2618],[2677,2694])
// Round the north end of the headland, between the two shore boulders.
link([2678,2536],[2741,2520],[2811,2499],[2875,2492],[2924,2506],
  [2977,2540],[3035,2558],[3103,2603],[3184,2674],[3291,2721],
  [3448,2688],[3549,2658],[3612,2635])

// Each row belongs to one resident. The first two stops form a pair for
// longer strolls. The third is a separate excursion. A fourth round keeps
// both of the resident’s familiar shore breaks.
export const outings={
  codex:[
    [
      seat('Forest trail',[405,465],[404,409],[363,368]),
      seat('Library meadow',[600,953],[520,981]),
      seat('West bluff',[142,1240],[70,1210]),
    ],[
      seat('Springs meadow',[3184,948],[3203,1014]),
      seat('Cove beach',[3677,1970],[3714,2044]),
      seat('Café garden',[3165,376],[3170,319]),
    ],[
      seat('Library meadow',[710,1097],[644,1124]),
      seat('Forest trail',[299,713],[304,658]),
      seat('West beach',[191,1702],[113,1757]),
    ],[
      seat('Poppy meadow',[1130,1491],[1101,1570]),
      seat('Honey ridge',[1711,739],[1732,786]),
      seat('South beach',[2418,2125],[2294,2183]),
    ],[
      seat('West bluff',[142,1240],[151,1328],[67,1360]),
      seat('West beach',[266,1651],[318,1611]),
      seat('Library meadow',[758,1142],[830,1150]),
    ],[
      seat('North woods',[2961,105],[3037,66]),
      seat('Café garden',[3250,323],[3274,370]),
      seat('East woodland',[3533,121],[3578,176],[3651,165],[3712,123],[3815,113]),
    ],[
      seat('Honey ridge',[1859,820],[1878,939]),
      seat('Cedar grove',[1452,396],[1350,435]),
      // At the lower edge of the tree immediately west of the library.
      {...seat('Forest trail',[525,608],[575,606]),shadeTree:37},
    ],[
      seat('West beach',[191,1702],[211,1746]),
      seat('West bluff',[212,1266],[188,1307]),
      seat('Poppy meadow',[1077,1309],[1113,1267]),
    ],[
      seat('Upper terrace',[2809,855],[2822,902]),
      seat('Cedar grove',[1691,378],[1700,311]),
      seat('North meadow',[1935,451],[1902,535]),
    ],[
      seat('Cove beach',[3451,1836],[3488,1845]),
      seat('Springs meadow',[3219,1167],[3159,1119]),
      seat('Flower headland',[3448,2688],[3430,2794]),
    ],
  ],
  claude:[
    [
      seat('East woodland',[3361,60],[3414,134]),
      seat('Cove beach',[3704,1920],[3745,1911],[3754,1860]),
      seat('North woods',[2667,72],[2602,156]),
    ],[
      seat('Cedar grove',[1407,167],[1369,94]),
      seat('Honey ridge',[1641,729],[1605,767]),
      seat('Library meadow',[600,953],[581,897]),
    ],[
      seat('Shrine terrace',[2438,1059],[2451,1137]),
      seat('Upper terrace',[2722,915],[2729,990]),
      seat('North meadow',[1977,90],[2038,73]),
    ],[
      seat('Cedar grove',[1516,595],[1528,542]),
      seat('Honey ridge',[1784,759],[1839,744]),
      seat('North meadow',[2051,323],[2015,423]),
    ],[
      seat('South beach',[2365,2012],[2282,2005]),
      seat('West beach',[296,1567],[236,1571]),
      seat('Poppy meadow',[1114,1400],[1150,1396]),
    ],[
      seat('East woodland',[3510,601],[3558,658],[3611,650],[3683,603],[3746,553]),
      seat('Café garden',[3046,365],[2999,370]),
      seat('East bluff',[3832,1144],[3787,1148]),
    ],[
      seat('Shrine terrace',[2409,922],[2465,833],[2492,788]),
      seat('North meadow',[2072,662],[1992,668]),
      seat('North woods',[2482,157],[2406,115]),
    ],[
      seat('South beach',[2377,2482],[2321,2541]),
      seat('Cove beach',[2716,2234],[2743,2181]),
      seat('Cove bluff',[2787,1877],[2766,1931],[2828,1970]),
    ],[
      seat('West bluff',[278,1236],[251,1293]),
      seat('Library meadow',[424,886],[365,887]),
      seat('West beach',[400,1547],[371,1584]),
    ],[
      seat('Flower headland',[3184,2674],[3120,2672]),
      seat('Flower headland',[3612,2635],[3741,2588],[3823,2572]),
      seat('Cove beach',[3163,1912],[3251,1925]),
    ],
  ],
}
