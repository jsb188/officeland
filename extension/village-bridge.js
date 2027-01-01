import {hash} from './shore-weather.js'

const ink='#303641'
const offset=([x,y],dx,dy)=>[x+dx,y+dy]
function shape(c,points,fill,stroke=ink,width=1.6){
  c.beginPath()
  for(const p of points)c.lineTo(...p)
  if(fill){
    c.closePath()
    c.fillStyle=fill
    c.fill()
  }
  if(stroke){
    c.lineWidth=width
    c.strokeStyle=stroke
    c.stroke()
  }
}
function oval(c,x,y,w,h,color){
  c.beginPath()
  c.ellipse(x,y,w,h,0,0,2*Math.PI)
  c.fillStyle=color
  c.fill()
}

// Posts stay upright in world space even on an almost vertical trail.
function bollard(c,[x,y],height){
  const top=y-height
  oval(c,x+2,y+1,9,4,'#212e3d70')
  oval(c,x,y,7.7,4.5,ink)
  shape(c,[[x-7,y],[x-7,top],[x+7,top],[x+7,y],[x+3,y+3],[x-4,y+3]],'#83583b')
  shape(c,[[x-6,y],[x-6,top],[x+2,top],[x+1,y+2],[x-3,y+2]],'#bf9054',null)
  shape(c,[[x-4,top+4],[x-4,y-2]],null,'#f1c47d',1.3)
  for(const h of [10,7]){
    c.beginPath()
    c.moveTo(x-7,top+h-2)
    c.quadraticCurveTo(x-1,top+h+4,x+7,top+h-1)
    for(const [color,w] of [[ink,4.4],['#eac485',2.2]]){
      c.strokeStyle=color
      c.lineWidth=w
      c.stroke()
    }
  }
  oval(c,x,top,8,5.8,ink)
  oval(c,x,top-.3,6.5,4.4,'#f5d18b')
  oval(c,x+.5,top,4.6,3,'#b4894e')
  oval(c,x,top,3.8,2.3,'#e7ba72')
  oval(c,x-1,top,1.6,1,'#c59254')
}

function rope(c,a,b,shadow=false){
  const sag=Math.min(21,Math.hypot(b[0]-a[0],b[1]-a[1])*.18)
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2+sag]
  c.beginPath()
  c.moveTo(...a)
  c.quadraticCurveTo(...mid,...b)
  c.lineWidth=shadow?5:6.2
  c.strokeStyle=shadow?'#35263855':ink
  c.stroke()
  if(shadow)return
  c.strokeStyle='#edc77d'
  c.lineWidth=3.4
  c.stroke()
  c.setLineDash([1,4])
  c.strokeStyle='#9d6a40'
  c.lineWidth=1
  c.stroke()
  c.setLineDash([])
}

