import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {approach,estateBuildings,courtyard,fountain,heronPond,cascade,courtLamps,deckLights,porchLights,
  cutaways,roomScale,villaArt,villaPoint,gardenStops,gate,gatePosts,mansionStops,glazing,
  north,outdoorWalks,perimeter,rearPiers,roomPoint,rooms,sideGate,sidePiers,wall,wallLamps,westTrail,
  frontWalk,westApproach,woodlandTrail,kitchenSteps,gardenJunctions} from '../extension/mansion.js'
import {route} from '../extension/wild-paths.js'
import {cherry,drawMansion,drawVines,forestCrowns,forestLayers,vines,windowSun} from '../extension/mansion-scene.js'
import {weatherAt} from '../extension/shore-weather.js'
import {placeById} from '../extension/village.js'
import {createRoofs,houseAt} from '../extension/village-scene.js'

test('each of the seven room shortcuts lifts its own roof in Forest Villa',()=>{
  const names={
    break:'Kitchen & dining',office:'Study',gym:'Gym',conservatory:'Botanical garden',
    living:'Living room',lobby:'Marble lobby',books:'Main office',
  }
  const expected=Object.keys(names).sort()
  assert.deepEqual(rooms.map(r=>r.id).sort(),expected)
  assert.deepEqual(estateBuildings.map(p=>p.id).sort(),expected)
  assert.equal(new Set(mansionStops.map(p=>p.id)).size,mansionStops.length)
  assert.deepEqual(mansionStops.filter(p=>p.inside).map(p=>p.id).sort(),expected)
  const {states,showMansion,update}=createRoofs()
  update([],0)
  for(const [i,r] of rooms.entries()){
    const p=estateBuildings.find(p=>p.id===r.id)
    const {left,top,width,height}=r
    assert.deepEqual(p.parts,[{left,top,width,height}],r.name)
    assert.ok(left>=cutaways.left&&left+width<=cutaways.left+cutaways.width,r.name)
    assert.ok(top>=cutaways.top&&top+height<=cutaways.top+cutaways.height,r.name)
    const stop=mansionStops.find(p=>p.id===r.id)
    assert.equal(stop.name,names[r.id])
    assert.deepEqual(roomPoint(r.id,0,0),{x:left,y:top},r.name)
    assert.deepEqual(roomPoint(r.id,860,440),{x:left+width,y:top+height},r.name)
    assert.deepEqual(roomPoint(r.id,430,220),{x:stop.x,y:stop.y},r.name)
    // Shared wall pixels have only one owner. Check just inside each corner.
    for(const x of [left+1,stop.x,left+width-1])for(const y of [top+1,stop.y,top+height-1]){
      assert.equal(houseAt(x,y),p,r.name)
    }
    for(const other of rooms.slice(i+1)){
      assert.ok(r.left+r.width<=other.left||other.left+other.width<=r.left||
        r.top+r.height<=other.top||other.top+other.height<=r.top,r.name+' overlaps '+other.name)
    }
    showMansion(stop)
    update([],(i+1)*500)
    for(const q of estateBuildings)assert.equal(states.get(q).alpha,Number(q===p),r.name)
  }
})

test('the kitchen extends above the gym and keeps separate doors to the gym and garden',()=>{
  const kitchen=rooms.find(r=>r.id==='break'),gym=rooms.find(r=>r.id==='gym')
  const study=rooms.find(r=>r.id==='office'),garden=rooms.find(r=>r.id==='conservatory')
  assert.equal(kitchen.left,gym.left)
  assert.equal(kitchen.left+kitchen.width,garden.left)
  assert.equal(kitchen.top+kitchen.height,gym.top)
  assert.deepEqual(kitchen.gymDoor,villaPoint(97,311))
  assert.equal(kitchen.gymDoor,gym.topDoor)
  assert.deepEqual(kitchen.bottomDoor,villaPoint(674,311))
  for(const [door,below] of [[kitchen.gymDoor,gym],[kitchen.bottomDoor,undefined]]){
    assert.equal(houseAt(door.x,door.y-1),kitchen)
    assert.equal(houseAt(door.x,door.y+1),below)
  }
  assert.equal(study.left,garden.left)
  assert.equal(study.width,garden.width)
  assert.equal(study.top+study.height,garden.top)
  assert.deepEqual(study.bottomDoor,garden.topDoor)
})

