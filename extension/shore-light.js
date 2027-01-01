import {hash} from './shore-weather.js'
import {lanterns} from './village-paths.js'
import {placeById} from './village.js'
import {gardenLamps} from './garden-scene.js'
import {north,courtLamps,pathLamps,deckLights,porchLights,wallLamps,gardenStops,fountain} from './mansion.js'

const {sin,cos,PI,round,floor,max}=Math
const blend=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t))
const rgb=color=>'rgb('+color.join(',')+')'

// The shadows in the painting point southeast. Swing the direction of
// both the shafts and the projected silhouettes through the same arc.
const lightLean=hour=>.75+.17*sin((hour-12)*PI/12)
export function shadowLight({hour,night,clouds}){
  return {lean:lightLean(hour),reach:.43,strength:.43*(1-.38*night)*(1-.48*clouds)}
}

// Share one light level across the terrain, surf, windows and characters.
// The old overcast wash is now the halfway stop. Let it lift slowly as
// moonlight comes in, so the sunbeams don't brighten again after dusk.
export function lightingFor({hour,night,clouds,rain}){
  const dark=max(0,2*night-1)
  const twilight=night<=.5 ? 2*night : 1-dark*dark
  const shade=rain+.12*(clouds-rain)
  // Rain already fills the whole shade layer. Bring in the blue ambient
  // light a little earlier in a shower so wet evenings still dim gradually.
  return {hour,night:dark+.25*rain*twilight,clouds:twilight+(1-twilight)*shade,rain}
}

// The last two colors are the moonlight at either side of each clearing.
// Keep them tied to the painting across pans, weather changes and tabs.
const rose=[251,78,135],orchid=[208,95,234],violet=[135,90,255]
const lavender=[165,114,250],azure=[34,192,255]
const iris=[100,131,255],blue=[48,174,255],lagoon=[16,228,234]
const mint=[31,246,155],green=[100,250,83]
const openings=[
  [450,525,290,990,violet,orchid],[675,1080,180,660,mint,green],
  [580,2220,270,1420,iris,lagoon],[1450,620,230,1030,lagoon,blue],
  [1850,1150,380,1540,lavender,blue],[2440,380,300,910,orchid,rose],
  [3100,1060,235,1050,green,lagoon],[3670,625,175,990,iris,violet],
  [3250,2230,285,1390,violet,blue],[1770,2210,350,1280,lagoon,mint],
  [1300,2950,310,1100,azure,lavender],
  [320,-1770,213,1100,blue,lavender],[1310,-715,262,960,mint,lagoon],
  [2260,-975,284,1040,azure,iris],[3070,-605,190,850,rose,orchid],
  [3430,-2220,226,1210,lagoon,green],[1770,-2560,319,903,violet,iris],
].map(([x,y,w,h,left,right],i)=>{
  // Cache each shaft's position and color. A little separation at night
  // keeps the hues visible where several shafts share the same sun angle.
  const shafts=Array.from({length:5},(_,j)=>{
    const seed=hash(17+i*101+j)
    const side=(j+.15+(seed&255)/425)/5
    const dx=w*((seed&255)/170-.75)
    const dy=h*(((seed>>>8)&255)/512-.31)
    const size=.035+.27*((seed>>>16)/65535)**2
    const spread=(w*(side-.5)*1.5-dx)*.65
    const color=blend(left,right,side*side*(3-2*side))
    return {dx,dy,size,spread,color}
  })
  return {x,y,w,h,glow:blend(left,right,.5),shafts}
})

function pool(c,x,y,rx,ry,tint,strength){
  c.save()
  c.translate(x,y)
  c.scale(rx,ry)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,rgb(tint))
  g.addColorStop(1,'rgba('+tint.join(',')+',0)')
  c.fillStyle=g
  c.globalAlpha=strength
  c.fillRect(-1,-1,2,2)
  c.restore()
}

