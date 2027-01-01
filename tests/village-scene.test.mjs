import test from 'node:test'
import assert from 'node:assert/strict'
import {places,placeById} from '../extension/village.js'
import {createRoofs,houseAt,wading,terracePose} from '../extension/village-scene.js'

test('the final step turns toward the table and reverses when leaving',()=>{
  for(const {x,y,dir} of placeById.cafe.outdoor){
    for(const pose of ['walk','run']){
      const w={x,y:y+12,pose,away:true}
      assert.deepEqual(terracePose(w),{...w,dir,away:false,seating:.5})
      assert.equal(terracePose({...w,y}).seating,1)
      assert.equal(terracePose({...w,y:y+25}).seating,undefined)
      assert.equal(terracePose({...w,x:x+45}).seating,undefined)
    }
  }
})

test('the clearing, porch seats and springs remain outdoors',()=>{
  for(const p of places){
    for(const w of [...p.indoor,...p.guests])assert.equal(houseAt(w.x,w.y),p)
    for(const w of [p.gate,...p.outdoor])assert.equal(houseAt(w.x,w.y),undefined)
    assert.ok(p.left+p.width<1900||p.left>2490)
  }
  assert.ok(placeById.cafe.left>2900&&placeById.cafe.gate.y<900)
  assert.equal(houseAt(1944,1440),undefined)
  const {door}=placeById.springs
  assert.ok(wading({...door,y:door.y-80,pose:'walk'}))
  assert.ok(!wading({...door,pose:'walk'}))
})

test('roofs fade at the doorstep and close after the last departure',()=>{
  const {states,update}=createRoofs()
  for(const p of places.filter(p=>p.indoor.length)){
    const state=states.get(p)
    const approaching={...p.gate,y:p.gate.y-12}
    update(p.outdoor,0)
    assert.equal(state.alpha,0)
    update([approaching],160)
    assert.ok(state.alpha>0&&state.alpha<1)
    update(p.indoor,700)
    assert.equal(state.alpha,1)
    update([p.indoor[0]],1200)
    assert.equal(state.alpha,1)
    update([p.gate],1400)
    assert.ok(state.alpha>0&&state.alpha<1)
    update([],2000)
    assert.equal(state.alpha,0)
  }
})

test('a manual roof view yields to arrivals and finding a resident',()=>{
  const {cafe,library}=placeById
  const {toggle,update,hidden,states}=createRoofs()
  const inside=cafe.indoor[0]
  update([],0)
  toggle(cafe)
  update([],500)
  assert.equal(states.get(cafe).alpha,1)
  assert.equal(states.get(library).alpha,0)
  update([inside],1000)
  assert.equal(hidden(inside),false)
  toggle(cafe)
  update([inside],1500)
  assert.equal(states.get(cafe).alpha,0)
  assert.equal(hidden(inside),true)
  assert.equal(hidden(cafe.outdoor[0]),false)
  update([inside],2000,inside)
  assert.equal(hidden(inside),false)
  assert.equal(states.get(cafe).alpha,1)
})
