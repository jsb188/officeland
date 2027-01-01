import {chairTurns} from './village-paths.js'

// Local coordinates are relative to the trail junction outside each door.
// Keep seats at dead ends so a return trip uses the same clear approach.
function venue(id,name,x,y,width,height,apron,inside,outside,spare=[]){
  const gate={x,y}
  const point=(dx,dy)=>({x:x+dx,y:y+dy})
  const spot=([dx,dy,pose,facing])=>({...point(dx,dy),dir:facing??(dx<0?'right':'left'),pose,place:id})
  const indoor=inside.map(spot),outdoor=outside.map(spot)
  const chair=p=>({...p,seat:'chair',bringChair:true})
  const guests=spare.map(p=>chair(spot(p)))
  // The cottage bed and writing chair have separate approaches. The
  // other resident can use the sofa for both naps and laptop work.
  const writingChair=inside===cottage?chair(spot([56,-176])):null
  const workSeats=indoor.map((p,i)=>{
    if(writingChair)return i===0?writingChair:{...p,seat:'sofa'}
    // The café stools and library armchairs are already in the painting.
    if(id==='cafe'&&i>=2||id==='library'&&(i===2||i===3))return {...p,seat:'chair'}
    return chair(p)
  })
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
  if(id==='cafe'){
    // The bottom stools sit against the front wall. Reach them down the
    // sides of the rug, between the spare seats and the round tables.
    const turns=[point(-99,-213),point(99,-213)]
    aisle(door,[...indoor.slice(0,2),...turns,...guests])
    for(const [i,side] of [-1,1].entries()){
      branch(turns[i],indoor[i+2])
      const bottom=branch(turns[i],point(side*99,-118))
      branch(bottom,indoor[i+4])
      // Enter from the open side of each terrace chair, never across the set.
      branch(chairTurns[i],outdoor[i])
    }
  }else if(writingChair)aisle(door,[...indoor,writingChair])
  else if(indoor.length)aisle(door,[...indoor,...guests])
  if(id==='springs')aisle(door,outdoor)
  else if(id==='shack')aisle(gate,outdoor)
  else if(id!=='cafe')for(const p of outdoor)branch(gate,p)
  return {id,name,gate,door,links,indoor,outdoor,guests,workSeats,width,height,
    left:x-width/2,top:door.y-height}
}

// Back desks face the aisle. The two library readers sit in the wingbacks.
const cottage=[[-77,-133,'sleep'],[61,-113,'curl']]
// Stay inside the two rope-wrapped corner posts of the cottage porches.
const porch=[[-55,-20,'lounge'],[55,-20,'chat']]
export const places=[
  venue('cafe','Seaside Café',3180,806,426,357,70,[
    [-77,-263,'coffee'],[77,-263,'snack'],[-152,-213,'chat'],[152,-213,'coffee'],
    [-153,-118,'snack'],[153,-118,'chat'],
  ],[[88,-1,'chat','right'],[188,-1,'coffee']],[
    [-57,-166],[57,-166],[-57,-115],[57,-115],
  ]),
  venue('library','Forest Library',840,966,426,357,70,[
    [-69,-256,'read'],[69,-256,'dream'],[-130,-191,'read'],[130,-191,'read'],
    [-83,-117,'curl'],[83,-117,'read'],
  ],[[-122,-6,'read'],[120,-6,'dream']],[[-64,-154],[64,-154]]),
  venue('shack','Fishing Shack',560,1580,330,272,65,[
    [-80,-203,'tackle'],[81,-203,'chat'],[-82,-112,'read'],[80,-112,'snack'],
  ],[[75,129,'fish','right'],[-75,129,'fish','left'],[36,217,'dangle'],[-33,56,'tackle']],[
    [-64,-158],[64,-158],
  ]),
  venue('red','Poppy Cottage',1280,1510,248,232,49,cottage,porch),
  venue('gold','Honey Cottage',1710,1080,248,232,49,cottage,porch),
  venue('springs','Hot Springs',3140,1485,416,280,30,[],[
    [-93,-174,'soak'],[93,-174,'soak'],[-62,-99,'soak'],[62,-99,'soak'],
  ]),
]
export const placeById=Object.fromEntries(places.map(p=>[p.id,p]))
