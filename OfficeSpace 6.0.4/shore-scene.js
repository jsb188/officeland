import {drawSurf} from './surf.js'
import {drawTrees} from './breeze.js'
import {createLighting} from './shore-light.js'
import {drawRain} from './shore-rain.js'
import {weatherAt} from './shore-weather.js'
import {createCast} from './wildlings.js'

export function createLandscape({map,land,atlas,water,foam}){
  const illuminate=createLighting(map)
  const drawCast=createCast()
  return (c,time,area,sky=weatherAt(250*Math.floor(time/250)),people=[],selected)=>{
    c.clearRect(area.x,area.y,area.width,area.height)
    // Mask the active sea first, then lay the land under it. Both the
    // painting and moving crowns must receive the same light and shade.
    drawSurf(c,foam,water,time,area)
    c.globalCompositeOperation='destination-over'
    c.drawImage(land,0,0)
    c.globalCompositeOperation='source-over'
    const fill=drawCast(c,people,area,sky,selected)
    drawTrees(c,atlas,map.trees,time,area)
    illuminate(c,time,area,sky)
    fill()
    drawRain(c,time,area,sky.rain,sky.night)
  }
}