// Map the foot of each post to the glass in village-ground's lantern sprite.
// The short deck lanterns and the wall sconces have their own pane sizes.
const bath=placeById.springs.gate
const posts=[...lanterns,...courtLamps,...pathLamps]
const stone=[...deckLights,...porchLights]
const panes=[
  ...posts.map(({x,y})=>({x:x+2.5,y:y-43,w:7,h:6,side:true})),
  {x:bath.x-52,y:bath.y-277,w:8,h:7,side:true},
  {x:bath.x+75,y:bath.y-270,w:7,h:6,side:true},
  ...stone.map(({x,y})=>({x:x-.5,y:y-4,w:8,h:8})),
  ...wallLamps.map(({x,y})=>({x,y,w:14,h:24})),
]

// Warm the multiplier on the ground before it meets the painting. This
// keeps shadows, grain and flower outlines intact even at the foot of a lamp.
function reflectedLight(shade,night,top){
  const amber=[255,180,70]
  for(const {x,y} of posts){
    if(y<top)continue
    pool(shade,x,y,111,56,amber,.67*night)
    pool(shade,x,y,68,29,[255,195,91],.62*night)
  }
  for(const {x,y} of panes){
    if(y<top)continue
    pool(shade,x,y,38,29,amber,.78*night)
  }
  if(top>=0)return
  for(const {x,y} of stone)pool(shade,x,y+11,68,37,amber,.68*night)
  for(const {x,y} of wallLamps)pool(shade,x,y+21,88,84,amber,.73*night)
  for(const [x,y,w,h] of [[1308,1935,100,91],[1514,1950,204,123],[1500,1854,236,61],
    [3039,1976,139,128],[1433,726,92,83]]){
    pool(shade,x,north+y,w,h,amber,.59*night)
  }
  for(const [x,y] of gardenLamps)pool(shade,x,north+y+25,87,69,amber,.57*night)
  pool(shade,gardenStops.tree.x,gardenStops.tree.y,166,102,[226,192,136],.37*night)
  pool(shade,fountain.x,fountain.y,174,95,[104,228,255],.7*night)
}

// Only the glass emits light. Draw it at display resolution, leaving
// gaps for the posts and the metal lattice on the larger fixtures.
function lampGlass(c,time,view,night,top){
  c.save()
  c.globalCompositeOperation='screen'
  for(const {x,y,w,h,side} of panes){
    if(y<top||x+46<view.x||x-46>view.x+view.width||y+42<view.y||y-42>view.y+view.height)continue
    const power=night*(.96+.04*sin(time*.005+x))
    pool(c,x,y,32+w,30+h/2,[255,131,25],power*.22)
    pool(c,x,y,w+9,h+6,[255,174,43],power*.58)
    c.globalAlpha=power
    c.fillStyle='#ffda70'
    if(side){
      c.fillRect(x-w/2,y-h/2,w,h)
      c.fillRect(x-w/2-4.5,y-h/2,1.8,h-1)
    }else{
      const gap=w>10?1.5:1
      const rows=w>10?3:2
      const rw=(w-gap)/2,rh=(h-gap*(rows-1))/rows
      for(let i=0;i<rows;i++){
        const v=y-h/2+i*(rh+gap)
        c.fillRect(x-w/2,v,rw,rh)
        c.fillRect(x+gap/2,v,rw,rh)
      }
    }
    pool(c,x,y,w*.58,h*.65,[255,255,226],power)
  }
  c.restore()
}

// A seamless, slowly moving bank of cloud shadows. The finer octaves
// break up the large masses without requiring per-frame noise generation.
function cloudTile(){
  const tile=new OffscreenCanvas(512,512)
  const c=tile.getContext('2d')
  c.fillStyle='white'
  c.fillRect(0,0,512,512)
  for(let n=4;n<=64;n*=2){
    const layer=new OffscreenCanvas(n+2,n+2)
    const g=layer.getContext('2d')
    for(let i=-1;i<=n;i++)for(let j=-1;j<=n;j++){
      const v=hash(n*997+((i+n)%n)*137+(j+n)%n)>>>24
      g.fillStyle='rgb('+v+','+v+','+v+')'
      g.fillRect(i+1,j+1,1,1)
    }
    c.globalAlpha=n===4?1:.36*Math.sqrt(8/n)
    const pad=512/n
    c.drawImage(layer,-pad,-pad,512+pad*2,512+pad*2)
  }
  return tile
}

