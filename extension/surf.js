import {hash} from './shore-weather.js'

const {cos,sin,max,min,floor,ceil,PI,hypot}=Math
const tau=2*PI
const fraction=n=>n-floor(n)
const clamp=n=>max(0,min(1,n))

// High-water lines in the painting, ordered with open water to the right
// of the direction of travel. Smooth the bends before offsetting the crests
// so the waves turn in towards the beach on both sides of the headland.
function beach(lag,...points){
  const samples=[]
  let distance=0
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i]
    const [ax,ay]=points[i-1]??points[i]
    const [bx,by]=points[i+1]??points[i]
    const n=ceil((hypot(x-ax,y-ay)+hypot(bx-x,by-y))/9)
    for(let j=0;j<n;j++){
      const u=(j+.5)/n,v=1-u
      const dx=(x-ax)*v+(bx-x)*u,dy=(y-ay)*v+(by-y)*u
      const len=hypot(dx,dy)
      distance+=len/n
      samples.push({
        x:x+((ax-x)*v*v+(bx-x)*u*u)*.5,
        y:y+((ay-y)*v*v+(by-y)*u*u)*.5,
        nx:-dy/len,ny:dx/len,s:distance,
      })
    }
  }
  for(const p of samples)p.fade=clamp(min(p.s,distance-p.s)/85)
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  return {samples,lag,left:min(...xs)-170,right:max(...xs)+170,top:min(...ys)-170,bottom:max(...ys)+170}
}

const beaches=[
  beach(.35,[-100,1819],[30,1806],[135,1822],[219,1796],[319,1629],[402,1558],
    [542,1554],[643,1563],[804,1704],[900,1718],[997,1707],[1092,1830]),
  beach(1.22,[1032,1813],[1175,1865],[1255,1820],[1340,1802],[1465,1861],
    [1591,1854],[1698,1740],[1802,1712],[1849,1561],[1903,1507],[1998,1452],
    [2090,1557],[2166,1600],[2241,1724],[2263,1844],[2246,2036],[2213,2183]),
  beach(1.94,[2239,2007],[2219,2153],[2253,2225],[2223,2283],[2178,2390],
    [2238,2537],[2319,2623],[2460,2673],[2614,2776],[2738,2979]),
  beach(3.1,[2744,2317],[2813,2267],[2900,2250],[3015,2184],[3176,2113],
    [3274,1958],[3392,1861],[3503,1850],[3614,1906],[3662,1972]),
  beach(3.8,[3610,1911],[3655,1987],[3643,2051],[3709,2108],[3806,2145],[3853,2218]),
]

// The first harmonic steepens the advancing face and draws out the return.
// About 42 world pixels from low to high water, formerly about 12.
export function runup(phase){
  return 20.3*(sin(phase)+.16*sin(2*phase))
}

function wash(c,foam,start,width,phase,side){
  const surge=runup(phase)
  const dx=side*(.58*surge+2.8*sin(.52*phase))
  const dy=11-surge+1.6*cos(1.72*phase)
  c.globalAlpha=.38+.18*sin(phase+.6)
  c.drawImage(foam.image,start,0,width,foam.h,foam.x+start+dx,foam.y+dy,width,foam.h)
}

// A ribbon has two irregular edges. Its width falls to zero where the
// foam breaks apart, leaving gaps instead of tracing the whole coastline.
function ribbon(c,points,color,offset,width){
  c.beginPath()
  let start=-1
  for(let i=0;i<=points.length;i++){
    const p=points[i]
    const w=p&&p[width]
    if(w>.12){
      const d=p.d+p[offset]
      if(start<0){start=i;c.moveTo(p.x+p.nx*d,p.y+p.ny*d)}
      else c.lineTo(p.x+p.nx*d,p.y+p.ny*d)
    }else if(start>=0){
      for(let j=i-1;j>=start;j--){
        const q=points[j],d=q.d+q[offset]+q[width]
        c.lineTo(q.x+q.nx*d,q.y+q.ny*d)
      }
      start=-1
    }
  }
  c.fillStyle=color
  c.fill()
}

function breakers(c,coast,phase,t){
  const {samples,lag}=coast
  const time=phase-lag
  for(const p of samples){
    const s=p.s
    const angle=time-.0032*s+.33*sin(.016*s+.45*t)
    const chop=sin(.053*s-1.25*t)+.52*cos(.137*s+.92*t)+.29*sin(.39*s-.68*t)
    const wake=sin(.031*s+.7*t)+.57*sin(.077*s-1.3*t)
    const lift=clamp(.56+.35*sin(angle+.75)+.16*wake)
    const lace=clamp(.55+.36*chop+.32*sin(.023*s-.75*t))
    p.d=29-runup(angle)+4.1*chop+3.5*sin(.021*s+.84*t)
    p.front=0
    p.lip=(2+11*lace)*lift*p.fade
    p.body=(16+15*lift+6*wake)*p.fade
    p.trough=6+11*lift
    p.shade=(8+6*chop)*p.fade
    p.froth=9+5*lace+3*wake
    p.lace=clamp(1.4*lace-.59)*lift*5*p.fade

    // The next swell shoals and slows as it catches the receding wash.
    // Its envelope vanishes at the cycle boundary, including at the ends.
    const u=fraction((angle+1.6)/tau)
    const envelope=sin(PI*u)**2*p.fade
    p.follow=42+98*(1-u)**1.65+4*wake+5*chop-p.d
    p.swell=envelope*(17+5*wake)
    p.cap=envelope*clamp(.34-.45*wake+.24*chop)*9
  }
  c.globalAlpha=1
  ribbon(c,samples,'#258b9d39','trough','shade')
  ribbon(c,samples,'#a6f0dc47','front','body')
  ribbon(c,samples,'#f4fff0cc','front','lip')
  ribbon(c,samples,'#edfff8af','froth','lace')
  ribbon(c,samples,'#86e7db41','follow','swell')
  ribbon(c,samples,'#e6fffac4','follow','cap')
}

