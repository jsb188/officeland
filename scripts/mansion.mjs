// Bake the garden and villa exterior together. The furnished rooms stay
// on a separate sheet so the live scene can lift the roof.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {plantGarden,gardenSheet} from './villa-garden.mjs'
import {estateTerrain,stonePathWidth,curbWidth} from './villa-terrain.mjs'
import {detailBrush} from './shore-details.mjs'
import {cherry,forestCrowns,vines as vineFrames,drawVines} from '../extension/mansion-scene.js'
import {extendRoof,verandas,gardenDeck} from './villa-eaves.mjs'
import {lantern} from '../extension/village-ground.js'
import {north,villaPoint,roomScale,cutaways,glazing,rooms,pathLamps,
  courtPoint,courtLamps,heronPond,
  gatePosts,frontPiers,rearPiers,sidePiers} from '../extension/mansion.js'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
const [bench,villa,details,frame,cedar,bath,koi,cherryArt,porches,slates,ivy,woodbine,shingles,landing,stairs,pavers,coping]=await Promise.all([
  'Villa-Bench','Fountain-Villa','Details','Villa-Frame','Cedar-Walls','village-bath','Heron-Pond',
  'Courtyard-Cherry','Oak-Porches','Villa-Slates','Villa-Ivy','Villa-Woodbine','Villa-Shingles',
  'Villa-Landing','Villa-Stairs','Villa-Pavers','Villa-Coping',
].map(id=>loadImage('paintings/Shore-'+id+'.png')))
const groundsOnly=process.argv.includes('--grounds-only')
const paintings=groundsOnly?[]:await Promise.all(rooms.map(({id})=>{
  const name=id[0].toUpperCase()+id.slice(1)
  return loadImage('paintings/Shore-Villa-'+name+'-Pencil.png')
}))
const {trees,width}=JSON.parse(readFileSync('extension/shore/sprites.json'))
const shore=await loadImage('Shoreline.png')
const atlas=await loadImage('extension/shore/trees.png')
const surface=(w,h)=>{
  const c=createCanvas(w,h).getContext('2d')
  c.imageSmoothingQuality='high'
  return c
}
function store(c,name){
  writeFileSync('extension/shore/mansion-'+name+'.webp',c.canvas.toBuffer('image/webp',95))
}

// Only the cast shadows are baked. The landscape draws each crown
// exactly once, from the original atlas, including the moving leaves.
function forestShadows(c){
  const s=surface(width,c.canvas.height)
  s.drawImage(cherryArt,cherry.x+Math.round(.06*cherry.w),cherry.y-north+Math.round(.11*cherry.h),cherry.w,cherry.h)
  for(const {sx,sy,x,y,w,h} of forestCrowns(trees)){
    s.drawImage(atlas,sx,sy,w,h,x+Math.round(.06*w),y-north+Math.round(.11*h),w,h)
  }
  s.globalCompositeOperation='source-in'
  s.fillStyle='#103441a6'
  s.fillRect(0,0,width,s.canvas.height)
  c.save()
  c.filter='blur(2px)'
  c.drawImage(s.canvas,0,north)
  c.restore()
}

function shadow(c,w,h,alpha){
  c.shadowColor='rgba(22,42,49,'+alpha+')'
  c.shadowBlur=Math.min(9,Math.max(3,w*.017))
  c.shadowOffsetX=Math.min(22,Math.max(2,w*.047))
  c.shadowOffsetY=Math.min(30,Math.max(3,h*.073))
}