test('occupants in both halves of the kitchen and dining room share a single cutaway',()=>{
  const room=rooms.find(r=>r.id==='break')
  const cook=villaPoint(97,150),guest=villaPoint(674,150)
  const {states,update,toggle,hidden}=createRoofs()
  for(const u of [97,329,330,331,674])assert.equal(houseAt(villaPoint(u,150).x,cook.y),room)
  update([cook,guest],0)
  assert.equal(states.get(room).count,2)
  toggle(houseAt(cook.x,cook.y))
  update([cook,guest],500)
  assert.ok(hidden(cook)&&hidden(guest))
  toggle(houseAt(guest.x,guest.y))
  update([cook,guest],1000)
  assert.ok(!hidden(cook)&&!hidden(guest))
  update([guest],1500)
  assert.equal(states.get(room).alpha,1)
  update([],2000)
  assert.equal(states.get(room).alpha,0)
})

test('the dining room and study share a door, and the lobby connects both southern rooms',()=>{
  const aisle=villaPoint(0,926).y
  const pairs=[['break','office',villaPoint(0,150).y],['living','lobby',aisle],['lobby','books',aisle]]
  for(const [left,right,y] of pairs){
    const west=rooms.find(r=>r.id===left),east=rooms.find(r=>r.id===right)
    assert.equal(west.left+west.width,east.left)
    const door=west.rightDoor
    assert.equal(door,east.leftDoor)
    assert.deepEqual(door,{x:east.left,y})
    assert.equal(houseAt(door.x-1,door.y),west)
    assert.equal(houseAt(door.x+1,door.y),east)
  }
})

test('the garden doors lift only the adjoining roof and leave the deck outside',()=>{
  const gym=rooms.find(r=>r.id==='gym'),glass=rooms.find(r=>r.id==='conservatory')
  for(const [room,door,u,step] of [[gym,gym.rightDoor,330,1],[glass,glass.leftDoor,1018,-1]]){
    assert.deepEqual(door,villaPoint(u,558))
    const deck={x:door.x+step,y:door.y}
    assert.equal(houseAt(deck.x,deck.y),undefined)
    assert.equal(houseAt(door.x,door.y),room)
    const {states,update}=createRoofs()
    update([deck],0)
    update([door],500)
    for(const p of rooms)assert.equal(states.get(p).alpha,Number(p===room))
    update([deck],1000)
    assert.equal(states.get(room).alpha,0)
  }
})

test('All rooms reveals occupied and empty rooms together and Escape restores occupancy',()=>{
  const {states,showMansion,toggle,update}=createRoofs()
  const people=[rooms[0],rooms[6]]
  update(people,0)
  showMansion({id:'all-rooms'})
  update(people,500)
  for(const r of rooms)assert.equal(states.get(r).alpha,1,r.name)
  people[0]=rooms[3]
  update(people,1000)
  for(const r of rooms)assert.equal(states.get(r).alpha,1,r.name)
  toggle()
  update(people,1500)
  for(const r of rooms)assert.equal(states.get(r).alpha,Number(people.includes(r)),r.name)
})

test('the beach drive and the west trail meet the same garden circuit through separate gates',()=>{
  assert.ok(north<wall.back&&wall.back<wall.front&&wall.front<0)
  assert.ok(gatePosts[0].x<gate.x&&gate.x<gatePosts[1].x)
  assert.equal(approach[0],gate)
  assert.ok(estateBuildings.some(p=>p.gate===approach.at(-1)))
  assert.equal(perimeter[0],perimeter.at(-1))
  assert.ok(approach.includes(perimeter[0]))
  assert.equal(sideGate.x,wall.west)
  assert.ok(sideGate.y>wall.back&&sideGate.y<wall.front)
  assert.ok(westTrail.includes(sideGate)&&perimeter.includes(westTrail.at(-1)))
  for(const p of perimeter){
    assert.ok(wall.west<p.x&&p.x<wall.east&&wall.back<p.y&&p.y<wall.front)
  }
})

