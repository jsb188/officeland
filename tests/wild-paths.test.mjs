import test from 'node:test'
import assert from 'node:assert/strict'
import {entrySpot,restSpot,route,workSpot,onBeach} from '../extension/wild-paths.js'
import {mansionPaths,mansionVisits,gardenStops} from '../extension/mansion-paths.js'
import {rooms,estateAt,outdoorWalks,perimeter,westTrail,villaPoint,courtWalk,courtyard,
  heronPond,westGarden,eastGarden} from '../extension/mansion.js'

const teams=['codex','claude']
const residents=teams.flatMap(team=>Array.from({length:10},(_,i)=>[
  workSpot(team,i),...[0,1,2].map(slot=>restSpot(team,i,slot)),
])).flat()

const xy=p=>[p.x,p.y]
const at=(a,b)=>a.x===b.x&&a.y===b.y
const beach=restSpot('codex',1,1)
function* samples(path){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i]
    const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4)
    for(let j=0;j<steps;j++){
      const t=(j+.5)/steps
      const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t
      yield {x,y}
    }
  }
}
function outside(path){
  for(const {x,y} of samples(path))assert.equal(estateAt(x,y),undefined,'Walk enters a building at '+x+','+y)
}
function crossings(path){
  const result=[]
  for(const {x,y} of samples(path)){
    const area=estateAt(x,y)?.id??'outside'
    if(result.at(-1)!==area)result.push(area)
  }
  return result
}

const seats=Object.values(mansionVisits).flatMap(Object.values)
const seatFor=id=>seats.find(p=>estateAt(p.x,p.y)?.id===id)
test('the beach road reaches all sixteen seats through the stairs and connected rooms',()=>{
  assert.equal(rooms.length,7)
  assert.equal(seats.length,16)
  assert.equal(new Set(seats.map(s=>xy(s).join())).size,seats.length)
  assert.deepEqual(new Set(seats.map(s=>s.area)),new Set(rooms.map(r=>'Forest Villa · '+r.name)))
  const entrances=rooms.filter(r=>r.gate)
  const fromLobby={
    living:['living'],lobby:[],books:['books'],
    gym:['outside','gym'],
    conservatory:['outside','conservatory'],office:['outside','conservatory','office'],
    break:['outside','break'],
  }
  for(const seat of seats){
    const room=rooms.find(r=>seat.area==='Forest Villa · '+r.name)
    assert.ok(seat.x>room.left&&seat.x<room.left+room.width)
    assert.ok(seat.y>room.top&&seat.y<room.top+room.height)
    assert.equal(estateAt(seat.x,seat.y).id,room.id)
    const walk=route(beach,seat)
    const road=walk.findIndex(p=>at(p,{x:2271,y:107}))
    const door=walk.findIndex(p=>estateAt(p.x,p.y))
    assert.ok(road>0&&door>road+1,room.name)
    const entry=entrances.find(r=>at(walk[door],r.door))
    assert.ok(entry&&at(walk[door-1],entry.gate),room.name)
    outside(walk.slice(road,door+1))
    // The north rooms use the courtyard and the botanical garden.
    assert.deepEqual(crossings(walk.slice(door)),['lobby',...fromLobby[room.id]],room.name)
    const back=route(seat,beach)
    const exit=back.findIndex(p=>at(p,entry.door))
    assert.ok(exit>0&&at(back[exit+1],entry.gate))
    outside(back.slice(exit))
    // Turn back even during the last step to a sofa or reading chair.
    for(let i=door;i<walk.length;i++){
      const a=walk[i-1],b=walk[i]
      const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
      assert.deepEqual(xy(route(mid,beach)[1]),xy(a))
      assert.deepEqual(xy(route(mid,seat)[1]),xy(b))
    }
  }
})

test('residents clear the back walls before turning into the rooms',()=>{
  const crossed=new Set()
  for(const {points} of mansionPaths){
    for(const {x,y} of samples(points)){
      const room=estateAt(x,y)
      // Include the baseboard and the posts projecting onto the floor.
      if(!room||y-room.top>.30*room.height)continue
      assert.ok(room.topDoor,room.name+' has a solid back wall')
      assert.ok(Math.abs(x-room.topDoor.x)<=8,room.name+' crosses a jamb at '+x+','+y)
      crossed.add(room.id)
    }
  }
  assert.deepEqual(crossed,new Set(rooms.filter(r=>r.topDoor).map(r=>r.id)))
})