// Use the pier and the individual 233 px chevron bays as building
// units. Never enlarge a complete panel to fill the distance between
// lamps. At .46 scale the dressed stones are about 16 map pixels high.
function cedarWalls(c){
  const layer=surface(width,c.canvas.height)
  layer.translate(0,-north)
  const [nw,middle,ne]=rearPiers
  const [sw,west,eastFront,se]=frontPiers
  const [upper,lower,east]=sidePiers
  const [left,right]=gatePosts
  function beam(a,b){
    const dx=b.x-a.x,dy=b.y-a.y,distance=Math.hypot(dx,dy)
    const unit=.52,length=284*unit
    layer.save()
    layer.translate(a.x,a.y)
    layer.rotate(Math.atan2(dy,dx))
    layer.beginPath()
    layer.rect(0,-20,distance,40)
    layer.clip()
    for(let i=0;i*(length-1)<distance;i++){
      layer.drawImage(cedar,200+i%4*284,885,284,74,i*(length-1),-37*unit,length,74*unit)
    }
    layer.restore()
  }
  const scale=.46
  function panels(a,b,y=a.y){
    // Terminate the last full-size bay underneath its pier.
    layer.save()
    layer.beginPath()
    layer.rect(a.x,y-40,b.x-a.x,102)
    layer.clip()
    for(let i=0;a.x+233*scale*i<b.x;i++){
      const u=303+(i%4)*233
      layer.drawImage(cedar,u,555,234,216,a.x+233*scale*i,y-85*scale,234*scale,216*scale)
    }
    layer.restore()
  }
  panels(nw,middle,middle.y)
  panels(middle,ne)
  panels(sw,west)
  panels(west,left)
  panels(right,eastFront)
  panels(eastFront,se)
  // The side rails pass in front of the rear panels up to the corner caps.
  beam(nw,upper)
  beam(lower,sw)
  beam(ne,east)
  beam(east,se)
  for(const p of [...rearPiers,...sidePiers,...frontPiers]){
    if(p.capOnly){
      layer.drawImage(cedar,15,882,80,80,p.x-24,p.y-24,48,48)
    }else{
      layer.drawImage(cedar,12,531,109,244,p.x-58*scale,p.y-109*scale,109*scale,244*scale)
    }
  }
  for(const [i,p] of gatePosts.entries()){
    // Keep a little extra height on the entrance piers for the herons.
    const sx=i?885:652
    layer.drawImage(cedar,sx-56,67,112,362,p.x-28,p.y-112,56,181)
  }
  c.save()
  c.shadowColor='rgba(11,38,37,.38)'
  c.shadowBlur=5
  c.shadowOffsetX=4
  c.shadowOffsetY=7
  c.drawImage(layer.canvas,0,north)
  c.restore()
}

function westRamp(c){
  // Keep the sun and the top tread at opposite ends of the entrance
  // walk. The closed roof starts farther east than the open gym wall.
  const gym=rooms.find(r=>r.id==='gym')
  const sx=(gym.door.x-gym.gate.x)/(912-466),sy=.75*gym.height/(1485-65)
  const left=gym.gate.x-466*sx,top=gym.door.y-753*sy
  const width=Math.ceil((villaPoint(-30,0).x-left)/sx)
  const ramp=surface(width,landing.height)
  // Continue the outer two courses and ordinary limestone under the
  // entire eave. Keep the carved posts and steps clear of the cutaway.
  ramp.drawImage(landing,300,0,433,606,740,0,width-740,606)
  ramp.drawImage(landing,269,219,433,313,740,606,width-740,313)
  ramp.drawImage(landing,280,919,433,617,740,919,width-740,617)
  ramp.drawImage(landing,0,0,750,landing.height,0,0,750,landing.height)
  ramp.drawImage(landing,718,461,131,584,718,461,131,584)
  for(const y of [521,915])ramp.drawImage(landing,845,y,23,70,845,y,23,70)
  ramp.drawImage(landing,844,593,68,322,844,593,68,322)
  // Three more treads reach under the lookout. The gym wall covers
  // them when it opens, leaving the lower flight at the doorway.
  ramp.drawImage(landing,774,618,132,279,911,594,193,320)
  // Leave the path opening in the west curb as wide as the path itself.
  const opening=(stonePathWidth-2*curbWidth)/sy
  ramp.drawImage(landing,199,243,77,opening,107,753-opening/2,77,opening)
  c.save()
  shadow(c,158,270,.32)
  c.drawImage(ramp.canvas,left,top,width*sx,landing.height*sy)
  c.restore()
}

// Frame the three entrances with native shoreline leaves and lanterns.
const borders=[
  [10,-146,753],
  [10,-2,1192],[89,320,1187],[108,411,1179],[10,925,1198],[89,1019,1194],[108,1346,1180],
]

