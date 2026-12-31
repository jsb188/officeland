const {cos,sin,max,min,floor,ceil}=Math
const fraction=n=>n-floor(n)

// A broken reflection forms on a rising ripple and fades on the far side.
// Seed by world cell so panning never restarts or displaces a ripple.
function reflections(c,t,left,top,right,bottom){
  c.strokeStyle='#edfff4'
  c.lineCap='round'
  for(let j=floor(top/90);j<ceil(bottom/90);j++){
    for(let i=floor(left/132);i<ceil(right/132);i++){
      const seed=sin(i*19.73+j*42.37+1)*12345.678
      const phase=t*(1.25+.65*fraction(seed))+seed
      const light=max(0,cos(phase))**3
      if(light<.025)continue
      const drift=sin(phase)
      const x=i*132+28+76*fraction(seed*13)+3*drift
      const y=j*90+16+58*fraction(seed*17)-6*drift
      const r=3+(4+7*fraction(seed*19))*light
      c.lineWidth=1+light*.65
      c.globalAlpha=.31*light
      c.beginPath()
      c.moveTo(x-r,y+1)
      c.quadraticCurveTo(x-2,y-1.5,x+r*.45,y)
      c.moveTo(x+r*.72,y-.2)
      c.lineTo(x+r,y-1)
      c.stroke()
    }
  }
}

function wash(c,foam,start,width,t,side){
  // Fast run-up followed by a longer backwash. The crest breaks a little
  // before high water, then dissolves on its way back out.
  const phase=.99*t+.26*sin(.31*t)
  const surge=sin(phase)+.15*sin(2*phase)
  const dx=side*(3.7*surge+sin(.52*t))
  const dy=-5.8*surge+.9*cos(1.72*t)
  c.globalAlpha=.86+.14*sin(phase+.6)
  c.drawImage(foam.image,start,0,width,foam.h,foam.x+start+dx,foam.y+dy,width,foam.h)
}

// Draw first on a cleared transparent layer, with the still sea on the
// background below. The sea's alpha protects the sand and rocks.
export function drawSurf(c,foam,water,time,view){
  const left=max(view.x,water.x),top=max(view.y,water.y)
  const right=min(view.x+view.width,water.x+water.w)
  const bottom=min(view.y+view.height,water.y+water.h)
  if(left>=right || top>=bottom)return

  const t=time/1000
  c.save()
  c.beginPath()
  c.rect(left,top,right-left,bottom-top)
  c.clip()
  // The shallow water and its painted caustics follow the long swell.
  // A shorter wind ripple moves across it. Keep the rock cutouts fixed
  // with the final shore mask, revealing the resting sea at low water.
  const surge=2.8*sin(.81*t)+1.2*sin(1.38*t)
  const drift=1.8*cos(.63*t)+sin(1.1*t)
  c.globalAlpha=.68
  c.drawImage(water.image,water.x+drift,water.y-surge,water.w,water.h)
  // The cape through the dry gap in the sprite separates the two inlets.
  // Their incoming waves run toward opposite banks, slightly out of phase.
  const cape=floor(foam.w*.64)
  if(left<foam.x+cape)wash(c,foam,0,cape,t,1)
  if(right>foam.x+cape)wash(c,foam,cape,foam.w-cape,t-1.8,-1)
  reflections(c,t,left,top,right,bottom)
  c.globalAlpha=1
  c.globalCompositeOperation='destination-in'
  c.drawImage(water.image,water.x,water.y,water.w,water.h)
  c.restore()
}