test('the villa keeps its painted proportions at the Seaside Café shingle scale',()=>{
  const png=readFileSync(new URL('../paintings/Shore-Fountain-Villa.png',import.meta.url))
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20)
  assert.deepEqual([w,h],[1346,1169])
  assert.deepEqual([villaArt.width,villaArt.height],[1125,977])
  // Compare the painted shingle pitches after both sprites reach the map.
  // Round only at the edges so a full row cannot accumulate an offset.
  const cafeArea=42.33*39*(placeById.cafe.height/517)**2
  const scale=villaArt.width/w
  assert.ok(Math.abs(38.6*29.2*scale*villaArt.height/h-cafeArea)<.5)
  for(const [u,v] of [[0,0],[674,544],[w,h]]){
    const {x,y}=villaPoint(u,v)
    assert.ok(Math.abs(x-villaArt.left-u*scale)<=.5)
    assert.ok(Math.abs(y-villaArt.top-v*scale)<=.5)
  }
})

test('the main walk runs straight between the herons and the front steps',()=>{
  const hall=rooms.find(r=>r.id==='lobby')
  assert.equal(gate.x,(gatePosts[0].x+gatePosts[1].x)/2)
  assert.equal(approach.at(-1),hall.gate)
  assert.deepEqual(route(gate,hall.gate),approach)
  for(const [i,p] of approach.entries()){
    assert.equal(p.x,gate.x)
    if(i)assert.ok(p.y<approach[i-1].y)
  }
  assert.equal(approach.at(-2),perimeter[0])
  for(const side of rooms.filter(r=>r.id==='living'||r.id==='books')){
    const branch=outdoorWalks.find(w=>w.at(-1)===side.gate)
    assert.ok(perimeter.includes(branch[0]))
    assert.ok(branch.every(p=>p.x===side.gate.x))
  }
})

test('the rear walk and west walk meet their stone steps squarely',()=>{
  for(const [id,axis] of [['break','x'],['gym','y']]){
    const {gate,door}=rooms.find(r=>r.id===id)
    const walk=outdoorWalks.find(points=>points.at(-1)===gate)
    assert.ok(perimeter.includes(walk[0]))
    assert.equal(walk.at(-2)[axis],door[axis])
    assert.equal(gate[axis],door[axis])
  }
})

test('paving sweeps through the terraces and stops just past the pavilion',()=>{
  const {supper,pavilion}=gardenJunctions
  const end=frontWalk[0],front=perimeter[0]
  assert.ok(end.x>pavilion.x+150&&end.x<wall.east)
  assert.ok(end.y>pavilion.y-180&&end.y<pavilion.y)
  assert.equal(supper.y,pavilion.y)
  assert.ok(supper.y>front.y+200)
  const stops=[end,pavilion,front,supper,frontWalk.at(-1)]
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i]
    assert.ok(frontWalk.indexOf(b)>frontWalk.indexOf(a))
    for(let j=frontWalk.indexOf(a);j<frontWalk.indexOf(b);j++){
      const p=frontWalk[j],q=frontWalk[j+1]
      assert.ok(q.x<=p.x)
      assert.ok((q.y-p.y)*(b.y-a.y)>=0)
    }
  }
})

test('the west gate turns towards the ramp and the upper circuit uses stepping stones',()=>{
  assert.equal(westTrail.at(-1),frontWalk.at(-1))
  assert.equal(westApproach[0],westTrail.at(-1))
  assert.equal(woodlandTrail[0],westApproach[0])
  assert.equal(woodlandTrail.at(-1),frontWalk[0])
  assert.equal(woodlandTrail.length+frontWalk.length,perimeter.length+1)
  assert.ok(woodlandTrail.includes(kitchenSteps[0]))
  for(const key of ['herbs','pear','bench','swing'])assert.ok(woodlandTrail.includes(gardenJunctions[key]))
  for(let i=1;i<westApproach.length;i++){
    const a=westApproach[i-1],b=westApproach[i]
    assert.ok(b.x>a.x&&b.y<=a.y&&b.y>=gardenStops.tree.y)
  }
  assert.ok(woodlandTrail.slice(1,-1).every(p=>!frontWalk.includes(p)))
  assert.deepEqual(route(sideGate,gardenStops.tree).map(p=>[p.x,p.y]),
    [sideGate,...westApproach].map(p=>[p.x,p.y]))
})