// Follow the inner eaves in the original painting. Punch the opening
// before casting the shadow so the roof also shades the meadow inside.
function openCourt(roof){
  roof.save()
  roof.globalCompositeOperation='destination-out'
  roof.beginPath()
  for(const [x,y] of [
    [295,317],[309,319],[320,316],[334,304],[590,304],[605,314],[627,317],
    [658,323],[717,317],[747,304],[1007,304],[1023,315],[1047,320],
    // Follow the two lobed ivy leaves projecting over the east bank.
    [1050,376],[1045,378],[1044,386],[1048,390],[1040,393],[1037,398],[1041,405],
    [1047,404],[1048,445],[1044,447],[1044,454],[1048,457],[1048,655],
    [1050,759],[1040,753],[1028,752],[1018,755],[1009,762],[1002,772],[998,784],
    [862,784],[863,770],[860,757],[849,749],[836,744],[823,750],
    [746,749],[733,747],[716,751],[641,751],[600,749],[526,749],
    [512,743],[499,746],[486,755],[480,766],[482,775],[471,784],
    [343,784],[340,772],[333,762],[322,755],[310,753],[301,758],[295,764],
    [295,642],[305,634],[315,622],[317,613],[312,600],[315,569],[324,560],
    [320,547],[315,541],[315,519],[312,478],[320,468],[319,458],[308,445],[295,439],
  ])roof.lineTo(x,y)
  roof.closePath()
  roof.fill()
  roof.restore()
}

function courtyardGarden(c,place){
  for(const [name,u,v,w,angle] of [
    ['fern',-171,-25,54,12],['chips',-114,-75,61,-16],['bloom',-77,-133,49,18],
    ['daisies',-101,-114,51,47],['petals',-38,-136,37,61],['bush',45,-80,39,-12],
    ['flint',209,-151,32,3],['bloom',249,-55,44,-12],['grass',249,57,33,90],
    ['daisies',223,109,39,-22],['fern',256,133,64,-44],
    ['flint',-68,73,24,15],['bloom',-235,104,44,2],['petals',-251,73,32,72],
  ]){
    const {x,y}=courtPoint(u,v)
    place(name,x,y,w,angle)
  }
  gardenDeck(c,porches,stairs)
  const seat=courtPoint(-191,137)
  c.save()
  shadow(c,107,58,.42)
  c.drawImage(bench,seat.x-62,seat.y-26,bench.width*.395,bench.height*.395)
  c.restore()
  const {x,y,width:w,height:h}=heronPond
  const shade=surface(w,h)
  shade.drawImage(koi,0,0,w,h)
  shade.globalCompositeOperation='source-in'
  shade.fillStyle='#1538496b'
  shade.fillRect(0,0,w,h)
  c.drawImage(shade.canvas,x+6,y+9)
  c.drawImage(koi,x,y,w,h)
}

function grounds(exterior,sheet){
  const c=surface(width,240-north)
  c.translate(0,-north)
  estateTerrain(c,shore,details,pavers,coping)
  c.save()
  for(const [index,u,v] of borders){
    const {sx,sy,w,h}=trees[index]
    const {x,y}=villaPoint(u,v)
    shadow(c,w,h,.35)
    c.drawImage(atlas,sx,sy,w,h,x-w/2,y-h/2,w,h)
  }
  c.restore()
  const place=detailBrush(c,details)
  courtyardGarden(c,place)
  for(const [i,{x,y}] of [...pathLamps,...courtLamps].entries()){
    c.fillStyle='#14283355'
    c.beginPath()
    c.ellipse(x+12,y+2,19,5,.14,0,2*Math.PI)
    c.fill()
    lantern(c,{x,y},bath)
    if(i<pathLamps.length)place(i%2?'petals':'daisies',x+(i%2?42:-38),y-27,55,i*71)
  }
  for(const [u,v] of [[-176,116],[280,-148],[748,-112],[1498,240],[-134,901],[1499,1015],
    [-41,1283],[420,1290],[948,1270],[1468,806],[509,-68],[256,1249]]){
    const {x,y}=villaPoint(u,v)
    place('daisies',x,y,53,u)
    place('petals',x+26,y-23,41,v)
  }
  plantGarden(c,details,bath)
  cedarWalls(c)
  forestShadows(c)
  // The café casts a single indigo silhouette to the south-east. Keep
  // the same shadow depth per storey despite the villa's longer frontage.
  const {roof,left,top,width:w,height:h}=exterior
  const shade=surface(w,h)
  shade.drawImage(roof,0,0,w,h)
  shade.globalCompositeOperation='source-in'
  shade.fillStyle='#102e4875'
  shade.fillRect(0,0,w,h)
  c.drawImage(shade.canvas,left+18,top+24)
  // The raised landings sit above the lawn in the long cast shadow.
  // Only the short contact shadow and the slates overlap their edges.
  westRamp(c)
  verandas(c,porches,stairs)
  c.save()
  c.shadowColor='#102e4870'
  c.shadowBlur=4
  c.shadowOffsetY=3
  c.drawImage(roof,left,top,w,h)
  c.restore()
  // Only the ivy's cast shadows are part of the static roof. Reuse
  // the live transforms so the light stays consistent on every slope.
  const leaves=surface(w,h)
  leaves.save()
  leaves.translate(-left,-top)
  drawVines(leaves,sheet,{x:left,y:top,width:w,height:h})
  leaves.restore()
  leaves.globalCompositeOperation='source-in'
  leaves.fillStyle='#081b39ad'
  leaves.fillRect(0,0,w,h)
  c.save()
  c.filter='blur(1px)'
  c.drawImage(leaves.canvas,left+3,top+5)
  c.restore()
  store(c,'grounds')
}