// Keep the soft light maps small and independent of the camera. Only the
// tree, surf and rain artwork needs the full display density at 30 fps.
export function createLighting({width,height},top=0){
  const scale=6
  const spanY=height-top
  const layer=()=>{
    const canvas=new OffscreenCanvas(Math.ceil(width/scale),Math.ceil(spanY/scale))
    const c=canvas.getContext('2d')
    c.scale(1/scale,1/scale)
    if(top)c.translate(0,-top)
    return c
  }
  const shade=layer(),sunlight=layer(),rays=layer()
  let texture,previous,lastCloudFrame
  function relight(time,{hour,night,clouds,rain}){
    const clear=.71*(1-clouds)+.29*(1-rain)
    const day=1-night
    const sun=[255,246,153]
    const moon=night**3
    const direct=[255,252,139]
    const seaLight=[191,255,227]
    const sky=blend([245,248,246],[43,55,108],night)
    const overcast=blend([209,222,244],[49,61,101],night)
    const ambient=blend(sky,overcast,clouds*.8)
    const haze=blend([0,0,0],[6,12,36],night)
    shade.fillStyle=rgb(ambient)
    shade.fillRect(0,top,width,spanY)
    if(day && clear)sunlight.clearRect(0,top,width,spanY)
    rays.fillStyle=rgb(blend(haze,blend([15,23,39],[8,13,31],night),clouds*.72))
    rays.fillRect(0,top,width,spanY)

    // The painted shadows point southeast. Keep the light in that quadrant
    // as the sun or moon tracks across the scene through the local day.
    const lean=lightLean(hour)
    const layers=day?[sunlight,rays]:[rays]
    for(const [i,{x,y,w,h,glow,shafts}] of openings.entries()){
      if(!clear)break
      if(y<top)continue
      const k=lean+.035*sin(i*13)
      const strength=clear*(.85+.15*cos(i*7))
      const axis=x+.37*w*sin(hour*PI/12+i*3)
      const tint=y>height*.65?seaLight:direct
      if(night)pool(shade,axis,y,w*1.8,h*.62,blend([151,186,250],glow,.62*moon),strength*night*.34)
      // Brighten the paint beneath each sunbeam with overlay, preserving
      // the ink and saturated grass. Screen adds the softer glow in the air.
      for(const ctx of layers){
        ctx.save()
        ctx.transform(1,0,k,1,axis,y)
      }
      function beam(x,y,rx,ry,amount,color){
        if(day>0)pool(sunlight,x,y,rx,ry,tint,strength*amount*day*3.6)
        // Pink and violet need a little more intensity to read as brightly
        // as the greener shafts against the dark blue night sky.
        const gain=1+moon*(.1+(200-color[1])*.004)
        const light=moon===1?color:moon===0?sun:blend(sun,color,moon)
        pool(rays,x,y,rx,ry,light,strength*amount*(1+.55*day)*gain)
      }
      beam(0,0,w*1.48,h,.105,glow)
      for(const {dx,dy,size,spread,color} of shafts){
        beam(dx+spread*moon,dy,w*size,h*.91,(.085+size*.28)*(1+moon*.45),color)
      }
      for(const ctx of layers)ctx.restore()
    }
    if(clouds>0){
      texture??=shade.createPattern(cloudTile(),'repeat')
      const span=3072
      const dx=time*.012%span,dy=time*.004%span
      shade.save()
      shade.globalAlpha=clouds*(.41+.27*rain)
      shade.globalCompositeOperation='multiply'
      shade.translate(dx,dy)
      shade.scale(span/512,span/512)
      shade.fillStyle=texture
      shade.fillRect(-dx/scale,(top-dy)/scale,width/scale,spanY/scale)
      shade.restore()
    }
    if(night)reflectedLight(shade,night,top)
    // The blue stone at the head of the bay picks up a little of the moon.
    pool(rays,2280,1220,120,130,[36,154,250],night*.31)
    pool(rays,2281,1207,39,53,[93,221,255],night*.46)
  }

  return (c,time,view,sky)=>{
    const stamp=sky.clouds>0 ? 250*floor(time/250) : 0
    if(lastCloudFrame!==stamp||previous.hour!==sky.hour||previous.night!==sky.night||
       previous.clouds!==sky.clouds||previous.rain!==sky.rain){
      relight(stamp,sky)
      lastCloudFrame=stamp
      previous=sky
    }
    c.save()
    c.imageSmoothingQuality='low'
    c.globalCompositeOperation='multiply'
    c.drawImage(shade.canvas,0,top,width,spanY)
    if(sky.night<1 && sky.rain<1){
      c.globalCompositeOperation='overlay'
      c.drawImage(sunlight.canvas,0,top,width,spanY)
    }
    c.globalCompositeOperation='screen'
    c.drawImage(rays.canvas,0,top,width,spanY)
    c.restore()
    if(sky.night)lampGlass(c,time,view,sky.night,top)
    glitter(c,time,view,sky)
    motes(c,time,view,sky)
  }
}