test('the lobby and koi pond line up with the beach gate in the widened enclosure',()=>{
  const hall=estateBuildings.find(p=>p.id==='lobby')
  assert.deepEqual(fountain,villaPoint(674,544))
  assert.equal(fountain.x,gate.x)
  assert.equal(courtyard.x,gate.x)
  assert.equal(hall.door.x,gate.x)
  assert.equal(hall.gate.x,gate.x)
  assert.equal(gate.x,2259)
  assert.deepEqual([wall.west,wall.east],[998,3477])
})

// Include points between vertices. A diagonal can clip a wall or roof.
function* outdoorPositions(){
  for(const walk of outdoorWalks){
    for(let i=1;i<walk.length;i++){
      const a=walk[i-1],b=walk[i]
      const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4))
      for(let j=0;j<=n;j++)yield {x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n}
    }
  }
}

test('rails running south from the rear corners and side posts hide their lantern faces',()=>{
  const [nw,middle,ne]=rearPiers
  const [upper,lower,east]=sidePiers
  assert.equal(nw.y,ne.y)
  assert.ok(nw.y<middle.y)
  assert.ok(wallLamps.includes(middle))
  assert.ok(wallLamps.includes(upper))
  for(const pier of [nw,ne,lower,east]){
    assert.ok(pier.capOnly)
    assert.ok(!wallLamps.includes(pier))
  }
})

test('garden walks clear the herons and the stone piers on the west trail',()=>{
  const [left,right]=gatePosts
  const [upper,lower]=sidePiers
  for(const {x,y} of outdoorPositions()){
    // The statues rise above the adjacent cedar panels.
    for(const p of gatePosts){
      if(Math.abs(p.x-x)<=60)assert.ok(y<p.y-124||y>p.y+84,'heron at '+[x,y])
    }
    if(y>=wall.front-56&&y<=wall.front+78){
      assert.ok(x>left.x+55&&x<right.x-55,'front gate at '+[x,y])
    }
    if(Math.abs(x-sideGate.x)<48){
      assert.ok(y>upper.y+80&&y<lower.y-42,'west gate at '+[x,y])
    }
  }
})

test('native forest crowns leave space between trees and keep both gates clear',()=>{
  const {trees}=JSON.parse(readFileSync(new URL('../extension/shore/sprites.json',import.meta.url)))
  const crowns=forestCrowns(trees)
  assert.ok(crowns.length>1)
  const [left,right]=gatePosts
  const [upper,lower]=sidePiers
  const gates=[
    [left.x+55,wall.front-56,right.x-55,wall.front+78],
    [sideGate.x-48,upper.y+80,sideGate.x+48,lower.y-42],
  ]
  const radius=p=>(p.w+p.h)/4
  for(const [i,a] of crowns.entries()){
    const source=trees.find(t=>t.sx===a.sx&&t.sy===a.sy)
    assert.ok(source,'Unknown crown '+i)
    assert.deepEqual([a.w,a.h],[source.w,source.h],'Rescaled crown '+i)
    assert.deepEqual([a.cx,a.cy],[a.x+a.w/2,a.y+a.h/2],'Misplaced crown center '+i)
    for(const [l,t,r,b] of gates){
      assert.ok(a.x+a.w<=l||a.x>=r||a.y+a.h<=t||a.y>=b,'Crown '+i+' covers a gate')
    }
    for(let j=0;j<i;j++){
      const b=crowns[j]
      assert.ok(Math.hypot(a.cx-b.cx,a.cy-b.cy)>=.55*(radius(a)+radius(b)),'Stacked crowns '+i+' and '+j)
    }
  }
})

test('the library canopy keeps its intact trees above the grass without doubling them',()=>{
  const {trees}=JSON.parse(readFileSync(new URL('../extension/shore/sprites.json',import.meta.url)))
  const {background,forest}=forestLayers(trees,true)
  const original=trees.slice(23,26)
  for(const t of trees.slice(20,27)){
    assert.ok(!background.includes(t))
    assert.equal(forest.includes(t),original.includes(t))
  }
  for(const t of original)for(const other of forest){
    if(t===other)continue
    const distance=Math.hypot(t.cx-other.cx,t.cy-other.cy)
    assert.ok(distance>.65*(t.rx+other.rx),'Crowns overlap near '+t.cx+', '+t.cy)
  }
  assert.deepEqual(forestLayers(trees,false).background,trees.filter(t=>!t.overDeck))
})