// Pick out both the amber panes and the blue glass without lighting
// the ink, window bars or roof slates between dormers.
function glassLight(c,{roof,padX,padY}){
  const tile=roof.getContext('2d')
  const limit=x=>Math.max(0,Math.min(1,x))
  for(const {u,v,w,h,sx,sy} of Object.values(glazing).flat()){
    const image=tile.getImageData(u+padX,v+padY,w,h)
    const pixels=image.data
    for(let i=0;i<pixels.length;i+=4){
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
      const glass=Math.max(limit((b-118)/55)*limit((g-r+6)/20),limit((r-205)/40)*limit((g-125)/57))
      pixels[i]=255
      pixels[i+1]=195
      pixels[i+2]=92
      pixels[i+3]=glass*(100+g*.44)
    }
    c.putImageData(image,sx,sy)
  }
}

// Horizontal centers of the openings in the painted back walls. Fit each
// side to its jamb so the opening stays under the shared door in the map.
const opening={living:.405,books:.68,gym:.506,conservatory:.5,lobby:.5,break:.722}
function furnish(c,r,painting){
  const {left,top,width:w,height:h,topDoor,bottomDoor}=r
  c.save()
  c.translate(left,top)
  c.beginPath()
  c.rect(0,0,w,h)
  c.clip()
  c.fillStyle='#202335'
  c.fillRect(0,0,w,h)
  if(topDoor){
    const split=painting.width*opening[r.id],x=topDoor.x-left
    if(r.id==='break'){
      // Align the two floor finishes independently. Anchor the table's
      // west end at its old position and extend it toward the tiled aisle.
      const brass=painting.width*.30,join=292
      c.drawImage(painting,0,0,brass,painting.height,13,17,join-13,h-30)
      c.drawImage(painting,brass,0,split-brass,painting.height,join,17,x-join,h-30)
    }else c.drawImage(painting,0,0,split,painting.height,13,17,x-13,h-30)
    c.drawImage(painting,split,0,painting.width-split,painting.height,x,17,w-x-13,h-30)
    if(r.id==='living'){
      // The off-center doorway scales the two sofas differently. Fit the
      // rug between them about its own floral stem instead of the jamb.
      const start=416,depth=painting.height-start
      const y=17+start*(h-30)/painting.height
      const stem=732,center=221.5,half=123
      c.drawImage(painting,332,start,stem-332,depth,center-half,y,half,h-13-y)
      c.drawImage(painting,stem,start,1115-stem,depth,center,y,half,h-13-y)
    }
  }else c.drawImage(painting,13,17,w-26,h-30)

  // Carry the painted floor through the opening, between two brass
  // finials. Only a narrow strip of oak separates adjoining floors.
  function rail(from,to,y,depth){
    const count=Math.max(1,Math.round((to-from)/168))
    const step=(to-from)/count
    for(let i=0;i<count;i++){
      const sy=step>132&&i%2===0?347:102
      c.drawImage(frame,90,sy,1596,169,from+i*step-1,y,step+2,depth)
    }
  }
  function post(x,y,kind,size){
    c.drawImage(frame,[160,567,967,1366][kind],586,247,242,x-size/2,y-size/2,size,size)
  }
  const edgeShadow='#19253862'
  function span(doors,depth,far,vertical=false){
    const length=vertical?h:w,breadth=vertical?w:h
    const y=far?breadth-depth:0
    const half=vertical?39:r.id==='lobby'?43:36
    const centers=doors.filter(Boolean).map(door=>vertical?h-(door.y-top):door.x-left)
    // Continue the floorboards, paving or mats through each opening.
    // Both lower kitchen doors use their own part of the painted floor.
    for(const x of centers){
      const gap=2*half-22
      if(vertical){
        const scale=painting.height/(h-30),sw=painting.width*14/(w-26)
        const start=h-x-gap/2
        c.drawImage(painting,far?painting.width-sw:0,(start-17)*scale,
          sw,gap*scale,far?w-14:0,start,14,gap)
      }else{
        const center=far?(x-13)/(w-26):opening[r.id]
        const sw=painting.width*(far?gap:40)/(w-26),sh=painting.height*.035
        c.drawImage(painting,center*painting.width-sw/2,far?painting.height-sh:0,sw,sh,
          x-gap/2,far?h-14:0,gap,far?14:18)
      }
    }
    c.save()
    if(vertical){
      c.translate(0,h)
      c.rotate(-Math.PI/2)
    }
    let start=6
    for(const x of centers){
      const a=x-half,b=x+half
      // Continue the contact shadow through to the outer sill.
      c.fillStyle=edgeShadow
      c.fillRect(a,far?breadth-14:0,b-a,vertical||far?14:18)
      c.drawImage(frame,264,172,742,90,a,far?breadth-3:0,b-a,3)
      rail(start,a,y,depth)
      for(const jamb of [a,b])post(jamb,far?breadth-12:12,3,24)
      start=b
    }
    rail(start,length-6,y,depth)
    c.restore()
  }

  // A cool contact shadow on the floor, slightly deeper to the north.
  for(const [x,y,dx,dy] of [[13,0,20,0],[w-13,0,-15,0],[0,17,0,35],[0,h-13,0,-13]]){
    const wash=c.createLinearGradient(x,y,x+dx,y+dy)
    wash.addColorStop(0,edgeShadow)
    wash.addColorStop(1,'#19253800')
    c.fillStyle=wash
    c.fillRect(13,17,w-26,h-30)
  }
  span([r.leftDoor],15,false,true)
  span([r.rightDoor],15,true,true)
  span([topDoor],20,false)
  span([r.gymDoor,bottomDoor],16,true)
  const stone=['break','lobby','conservatory'].includes(r.id)?1:0
  for(const x of [11,w-11])for(const y of [11,h-11])post(x,y,stone,22)
  c.restore()
}

function interior(exterior){
  const last=vineFrames.at(-1)
  const c=surface(cutaways.width*roomScale,last.sy+last.h+4)
  glassLight(c,exterior)
  for(const [i,{source,sx,sy,w,h,small}] of vineFrames.entries()){
    const branch=surface(w,h)
    branch.drawImage(i<3?ivy:woodbine,...source,0,0,w,h)
    c.drawImage(branch.canvas,sx,sy)
    c.drawImage(branch.canvas,small.sx,small.sy,small.w,small.h)
  }
  c.drawImage(cherryArt,cherry.sx,cherry.sy,cherry.w,cherry.h)
  c.scale(roomScale,roomScale)
  c.translate(-cutaways.left,-cutaways.top)
  for(const [i,room] of rooms.entries())furnish(c,room,paintings[i])
  store(c,'rooms')
  return c.canvas
}
const exterior=extendRoof(villa,slates,shingles,surface,openCourt)
// Room paintings and the garden can be rebuilt independently.
if(process.argv.includes('--rooms-only'))interior(exterior)
else{
  const sheet=groundsOnly
    ?await loadImage('extension/shore/mansion-rooms.webp'):interior(exterior)
  grounds(exterior,sheet)
  store(gardenSheet(),'garden')
}
