// Local coordinates are relative to the shared trail junction just outside
// each door. All stops connect through the aisle, including on a return trip.
function venue(id,name,x,y,width,height,apron,inside,outside,spare=[]){
  const gate={x,y}
  const point=(dx,dy)=>({x:x+dx,y:y+dy})
  const spot=([dx,dy,pose,facing])=>({...point(dx,dy),dir:facing??(dx<0?'right':'left'),pose,place:id})
  const indoor=inside.map(spot),outdoor=outside.map(spot),guests=spare.map(spot)
  const links=[]
  function branch(a,b){
    links.push([a,b])
    return b
  }
  function aisle(root,seats){
    let current=root
    for(const y of [...new Set(seats.map(p=>p.y))].sort((a,b)=>Math.abs(a-root.y)-Math.abs(b-root.y))){
      current=branch(current,{x,y})
      for(const p of seats)if(p.y===y)branch(current,p)
    }
  }
  const door=branch(gate,point(0,-apron))
  if(indoor.length)aisle(door,[...indoor,...guests])
  if(id==='springs')aisle(door,outdoor)
  else if(id==='shack')aisle(gate,outdoor)
  else for(const p of outdoor)branch(gate,p)
  return {id,name,gate,door,links,indoor,outdoor,guests,width,height,
    left:x-width/2,top:door.y-height}
}

// Back desks face the aisle. The two library readers sit in the wingbacks.
const cottage=[[-77,-133,'sleep'],[35,-107,'curl']]
const porch=[[-76,-12,'lounge'],[76,-12,'chat']]
export const places=[
  venue('cafe','Seaside Café',3180,806,426,357,70,[
    [-77,-263,'coffee'],[77,-263,'snack'],[-152,-213,'chat'],[152,-213,'coffee'],
    [-153,-106,'snack'],[153,-106,'chat'],
  ],[[88,-1,'chat','right'],[188,-1,'coffee']],[
    [-67,-172],[67,-172],[-64,-100],[64,-100],
  ]),
  venue('library','Forest Library',840,966,426,357,70,[
    [-69,-256,'read'],[69,-256,'dream'],[-130,-191,'read'],[130,-191,'read'],
    [-83,-117,'curl'],[83,-117,'read'],
  ],[[-122,-6,'read'],[120,-6,'dream']],[[-64,-175],[64,-175]]),
  venue('shack','Fishing Shack',560,1580,330,272,65,[
    [-80,-203,'tackle'],[81,-203,'chat'],[-82,-112,'read'],[80,-112,'snack'],
  ],[[75,129,'fish','right'],[-75,129,'fish','left'],[36,217,'dangle'],[-28,56,'tackle']],[
    [-64,-158],[64,-158],
  ]),
  venue('red','Poppy Cottage',1280,1510,248,232,49,cottage,porch),
  venue('gold','Honey Cottage',1710,1080,248,232,49,cottage,porch),
  venue('springs','Hot Springs',3140,1485,416,280,30,[],[
    [-93,-174,'soak'],[93,-174,'soak'],[-62,-99,'soak'],[62,-99,'soak'],
  ]),
]
export const placeById=Object.fromEntries(places.map(p=>[p.id,p]))