test('the seven cutaways extend past the outer eaves while leaving the garden and steps uncovered',()=>{
  const roofs={
    break:[[127,152],[-80,-65],[300,268],[382,104],[674,177],[961,104],[480,-45],[936,-45]],
    office:[[1219,278],[1041,-50],[1425,-65],[1100,160]],
    gym:[[127,543],[-60,535],[257,368],[257,700]],
    conservatory:[[1160,359],[1215,541],[1408,535],[1085,700]],
    living:[[127,808],[451,967],[-80,1142],[409,1126],[184,1134]],
    lobby:[[674,926],[780,922],[609,1031],[740,1031],[500,1194],[842,1194]],
    books:[[1215,881],[896,964],[1425,1142],[927,1126],[1140,1134]],
  }
  for(const [id,points] of Object.entries(roofs))for(const [u,v] of points){
    const {x,y}=villaPoint(u,v)
    assert.equal(houseAt(x,y)?.id,id,[u,v].join(','))
  }
  // Courtyard and exterior stairs.
  for(const [u,v] of [[472,327],[867,327],[337,545],[674,544],[1003,545],[674,714],
    [127,1167],[674,1224],[1215,1167],[674,-90]]){
    const {x,y}=villaPoint(u,v)
    assert.equal(houseAt(x,y),undefined,[u,v].join(','))
  }
})

test('clicking connected rooms independently lifts and replaces their roofs',()=>{
  const {states,toggle,update}=createRoofs()
  update([],0)
  const open=new Set()
  let time=0
  for(const r of [...rooms,...rooms]){
    toggle(houseAt(r.x,r.y))
    if(!open.delete(r.id))open.add(r.id)
    update([],time+=500)
    for(const room of estateBuildings)assert.equal(states.get(room).alpha,Number(open.has(room.id)),room.id)
  }
})

test('the four stairways and the west ramp end directly at the edges of their rooms',()=>{
  const entries={
    living:[127,1164,127,1194],lobby:[674,1203,674,1247],
    books:[1215,1164,1215,1194],break:[674,-84,674,-98],
    gym:[-102,544,-206,544],
  }
  const entrances=estateBuildings.filter(p=>p.gate)
  assert.deepEqual(entrances.map(p=>p.id).sort(),Object.keys(entries).sort())
  for(const room of entrances){
    const [u,v,x,y]=entries[room.id]
    const {door,gate}=room
    assert.deepEqual(door,villaPoint(u,v))
    assert.deepEqual(gate,villaPoint(x,y))
    if(room.id==='gym'){
      assert.equal(door,room.leftDoor)
      assert.equal(door.x,room.left)
      assert.deepEqual([gardenStops.tree.x,gardenStops.tree.y],[gate.x,gate.y])
      assert.equal(mansionStops.find(p=>p.id==='tree').name,'West ramp')
      for(let x=gate.x;x<door.x;x++)assert.equal(houseAt(x,gate.y),undefined)
    }else{
      assert.equal(door.y,gate.y<door.y?room.top:room.top+room.height)
      for(let y=gate.y;y!==door.y;y+=Math.sign(door.y-gate.y))assert.equal(houseAt(gate.x,y),undefined)
    }
    assert.equal(houseAt(door.x,door.y),room)
  }
})

