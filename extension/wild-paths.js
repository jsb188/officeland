import {places} from './village.js'
import {trails} from './village-paths.js'
import {fruitPaths} from './fruit-trees.js'

// Foot positions in the original 3888 × 2880 painting. Point the laptop at
// open ground and leave a lane between pairs for passers-by.
const work = {
  codex:[
    [1982,1325],[1956,1401,-1],[1890,1361],[1820,1325,-1],[1836,1515],
    [1884,1449,-1],[1758,1405,-1],[1700,1471],[1780,1571,-1],[1700,1551],
  ],
  claude:[
    [2024,1443,-1],[2066,1369],[2204,1251,-1],[2146,1385,-1],[2168,1469],
    [2278,1621,-1],[2284,1365],[2254,1428,-1],[2198,1605],[2291,1545,-1],
  ],
}

// Each row is one resident's three stops. Every fourth resident has a
// fishing spot first, facing into the bay from the dry side of the surf.
const rest = {
  codex:[
    [[1942,1476],[1994,1290],[1660,1607,-1]],
    [[1892,1233,-1],[1610,1671],[1786,1467,-1]],
    [[1656,1421],[2114,1037,-1],[1860,1381]],
    [[1734,1689],[1850,1305],[1626,1547]],
    [[1872,1518],[1718,1619,-1],[1920,1301,-1]],
    [[1850,1449],[1580,1751],[2072,1161]],
    [[1501,1716],[1722,1405],[1822,1241,-1]],
    [[2142,1119,-1],[1790,1639,-1],[1664,1489]],
    [[1646,1779],[1771,1533,-1],[1962,1233]],
    [[1582,1611],[1674,1697,-1],[2092,1225]],
  ],
  claude:[
    [[2050,1500,-1],[2105,1497,-1],[2144,975]],
    [[2072,1317,-1],[2394,1699],[2300,1485]],
    [[2198,1215,-1],[2276,1687,-1],[2148,1187,-1]],
    [[2338,1741],[2174,1061],[2190,1399,-1]],
    [[2153,1555,-1],[2344,1415],[2436,1755]],
    [[2332,1647,-1],[2130,1268,-1],[2237,1493]],
    [[2093,1440,-1],[2250,1365,-1],[2180,1536]],
    [[2466,1691,-1],[2204,1147,-1],[2268,1753]],
    [[2214,1659,-1],[2070,1115],[2358,1807]],
    [[2320,1571,-1],[2251,1559],[2044,1225,-1]],
  ],
}
const point=([x,y])=>({x,y})
const spot=([x,y,facing])=>({x,y,dir:facing===-1?'left':'right'})
export const restSpot=(team,index,slot)=>spot(rest[team][index][slot])
// Guests step out from beneath the canopy next to the northern footpath.
export const entrySpot=team=>spot(team==='codex'?[1973,1144]:[2010,1130])

// Dry ground follows the two banks, the meadow beneath the western cliff,
// the crescent of beach and the trail past the blue shrine. Exclude stones
// large enough to get in a Wildling's way.
const boundary=[
  [2107,965],[2184,965],[2184,1113],[2220,1140],[2209,1262],
  [2150,1270],[2144,1358],[2208,1398],[2242,1353],[2311,1349],
  [2352,1393],[2358,1459],[2308,1478],[2335,1614],[2400,1661],
  [2482,1667],[2485,1784],[2406,1864],[2289,1850],[2269,1784],
  [2236,1718],[2210,1660],[2134,1552],[2073,1535],[2032,1476],
  [1990,1456],[1942,1479],[1860,1525],[1832,1580],[1801,1690],[1743,1702],[1680,1740],
  [1644,1783],[1570,1824],[1430,1802],[1457,1668],[1570,1614],
  [1593,1546],[1653,1394],[1766,1394],[1809,1368],[1812,1228],
  [1920,1202],[1938,1114],[2019,1114],[2103,1065],
].map(point)
const rocks=[
  [[1967,1398],[1995,1381],[2007,1411],[1978,1427]],
  [[2050,1264],[2090,1260],[2100,1290],[2051,1314]],
  [[2038,1343],[2062,1320],[2088,1341],[2065,1363]],
  [[2130,1415],[2151,1402],[2174,1427],[2150,1438]],
].map(ring=>ring.map(point))
const rings=[boundary,...rocks]
const edges=rings.flatMap(ring=>ring.map((p,i)=>[p,ring[(i+1)%ring.length]]))
const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)
function clearGround(a,b){
  for(const [u,v] of edges){
    if(cross(a,b,u)*cross(a,b,v)<=0&&cross(u,v,a)*cross(u,v,b)<=0)return false
  }
  return true
}

// Allow room for a walking Wildling's head below the northern tree.
// Block shortcuts from the meadow to the trail, but let guests walk
// directly to or from the entrance underneath the canopy.
const canopy={x:2067,y:1224}
function cutsCanopy(south,east){
  return south.x<canopy.x && south.y>=canopy.y &&
    east.x>=canopy.x && east.y<canopy.y && cross(south,east,canopy)>0
}
function visible(a,b){
  return !cutsCanopy(a,b)&&!cutsCanopy(b,a)&&clearGround(a,b)
}

