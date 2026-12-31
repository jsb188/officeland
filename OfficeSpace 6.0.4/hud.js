// Screen coordinates are CSS pixels, independent of the resolution of the scene.
export const labelFont='600 13px "Avenir Next","Segoe UI",system-ui,sans-serif'
export function layout(width,height) {
  const x=Math.floor(width/2)-158,y=height-58
  return {codex:[x,y,116,42],claude:[x+116,y,120,42],link:[x+236,y,80,42],settings:[width-59,16,42,42]}
}

function mix(from,to,t){
  return '#'+[1,3,5].map(i=>{
    const a=parseInt(from.slice(i,i+2),16),b=parseInt(to.slice(i,i+2),16)
    return Math.round(a+(b-a)*t).toString(16).padStart(2,'0')
  }).join('')
}

// Warm the paper and brass at golden hour. Change the ink and its backing
// together at twilight so a slow crossfade never puts gray text on gray.
export function palette(night,rain=false){
  const dusk=1-Math.abs(2*night-1)
  const sky=(clear,warm,wet)=>mix(mix(clear,warm,dusk),wet,rain?.55:0)
  const brass=night<.5?'#967040':'#b59869'
  if(night<.5)return {
    scheme:'light',
    paper:sky('#fff4d7','#ffe6bd','#e4ecdf'),
    shade:sky('#e1c697','#e5bd91','#b8c7bd'),
    well:sky('#f8e9c7','#f6d8ab','#cbd9d4'),
    hover:sky('#e8ce99','#edbe8c','#b8cec8'),
    ink:'#342f22',muted:'#594c39',brass,rim:brass,edge:'#513e2c',gleam:'#fff9d9',
    codex:'#23594a',claude:'#83391f',live:'#34774a',offline:'#ad4f30',
  }
  return {
    scheme:'dark',
    paper:sky('#34394c','#524042','#313f55'),
    shade:sky('#1c2232','#302532','#182539'),
    well:sky('#262c3d','#3c3038','#1d2a40'),
    hover:sky('#464959','#614a47','#384e5e'),
    ink:'#f5e4bf',muted:'#d7c7af',brass,edge:'#171724',gleam:'#f8d396',
    rim:sky('#4a5269','#665157','#45556c'),
    codex:'#a6dfbd',claude:'#ffbd8d',live:'#9bd793',offline:'#f59875',
  }
}

function capsule(c,x,y,w,h){
  c.beginPath()
  c.roundRect(x,y,w,h,h/2)
}
function plate(c,x,y,w,h,p,active=false) {
  const glaze=c.createLinearGradient(x,y,x,y+h)
  glaze.addColorStop(0,p.paper+'fc')
  glaze.addColorStop(.54,(active?p.hover:p.well)+'f6')
  glaze.addColorStop(1,p.shade+'fc')
  c.save()
  capsule(c,x,y,w,h)
  c.shadowColor='#130e1a91'
  c.shadowBlur=7
  c.shadowOffsetY=3
  c.fillStyle=glaze
  c.fill()
  c.restore()
  c.strokeStyle=p.edge
  c.lineWidth=1.2
  c.stroke()
  // Keep the sunlit double bevel off the dark plates.
  if(p.scheme==='dark'){
    capsule(c,x+1,y+1,w-2,h-2)
    c.strokeStyle=p.rim
    c.lineWidth=1
    c.stroke()
    return
  }
  const rim=c.createLinearGradient(x,y,x,y+h)
  rim.addColorStop(0,p.gleam)
  rim.addColorStop(.42,p.brass)
  rim.addColorStop(.9,p.brass+'aa')
  rim.addColorStop(1,p.gleam+'bd')
  capsule(c,x+1.3,y+1.3,w-2.6,h-2.6)
  c.strokeStyle=rim
  c.lineWidth=1.5
  c.stroke()
  capsule(c,x+3,y+3,w-6,h-6)
  c.strokeStyle=p.brass+'78'
  c.lineWidth=.7
  c.stroke()
}

function dot(c,x,y,r,color) {
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
}