test('night window masks fit the painted panes and stay clear of cutaway edges',()=>{
  const panes={
    break:[[127,201],[380,202],[464,202],[884,202],[965,202]],
    office:[],
    gym:[[206,376],[26,706],[207,702],[26,380]],
    conservatory:[[1137,358],[1138,705],[1306,361]],
    living:[[127,1001],[376,1009],[450,1009]],
    lobby:[[608,1075],[741,1075]],
    books:[[934,889],[1215,1011],[894,1009],[968,1009]],
  }
  const packed=[]
  for(const wing of estateBuildings){
    for(const [x,y] of panes[wing.id]){
      assert.ok(glazing[wing.id].some(({u,v,w,h})=>x>=u&&x<u+w&&y>=v&&y<v+h),
        wing.id+' missing glass at '+x+','+y)
    }
    for(const light of glazing[wing.id]){
      const {u,v,w,h,sx,sy,left,top,width,height}=light
      assert.deepEqual({x:left,y:top},villaPoint(u,v))
      assert.deepEqual({x:left+width,y:top+height},villaPoint(u+w,v+h))
      assert.ok(sx>=0&&sx+w<=cutaways.width*roomScale&&sy>=cutaways.height*roomScale)
      for(const p of packed){
        assert.ok(sx+w<=p.sx||p.sx+p.w<=sx||sy+h<=p.sy||p.sy+p.h<=sy,'Overlapping night masks')
      }
      packed.push(light)
      // No glowing pane should survive halfway across a lifted roof.
      for(const dx of [1,width/2,width-1])for(const dy of [1,height/2,height-1]){
        const x=left+dx,y=top+dy
        assert.equal(houseAt(x,y),wing)
      }
    }
  }
})

test('villa vines fit below the night masks and switch to detailed art at high density',()=>{
  let bottom=Math.max(...Object.values(glazing).flat().map(p=>p.sy+p.h))
  for(const {sx,sy,w,h,small} of vines){
    assert.ok(sx>=0&&sy>bottom&&sx+w<=small.sx&&small.sx+small.w<=cutaways.width*roomScale)
    assert.equal(small.sy,sy)
    assert.equal(w,small.w*2)
    bottom=sy+h
  }
  function frames(density){
    const drawn=[]
    drawVines({
      getTransform:()=>({a:density}),save(){},translate(){},rotate(){},restore(){},
      drawImage(sheet,sx,sy,w){drawn.push([sy,w])},
    },null,{x:0,y:north,width:3888,height:-north})
    return drawn
  }
  const regular=frames(.7)
  assert.ok(regular.length>0)
  assert.deepEqual(frames(1.4),regular.map(([sy,w])=>[sy,2*w]))
})

test('the courtyard corners and koi pond stay fixed as the villa grows',()=>{
  assert.deepEqual(villaPoint(295,317),{x:1943,y:-1761})
  assert.deepEqual(villaPoint(1047,784),{x:2571,y:-1371})
  assert.deepEqual(heronPond,{x:2107,y:-1673,width:304,height:188})
})

test('the cherry sprite fits in the unused courtyard area of the cutaway sheet',()=>{
  const {sx,sy,w,h}=cherry
  const {left,top,width,height}=cutaways
  assert.ok(sx>=0&&sy>=0&&sx+w<=width*roomScale&&sy+h<=height*roomScale)
  assert.equal(sx+w/2,(fountain.x-left)*roomScale)
  assert.equal(sy+h/2,(fountain.y-top)*roomScale)
  for(const wing of estateBuildings)for(const part of wing.parts){
    const x=(part.left-left)*roomScale,y=(part.top-top)*roomScale
    assert.ok(sx+w<=x||x+part.width*roomScale<=sx||
      sy+h<=y||y+part.height*roomScale<=sy,wing.id+' overlaps the cherry sprite')
  }
})

test('the villa shortcut centers the koi pond while walkers stop south of the water',()=>{
  const lobby=estateBuildings.find(p=>p.id==='lobby')
  const walk=route(gate,courtyard)
  const inside=walk.filter(p=>houseAt(p.x,p.y))
  assert.deepEqual(inside[0],lobby.door)
  assert.ok(inside.every(p=>houseAt(p.x,p.y)===lobby))
  assert.deepEqual(inside.at(-1),{x:courtyard.x,y:lobby.top})
  assert.deepEqual(walk.at(-1),courtyard)
  assert.ok(courtyard.y>heronPond.y+heronPond.height&&courtyard.y<inside.at(-1).y)
  assert.equal(houseAt(courtyard.x,courtyard.y),undefined)
  const shortcut=mansionStops.find(p=>p.id==='steps')
  assert.deepEqual([shortcut.x,shortcut.y],[fountain.x,fountain.y])
})