// Visibility graph over clear ground. When a task changes mid-stride,
// connect the current point directly to any visible turns. No snapping
// to a previous station or backtracking to the start of the interrupted leg.
const turns=[
  [2069,1228],[2138,1064],[2144,1171],[2090,1229],[2007,1236],[2019,1328],
  [2112,1322],[2067,1386],[2015,1435],[1943,1432],[1900,1458],
  [1840,1416],[1763,1469],[1795,1539],[1701,1672],[1639,1642],
  [2099,1464],[2165,1492],[2199,1450],[2240,1420],[2249,1625],[2311,1712],
].map(point)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const links=new Map(turns.map(a=>[a,turns.filter(b=>a!==b&&visible(a,b))]))

// Beyond the clearing, stay on the marked trails, stairs and walkways.
// Merge matching ends, including the three turns shared with the shore.
const key=p=>p.x+','+p.y
const junctions=new Map(turns.map(p=>[key(p),p]))
function junction(p){
  const k=key(p)
  if(junctions.has(k))return junctions.get(k)
  const node={x:p.x,y:p.y}
  junctions.set(k,node)
  links.set(node,[])
  return node
}
const lanes=[]
function connect(start,end){
  const a=junction(start),b=junction(end)
  if(a===b||links.get(a).includes(b))return
  links.get(a).push(b)
  links.get(b).push(a)
  lanes.push([a,b])
}
// Short walks off the path to a fruit tree stay unpaved.
for(const {points} of [...trails,...fruitPaths]){
  for(let i=1;i<points.length;i++)connect(points[i-1],points[i])
}
for(const {links} of places)for(const [a,b] of links)connect(a,b)

// A shared walk can be redirected at either end, including halfway along
// a stair. Allow for roundoff in the interpolation of saved positions.
function laneAt(p){
  return lanes.find(([a,b])=>Math.abs(cross(a,b,p))<1e-6&&
    (p.x-a.x)*(p.x-b.x)+(p.y-a.y)*(p.y-b.y)<=1e-6)
}
function exits(p,lane){
  const node=junctions.get(key(p))
  if(node)return [node]
  return lane??turns.filter(n=>visible(p,n))
}

export function route(from,to){
  const a=laneAt(from),b=laneAt(to)
  if((a&&a===b)||(inside(from,boundary)&&inside(to,boundary)&&visible(from,to)))return [from,to]
  const next=new Set(exits(from,a)),ends=exits(to,b)
  const parent=new Map()
  const cost=new Map()
  for(const p of next)cost.set(p,distance(from,p))
  let end,best=Infinity
  while(next.size){
    let p,lowest=Infinity
    for(const node of next){
      const value=cost.get(node)
      if(value<lowest){p=node;lowest=value}
    }
    if(lowest>=best)break
    next.delete(p)
    if(ends.includes(p)&&lowest+distance(p,to)<best){
      best=lowest+distance(p,to)
      end=p
    }
    for(const n of links.get(p)){
      const alt=lowest+distance(p,n)
      if(alt<(cost.get(n)??Infinity)){
        cost.set(n,alt)
        parent.set(n,p)
        next.add(n)
      }
    }
  }
  if(!end)throw Error('Unreachable shore spot')
  const points=[to]
  for(let p=end;p;p=parent.get(p)){
    if(distance(p,from)&&distance(p,to))points.unshift(p)
  }
  points.unshift(from)
  return points
}

function inside(p,ring){
  let within=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j]
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)within=!within
  }
  return within
}
// Visitors use the free areas between permanent seats. Allocate the
// most spacious spots first, then fill in the gaps for larger groups.
const visitors={
  codex:[[1522,1648],[1524,1799],[1452,1787]].map(spot),
  claude:[[2290,1816,-1],[2431,1819]].map(spot),
}
const taken=[...Object.values(work).flat(),...Object.values(rest).flat(2)].map(point)
taken.push(...visitors.codex,...visitors.claude)
let spacing=60
function prepareGuests(){
  const margin=15
  const batch={codex:[],claude:[]}
  for(let y=985;y<1850;y+=spacing/2){
    for(let x=1440+y%17;x<2480;x+=spacing/2){
      if(y<1225 && x<2090)continue // tree covering the entrance
      const p={x,y}
      if(!inside(p,boundary)||rocks.some(r=>inside(p,r)))continue
      if(taken.some(q=>distance(p,q)<spacing))continue
      if(!clearGround({x:x-margin,y:y-margin},{x:x+margin,y:y+margin})||
         !clearGround({x:x+margin,y:y-margin},{x:x-margin,y:y+margin}))continue
      const team=x<2000?'codex':'claude'
      batch[team].push(spot([x,y,Math.round(x+y)%3?1:-1]))
      taken.push(p)
    }
  }
  for(const team of Object.keys(batch)){
    const hub=point(work[team][0])
    batch[team].sort((a,b)=>distance(a,hub)-distance(b,hub))
    visitors[team].push(...batch[team])
  }
  spacing*=.87
}
export function workSpot(team,index){
  if(index<10)return spot(work[team][index])
  while(index-10>=visitors[team].length)prepareGuests()
  return visitors[team][index-10]
}
