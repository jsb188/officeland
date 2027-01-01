import {north,estateBuildings,cutaways,roomScale,glazing,roomPoint,villaPoint,rooms,
  fountain,courtPoint,cascade} from './mansion.js'
import {glow,windowGlow} from './village-scene.js'
import {gardenTrees} from './garden-scene.js'
import {drawCrown} from './breeze.js'

// Pack high-resolution foliage and a filtered copy for smaller displays
// side by side, below the night window masks on the cutaway sheet.
let vineTop=Math.max(...Object.values(glazing).flat().map(p=>p.sy+p.h))
export const vines=[
  // Ivy and Woodbine each supply three complete, isolated stems.
  [10,23,1517,274],[31,379,1479,262],[18,680,1495,324],
  [39,39,1470,288],[27,378,1477,278],[28,690,1479,284],
].map(source=>{
  const w=680,h=Math.round(w*source[3]/source[2])
  const sprite={source,sx:4,sy:vineTop+5,w,h,small:{sx:690,sy:vineTop+5,w:w/2,h:Math.round(h/2)}}
  vineTop=sprite.sy+h
  return sprite
})
const foliage=[
  // Northwest corner and north cupola.
  [1,-62,212,251,244],[0,305,-48,-6,40],[5,306,-14,328,235],
  [2,503,141,735,287],[3,811,196,687,-22],
  // Northeast roof and the two sides of the glasshouse.
  [4,1036,-23,1352,6],[1,1406,138,1124,272],
  [0,1055,360,1094,647],[2,1380,354,1346,653],[5,1392,692,1177,732],
  // East gable, sun porch and the western dormers.
  [3,1390,1124,1350,830],[4,1028,1027,1311,1094],
  [1,844,1172,840,872],[5,486,1160,780,1120],[4,525,785,811,789],
  [2,294,1114,175,839],[3,-58,1058,196,1118],
  // West lookout.
  [0,-34,498,165,660],[5,290,456,44,453],[3,284,449,263,650],
].map(([type,u,v,r,b])=>{
  const {x,y}=villaPoint(u,v),end=villaPoint(r,b)
  const dx=end.x-x,dy=end.y-y,width=Math.hypot(dx,dy)
  const sprite=vines[type],height=width*sprite.h/sprite.w*1.16
  return {...sprite,x,y,width,height,angle:Math.atan2(dy,dx),
    left:Math.min(x,end.x)-height/2,right:Math.max(x,end.x)+height/2,
    top:Math.min(y,end.y)-height/2,bottom:Math.max(y,end.y)+height/2}
})

export function drawVines(c,sheet,view){
  const density=c.getTransform().a
  for(const p of foliage){
    if(p.left>view.x+view.width||p.right<view.x||p.top>view.y+view.height||p.bottom<view.y)continue
    c.save()
    c.translate(p.x,p.y)
    c.rotate(p.angle)
    const frame=density>1.15?p:p.small
    c.drawImage(sheet,frame.sx,frame.sy,frame.w,frame.h,0,-p.height/2,p.width,p.height)
    c.restore()
  }
}

// The open sky over the pond leaves a square free in the cutaway sheet.
// Anchor that crop to the pond even if the room boundaries change.
const radius=96
export const cherry={
  ...courtPoint(-211-radius,-102-radius),w:2*radius,h:2*radius,
  sx:(fountain.x-cutaways.left)*roomScale-radius,sy:(fountain.y-cutaways.top)*roomScale-radius,
}

export function drawCherry(c,sheet,time,view){
  const {x,y,w,h}=cherry
  if(x>view.x+view.width+8||y>view.y+view.height+8||
    x+w+90<view.x||y+h+98<view.y)return
  drawCrown(c,sheet,cherry,time)
  // Drift from separate branches, turning from blush to cream as
  // the petals tumble. Use the shared clock so a new tab stays in phase.
  c.save()
  c.strokeStyle='#90466c'
  c.lineWidth=.65
  for(let i=0;i<6;i++){
    const phase=i*2.4,cycle=time/(8100+i*400)+i*.61
    const age=cycle-Math.floor(cycle)
    const turn=age*16+phase
    const px=x+w*(.55+.29*Math.sin(phase))+age*87+15*Math.sin(turn*.7)
    const py=y+h*(.61+.16*Math.cos(phase))+age*122+4*Math.sin(turn)
    c.globalAlpha=Math.min(.94,age*6,(1-age)*5)
    c.fillStyle=Math.cos(turn)>0?'#ffc1ce':'#ffe4dc'
    c.beginPath()
    c.ellipse(px,py,4,.75+1.65*Math.abs(Math.cos(turn)),turn*.4,0,Math.PI*2)
    c.fill()
    c.stroke()
  }
  c.restore()
}