// Wind and swell cross at an angle. A moving group of short facets brightens
// on the rising face, then turns back to deep blue-green. Keep the palette
// translucent so the original caustics and sandy bottom still show through.
function reflections(c,t,left,top,right,bottom,{night=0,rain=0,clouds=0}){
  const clear=(1-.67*clouds)*(1-.72*rain)
  const sky=c.createLinearGradient(0,1510,0,2880)
  sky.addColorStop(0,'#8cdedf10')
  sky.addColorStop(.41,'#289cbd36')
  sky.addColorStop(1,'#13579458')
  c.globalAlpha=1
  c.fillStyle=sky
  c.fillRect(left,top,right-left,bottom-top)
  c.lineCap='round'
  const highlight=night>.5?'#c0f1ff':'#f4fff0'
  for(let j=floor(top/55)-1;j<=ceil(bottom/55);j++){
    for(let i=floor(left/94)-1;i<=ceil(right/94);i++){
      const seed=hash(i*73856093+j*19349663)
      const x0=i*94+(seed&255)*.37,y0=j*55+((seed>>>8)&255)*.21
      const swell=.017*x0+.032*y0+1.2*t
      const wind=.044*x0-.067*y0-1.81*t
      const slope=cos(swell)+.51*sin(wind)+.22*cos(swell*1.6+wind)
      const flash=max(0,(slope-.18)*.72)**3
      const x=x0+6*sin(wind),y=y0-9*sin(swell)
      const r=12+((seed>>>16)&31)
      const bow=3*cos(wind)+1.4*sin(swell*2)
      c.strokeStyle=slope<0?'#0b617c':'#affbf3'
      c.globalAlpha=.067*Math.abs(slope)
      c.lineWidth=2+5*Math.abs(slope)
      c.beginPath()
      c.moveTo(x-r,y+bow)
      c.quadraticCurveTo(x-.26*r,y-4+bow,x+r,y-bow)
      c.stroke()
      if(flash<.018)continue
      c.strokeStyle=highlight
      c.globalAlpha=(.12+.55*clear)*flash
      c.lineWidth=1+1.9*flash
      const span=r*(.33+.27*flash)
      c.beginPath()
      c.moveTo(x-span,y+bow)
      c.quadraticCurveTo(x-.16*r,y-1.8,x+span*.53,y-bow)
      c.moveTo(x+span*.76,y-bow)
      c.lineTo(x+span,y-bow-.5)
      c.moveTo(x-span*.36,y+5)
      c.lineTo(x+span*.18,y+4)
      c.stroke()
    }
  }
}

// Establish the stationary water silhouette first. Source-atop keeps its
// alpha unchanged, including the cutouts for the painted offshore rocks.
export function drawSurf(c,foam,water,time,view,sky={}){
  const left=max(view.x,water.x),top=max(view.y,water.y)
  const right=min(view.x+view.width,water.x+water.w)
  const bottom=min(view.y+view.height,water.y+water.h)
  if(left>=right || top>=bottom)return

  const t=time/1000
  c.save()
  c.beginPath()
  c.rect(left,top,right-left,bottom-top)
  c.clip()
  // Bilinear sampling keeps the moving watercolor washes soft without
  // resampling three full-resolution layers with a cubic filter each frame.
  c.imageSmoothingQuality='low'
  c.drawImage(water.image,water.x,water.y,water.w,water.h)
  c.globalCompositeOperation='source-atop'
  const surge=8.4*sin(.81*t)+4.2*sin(1.38*t)
  const drift=6.3*cos(.63*t)+3.5*sin(1.1*t)
  c.globalAlpha=.84
  c.drawImage(water.image,water.x+drift,water.y-surge,water.w,water.h)
  reflections(c,t,left,top,right,bottom,sky)
  const phase=.99*t+.26*sin(.31*t)
  // The cape leaves a dry gap from x=2687 to 2740 in the painted foam.
  const cape=2714
  if(left<foam.x+cape)wash(c,foam,0,cape,phase,1)
  if(right>foam.x+cape)wash(c,foam,cape,foam.w-cape,phase-3.1,-1)
  for(const coast of beaches){
    if(coast.left>right||coast.right<left||coast.bottom<top||coast.top>bottom)continue
    breakers(c,coast,phase,t)
  }
  c.restore()
}
