// Keep the garden plan in its original 1254-unit coordinates. The builder
// paints its trails and masonry at map resolution.
export const north=-2592
export const gardenArt={left:777,top:north,width:2911,height:2733}
// Scale the 1346 × 1169 painting uniformly by the ratio of shingle sizes.
// The café's 42.33 × 39 tiles render at 357/517. Here they average 38.6 × 29.2.
const roadX=2259
const scale=Math.sqrt(42.33*39/(38.6*29.2))*357/517
const distance=n=>Math.round(n*scale)
export const villaArt={left:roadX-distance(674),top:north+566,width:distance(1346),height:distance(1169)}
export const gardenPoint=(u,v)=>({
  x:gardenArt.left+Math.round(u*gardenArt.width/1254),y:gardenArt.top+Math.round(v*gardenArt.height/1254),
})
export const villaPoint=(u,v)=>({x:villaArt.left+distance(u),y:villaArt.top+distance(v)})
const at=gardenPoint
export const wall={west:at(95,0).x,east:at(1163,0).x,back:at(0,111).y,front:at(0,1106).y}
export const sideGate=at(95,528)
export const gate={x:roadX,y:at(638,1108).y}
// Where the rail continues south, the overhead view hides the pier face.
const lamp=(x,y)=>({x,y:north+y})
const cap=(x,y)=>({x,y:north+y,capOnly:true})
export const gatePosts=[lamp(2130,2410),lamp(2388,2410)]
// The cedar top rail runs 28 pixels above the lantern center.
const rearY=wall.back-north
export const rearPiers=[cap(wall.west,rearY-28),lamp(2233,rearY),cap(wall.east,rearY-28)]
export const sidePiers=[lamp(wall.west,1042),cap(wall.west,1222),cap(wall.east,1247)]
export const frontPiers=[lamp(wall.west,2410),lamp(1562,2410),lamp(2929,2410),lamp(wall.east,2410)]
export const wallLamps=[...gatePosts,...rearPiers,...sidePiers,...frontPiers].filter(p=>!p.capOnly)

const v=villaPoint
function bounds(l,t,r,b){
  const {x:left,y:top}=v(l,t),end=v(r,b)
  return {left,top,width:end.x-left,height:end.y-top}
}
// One cutaway per roof. Rooms share the same wall coordinates at every
// threshold. Only the outside perimeter extends past the eaves.
export const roomScale=2
export const cutaways=bounds(-102,-84,1450,1203)
function room(id,name,l,t,r,b,upper,lower,landing){
  const box=bounds(l,t,r,b)
  const topDoor=upper&&v(upper,t),bottomDoor=lower&&v(lower,b)
  const entrance=landing===undefined?{}:landing<t
    ?{door:topDoor,gate:v(upper,landing)}
    :{door:bottomDoor,gate:v(lower,landing)}
  return {id,name,...box,parts:[box],building:id,inside:true,
    x:box.left+box.width/2,y:box.top+box.height/2,topDoor,bottomDoor,...entrance}
}
const home=room('living','Living room',-102,742,475,1164,97,127,1194)
const hall=room('lobby','Marble lobby',475,742,873,1203,674,674,1247)
const mainOffice=room('books','Main office',873,742,1450,1164,1238,1215,1194)
// Line up both openings with the clear aisle between the piano and sofa.
const passageY=v(0,926).y
hall.leftDoor={x:hall.left,y:passageY}
hall.rightDoor={x:hall.left+hall.width,y:passageY}
home.rightDoor=hall.leftDoor
mainOffice.leftDoor=hall.rightDoor
// The kitchen and dining area share one uninterrupted floor across the
// two northern roofs. The left doorway opens into the gym below it.
const courtWest=330,courtEast=1018
const gym=room('gym','Gym',-102,311,courtWest,742,97,97)
const glass=room('conservatory','Botanical garden',courtEast,311,1450,742,1238,1238)
const kitchen=room('break','Kitchen & dining',-102,-84,courtEast,311,674,674,-98)
const study=room('office','Study',courtEast,-84,1450,311,null,1238)
kitchen.gymDoor=gym.topDoor
study.leftDoor=kitchen.rightDoor=v(courtEast,150)
gym.leftDoor=gym.door=v(-102,544)
gym.gate=v(-206,544)
gym.rightDoor=v(courtWest,558)
glass.leftDoor=v(courtEast,558)
export const rooms=[kitchen,study,gym,glass,home,hall,mainOffice]
export const estateBuildings=rooms

export function estateAt(x,y){
  if(y<cutaways.top||y>cutaways.top+cutaways.height)return
  return rooms.find(p=>x>=p.left&&x<=p.left+p.width&&y>=p.top&&y<=p.top+p.height)
}

// Positions in the paintings use a common 860 by 440 coordinate system.
export function roomPoint(id,u,v){
  const r=rooms.find(room=>room.id===id)
  return {x:r.left+u/860*r.width,y:r.top+v/440*r.height}
}

