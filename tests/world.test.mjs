import assert from 'node:assert/strict'
import test from 'node:test'
import { bed, desk, entry, frame, initial, reconcile, rooms, spot, teams, threshold } from '../extension/world.js'

const start = 1_799_100_000_000
const cycle = 300_000
const clone = value => JSON.parse(JSON.stringify(value))
const key = w => w.team + '/' + w.index
const xy = w => [w.x, w.y]
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const positions = (state, now) => new Map(frame(state, now).map(w => [key(w), w]))

function jobs(codex, claude, first = 0) {
  // IDs may be identical across the two independent sources.
  return teams.flatMap(team => Array.from({length: team === 'codex' ? codex : claude},
    (_, i) => ({id: String(first + i), team, project: 'sample', activity: 'coding', since: start})))
}

function checkRoster(state, agents, now) {
  const workers = frame(state, now)
  const roster = new Set(workers.map(key))
  assert.equal(roster.size, workers.length, 'a sprite was assigned twice')
  for (const team of teams) {
    for (let i = 0; i < 10; i++) assert.ok(roster.has(team + '/' + i), 'a resident disappeared')
  }
  const ids = list => list.map(a => a.team + '/' + a.id).sort()
  assert.deepEqual(ids(workers.filter(w => w.agent).map(w => w.agent)), ids(agents))
}

test('each of the 20 residents uses a separate bed and leisure spot', () => {
  const state = initial()
  assert.equal(state.workers.length, 20)
  checkRoster(state, [], start)
  const beds = new Set(), breaks = new Set()
  for (const w of state.workers) {
    const {team, index} = w
    beds.add(String(bed(team, index)))
    breaks.add(String(spot(team, index).slice(0, 2)))
    const poses = new Set()
    for (let t = start; t < start + cycle; t += 10_000) {
      const [p] = frame({workers:[w]}, t)
      poses.add(p.pose)
      if (p.pose === 'sleep') assert.deepEqual(xy(p), bed(team, index))
      else if (p.pose !== 'walk') assert.deepEqual([...xy(p), p.pose], spot(team, index))
    }
    for (const pose of ['walk', 'sleep', spot(team, index)[2]]) assert.ok(poses.has(pose))
  }
  assert.equal(beds.size, 20)
  assert.equal(breaks.size, 20)
})

test('idle routines are continuous when waking up and wrapping to the next day', () => {
  for (const w of initial().workers) {
    const midnight = start - (start + w.seed * 203 + w.index * 4181) % cycle
    const at = t => frame({workers:[w]}, midnight + t)[0]
    for (const phase of [101_000, 150_000, cycle]) {
      const p = at(phase)
      for (const delta of [-1, 1]) {
        assert.ok(distance(p, at(phase + delta)) <= 1, key(w) + ' jumped at phase ' + phase)
      }
    }
  }
})

test('new tabs and reloads reconstruct identical positions mid-walk and after arrival', () => {
  const agents = jobs(14, 12)
  const state = reconcile(initial(), agents, start)
  const saved = clone(state)
  const tab = clone(state)
  for (const elapsed of [0, 321, 1_900, 3_620, 20_000]) {
    const now = start + elapsed
    const visible = frame(state, now)
    assert.deepEqual(frame(tab, now), visible)
    assert.deepEqual(frame(clone(saved), now), visible)
    checkRoster(state, agents, now)
    for (const w of visible) {
      if (elapsed === 0 && w.index >= 10) assert.deepEqual(xy(w), entry)
      if (elapsed === 20_000) {
        assert.equal(w.pose, 'work')
        if (w.index < 10) assert.deepEqual(xy(w), desk(w.team, w.index))
      }
    }
  }
  assert.equal(new Set(frame(state, start + 20_000).map(w => String(xy(w)))).size, agents.length)
  assert.deepEqual(state, saved, 'rendering should never mutate shared state')
})

test('reordered or duplicate snapshots and activity changes preserve seats and trips', () => {
  const agents = jobs(5, 11)
  const state = reconcile(initial(), agents, start)
  const changed = agents.toReversed().map(a => ({...a, activity:'approval'}))
  const next = reconcile(clone(state), [...changed, changed[0]], start + 650)
  checkRoster(next, changed, start + 650)
  for (const now of [start + 650, start + 3_200, start + 30_000]) {
    const before = positions(state, now)
    for (const w of frame(next, now)) {
      const prev = before.get(key(w))
      assert.equal(w.agent?.id, prev.agent?.id)
      assert.deepEqual(xy(w), xy(prev))
      if (w.agent && now === start + 30_000) assert.equal(w.pose, 'approval')
    }
  }
})