// Both passes use the same projected deck. Its centreline is exactly the
// walking segment. Only the cross planks follow the *ground* heading, with
// the climb removed, so the deck rises relative to its upright supports.
export function bridge({points:[low,high],compact}){
  const dx=high.x-low.x,dy=high.y-low.y,d=Math.hypot(dx,dy)
  const rise=Math.min(-dy*.55,d*.24)
  const run=Math.hypot(dx,dy+rise)
  const acrossX=-(dy+rise)/run*(dx<0?-1:1),acrossY=Math.abs(dx)/run
  const half=compact?26:32
  const at=(t,s,z=0)=>{
    const w=s*(half-4*t)
    return [low.x+dx*t+acrossX*w,low.y+dy*t+acrossY*w+z]
  }
  const ends=compact||d<178?[.04,.96]:[.035,.51,.965]
  const postHeight=t=>(compact?28:32)-3*t
  function railing(c,side,shadow=false){
    const posts=ends.map(t=>at(t,side))
    const ties=posts.map((p,i)=>shadow?offset(p,9,12):offset(p,0,8-postHeight(ends[i])))
    for(let i=1;i<ties.length;i++)rope(c,ties[i-1],ties[i],shadow)
    for(let i=posts.length-1;i>=0;i--){
      if(shadow)shape(c,[posts[i],ties[i]],null,'#33233852',11)
      else bollard(c,posts[i],postHeight(ends[i]))
    }
  }
  function deck(c){
    c.lineJoin=c.lineCap='round'
    let seed=low.x*71+low.y
    const random=()=>hash(seed++)/4294967296
    // Sink the corners into irregular stone footings. The uphill sill
    // exposes its front face above the deep side of the cutting.
    for(const t of [0,1])for(const s of [-1,1]){
      const [x,y]=at(t,s*.87)
      const stone=[[-12,1],[-8,-6],[2,-9],[11,-5],[13,1],[6,6],[-7,6]]
        .map(([u,v])=>[x+u+random()*3,y+v+random()*3])
      oval(c,x+4,y+7,15,7,'#19374a68')
      shape(c,stone.map(p=>offset(p,0,t?6:3)),'#748479')
      shape(c,stone,'#bcc199','#46554d',1.2)
      shape(c,stone.slice(0,3),null,'#f5e2af',1.7)
    }
    // Cast shadow opens out over the drop and meets the ground at both ends.
    const drop=t=>Math.sin(t*Math.PI)*Math.min(42,d*.19)
    const samples=[0,.18,.42,.68,.86,1]
    for(const k of [1,.58]){
      const shade=(t,s)=>offset(at(t,s),3+k*drop(t)*.31,5+k*drop(t)*1.25)
      shape(c,[...samples.map(t=>shade(t,-1)),...samples.map(t=>shade(1-t,1))],'#122f494a',null)
    }
    // Trestle legs and knee braces under the exposed edge.
    for(const t of (compact?[.62]:[.32,.72])){
      const h=drop(t)+6
      const [x,y]=at(t,.84)
      shape(c,[[x-6,y],[x+6,y],[x+6,y+h-2],[x-5,y+h]],'#76533c')
      shape(c,[[x-3,y+5],[x-3,y+h-2]],null,'#ba8955',3)
      shape(c,[[x-4,y+h-12],at(t+.16,.9,3),at(t+.16,.9,11),[x+4,y+h-6]],'#95653f')
    }
    shape(c,[at(0,-1),at(1,-1),at(1,1),at(.82,1,11),at(.15,1,12),at(0,1,5),at(0,-1,5)],'#633f33')
    shape(c,[at(.08,1,6),at(.27,1,9),at(.82,1,8),at(.96,1,4)],null,'#b17a48',2)
    // Broad, uneven treads with a shaded downhill face and a worn lip.
    const n=Math.round(d/20)
    const seams=Array.from({length:n+1},(_,i)=>i===0||i===n?i/n:(i+(random()-.5)*.17)/n)
    const boards=['#dbad69','#dfb875','#d3a464','#e1b36a','#cfa76d']
    for(let i=0;i<n;i++){
      const a=seams[i],b=seams[i+1],height=rise/n
      const left=-1+random()*.05,right=1-random()*.04
      const p=(u,v)=>at(a+(b-a)*u,v,-height*(1-u))
      shape(c,[p(0,left),p(0,right),at(a,right,1),at(a,left,1)],'#875537',ink,1.3)
      shape(c,[p(0,left+.04),p(.12,left),p(1,left+.02),p(1,right-.05),
        p(.85,right),p(.12,right),p(0,right-.1)],boards[Math.floor(random()*boards.length)],ink,1.4)
      shape(c,[p(.12,-.88),p(.1,.34),p(.13,.84)],null,'#f6d78e',1.8)
      for(let j=0;j<4;j++){
        const u=.24+random()*.65,v=random()*1.25-.8
        shape(c,[p(u,v),p(u+.035,v+.19),p(u-.02,v+.23+random()*.25)],null,
          j%2?'#80533586':'#fff2bd6b',.65+random()*.65)
      }
      for(const s of [-.78,.78])oval(c,...p(.55,s),1.1,1,'#674e3d')
    }
    c.save()
    shape(c,[at(0,-1),at(1,-1),at(1,1),at(0,1)],null,null)
    c.clip()
    const slope=c.createLinearGradient(low.x,low.y,high.x,high.y)
    slope.addColorStop(0,'#462f4357')
    slope.addColorStop(.55,'#9a623100')
    slope.addColorStop(1,'#ffeeb838')
    c.fillStyle=slope
    c.fill()
    railing(c,-1,true)
    if(!compact)railing(c,1,true)
    c.restore()
    for(const t of [0,1]){
      const edge=t?1:-1
      for(let i=0;i<30;i++){
        const [x,y]=at(t+edge*(random()-.38)*10/d,random()*1.3-.65)
        oval(c,x,y,1+random()*4,1+random()*1.7,i%4?'#dcb77db8':'#ffe2a57f')
      }
    }
    railing(c,-1)
  }
  return {deck,front:compact?null:c=>railing(c,1)}
}