// Source rectangles around the glass, packed below the room paintings.
export const skylights=[{id:'gym',u:26,v:380},{id:'conservatory',u:1306,v:361}]
export const glazing={
  break:[[77,189,187,214],...[380,464,884,965].map(x=>[x-16,190,x+16,214])],
  office:[],
  gym:[[183,348,228,413],[3,671,48,738],[184,667,228,732]],
  conservatory:[[1119,337,1157,384],[1119,682,1160,729]],
  living:[[93,980,160,1021],[361,996,392,1021],[436,996,467,1021]],
  lobby:[[592,1058,626,1085],[727,1058,760,1085]],
  books:[[909,867,959,917],[1164,1000,1263,1022],[879,996,911,1021],[953,996,985,1021]],
}
for(const {id,u,v} of skylights)glazing[id].push([u-21,v-21,u+21,v+21])
let sx=0,sy=cutaways.height*roomScale+4,line=0
for(const id of Object.keys(glazing)){
  glazing[id]=glazing[id].map(([u,v,r,b])=>{
    const w=r-u,h=b-v
    if(sx+w>cutaways.width){sx=0;sy+=line+4;line=0}
    const pane={u,v,w,h,sx,sy,...bounds(u,v,r,b)}
    sx+=w+4
    line=Math.max(line,h)
    return pane
  })
}

export const fountain=v(674,544)
// Landscape features use native shoreline pixels relative to the water.
export const courtPoint=(dx,dy)=>({x:fountain.x+dx,y:fountain.y+dy})
export const heronPond={...courtPoint(-152,-102),width:304,height:188}
export const cascade=courtPoint(-56,-33)
export const courtLamps=[courtPoint(-105,159),courtPoint(86,-75)]
// Glass centers, shared by the painted pedestals and the night lights.
export const deckLights=[courtPoint(-267,79),courtPoint(268,78),courtPoint(172,-177)]
export const porchLights=[[246,1178],[466,1235],[882,1235],[1096,1178],[-130,644],[564,-110]].map(p=>v(...p))
// A quarter turn goes from the horizontal leg to the vertical leg.
// Both the paving and the walkers use the same points on each arc.
function corner({x,y},dx,dy){
  const steps=Math.max(4,Math.ceil(Math.abs(dx)/21))
  return Array.from({length:steps+1},(_,i)=>{
    const angle=Math.PI/2*i/steps
    return {x:x+Math.round(dx*(1-Math.sin(angle))),y:y+Math.round(dy*(1-Math.cos(angle)))}
  })
}

// The two short side paths meet the pond walk at door height.
const south=128,side=gym.rightDoor.y-fountain.y
export const courtyard={...courtPoint(0,south),area:'Forest Villa · Courtyard',pose:'dream',dir:'right'}
const eastJunction=courtPoint(198,side)
export const courtWalk=[courtyard,...corner(courtPoint(198,south),-88,-88),eastJunction,
  ...corner(courtPoint(198,-144),-94,94).reverse(),...corner(courtPoint(0,-144),46,-46),kitchen.bottomDoor]
export const westGarden=[gym.rightDoor,...corner(courtPoint(-198,side),-50,50),
  ...corner(courtPoint(-198,south),64,-64).reverse(),courtyard]
export const eastGarden=[glass.leftDoor,eastJunction]
// Visitors branch off the through routes at these points. The long
// table fills the middle of the dining room, so use its south aisle.
export const roomAisle=id=>roomPoint(id,430,id==='break'?380:220)
const middle=r=>roomAisle(r.id)
const diningAisle={x:kitchen.topDoor.x,y:middle(kitchen).y}
const kitchenCrossing={x:kitchen.topDoor.x,y:kitchen.rightDoor.y}
const officeAisle={x:mainOffice.topDoor.x,y:mainOffice.y}
// Stay between the jambs until clear of the face of the back wall.
const insideDoor=r=>({x:r.topDoor.x,y:r.top+Math.round(.32*r.height)})
export const indoorWalks=[
  [kitchen.gymDoor,{x:kitchen.gymDoor.x,y:diningAisle.y},middle(kitchen),diningAisle],
  [kitchenCrossing,kitchen.rightDoor,middle(study)],
  [gym.gate,gym.door,middle(gym),...westGarden],
  [middle(glass),...eastGarden],
  [middle(home),hall.leftDoor,middle(hall),hall.rightDoor,middle(mainOffice)],
  [home.gate,home.door,roomPoint('living',359,345),middle(home),insideDoor(home),
    home.topDoor,roomPoint('gym',402,362),middle(gym),insideDoor(gym),gym.topDoor],
  [middle(mainOffice),officeAisle],
  [mainOffice.gate,mainOffice.door,roomPoint('books',539,335),officeAisle,insideDoor(mainOffice),
    mainOffice.topDoor,middle(glass),insideDoor(glass),glass.topDoor,middle(study)],
  [hall.gate,hall.door,middle(hall),hall.topDoor,...courtWalk,diningAisle,kitchenCrossing,kitchen.door,kitchen.gate],
]

