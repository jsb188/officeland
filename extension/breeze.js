import {hash} from './shore-weather.js'

const {sin,cos,min,max}=Math
const swayStrength=1.47,swaySpeed=1.18

// A gust crosses the grove from the west. A small phase lag and a higher
// harmonic give each crown its own spring response without a simulation
// clock to restart when the camera moves or a tab resumes.
export function treePose({x,y,w,h},time){
  const t=time*swaySpeed/1000-(x+w/2)*.0017-(y+h/2)*.0006
  const phase=sin(x*.217+y*.391)
  const gust=(.5+.5*sin(.53*t+.55*sin(.34*t+y*.004)))**2
  const sway=sin(1.27*t+.36*phase)+.18*sin(2.68*t+2*phase)
  const eddy=gust*sin(2.04*t+3*phase)
  const bend=(.56+.44*gust)*sway
  const reach=swayStrength*min(3.2,(w+h)*.0056)
  return {
    dx:reach*bend,
    dy:reach*(.26*bend+.23*eddy),
    angle:swayStrength*(.007*bend+.003*eddy+.0015*cos(1.27*t+phase))
  }
}

// Stagger the trees' clocks, then pick a different release time and branch
// each cycle. Even the longest fall ends before the next cycle starts.
const cycle=32_000
// Each leaf keeps its two sides as it tumbles, even across tabs.
const palettes=[
  {front:'#e7ce62',back:'#9dbd4f',edge:'#335744',vein:'#fff4a4'},
  {front:'#e68b42',back:'#68a154',edge:'#454c32',vein:'#ffe1a0'},
  {front:'#e2c28f',back:'#ab6b43',edge:'#584032',vein:'#fff0c7'},
]
export function fallingLeaf({x,y,w,h},time){
  const tree=hash(x*73856093+y*19349663)
  const clock=time+tree%cycle
  const slot=Math.floor(clock/cycle)
  const seed=hash(tree+slot)
  const age=clock-slot*cycle-seed%24_000
  const duration=5300+(seed>>>16)%1900
  if(age<=0||age>=duration)return null
  const u=age/duration
  const branch=hash(seed)
  const phase=(branch&255)/40
  const arc=phase+u*(10+(branch>>>24)/50)
  // Rock from side to side, dipping a little faster between turns. A
  // breeze from the west carries the leaf past the edge of the crown.
  const drift=u*(56+((seed>>>8)&63))+18*sin(arc)
  const drop=u*(.46*h+48)+3*sin(2*arc)
  return {
    x:x+w*(.24+((branch>>>8)&255)/510)+drift,
    y:y+h*(.53+((branch>>>16)&255)/1080)+drop,
    angle:.38+.8*cos(arc)+.26*sin(phase+u*6),
    roll:sin(phase+u*17),
    palette:palettes[hash(branch)%palettes.length],
    opacity:min(.88,u*9,(1-u)*4),
  }
}

function drawLeaf(c,{x,y,angle,roll,palette,opacity}){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(1,.36+.64*Math.abs(roll))
  c.globalAlpha=opacity
  c.beginPath()
  c.moveTo(-7,1)
  c.quadraticCurveTo(-3,-7,8,-2)
  c.quadraticCurveTo(1,7,-7,1)
  c.fillStyle=roll<0?palette.back:palette.front
  c.fill()
  c.strokeStyle=palette.edge
  c.lineWidth=1.4
  c.stroke()
  c.beginPath()
  c.moveTo(-9,2)
  c.quadraticCurveTo(-3,0,4,-1)
  c.strokeStyle=palette.vein
  c.stroke()
  c.restore()
}

// The colour, foreground mask and cast shadow share this exact transform.
export function drawCrown(c,atlas,tree,time){
  const {x,y,w,h,sx,sy}=tree
  const {dx,dy,angle}=treePose(tree,time)
  const pivotX=w*.5,pivotY=h*.57
  c.save()
  c.translate(x+pivotX+dx,y+pivotY+dy)
  c.rotate(angle)
  c.drawImage(atlas,sx,sy,w,h,-pivotX,-pivotY,w,h)
  c.restore()
}

export function drawTrees(c,atlas,trees,time,view){
  const right=view.x+view.width,bottom=view.y+view.height
  for(const tree of trees){
    const {x,y,w,h}=tree
    // Include the outermost moving leaves even when the trunk is offscreen.
    const pad=max(w,h)*.036+1
    if(x>right+pad || y>bottom+pad || x+w<view.x-pad || y+h<view.y-pad)continue
    drawCrown(c,atlas,tree,time)
  }
  // Paint across adjoining crowns. A visible leaf can belong to a tree
  // outside the buffer, so cull against its actual position.
  for(const tree of trees){
    const leaf=fallingLeaf(tree,time)
    if(!leaf||leaf.x<view.x-11||leaf.x>right+11||leaf.y<view.y-11||leaf.y>bottom+11)continue
    drawLeaf(c,leaf)
  }
}