test('courtyard trees and lights stay outside the pond and the approach from the lobby',()=>{
  const {trees}=JSON.parse(readFileSync(new URL('../extension/shore/sprites.json',import.meta.url)))
  const {x,y,width,height}=heronPond
  // The cascade hits the water at (503, 362) in the original 1596 × 986 sprite.
  assert.ok(Math.abs(cascade.x-x-width*503/1596)<1)
  assert.ok(Math.abs(cascade.y-y-height*362/986)<1)
  for(const lamp of [...courtLamps,...deckLights,...porchLights]){
    assert.equal(houseAt(lamp.x,lamp.y),undefined,'Lamp inside at '+lamp.x+','+lamp.y)
  }
  const crowns=forestCrowns(trees).filter(t=>Math.hypot(t.cx-fountain.x,t.cy-fountain.y)<320)
  assert.ok(crowns.length>0)
  for(const t of [...crowns,cherry]){
    const cx=t.x+t.w/2,cy=t.y+t.h/2
    assert.equal(houseAt(cx,cy),undefined)
    assert.ok(Math.abs(cx-courtyard.x)>t.w/2+18||cy+t.h/2<courtyard.y)
    assert.ok(Math.hypot(cx-fountain.x,cy-fountain.y)>t.w/2+100)
  }
})

test('the west ramp and garden stops stay outdoors even between occupied buildings',()=>{
  const people=Object.values(gardenStops)
  const grounds=mansionStops.filter(p=>!p.inside)
  assert.deepEqual(grounds.map(p=>p.id),['gate','steps','tree'])
  const ramp=grounds.find(p=>p.id==='tree')
  assert.deepEqual([ramp.x,ramp.y],[gardenStops.tree.x,gardenStops.tree.y])
  people.push(...outdoorPositions())
  for(const {x,y} of people)assert.equal(houseAt(x,y),undefined,[x,y].join(','))
  const {states,update}=createRoofs()
  update(people,0)
  for(const p of estateBuildings)assert.equal(states.get(p).alpha,0,p.id)
})

test('a roof starts opening at its own doorway and closes after the last departure',()=>{
  for(const p of estateBuildings.filter(p=>p.gate)){
    const {states,update}=createRoofs()
    const roof=states.get(p)
    const {gate,door}=p
    const visitor={x:p.x,y:p.y}
    const outside={x:door.x+Math.sign(gate.x-door.x),y:door.y+Math.sign(gate.y-door.y)}
    assert.equal(houseAt(gate.x,gate.y),undefined)
    assert.equal(houseAt(outside.x,outside.y),undefined)
    assert.equal(houseAt(door.x,door.y),p)
    update([gate,outside],0)
    assert.equal(roof.alpha,0)
    update([door],170)
    assert.ok(roof.alpha>0&&roof.alpha<1)
    update([door,visitor],700)
    assert.equal(roof.alpha,1)
    update([outside,visitor],1200)
    assert.equal(roof.alpha,1)
    update([gate],1400)
    assert.ok(roof.alpha>0&&roof.alpha<1)
    update([],2000)
    assert.equal(roof.alpha,0)
  }
})

test('moving into the next room opens exactly that room and keeps other occupants visible',()=>{
  const {states,update,hidden}=createRoofs()
  const next=id=>rooms.find(r=>r.id===id)
  const reader=next('books')
  let time=0
  for(const id of ['living','gym','break','office','conservatory','books']){
    const walker=next(id)
    update([walker,reader],time+=500)
    for(const room of estateBuildings){
      const occupants=Number(room.id===walker.id)+Number(room.id===reader.id)
      assert.equal(states.get(room).count,occupants,room.id)
      assert.equal(states.get(room).alpha,Number(occupants>0),room.id)
    }
    assert.ok(!hidden(walker)&&!hidden(reader))
  }
})

test('clicking a roof affects only that building and Escape clears all overrides',()=>{
  const {states,toggle,update,hidden}=createRoofs()
  const [a,b]=estateBuildings
  const visitor={x:a.x,y:a.y}
  update([visitor],0)
  toggle(a)
  toggle(b)
  update([visitor],500)
  assert.equal(hidden(visitor),true)
  assert.equal(states.get(a).alpha,0)
  assert.equal(states.get(b).alpha,1)
  toggle()
  update([visitor],1000)
  assert.equal(hidden(visitor),false)
  assert.equal(states.get(a).alpha,1)
  assert.equal(states.get(b).alpha,0)
})