test('both side passages cross their shared walls at the marked doorways',()=>{
  for(const [u,south,middle,north] of [[97,'living','gym','break'],[1238,'books','conservatory','office']]){
    const walk=route(seatFor(south),seatFor(north))
    const first=walk.findIndex(p=>at(p,villaPoint(u,742)))
    const last=walk.findIndex(p=>at(p,villaPoint(u,311)))
    assert.ok(first>0&&last>first,south)
    for(const [path,id] of [[walk.slice(0,first+1),south],[walk.slice(first,last+1),middle],[walk.slice(last),north]]){
      for(const {x,y} of samples(path))assert.equal(estateAt(x,y)?.id,id,'Walk at '+x+','+y)
    }
  }
})

test('the gym connects to the study through one uninterrupted kitchen and dining room',()=>{
  const kitchen=rooms.find(r=>r.id==='break')
  const start=kitchen.gymDoor,end=seatFor('office')
  const walk=route(start,end)
  const door=walk.findIndex(p=>at(p,kitchen.rightDoor))
  assert.ok(door>0&&door<walk.length-1)
  assert.deepEqual(crossings(walk.slice(0,door+1)),['break'])
  assert.deepEqual(crossings(walk.slice(door)),['office'])
  assert.deepEqual(route(end,start).map(xy),walk.map(xy).reverse())
})

test('the shared aisles and seat approaches clear the new furniture',()=>{
  // Footprints in the same 860 by 440 coordinates as the room visits.
  const furniture={
    break:[[92,234,211,331],[285,184,570,291],[756,291,851,405]],
    books:[[250,331,418,368],[25,270,102,410]],
    office:[[31,352,96,420],[762,48,827,349],[490,353,570,399]],
    lobby:[[177,288,291,347],[626,282,783,376]],
    living:[[615,290,710,360],[95,39,199,125],[557,135,600,156]],
    gym:[[95,97,242,166],[614,111,703,181],[31,313,119,381],[148,286,198,363],
      [45,378,228,416],[723,313,826,380],[538,388,723,420]],
    conservatory:[[71,117,265,176],[132,278,308,355]],
  }
  for(const {points} of mansionPaths)for(const p of samples(points)){
    const r=estateAt(p.x,p.y)
    if(!r)continue
    const u=(p.x-r.left)*860/r.width,v=(p.y-r.top)*440/r.height
    for(const [left,top,right,bottom] of furniture[r.id]??[]){
      assert.ok(u<left||u>right||v<top||v>bottom,r.name+' crosses furniture at '+[u,v])
    }
  }
})

test('residents cross the lobby through both side doors without going outside',()=>{
  const lobby=rooms.find(r=>r.id==='lobby')
  const start=seatFor('living'),end=seatFor('books')
  const walk=route(start,end)
  const west=walk.findIndex(p=>at(p,lobby.leftDoor))
  const east=walk.findIndex(p=>at(p,lobby.rightDoor))
  assert.ok(west>0&&west<east&&east<walk.length-1)
  assert.ok(walk.slice(west+1,east).some(p=>at(p,lobby)),lobby.name+' aisle')
  assert.deepEqual(crossings(walk.slice(0,west+1)),['living'])
  assert.deepEqual(crossings(walk.slice(west,east+1)),['lobby'])
  assert.deepEqual(crossings(walk.slice(east)),['books'])
  assert.deepEqual(route(end,start).map(xy),walk.map(xy).reverse())
})

function clearOfPond(garden){
  outside(garden)
  const {x:left,y:top,width,height}=heronPond
  for(const {x,y} of samples(garden)){
    // The corners of the transparent pond painting are grass.
    const dx=(x-left-width/2)/(width/2),dy=(y-top-height/2)/(height/2)
    assert.ok(Math.hypot(dx,dy)>1,'Walk over the pond at '+x+','+y)
  }
}

