import {rooms,doors} from './site.js'
import {at,station} from './paths.js'
import {gardenRain} from './rain.js'

const {PI,sin,cos,abs,max,min}=Math
export function glow(c,x,y,r,color) {
  const grad=c.createRadialGradient(x,y,0,x,y,r)
  grad.addColorStop(0,color)
  grad.addColorStop(1,'rgba(255,199,92,0)')
  c.fillStyle=grad
  c.fillRect(x-r,y-r,2*r,2*r)
}
const lamps={
  studio:[[348,44],[415,45],[281,428],[392,428],[611,65],[678,78]],
  library:[[78,125],[212,123],[503,120],[652,78],[33,225],[733,228],[348,454],[422,454]],
  board:[[54,208],[251,75],[351,52],[416,54],[514,76],[713,208],[343,453],[414,451]],
  park:[[279,119],[460,119],[512,195],[600,125],[380,267]],
  codex:[[350,51],[422,50],[52,217],[711,217],[340,459],[433,459]],
  claude:[[351,63],[417,63],[679,115],[351,451],[416,451]],
  lobby:[[171,77],[242,82],[338,66],[431,66],[557,79],[665,182],[71,204],[697,203],[292,404],[473,405],[274,433],[487,435]],
  gym:[[341,59],[425,59],[645,112],[67,260],[332,433],[429,433]],
  cafe:[[45,250],[135,94],[245,90],[350,66],[420,65],[594,132],[690,311],[351,447],[417,447]],
  spring:[[550,304]]
}
const [galleryX,galleryY]=doors.galleryLeft,exitX=doors.galleryRight[0]
const lights=[]
for(const x of [galleryX-15,exitX+11])lights.push([x,galleryY-82],[x,galleryY+79])
for(const [room,places] of Object.entries(lamps)){
  for(const pt of places)lights.push(at(room,...pt))
}
for(const team of ['codex','claude']){
  for(let i=0;i<11;i++){
    const [x,y]=station(team,i).screen
    lights.push([x+(i<3?65:-31),y-7])
  }
}
for(const [i,x] of [187,303,422,540,657].entries()){
  lights.push(at('codex',x,100),at('codex',x,317))
  lights.push(at('claude',208+i*103,131),at('claude',208+i*103,307))
}
const visible=(x,y,v,pad)=>x>v.x-pad&&x<v.x+v.width+pad&&y>v.y-pad&&y<v.y+v.height+pad
export function lightAt(x,y,night,rain){
  const d=(x-y*.86+1150)%610
  const day=(.25+.58*max(0,sin(d*.0103))+.16*sin(d*.044))*(rain?.31:1)
  let light=0
  if(night)for(const [a,b] of lights){
    if(abs(x-a)>200||abs(y-b)>200)continue
    light=max(light,1-Math.hypot(x-a,y-b)/200)
  }
  return day*(1-night)+light*night
}

let lighting
// The landscape cache keeps this lighting until a tile or the light changes.
export function atmosphere(c,view,night,rain){
  const {x,y,width,height}=view
  c.save()
  if(rain){
    c.fillStyle='#37486736'
    c.fillRect(x,y,width,height)
  }
  if(night>0){
    // Multiply by warm pools of light instead of obscuring the furniture
    // with bright fog. The quarter-size mask only contains broad washes.
    // Sample beyond each edge so a freshly exposed strip blends into the
    // neighboring cached light without a seam from bilinear interpolation.
    const w=Math.ceil(width/4)+2,h=Math.ceil(height/4)+2
    if(!lighting||lighting.width!==w||lighting.height!==h)
      lighting=new OffscreenCanvas(w,h)
    const mask=lighting.getContext('2d')
    mask.setTransform(.25,0,0,.25,1-x/4,1-y/4)
    mask.fillStyle='#465485'
    mask.fillRect(x-4,y-4,w*4,h*4)
    for(const [r,[a,b]] of Object.entries(rooms)){
      if(!visible(a,b,view,1050)||r==='spring'||r==='cove')continue
      for(const side of [-1,1])glow(mask,a+side*359,b-30,602,r==='park'?'#88bb9a66':'#e6a96064')
    }
    for(const [a,b] of lights)if(visible(a,b+38,view,226))glow(mask,a,b+38,222,'#ffe5adf6')
    c.globalCompositeOperation='multiply'
    c.globalAlpha=night
    c.drawImage(lighting,x-4,y-4,w*4,h*4)
    c.globalCompositeOperation='source-over'
    c.globalAlpha=night*.29
    c.fillStyle='#101c49'
    c.fillRect(x,y,width,height)
    c.globalCompositeOperation='screen'
    c.globalAlpha=night
    for(const [a,b] of lights){
      if(!visible(a,b+32,view,129))continue
      glow(c,a,b+32,129,'#ffa23734')
      glow(c,a,b,49,'#ffae428e')
      glow(c,a,b,14,'#ffe492db')
    }
  }
  c.restore()
}