// Each entry is an original shoreline atlas index and the center of
// its crown in map pixels from the top left. The same layout supplies
// the floor shadows at build time and the wind animation in the game.
const woodland=[
  ...gardenTrees,
  // Wind moves through the same shoreline crowns inside the villa.
  ...[[63,-119,-127],[10,-264,133],[87,252,136],
    [94,255,-125],[112,146,146]].map(([id,x,y])=>{
    const center=courtPoint(x,y)
    return [id,center.x,center.y-north]
  }),
  // West ridge, breaking into two stands above the reading glade.
  [23,67,48],[3,271,8],[93,446,63],[54,718,28],[68,881,157],
  [45,-7,218],[7,164,182],[72,353,224],[49,531,109],[2,496,241],
  [37,33,395],[28,251,377],[113,385,369],[32,774,317],[105,910,375],
  [63,140,480],[36,606,426],[97,827,546],[110,695,600],
  [54,67,603],[71,253,622],[94,365,622],[10,536,598],[93,564,771],
  [28,61,784],[16,247,959],[46,228,789],[67,727,783],[5,858,913],
  [13,683,979],[79,538,908],[94,387,893],[32,16,1019],[76,147,920],
  [108,511,516],[63,161,706],[10,745,511],
  [89,267,889],[13,831,802],[14,519,997],[113,932,284],
  // Sheltered west trail and a broken chain of trees to the south.
  [36,116,1193],[105,287,1233],[113,402,1324],[68,550,1365],[90,701,1314],
  [63,856,1278],[54,12,1375],[37,210,1405],[72,475,1522],[45,845,1450],
  [106,618,1590],[1,39,1556],[89,179,1655],[46,313,1551],[105,871,1690],
  [32,116,1737],[77,284,1832],[67,757,1793],[72,884,1902],
  // Southwest hollow. Preserve the gap leading down to the stone bank.
  [7,14,1882],[36,189,1974],[90,352,1936],[94,510,2021],[32,677,2147],
  [76,815,2081],[114,882,2170],[79,12,2109],[54,318,2146],[68,467,2263],
  [52,700,2266],[53,795,2387],[37,134,2220],[63,294,2393],[67,18,2393],
  [1,186,2405],[28,412,2420],[45,594,2408],
  [49,231,1290],[12,325,1396],[52,514,1620],[13,633,1485],
  [10,87,1646],[63,531,1743],[76,47,2013],[89,440,2097],
  [112,941,2214],[52,229,2318],
  // Behind the cedar wall.
  [5,1060,29],[90,1198,106],[94,1374,78],[32,1523,-6],[72,1672,91],
  [110,1812,138],[3,1922,14],[36,2130,65],[90,2312,13],[63,2444,108],
  [68,2614,41],[28,2765,108],[2,2908,35],[54,3195,24],[46,3369,87],
  // Narrow east margin. Alternate the deep runs with small open banks.
  [37,3599,66],[4,3810,56],[71,3752,236],[12,3619,280],[32,3884,407],
  [45,3641,506],[93,3787,636],[77,3614,706],[36,3855,881],[79,3641,939],
  [13,3655,1060],[90,3805,1068],[10,3573,1223],[7,3871,1290],[46,3690,1364],
  [76,3801,1493],[37,3629,1652],[67,3824,1709],[63,3698,1812],
  [54,3868,1932],[107,3660,2011],[72,3600,2172],[93,3761,2111],
  [7,3872,2280],[94,3720,2338],[28,3601,2427],[5,3873,2432],
  [52,3773,438],[14,3811,713],[13,3584,1002],[63,3592,1432],[10,3800,1848],
  // Leave the tall trees over the library visible between two little
  // stands, with low brush following the stone in the clearing.
  [45,20,2570],[106,151,2513],[54,195,2668],[63,333,2725],
  [113,410,2687],[63,530,2570],[72,688,2536],[94,721,2669],
  [10,950,2608],[90,1051,2549],[46,1159,2668],[114,1303,2605],
  [109,1532,2581],[94,1629,2535],[36,1811,2564],[52,1941,2513],
  [67,2543,2573],[106,2720,2538],[45,2909,2578],[63,3100,2520],
  [97,3292,2549],[1,3467,2568],[32,3631,2579],[54,3800,2562],
]

