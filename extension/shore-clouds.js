import {hash} from './shore-weather.js'

// Generate a handful of soft, translucent washes once. Larger eddies bend
// the finer strands of mist so they taper off without a visible contour.
const width=1660,height=860
const sprites=[]
const lattice=Float32Array.from({length:128*128},(_,i)=>hash(i)/4294967296)
const smooth=u=>u*u*(3-2*u)
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y)
  const u=smooth(x-i),v=smooth(y-j)
  const a=(i&127)*128,b=((i+1)&127)*128
  const l=j&127,r=(j+1)&127
  return (1-u)*((1-v)*lattice[a+l]+v*lattice[a+r])+u*((1-v)*lattice[b+l]+v*lattice[b+r])
}

function paintMist(index){
  const w=256,h=128
  const day=new OffscreenCanvas(w,h),moon=new OffscreenCanvas(w,h)
  const sun=day.getContext('2d'),night=moon.getContext('2d')
  const warm=sun.createImageData(w,h),cool=night.createImageData(w,h)
  const offset=17*index+3
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=2*i/(w-1)-1,y=2*j/(h-1)-1
    const bend=y+.56*(noise(x*1.8+offset,y*1.6)-.5)+.16*(noise(x*4,y*4+offset)-.5)
    const density=.5*noise(x*2.5+offset,bend*4)+.3*noise(x*5,bend*9+offset)+
      .15*noise(x*12+offset,bend*19)+.05*noise(x*23,bend*37+offset)
    const falloff=(1-x*x)*(1-y*y)
    const alpha=255*falloff*falloff*smooth(Math.max(0,Math.min(1,(density-.22)*1.76)))
    const k=(j*w+i)*4
    warm.data[k]=214+40*density
    warm.data[k+1]=235+18*density
    warm.data[k+2]=249
    cool.data[k]=115+73*density
    cool.data[k+1]=147+63*density
    cool.data[k+2]=199+48*density
    warm.data[k+3]=cool.data[k+3]=alpha
  }
  sun.putImageData(warm,0,0)
  night.putImageData(cool,0,0)
  return {day,moon}
}

// Overlapping layers drift at different speeds. Derive their positions
// from the shared clock to keep the mist continuous across pans and tabs.
export function cloudsInView(time,view){
  const t=time/1000,visible=[]
  const spacing=1010
  for(let row=-6;row<6;row++){
    const drift=t*(12+hash(row+1)%9)+row*397
    const first=Math.floor((view.x-drift-width)/spacing)
    const last=Math.ceil((view.x+view.width-drift+width)/spacing)
    for(let col=first;col<=last;col++){
      const seed=hash(col*31+row)
      const x=drift+spacing*col+((seed&255)-128)*1.45
      const y=218+row*480+((seed>>>8&255)-128)*1.03+28*Math.sin(t*.043+col+row)
      const size=.64+.57*(seed>>>16&255)/255
      const thickness=(seed>>>24)/255
      const angle=.48*((hash(seed)&255)/255-.5)
      const w=width*size,h=height*size*(.61+.42*thickness)
      const rx=w/2+.12*h,ry=h/2+.12*w
      if(x+rx<view.x||x-rx>view.x+view.width||y+ry<view.y||y-ry>view.y+view.height)continue
      const index=2*(hash(seed)%3)+(col&1)
      visible.push({x,y,w,h,angle,thickness,index})
    }
  }
  return visible
}

// Blend the overlapping wisps at their own soft resolution. The main
// canvas only needs one pass, even on a Retina display during twilight.
let mist
export function drawClouds(c,time,view,{clouds,rain,night}){
  const cover=clouds-rain
  if(cover<=0)return
  const scale=5
  // Snap the buffer to world coordinates so panning keeps the same samples.
  const left=Math.floor(view.x/scale)-1,top=Math.floor(view.y/scale)-1
  const cols=Math.ceil(view.width/scale)+3,rows=Math.ceil(view.height/scale)+3
  if(!mist||mist.canvas.width!==cols||mist.canvas.height!==rows)
    mist=new OffscreenCanvas(cols,rows).getContext('2d')
  mist.clearRect(0,0,cols,rows)
  const cool=night*night
  for(const {x,y,w,h,angle,thickness,index} of cloudsInView(time,view)){
    const sprite=sprites[index]??=paintMist(index)
    const alpha=(.15+.34*thickness)*(1-.19*cool)
    mist.save()
    mist.setTransform(1/scale,0,0,1/scale,x/scale-left,y/scale-top)
    mist.rotate(angle)
    if(cool<1){
      mist.globalAlpha=alpha*(1-cool)
      mist.drawImage(sprite.day,-w/2,-h/2,w,h)
    }
    if(cool>0){
      mist.globalAlpha=alpha*cool
      mist.drawImage(sprite.moon,-w/2,-h/2,w,h)
    }
    mist.restore()
  }
  c.save()
  c.globalAlpha=cover
  c.imageSmoothingQuality='low'
  c.drawImage(mist.canvas,left*scale,top*scale,cols*scale,rows*scale)
  c.restore()
}
