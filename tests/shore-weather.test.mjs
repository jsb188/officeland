import test from 'node:test'
import assert from 'node:assert/strict'
import {weatherAt} from '../extension/shore-weather.js'

const minutes=60_000
const slot=20*minutes
const local=(hour,minute=0)=>new Date(2026,11,30,hour,minute).getTime()

test('lighting uses local time, including both sides of midnight',()=>{
  for(const [hour,minute,amount] of [
    [0,0,1],[5,15,1],[6,30,.5],[7,45,0],[12,0,0],
    [17,45,0],[19,0,.5],[20,15,1],[23,59,1],
  ]){
    const sky=weatherAt(local(hour,minute))
    assert.equal(sky.night,amount)
    assert.equal(sky.hour,hour+minute/60)
  }
})

test('dawn and dusk fade smoothly in opposite directions over 150 minutes',()=>{
  let previous=0
  for(let minute=1;minute<=150;minute++){
    const dawn=weatherAt(local(5,15)+minute*minutes)
    const dusk=weatherAt(local(17,45)+minute*minutes)
    assert.ok(Math.abs(dawn.night+dusk.night-1)<1e-9)
    assert.ok(dusk.night>previous && dusk.night-previous<=.01)
    previous=dusk.night
  }
})

test('lighting and weather can be set and returned to Auto independently',()=>{
  for(const time of [local(12,10),local(19),local(23,45)]){
    const auto=weatherAt(time)
    const lights={auto:[auto.hour,auto.night],day:[12,0],twilight:[12,.5],night:[23,1]}
    const skies={auto:[auto.clouds,auto.rain],clear:[0,0],cloudy:[1,0],rain:[1,1]}
    for(const [lighting,[hour,night]] of Object.entries(lights)){
      for(const [weather,[clouds,rain]] of Object.entries(skies)){
        assert.deepEqual(weatherAt(time,{lighting,weather}),{hour,night,clouds,rain})
      }
    }
  }
})

test('a time slot is repeatable across reloads with clear, cloudy and wet periods',()=>{
  const totals=[0,0,0]
  for(let i=0;i<10000;i++){
    const t=slot*(1_400_000+i)
    const sky=weatherAt(t+2*minutes)
    const later=weatherAt(t+slot-1)
    assert.equal(sky.clouds,later.clouds)
    assert.equal(sky.rain,later.rain)
    assert.deepEqual(sky,weatherAt(t+2*minutes))
    totals[sky.clouds+sky.rain]++
  }
  for(const [i,fraction] of [.6,.25,.15].entries()){
    assert.ok(Math.abs(totals[i]/10000-fraction)<.02)
  }
})

test('clouds lead the rain, linger afterwards and change smoothly over 90 seconds',()=>{
  const transitions=new Set()
  for(let i=0;i<240;i++){
    const t=slot*(1_400_000+i)
    const before=weatherAt(t-1),after=weatherAt(t+90_000)
    let prev=before
    for(let sec=0;sec<=90;sec++){
      const sky=weatherAt(t+sec*1000)
      assert.ok(sky.rain>=0 && sky.rain<=sky.clouds+1e-9 && sky.clouds<=1)
      for(const key of ['rain','clouds']){
        if(!sec)assert.equal(sky[key],before[key])
        assert.ok(Math.abs(sky[key]-prev[key])<.025)
      }
      prev=sky
    }
    transitions.add([before.clouds+before.rain,after.clouds+after.rain].join('-'))
  }
  assert.equal(transitions.size,9)
})