// The roofs shelter the floor and desks while the open garden catches rain.
const covered=Object.entries(rooms).filter(([id])=>id!=='spring'&&id!=='cove')
// Rows of the studio painting, with the left and right banks of the path.
const garden=[
  [0,710,814],[131,710,814],[207,610,998],[298,484,1048],
  [436,577,1076],[514,557,1024],[617,506,1028],[705,615,847],
  [810,578,779],[921,586,765],[1024,586,765]
]
function openGarden(x,y){
  for(let i=1;i<garden.length;i++){
    const [end,left,right]=garden[i]
    if(y>end)continue
    const [start,a,b]=garden[i-1]
    const f=(y-start)/(end-start)
    return x>a+(left-a)*f && x<b+(right-b)*f
  }
  return false
}
export function outside(x,y){
  if(x>=galleryX-26&&x<=exitX+21&&y>=galleryY-244&&y<=galleryY+105)return false
  for(const [room,[a,b]] of covered){
    const u=x-a,v=y-b
    if(abs(u)>690||abs(v)>(room==='studio'?452:420))continue
    return room==='studio'&&openGarden(u+768,v+512)
  }
  return true
}
function butterfly(c,x,y,t) {
  const flutter=.22+.78*abs(cos(t*12))
  c.save()
  c.translate(x+98*sin(t*.6)+28*cos(t*1.2),y+34*sin(t*.9)+6*sin(t*4))
  c.rotate(.58*sin(t*.77))
  for(const s of [-1,1]){
    c.beginPath()
    c.ellipse(s*5*flutter,0,5*flutter,7,s*.65*flutter,0,2*PI)
    c.fillStyle='#fff5bf'
    c.fill()
    c.strokeStyle='#a7683299'
    c.stroke()
    c.beginPath();c.ellipse(s*3*flutter,5,3.6*flutter,3,0,0,2*PI)
    c.fillStyle='#f5bf6c';c.fill()
  }
  c.fillStyle='#674633';c.fillRect(-.8,-2,1.6,8)
  c.restore()
}
const littleWings=[[67,-219],[-199,174],at('park',463,189),[-1505,-670],[1042,640],[-2450,-1220],[2660,700]]
export function weather(c,time,night,rain,view,moving=false){
  if(rain)return gardenRain(c,time,night,view,outside,moving)
  const t=time/1000,size=300
  c.save()
  for(let i=Math.floor((view.x-80)/size);i<=(view.x+view.width+80)/size;i++){
    for(let j=Math.floor((view.y-80)/size);j<=(view.y+view.height+80)/size;j++){
      const seed=abs(i*3517+j*5657)+39
      for(let k=0;k<7;k++){
        const phase=seed+k*15.13
        const x=i*size+((seed*71+k*193)%size),y=j*size+((seed*67+k*107)%size)
        const f=.5+.5*sin(t*.9+phase)
        if(f<.2)continue
        const a=x+18*sin(t*.46+phase),b=y+27*cos(t*.38+phase)+4*sin(t*.7)
        c.globalAlpha=f*(.72-night*.4)
        if(!moving&&night>.3&&k%2&&outside(a,b)){
          c.globalAlpha=f*night
          glow(c,a,b,12,'#ffdf709c')
        }
        c.beginPath();c.arc(a,b,k%2?1.4:.78,0,PI*2)
        c.fillStyle='#fff4af';c.fill()
      }
    }
  }
  if(night<.8){
    c.globalAlpha=1-night
    for(const [x,y] of littleWings)if(visible(x,y,view,150))butterfly(c,x,y,t+x)
  }
  c.restore()
}
