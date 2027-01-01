import {drawSurf} from './surf.js'
import {drawLand} from './shore-land.js'
import {drawTrees} from './breeze.js'
import {createDepth} from './shore-depth.js'
import {drawOrchard} from './orchard.js'
import {createLighting,lightingFor,shadowLight} from './shore-light.js'
import {drawClouds} from './shore-clouds.js'
import {drawRain} from './shore-rain.js'
import {weatherAt} from './shore-weather.js'
import {createCast} from './wildlings.js'
import {createVillage,houseAt,wading,terracePose} from './village-scene.js'
import {dockMotion} from './dock-scene.js'
import {gardenMotion,shelterPavilion} from './garden-scene.js'
import {gardenLight} from './garden-light.js'
import {bath} from './garden-paths.js'
import {north} from './mansion.js'
import {drawMansion,drawCherry,drawVines,forestLayers} from './mansion-scene.js'

export function createLandscape({map,land,atlas,water,foam,art,roofs,estate}){
  const illuminate=createLighting(map,estate?north:0)
  const drawCast=createCast(),drawIndoors=createCast()
  const village=createVillage(art,roofs)
  const depth=createDepth(map,atlas,village)
  const {background,forest}=forestLayers(map.trees,estate)
  // A leaf may fall past the canopy and the edge of the terrain sheet.
  const forestBottom=forest&&Math.max(...forest.map(t=>t.y+t.h*1.3+84))
  const overDeck=map.trees.filter(t=>t.overDeck)
  return (c,time,area,weather=weatherAt(250*Math.floor(time/250)),people=[],selected,orchard)=>{
    const sky=lightingFor(weather)
    const light=shadowLight(sky)
    c.clearRect(area.x,area.y,area.width,area.height)
    drawSurf(c,foam,water,time,area,sky)
    c.globalCompositeOperation='destination-over'
    drawLand(c,land,area)
    c.globalCompositeOperation='source-over'
    drawTrees(c,atlas,background,time,area)
    if(estate){
      if(area.y<estate.grounds.height+north)c.drawImage(estate.grounds,0,north)
      if(area.y<0)drawVines(c,estate.interior,area)
      if(area.y<forestBottom)drawTrees(c,atlas,forest,time,area)
      if(area.y<0)gardenMotion(c,estate.garden,time,area,weather)
      if(area.y<0)drawCherry(c,estate.interior,time,area)
    }
    drawOrchard(c,map.trees,orchard,time,area)
    roofs.update(people,time,selected)
    village.paint(c,area,light)
    if(estate)dockMotion(c,estate.garden,time,area,weather)
    drawTrees(c,atlas,overDeck,time,area)
    const inside=[],outside=[]
    let highlight=selected
    for(const w of people){
      if(roofs.hidden(w))continue
      if(houseAt(w.x,w.y))inside.push(w)
      else if(wading(w)||((w.pose==='walk'||w.pose==='run')&&
        w.x===bath.x&&w.y>=bath.y&&w.y<=bath.y+56)){
        const swimmer={...w,pose:'soak'}
        if(w===selected)highlight=swimmer
        outside.push(swimmer)
      }else{
        const person=terracePose(w)
        if(w===selected)highlight=person
        outside.push(person)
      }
    }
    const fill=drawCast(c,outside,area,sky,highlight,depth(time,light))
    illuminate(c,time,area,sky)
    village.lights(c,time,sky,area)
    if(estate&&area.y<0){
      drawMansion(c,estate,roofs.states,time,area,weather)
      gardenLight(c,time,area,weather)
    }
    fill()
    // Warm rooms have their own light, and furniture stays behind the cast.
    drawIndoors(c,inside,area,sky,selected)
    if(weather.clouds>weather.rain||sky.rain){
      c.save()
      village.shelterRain(c,area)
      drawClouds(c,time,area,weather)
      if(sky.rain){
        if(estate&&area.y<0)shelterPavilion(c,area)
        drawRain(c,time,area,sky.rain,sky.night)
      }
      c.restore()
    }
  }
}