test('the kitchen and lobby communicate through the courtyard without crossing the koi pond',()=>{
  const walk=route(seatFor('lobby'),seatFor('break'))
  const south=walk.findIndex(p=>at(p,villaPoint(674,742)))
  const north=walk.findIndex(p=>at(p,villaPoint(674,311)))
  assert.ok(south>0&&north>south)
  assert.ok(at(courtWalk[0],courtyard))
  assert.deepEqual(walk.slice(south+1,north+1).map(xy),courtWalk.map(xy))
  clearOfPond(walk.slice(south,north+1))
})

test('the gym and conservatory open onto walkable paths around the pond',()=>{
  const gym=rooms.find(r=>r.id==='gym'),glass=rooms.find(r=>r.id==='conservatory')
  assert.equal(westGarden[0],gym.rightDoor)
  assert.equal(eastGarden[0],glass.leftDoor)
  const join=courtWalk.indexOf(eastGarden.at(-1))
  assert.ok(join>0&&join<courtWalk.length-1)
  const eastPath=[...eastGarden,...courtWalk.slice(0,join).reverse()]
  for(const [wing,path] of [[gym,westGarden],[glass,eastPath]]){
    const seat=seatFor(wing.id),walk=route(seat,courtyard)
    const door=walk.findIndex(p=>at(p,path[0]))
    assert.ok(door>0,wing.name)
    assert.deepEqual(crossings(walk.slice(0,door+1)),[wing.id])
    assert.deepEqual(walk.slice(door).map(xy),path.map(xy))
    clearOfPond(walk.slice(door))
    assert.deepEqual(route(courtyard,seat).map(xy),walk.map(xy).reverse())
  }
})

test('the perimeter stops form a complete circuit and the side path uses the west gate',()=>{
  const {west,back,east,clearing}=gardenStops
  const stops=[perimeter[0],west,back,east,perimeter.at(-1)]
  const circuit=[stops[0]]
  for(let i=1;i<stops.length;i++)circuit.push(...route(stops[i-1],stops[i]).slice(1))
  assert.deepEqual(circuit.map(xy),perimeter.map(xy))
  assert.deepEqual(route(clearing,westTrail.at(-1)).map(xy),westTrail.map(xy))
})

test('the north walk uses the kitchen and lobby shortcut for the beach',()=>{
  const {back}=gardenStops
  const kitchen=rooms.find(r=>r.id==='break'),lobby=rooms.find(r=>r.id==='lobby')
  const walk=route(back,beach)
  const start=walk.findIndex(p=>at(p,kitchen.gate))
  const garden=walk.findIndex(p=>at(p,kitchen.bottomDoor))
  assert.ok(start>0&&garden>start+2)
  assert.ok(at(walk[start+1],kitchen.door))
  assert.deepEqual(crossings(walk.slice(start+1,garden+1)),['break'])
  const through=[...courtWalk.toReversed(),lobby.topDoor,lobby,lobby.door,lobby.gate]
  assert.deepEqual(walk.slice(garden,garden+through.length).map(xy),through.map(xy))
  outside(walk.slice(0,start+1))
  outside(walk.slice(garden+through.length-1))
  assert.deepEqual(route(beach,back).map(xy),walk.map(xy).reverse())
})

test('the west ramp connects the outside trail to the gym and the courtyard',()=>{
  const {tree:ramp,west}=gardenStops
  const gym=rooms.find(r=>r.id==='gym')
  const walk=route(west,courtyard)
  const landing=walk.findIndex(p=>at(p,ramp))
  assert.ok(landing>0)
  outside(walk.slice(0,landing+1))
  assert.deepEqual(walk.slice(landing).map(xy),[gym.gate,gym.leftDoor,gym,...westGarden].map(xy))
  assert.deepEqual(route(courtyard,west).map(xy),walk.map(xy).reverse())
})