// The final index links each stretch of ripples to its clearing above.
const reflections=[
  [630,2400,157,390,2],[950,2760,225,350,2],[1330,2030,142,110,9],
  [1890,2160,93,310,9],[1830,2700,144,145,10],[3230,2300,108,115,8],
].map(([x,y,w,h,index])=>({x,y,w,h,glint:blend([232,245,255],openings[index].glow,.54)}))
function glitter(c,time,view,{night,clouds,rain}){
  const visibility=(1-.83*clouds)*(1-rain)
  if(view.y+view.height<1780||visibility<=0)return
  const t=time/1000
  c.save()
  c.globalCompositeOperation='screen'
  c.lineCap='round'
  for(const {x:cx,y:cy,w,h,glint} of reflections){
    if(cx+w+h<view.x||cx-w-h>view.x+view.width||
        cy+h+10<view.y||cy-h-10>view.y+view.height)continue
    c.strokeStyle=rgb(blend([255,244,185],glint,night))
    for(let i=0;i<h*.52;i++){
      const seed=hash(i+cx*31)
      const phase=t*(1.25+(seed%71)*.014)+i*17
      const flash=cos(phase)
      if(flash<.28)continue
      const v=(seed>>>16)/32768-1,u=(seed&65535)/32768-1
      const x=cx+w*u+.42*h*v+4*sin(phase),y=cy+h*v+2*sin(phase*.88)
      const level=(1-u*u)*(1-v*v)*flash**3*visibility
      const r=3+level*(7+seed%13)
      c.globalAlpha=level*(.55+.23*night)
      c.lineWidth=1.2+1.7*level
      c.beginPath()
      c.moveTo(x-r,y+1)
      c.quadraticCurveTo(x,y-1,x+r*.48,y)
      c.moveTo(x+r*.7,y)
      c.lineTo(x+r,y-.6)
      if(level>.72&&i%3===0){
        c.moveTo(x,y-6)
        c.lineTo(x,y+6)
      }
      c.stroke()
    }
  }
  c.restore()
}

// Floating pollen in the sun and intermittent pinpoints of warm light on
// the banks after dark. Derive each flight from its original patch of grass.
function motes(c,time,view,{night,clouds,rain}){
  const visibility=(1-.66*clouds)*(1-rain)
  if(visibility<=0)return
  const t=time/1000
  c.save()
  c.globalCompositeOperation='screen'
  c.fillStyle=rgb(blend([255,252,215],[255,229,124],night))
  for(let i=0;i<(view.y<32?340:190);i++){
    const seed=hash(5123+i)
    const x=(seed&65535)*3888/65536+15*sin(.47*t+i)+8*cos(.18*t+seed)
    const y=(seed>>>16)*(i<190?1700:-1240)/65536+12*sin(.59*t+seed)-6*cos(.31*t+i)
    if(x<view.x-24||x>view.x+view.width+24||y<view.y-24||y>view.y+view.height+24)continue
    const blink=max(0,sin(t*(.58+.004*(seed%179))+i*7.6))**3
    if(blink<.02)continue
    const alpha=visibility*blink
    if(night>.1)pool(c,x,y,14,14,[244,192,65],.46*night*alpha)
    c.globalAlpha=alpha*(.64+.35*night)
    c.beginPath()
    c.arc(x,y,1.1+(seed%12)*.08,0,2*PI)
    c.fill()
  }
  c.restore()
}