// One continuous walk sweeps down to the two terraces, with an open
// lawn between them. The gate, front steps and both wings meet this walk.
const west={x:wall.west+126,y:sideGate.y}
const lawn=(x,y)=>({x,y:north+y})
const east=lawn(3256,1004)
const back=lawn(kitchen.gate.x,373)
const fork={x:gate.x,y:north+1898}
const left={x:home.gate.x,y:north+1998},right={x:mainOffice.gate.x,y:left.y}
export const pathLamps=[[8,1329],[308,1339],[512,1358],[836,1358],[1037,1323],[1300,1317]].map(p=>v(...p))
export const gardenJunctions={
  supper:{x:1473,y:north+2138},pavilion:{x:3032,y:north+2138},
  hammock:{x:west.x,y:north+1280},apple:{x:west.x,y:north+1582},
  bath:{x:1362,y:gym.gate.y},herbs:lawn(2040,361),
  swing:lawn(3260,1610),bench:lawn(3224,1128),pear:lawn(3351,554),
  picnic:{x:gate.x,y:north+2132},
}
export const drive=[gate,gardenJunctions.picnic,fork]
export const approach=[...drive,hall.gate]

// Include the shared door junctions just once so a walker can change
// direction at any point on the same curve used by the paving brush.
function sweep(junction,end,sign){
  function bend(a,x,y,b){
    const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/24)
    return Array.from({length:n},(_,i)=>{
      if(!i)return a
      const t=i/n,s=1-t
      return {x:Math.round(s*s*a.x+2*t*s*x+t*t*b.x),y:Math.round(s*s*a.y+2*t*s*y+t*t*b.y)}
    })
  }
  return [...bend(fork,junction.x+sign*120,fork.y,junction),
    ...bend(junction,junction.x-sign*168,end.y,end),end]
}
// The flagstones end on the bend just beyond the pavilion. The walking
// circuit continues over individual stepping stones in the woods.
const frontRadius=244
const {supper,pavilion,herbs,pear,bench,swing,bath}=gardenJunctions
const westWalk=[...sweep(left,supper,1),
  ...corner({x:west.x,y:supper.y},frontRadius,-frontRadius),gardenJunctions.apple,gardenJunctions.hammock,west]
const eastWalk=[...corner({x:wall.east-126,y:pavilion.y},-frontRadius,-frontRadius).slice(0,-4).reverse(),
  ...sweep(right,pavilion,-1).reverse()]
export const woodlandTrail=[
  west,lawn(1107,1020),lawn(1143,887),lawn(1107,699),lawn(1142,536),
  lawn(1183,446),lawn(1271,382),lawn(1396,346),lawn(1532,376),lawn(1644,343),
  lawn(1760,370),lawn(1880,348),herbs,back,lawn(2414,352),lawn(2542,373),
  lawn(2684,339),lawn(2815,376),lawn(2965,362),lawn(3097,391),lawn(3205,374),
  lawn(3303,427),pear,lawn(3320,686),lawn(3210,777),lawn(3211,865),
  east,bench,lawn(3113,1210),lawn(3118,1277),lawn(3239,1375),
  lawn(3291,1498),swing,lawn(3160,1735),lawn(3180,1802),lawn(3292,1900),eastWalk[0],
]
export const kitchenSteps=[back,kitchen.gate]
export const frontWalk=[...eastWalk,...westWalk.slice(1)]
export const perimeter=[...westWalk,...woodlandTrail.slice(1,-1),...eastWalk]
// A soft S from the west gate levels out at the ramp. Nothing is paved
// beyond the birdbath, even where the woodland trail meets the gate.
export const westApproach=[west,...Array.from({length:13},(_,i)=>{
  const t=(i+1)/14
  return {x:Math.round(west.x+t*(bath.x-west.x)),y:Math.round(west.y+(bath.y-west.y)*t*t*(3-2*t))}
}),bath,gym.gate]
export const westTrail=[{x:425,y:-1462},{x:513,y:-1458},{x:665,y:-1434},{x:834,y:-1441},sideGate,west]
function rest(point,area,pose,dir){
  return {...point,area:'Forest Villa · '+area,pose,dir}
}
export const gardenStops={
  clearing:{...westTrail[0],area:'West gate woods',pose:'read',dir:'right'},
  west:rest(west,'West walk','stretch','left'),
  back:rest(back,'North walk','dream','right'),
  east:rest(east,'Forest garden','snack','left'),
  // Keep the former tree terrace shortcut ID for saved links.
  tree:rest(gym.gate,'West ramp','stretch','right'),
}
export const southApproach=[{x:2271,y:107},{x:2257,y:0},{x:gate.x,y:at(638,1161).y},...approach]
export const wingWalks=[[left,home.gate],[right,mainOffice.gate]]
export const outdoorWalks=[southApproach,perimeter,westTrail,...wingWalks,westApproach,kitchenSteps]
export const mansionStops=[
  {id:'gate',name:'Garden gate',...gate},
  {id:'steps',name:'Forest Villa',x:fountain.x,y:fountain.y},
  {id:'tree',name:'West ramp',x:gardenStops.tree.x,y:gardenStops.tree.y},
  ...rooms,
]