test('perimeter walks stay outside except at the kitchen and west ramp shortcuts',()=>{
  const stops=Object.values(gardenStops)
  assert.equal(stops.length,5)
  for(const seat of stops){
    assert.equal(estateAt(seat.x,seat.y),undefined)
    for(const to of [beach,...stops]){
      if(at(seat,to))continue
      if(seat===gardenStops.back&&to===beach)continue
      const walk=route(seat,to)
      assert.deepEqual(xy(walk.at(-1)),xy(to))
      const {tree:ramp,west,clearing}=gardenStops
      const other=seat===ramp?to:to===ramp?seat:null
      if(other&&other!==west&&other!==clearing){
        const fromRamp=seat===ramp?walk:walk.toReversed()
        const via=other===beach?['outside','lobby']:['break']
        assert.deepEqual(crossings(fromRamp),['outside','gym',...via,'outside'])
        assert.deepEqual(route(to,seat).map(xy),walk.map(xy).reverse())
      }else{
        outside(walk)
        outside(route(to,seat))
      }
    }
  }
  for(const points of outdoorWalks){
    outside(points)
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2}
      // Switching direction after a job or shower uses a real junction.
      const turn=route(mid,beach)[1]
      assert.ok(at(turn,a)||at(turn,b))
    }
  }
})

test('resident stops leave room to stretch, open a laptop, or cast toward the bay',()=>{
  for(const team of teams)for(let i=0;i<10;i++){
    assert.ok(onBeach(workSpot(team,i)))
    assert.ok(onBeach(restSpot(team,i,1)))
  }
  assert.ok(!onBeach({x:2174,y:1061}),'shrine trail')
  assert.ok(!onBeach({x:1758,y:1405}),'western meadow')
  assert.ok(!onBeach({x:1944,y:1500}),'in the water')
  for(const [i,a] of residents.entries()){
    for(const b of residents.slice(i+1))assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=32)
  }
  for(const i of [0,4,8]){
    assert.equal(restSpot('codex',i,0).dir,'right')
    assert.equal(restSpot('claude',i,0).dir,'left')
  }
})

test('residents can cross under the guest entrance canopy and turn back mid-stride',()=>{
  const meadow=restSpot('codex',1,0),trail=restSpot('claude',3,0)
  assert.deepEqual(route(meadow,trail),[meadow,trail])
  const t=(1979-meadow.x)/(trail.x-meadow.x)
  const under={x:1979,y:meadow.y+t*(trail.y-meadow.y)}
  assert.ok(under.y>1119+15&&under.y<1119+77)
  assert.deepEqual(route(under,meadow),[under,meadow])
  assert.deepEqual(route(under,trail),[under,trail])
})

test('growing visitor groups have distinct reachable places and keep existing seats',()=>{
  const occupied=new Set(residents.map(p=>[p.x,p.y].join()))
  const first=teams.map(team=>({...workSpot(team,10)}))
  for(const team of teams){
    for(let i=10;i<150;i++){
      const p=workSpot(team,i)
      assert.ok(onBeach(p))
      const key=[p.x,p.y].join()
      assert.ok(!occupied.has(key))
      occupied.add(key)
      const start=entrySpot(team,i)
      const trip=route(start,p)
      assert.deepEqual(trip[0],start)
      assert.deepEqual(trip.at(-1),p)
      assert.deepEqual(route(p,start).at(-1),start)
    }
  }
  assert.deepEqual(teams.map(team=>workSpot(team,10)),first)
})

test('cross-bay walks go around the water and can be redirected mid-stride',()=>{
  const west=restSpot('codex',8,0),east=restSpot('claude',8,0)
  const trip=route(west,east)
  const i=trip.findIndex(p=>p.x>=1990)
  const a=trip[i-1],b=trip[i]
  const y=a.y+(b.y-a.y)*(1990-a.x)/(b.x-a.x)
  assert.ok(y<1457,'The water starts at y=1457 at the head of the bay')
  for(const [j,end] of trip.entries()){
    if(!j)continue
    const start=trip[j-1]
    const mid={x:(start.x+end.x)/2,y:(start.y+end.y)/2}
    for(const to of residents){
      const redirected=route(mid,to)
      assert.deepEqual(redirected[0],mid)
      assert.deepEqual(redirected.at(-1),to)
    }
  }
})