// Folded leaves and a marigold echo the plants along the studio path.
export function sprig(c,x,y,dark) {
  c.save()
  c.translate(x,y)
  function leaf(angle,scale,top,base) {
    c.save()
    c.rotate(angle)
    c.scale(scale,scale)
    c.beginPath()
    c.moveTo(0,0)
    c.bezierCurveTo(-5,-3,-6,-10,0,-17)
    c.bezierCurveTo(6,-10,5,-4,0,0)
    c.fillStyle=base
    c.fill()
    c.beginPath()
    c.moveTo(0,0)
    c.bezierCurveTo(-5,-3,-6,-10,0,-17)
    c.quadraticCurveTo(1.6,-10,0,0)
    c.fillStyle=top
    c.fill()
    c.strokeStyle=dark?'#e2df9d99':'#f5dd9280'
    c.lineWidth=.7
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(1,-6,0,-14);c.stroke()
    c.restore()
  }
  leaf(-.8,.83,dark?'#a6c27f':'#86a250',dark?'#537f61':'#496935')
  leaf(.51,1.08,dark?'#98d5ac':'#559471',dark?'#538e81':'#23594a')
  c.restore()
}
export function bloom(c,x,y,dark) {
  c.save()
  c.translate(x,y)
  for(let i=0;i<8;i++){
    c.rotate(Math.PI/4)
    c.beginPath()
    c.ellipse(0,-5,2.65,4.3,0,0,Math.PI*2)
    c.fillStyle=i%2?(dark?'#f4a069':'#d57739'):(dark?'#d4734a':'#b55632')
    c.fill()
    dot(c,-.35,-6.8,1.05,'#ffdf867a')
  }
  dot(c,0,0,4,'#91402b')
  dot(c,0,0,2.85,'#ffbf49')
  dot(c,-.7,-.8,1.25,'#fff1ab')
  c.restore()
}

function gear(c,x,y,p) {
  c.beginPath()
  for(let i=0;i<8;i++){
    for(const [offset,r] of [[-.5,8],[-.29,8],[-.2,10.5],[.2,10.5],[.29,8]]){
      const a=(i+offset)*Math.PI/4
      c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
    }
  }
  c.closePath()
  c.lineJoin='round'
  c.fillStyle=p.brass+'5c'
  c.fill()
  c.strokeStyle=p.ink
  c.lineWidth=1.65
  c.stroke()
  dot(c,x,y,3.9,p.gleam)
  c.stroke()
  dot(c,x-1,y-1,1.5,'#fff6ca')
}

export function settingsButton(c,x,y,p,active) {
  plate(c,x-18,y-18,36,36,p,active)
  gear(c,x,y,p)
}

export function hud(c,width,height,p,{codex,claude,connected,hover,active,preview}) {
  const buttons=layout(width,height)
  const dark=p.scheme==='dark'
  const selected=name=>active===name||hover===name
  c.save()
  c.textAlign='center'
  c.textBaseline='middle'
  c.font=labelFont
  const [left,top,,heightOfBar]=buttons.codex
  const trim=3,inset=4
  plate(c,left,top+trim,buttons.link[0]+buttons.link[2]-left,heightOfBar-2*trim,p)
  for(const name of ['codex','claude','link']){
    const [x,y,w,h]=buttons[name]
    const cy=y+h/2
    if(selected(name)){
      capsule(c,x+inset,y+trim+inset,w-2*inset,h-2*(trim+inset))
      c.fillStyle=p.hover
      c.fill()
    }
    if(name!=='codex'){
      c.fillStyle=p.brass+'aa'
      c.fillRect(x-.5,cy-9,1,18)
    }
    if(name==='link'){
      const status=preview?'Demo':connected?'Live':'Offline'
      const pin=preview?p.brass:connected?p.live:p.offline
      const px=x+(w-c.measureText(status).width)/2-8
      c.save()
      if(dark){c.shadowColor=pin;c.shadowBlur=6}
      dot(c,px,cy,4,pin)
      c.restore()
      dot(c,px-1,cy-1.3,1.15,'#fffbd9ac')
      c.fillStyle=p.ink
      c.fillText(status,x+w/2+6,cy+.5)
      continue
    }
    const cool=name==='codex'
    if(cool)sprig(c,x+21,cy+7)
    else bloom(c,x+19,cy,dark)
    c.fillStyle=p.ink
    c.fillText(cool?'Codex':'Claude',x+(cool?55:56),cy+.5)
    const value=connected||preview?String(cool?codex:claude):'–'
    const badge=Math.min(36,Math.max(21,c.measureText(value).width+9))
    const bx=x+w-22
    capsule(c,bx-badge/2,cy-10.5,badge,21)
    c.fillStyle=dark?(cool?'#284842':'#613932'):p[name]
    c.fill()
    if(dark){
      c.strokeStyle=p[name]+'80';c.lineWidth=.85;c.stroke()
    }
    c.fillStyle=dark?p[name]:'#fff4d7'
    c.fillText(value,bx,cy+.5,badge-5)
  }
  const [x,y,w,h]=buttons.settings
  settingsButton(c,x+w/2,y+h/2,p,selected('settings'))
  c.restore()
}
