const {sin,cos,min,max}=Math
const swayStrength=1.25

// A gust crosses the grove from the west. A small phase lag and a higher
// harmonic give each crown its own spring response without a simulation
// clock to restart when the camera moves or a tab resumes.
export function treePose({x,y,w,h},time){
  const t=time/1000-(x+w/2)*.0017-(y+h/2)*.0006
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

export function drawTrees(c,atlas,trees,time,view){
  const right=view.x+view.width,bottom=view.y+view.height
  for(const tree of trees){
    const {x,y,w,h,sx,sy}=tree
    // Include the outermost moving leaves even when the trunk is offscreen.
    const pad=max(w,h)*.03+1
    if(x>right+pad || y>bottom+pad || x+w<view.x-pad || y+h<view.y-pad)continue
    const {dx,dy,angle}=treePose(tree,time)
    const pivotX=w*.5,pivotY=h*.57
    c.save()
    c.translate(x+pivotX+dx,y+pivotY+dy)
    c.rotate(angle)
    c.drawImage(atlas,sx,sy,w,h,-pivotX,-pivotY,w,h)
    c.restore()
  }
}