test('outside shortcuts show exteriors without changing the village or hiding garden visitors',()=>{
  const {states,toggle,showMansion,update,hidden}=createRoofs()
  const people=rooms.map(({x,y})=>({x,y}))
  const [first,second]=estateBuildings
  update(people,0)
  toggle(placeById.cafe)
  showMansion(mansionStops.find(p=>p.id==='tree'))
  update(people,500)
  assert.equal(states.get(placeById.cafe).alpha,1)
  for(const p of estateBuildings){
    assert.equal(states.get(p).alpha,0)
    assert.equal(hidden(p),true)
    if(p.gate)assert.equal(hidden(p.gate),false)
  }
  for(const seat of Object.values(gardenStops))assert.equal(hidden(seat),false,seat.area)
  // A selected resident reopens their own building. A change in occupancy
  // restores automatic mode independently for another.
  update(people,1000,people[0])
  assert.equal(states.get(first).alpha,1)
  assert.equal(states.get(second).alpha,0)
  update([...people,{x:second.x+10,y:second.y}],1500)
  assert.equal(states.get(second).alpha,1)
})

test('the rain mask covers each open room but leaves paths and patios exposed',()=>{
  const {shelterRain,update,toggle}=createRoofs()
  update(rooms,0)
  toggle(estateBuildings[0])
  update(rooms,500)
  const boxes=[]
  const ctx={
    beginPath(){},
    rect(x,y,w,h){boxes.push({x,y,w,h})},
    clip(rule){assert.equal(rule,'evenodd')},
  }
  shelterRain(ctx,{x:0,y:north,width:3888,height:-north})
  boxes.shift() // The view surrounds the holes in the mask.
  assert.equal(boxes.length,estateBuildings.slice(1).flatMap(p=>p.parts).length)
  for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1)){
    assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,
      'Overlapping rain masks would expose the floor between rooms')
  }
  const dry=({x,y})=>boxes.some(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)
  for(const r of rooms)for(const u of [5,430,855])for(const v of [5,220,435]){
    assert.equal(dry(roomPoint(r.id,u,v)),r.id!==estateBuildings[0].id,r.name)
  }
  for(const patio of [...Object.values(gardenStops),courtyard])assert.equal(dry(patio),false,patio.area)
})

test('villa windows admit direct sun only on bright clear days',()=>{
  for(const lighting of ['day','twilight','night']){
    for(const weather of ['clear','cloudy','rain']){
      const sky=weatherAt(0,{lighting,weather})
      const sunny=lighting==='day'&&weather==='clear'
      assert.equal(windowSun(sky),Number(sunny),lighting+' '+weather)
    }
  }
})

test('a room shortcut draws its full double-resolution floor with sunbeams confined to its own windows',()=>{
  assert.equal(roomScale,2)
  const {states,showMansion,update}=createRoofs()
  const view={x:0,y:north,width:3888,height:-north}
  const ctx=Object.fromEntries(['save','restore','translate','scale','beginPath','ellipse','stroke',
    'rect','clip','fillRect','moveTo','lineTo','fill','arc'].map(op=>[op,()=>{}]))
  ctx.createRadialGradient=ctx.createLinearGradient=()=>({addColorStop(){}})
  const lit=new Set()
  for(const [i,r] of rooms.entries()){
    showMansion(r)
    update([],(i+1)*500)
    const draws=[]
    ctx.drawImage=(sheet,...crop)=>draws.push(crop)
    ctx.transform=(a,b,c,d,x,y)=>{
      assert.equal(houseAt(x,y)?.id,r.id,'Sun in a neighboring room')
      lit.add(r.id)
    }
    drawMansion(ctx,{},states,0,view,weatherAt(0,{lighting:'day',weather:'clear'}))
    const {left,top,width,height}=r
    const crop=[left-cutaways.left,top-cutaways.top,width,height].map(n=>n*roomScale)
    assert.deepEqual(draws,[[...crop,left,top,width,height]],r.name)
    ctx.transform=()=>assert.fail('Direct sun in rain')
    drawMansion(ctx,{},states,0,view,weatherAt(0,{lighting:'day',weather:'rain'}))
  }
  for(const id of ['office','books','conservatory'])assert.ok(lit.has(id),id)
})