export function forestCrowns(trees){
  return woodland.map(([index,cx,y])=>{
    const t=trees[index],cy=north+y
    return {...t,cx,cy,x:cx-t.w/2,y:cy-t.h/2}
  })
}

// At the old map edge, four crops end mid-crown. The new stand
// replaces those. Keep the three intact trees in front of the grass
// so their leaf edges can sway without being clipped by the meadow.
export function forestLayers(trees,estate){
  const background=[],forest=estate?forestCrowns(trees):null
  for(const [index,tree] of trees.entries()){
    if(tree.overDeck)continue
    if(forest&&index>=20&&index<=26){
      if(index>=23&&index<=25)forest.push(tree)
    }else background.push(tree)
  }
  forest?.sort((a,b)=>a.cy-b.cy)
  return {background,forest}
}

// Use actual cloud cover here. The shoreline's color grading keeps cloudy
// days relatively bright, but even a bright overcast sky has no direct sun.
export function windowSun({night,clouds,rain}){
  return rain?0:Math.max(0,1-3*night)*Math.max(0,1-2*clouds)
}

function fixtures(id,...points){
  const bottom=roomPoint(id,0,422).y
  const room=rooms.find(r=>r.id===id)
  return points.map(([u,v,w])=>{
    const {x,y}=roomPoint(id,u,v)
    return [x,y,w&&w*room.width/860,bottom,room.building]
  })
}
const windows=[
  ...fixtures('books',[81,97,45],[315,97,54]),
  ...fixtures('office',[115,94,56],[428,94,64]),
  ...fixtures('conservatory',[179,71,157],[629,71,164]),
]
function beams(c,time,hour,sun,building){
  if(!sun)return
  const lean=.42+.23*Math.sin((hour-12)*Math.PI/12)
  for(const [x,y,width,roomBottom,id] of windows){
    if(id!==building)continue
    const length=roomBottom-y
    glow(c,x,y-25,width*1.4,76,.39*sun,'255,246,185')
    c.save()
    c.transform(1,0,lean,1,x,y)
    const wash=c.createLinearGradient(0,-26,0,length)
    wash.addColorStop(0,'#fff8df76')
    wash.addColorStop(.55,'#fff5aa3d')
    wash.addColorStop(1,'#ffe99c00')
    c.fillStyle=wash
    c.globalAlpha=.78*sun
    // Leave the vertical glazing bar in shadow. The lower panes project
    // foreshortened rectangles onto the carpet beyond each desk.
    for(const side of [-1,1]){
      c.beginPath()
      c.moveTo(2*side,-15)
      c.lineTo(side*width/2,-15)
      c.lineTo(side*width,length)
      c.lineTo(4*side,length)
      c.fill()
      c.fillStyle='#fff6b62e'
      for(let i=0;i<3;i++)c.fillRect(side*2,length-148+i*26,side*(width*.7-2),23)
      c.fillStyle=wash
    }
    c.fillStyle='#fffde2'
    for(let i=0;i<14;i++){
      const phase=(time*.11+i*.618+x)%1
      c.globalAlpha=sun*.8*Math.sin(Math.PI*phase)
      c.beginPath()
      c.arc(Math.sin(i*73+x)*width*.6+4*Math.sin(time+i),length*(1-phase),1.35,0,Math.PI*2)
      c.fill()
    }
    c.restore()
  }
}

// Lamp shades, wall sconces and the firebox in the new interior paintings.
const lamps={
  books:fixtures('books',[198,89,25],[390,89,25],[747,87,25],[752,226,25]),
  office:fixtures('office',[199,93,35],[511,93,35],[706,278,46]),
  living:fixtures('living',[65,190,48],[578,87,40]),
  lobby:fixtures('lobby',[224,38,33],[635,38,33]),
}
const fires={living:roomPoint('living',134,96)}

