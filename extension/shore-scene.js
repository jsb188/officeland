import {drawSurf} from './surf.js'
import {drawTrees} from './breeze.js'
import {drawOrchard} from './orchard.js'
import {createLighting,lightingFor} from './shore-light.js'
import {drawRain} from './shore-rain.js'
import {weatherAt} from './shore-weather.js'
import {createCast} from './wildlings.js'
import {createVillage,houseAt,wading} from './village-scene.js'

export function createLandscape({map,land,atlas,water,foam,art,roofs}){
  const illuminate=createLighting(map)
  const drawCast=createCast(),drawIndoors=createCast()
  const village=createVillage(art,roofs)
  // The trailhead tree conceals arrivals. New paths and roofs sit on top
  // of the surrounding woodland, including its moving foliage.
  const entrance=map.trees.filter(t=>t.x+t.w/2===1979&&t.y+t.h/2===1119)
  const woods=map.trees.filter(t=>!entrance.includes(t))
  return (c,time,area,weather=weatherAt(250*Math.floor(time/250)),people=[],selected,orchard)=>{
    const sky=lightingFor(weather)
    c.clearRect(area.x,area.y,area.width,area.height)
    drawSurf(c,foam,water,time,area,sky)
    c.globalCompositeOperation='destination-over'
    c.drawImage(land,0,0)
    c.globalCompositeOperation='source-over'
    drawTrees(c,atlas,woods,time,area)
    drawOrchard(c,map.trees,orchard,time,area)
    roofs.update(people,time,selected)
    village.paint(c,area)
    const inside=[],outside=[]
    let highlight=selected
    for(const w of people){
      if(roofs.hidden(w))continue
      if(houseAt(w.x,w.y))inside.push(w)
      else if(wading(w)){
        const swimmer={...w,pose:'soak'}
        if(w===selected)highlight=swimmer
        outside.push(swimmer)
      }else outside.push(w)
    }
    const fill=drawCast(c,outside,area,sky,highlight)
    drawTrees(c,atlas,entrance,time,area)
    illuminate(c,time,area,sky)
    village.lights(c,time,sky,area)
    fill()
    // Warm rooms have their own light, and furniture stays behind the cast.
    drawIndoors(c,inside,area,sky,selected)
    if(sky.rain){
      c.save()
      village.shelterRain(c,area)
      drawRain(c,time,area,sky.rain,sky.night)
      c.restore()
    }
  }
}