test('visitors keep their own tasks until finished, then walk out and disappear', () => {
  const agents = jobs(12, 11)
  const working = reconcile(initial(), agents, start)
  const busy = agents.filter(a => Number(a.id) >= 10)
  const t = start + 30_000
  const partial = reconcile(working, busy, t)
  checkRoster(partial, busy, t)
  assert.ok(frame(partial, t).every(w => !w.agent || w.index >= 10))
  const returning = reconcile(partial, [], t + 2_000)
  checkRoster(returning, [], t + 2_000)
  const visitors = returning.workers.filter(w => w.index >= 10)
  assert.equal(visitors.length, 3)
  for (const w of visitors) {
    const crossing = w.motion.end
    const departing = positions(returning, crossing - 1).get(key(w))
    assert.equal(departing.pose, 'walk')
    assert.deepEqual(xy(departing), entry)
    assert.ok(!positions(returning, crossing).has(key(w)))
  }
  const later = t + cycle + 60_000
  const compacted = reconcile(returning, [], later)
  assert.equal(compacted.workers.length, 20)
  assert.deepEqual(frame(compacted, later).map(xy), frame(initial(), later).map(xy))
})

test('rapid starts, stops and replacements reroute from each current pixel', () => {
  let state = initial(), now = start
  for (const [delay, codex, claude, first] of [
    [0, 11, 8, 0], [120, 3, 14, 0], [50, 16, 11, 4], [2_000, 0, 0, 0],
    [16, 12, 4, 5], [180, 13, 13, 1], [20_000, 0, 0, 0], [165, 8, 6, 2],
    [300, 12, 13, 0], [2_900, 3, 9, 5], [4_200, 0, 0, 0]
  ]) {
    now += delay
    const agents = jobs(codex, claude, first)
    const before = positions(state, now)
    state = reconcile(clone(state), agents, now)
    checkRoster(state, agents, now)
    const after = positions(state, now)
    for (const [id, w] of before) {
      assert.ok(after.has(id) || distance(w, {x:entry[0], y:entry[1]}) <= 1)
    }
    for (const [id, w] of after) {
      assert.deepEqual(xy(w), before.has(id) ? xy(before.get(id)) : entry, id + ' teleported')
      // Also check the hand-off from finite paths back to the resident's
      // repeating schedule, including the case of a stop during a journey.
      if (w.motion && !w.agent && w.index < 10) {
        for (const t of [w.motion.end, w.release]) {
          const at = ms => frame({workers:[w]}, ms)[0]
          assert.ok(distance(at(t - 1), at(t)) <= 1, id + ' jumped returning to rest')
        }
      }
    }
  }
  assert.equal(frame(state, now + 60_000).length, 20)
})

test('elapsed work time uses days and hours at exact boundaries',async()=>{
  const {duration}=await import('../extension/world.js')
  for(const [s,display] of [[-1,'0s'],[0,'0s'],[59,'59s'],[60,'1m'],[3599,'59m 59s'],
    [3600,'1h'],[421*60+14,'7h 1m 14s'],[86400,'1d'],[176461,'2d 1h 1m 1s']]){
    assert.equal(duration(s*1000),display)
  }
})

test('upgrading preserves live worker identities and drops obsolete walk coordinates',async()=>{
  const {currentLayout}=await import('../extension/world.js')
  const jobsNow=jobs(12,9)
  const old=clone(reconcile(initial(),jobsNow,start))
  delete old.layout
  for(const w of old.workers)w.motion={end:start+100000,points:[{x:4,y:5,t:start}]}
  const upgraded=currentLayout(old)
  checkRoster(upgraded,jobsNow,start)
  assert.ok(upgraded.workers.every(w=>!w.motion))
  assert.deepEqual(upgraded.workers.map(w=>w.agent?.id),old.workers.map(w=>w.agent?.id))
  assert.equal(currentLayout(upgraded),upgraded)
})

test('both teams stagger arrivals through the same gate and use it on departure',()=>{
  const busy=reconcile(initial(),jobs(13,13),start)
  const home=reconcile(busy,[],start+30000)
  const times=busy.workers.filter(w=>w.index>=10).map(w=>w.motion.points[0].t)
  assert.equal(new Set(times).size,6)
  for(const state of [busy,home]){
    for(const w of state.workers.filter(w=>w.index>=10)){
      const path=w.motion.points.map(xy)
      if(state===home)path.reverse()
      assert.deepEqual(path.slice(0,3),[entry,threshold,rooms.lobby])
      assert.deepEqual(path.at(-1),desk(w.team,w.index))
      // The first visitor takes the spare seat in each team's study.
      // Later visitors set up their laptops in the welcome hall.
      if(w.index===10){
        const hub=rooms[w.team==='codex'?'library':'board']
        assert.ok(path.some(p=>p[0]===hub[0]&&p[1]===hub[1]))
      }
      else for(const [x,y] of path.slice(2)){
        assert.ok(Math.abs(x-rooms.lobby[0])<690&&Math.abs(y-rooms.lobby[1])<420,'guest left the lobby')
      }
    }
  }
})

test('high demand opens unique laptop seats beyond the lobby and releases them after the shift',()=>{
  const agents=jobs(24,24)
  const state=reconcile(initial(),agents,start)
  const t=start+60000
  checkRoster(state,agents,t)
  const places=new Set()
  for(const w of frame(state,t)){
    assert.deepEqual(xy(w),desk(w.team,w.index))
    places.add(String(xy(w)))
  }
  assert.equal(places.size,agents.length)
  const off=reconcile(state,[],t)
  assert.equal(frame(off,t+60000).length,20)
})