function courtyardWater(c,t,n){
  c.save()
  for(let i=0;i<3;i++){
    const age=(t*.58+i/3)%1
    c.globalAlpha=.76*(1-age)
    c.strokeStyle='#deffff'
    c.lineWidth=1.2
    c.beginPath()
    c.ellipse(cascade.x,cascade.y,5+age*28,2+age*12,0,0,2*Math.PI)
    c.stroke()
  }
  c.restore()
  if(!n)return
  glow(c,fountain.x,fountain.y,162,85,.15*n,'98,232,229')
  glow(c,cascade.x,cascade.y,28,20,.32*n,'160,244,255')
}

export function drawMansion(c,estate,states,time,view,weather){
  const {night,clouds,rain,hour}=weather
  const t=time/1000
  c.save()
  c.globalCompositeOperation='screen'
  courtyardWater(c,t,night)
  // Open rooms protrude beyond the eaves. Cast their shadows before
  // drawing any floors so adjacent rooms never shade each other.
  c.save()
  c.globalCompositeOperation='source-over'
  for(const p of estateBuildings){
    const open=states.get(p).alpha
    if(!open)continue
    c.fillStyle='#112238'
    // Fade the wall shadow across the raised stone landings so it
    // doesn't read as another row of edging when the roof lifts.
    if(p.door&&p.door===p.bottomDoor){
      const y=p.door.y
      const shade=c.createLinearGradient(0,y,0,y+10)
      shade.addColorStop(0,'#112238')
      shade.addColorStop(1,'#11223800')
      c.fillStyle=shade
    }
    c.globalAlpha=.32*open
    c.fillRect(p.left+8,p.top+10,p.width,p.height)
  }
  c.restore()
  for(const p of estateBuildings){
    const {left,top,width,height,id}=p
    const open=states.get(p).alpha
    if(left+width+100<view.x||left-100>view.x+view.width||
      top+height+100<view.y||top-150>view.y+view.height)continue
    if(night&&open<1){
      const light=night*(1-open)
      for(const m of glazing[id]){
        c.globalAlpha=light
        c.drawImage(estate.interior,m.sx,m.sy,m.w,m.h,m.left,m.top,m.width,m.height)
        windowGlow(c,m.left,m.top,m.width,m.height,light)
      }
      c.globalAlpha=1
    }
    if(!open)continue
    c.save()
    c.globalCompositeOperation='source-over'
    c.beginPath()
    c.rect(left,top,width,height)
    c.clip()
    c.globalAlpha=open
    c.drawImage(estate.interior,(left-cutaways.left)*roomScale,(top-cutaways.top)*roomScale,
      width*roomScale,height*roomScale,left,top,width,height)
    const shade=.43*night+.08*clouds+.04*rain
    c.globalAlpha=shade*open
    c.fillStyle='#101633'
    c.fillRect(left,top,width,height)
    c.globalCompositeOperation='screen'
    beams(c,t,hour,open*windowSun(weather),id)
    if(shade)for(const [x,y,w] of lamps[id]??[]){
      const power=open*shade
      c.globalCompositeOperation='overlay'
      glow(c,x,y+w,5*w,3.6*w,power*1.55,'255,196,102')
      c.globalCompositeOperation='screen'
      glow(c,x,y,2*w,1.8*w,power*.76)
      glow(c,x,y,w*.78,w*.75,power*1.6,'255,196,72')
      glow(c,x,y,w*.34,w*.53,power*1.8,'255,254,190')
    }
    const fire=fires[id]
    if(fire){
      const flicker=open*(.78+.14*Math.sin(8*t)+.08*Math.sin(19*t))
      c.globalCompositeOperation='overlay'
      glow(c,fire.x,fire.y+24,111,88,flicker*(.28+night*.56),'255,157,53')
      c.globalCompositeOperation='screen'
      glow(c,fire.x,fire.y,47,41,flicker*.58,'255,126,27')
      glow(c,fire.x,fire.y+2,13,14,flicker,'255,236,120')
    }
    c.restore()
  }
  c.restore()
}
