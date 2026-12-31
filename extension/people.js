// Rain Garden residents. Coordinates are relative to the feet, or to the
// pillow for sleeping poses. Body parts have their own pivots and move in
// depth order. The same little ink drawings are used in the roster.
const ink='#3e302d',shoe='#51413a',paper='#f8ead0',gold='#eebb69'
const {sin,cos,abs,max,round,PI}=Math
const hair=[
  ['#433531','#29272a','#765343','#b98558'], // walnut
  ['#a25232','#61362b','#dc8550','#f2bc77'], // copper
  ['#d6ad79','#906445','#f7d8a6','#fff0c0'], // wheat
  ['#33363c','#21262c','#555966','#888883'], // ink
  ['#969d97','#536165','#d2d4b9','#fff0c9'], // pewter
  ['#764734','#4c342d','#aa7350','#edb574'], // chestnut
]
const skin=[
  ['#f3be8a','#bc7656','#ffdfb0'],['#e5a06d','#a66748','#ffd19a'],
  ['#ac6849','#794334','#df9463'],['#f6cda0','#c28768','#ffe7bf'],
  ['#bc8054','#8a513b','#efb276']
]
const coats={
  codex:[['#386d67','#284c4d','#548d7d','#95b495'],['#427572','#2d5257','#609183','#a8bea0'],['#588679','#335b59','#80a384','#bed0a6']],
  claude:[['#b46235','#7f422d','#dc8a4d','#f4bf78'],['#aa5534','#753a2a','#d17640','#efaa66'],['#bd7947','#834832','#de995a','#f2c180']]
}
const slacks=[
  ['#555653','#383e41','#78756a'],['#8e816c','#5e5348','#c2b497'],
  ['#435760','#303d47','#647780'],['#67694f','#424839','#939071']
]
// Haircut, pigment, skin tone, jacket, trousers, eyewear or headphones.
const cast={
  codex:[
    ['wave',3,1,0,1,'phones'],['tail',2,3,2,0],['curly',0,2,1,1,'specs'],
    ['knot',0,0,0,3,'band'],['crop',4,0,1,0,'specs'],['bob',1,3,0,2],
    ['wave',5,4,2,2],['knot',4,3,1,1],['crop',3,2,2,0,'phones'],['tail',5,1,0,1,'specs']
  ],
  claude:[
    ['knot',1,0,0,2],['curly',3,1,1,0,'specs'],['bob',0,3,2,3,'phones'],
    ['tail',3,2,0,1,'band'],['wave',2,0,1,2],['crop',5,4,2,0],
    ['knot',2,3,1,1,'specs'],['tail',1,1,0,3],['wave',0,0,2,1,'phones'],['curly',5,2,1,2]
  ]
}

// Reuse the original paths at every resolution. The only variable strings
// in the drawing are indexed by a small fixed set of garment details.
const outlines=new Map()
function shape(path){
  if(!outlines.has(path))outlines.set(path,new Path2D(path))
  return outlines.get(path)
}
const palettes=new Map()
function wash(n=0,s=0){
  const dark=round(max(0,Math.min(n,1))*12)*.037,warm=round(max(0,Math.min(s,1))*8)*.021
  if(!dark&&!warm)return color=>color
  const id=dark+':'+warm
  if(!palettes.has(id)){
    const colors=new Map()
    palettes.set(id,color=>{
      if(colors.has(color))return colors.get(color)
      const rgb=parseInt(color.slice(1,7),16)
      const channel=(a,b,c)=>round((a*(1-dark)+b*dark)*(1-warm)+c*warm).toString(16).padStart(2,'0')
      const hex='#'+channel(rgb>>16,28,255)+channel((rgb>>8)&255,37,223)+channel(rgb&255,77,151)+color.slice(7)
      colors.set(color,hex)
      return hex
    })
  }
  return palettes.get(id)
}
// Each outfit belongs to its resident even when work changes their pose.
const dress={
  codex:['hood','smock','vest','wrap','blazer','coat','flight','wrap','flight','smock'],
  claude:['wrap','vest','hood','flight','blazer','coat','smock','coat','hood','vest']
}
const ivory=['#e7d9b6','#99876c','#fff4d9','#fffce2']
const gaze=['#33757b','#746044','#688c53','#a85d34','#478681']

function brushes(c,tint){
  c.lineJoin='round'
  c.lineCap='round'
  const color=v=>typeof v==='string'?tint(v):v
  function gradient(g,colors){
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),tint(v)))
    return g
  }
  const wash=(x,y,u,v,...colors)=>gradient(c.createLinearGradient(x,y,u,v),colors)
  const light=(x,y,r,...colors)=>gradient(c.createRadialGradient(x,y,0,x,y,r),colors)
  function paint(path,fill,stroke,width){
    if(fill){c.fillStyle=color(fill);c.fill(path)}
    if(stroke){c.strokeStyle=color(stroke);c.lineWidth=width;c.stroke(path)}
  }
  function p(d,col,line=ink,width=.84){paint(shape(d),col,line,width)}
  function dab(d,col){paint(shape(d),col)}
  function line(d,col=ink,width=.68){paint(shape(d),null,col,width)}
  function oval(x,y,w,h,col,edge,width=.75){
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI)
    if(col){c.fillStyle=color(col);c.fill()}
    if(edge){c.lineWidth=width;c.strokeStyle=color(edge);c.stroke()}
  }
  function at(x,y,a,fn,scaleX=1,scaleY=1){
    c.save();c.translate(x,y);if(a)c.rotate(a)
    if(scaleX!==1||scaleY!==1)c.scale(scaleX,scaleY)
    fn();c.restore()
  }
  function along(x,y,u,v,fn){
    at(x,y,Math.atan2(x-u,v-y),fn,1,Math.hypot(u-x,v-y)/15)
  }
  function segment(x,y,u,v,w,col){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
    c.lineWidth=w;c.strokeStyle=color(col);c.stroke()
  }
  return {p,dab,line,oval,at,segment,wash,light,along}
}

function eyes(m){
  const {p,dab,oval,line,at,wash,light}=m.b
  for(const side of [1,-1]){
    const near=side===-1
    const focus=m.pose==='read'||m.pose==='think'
    at(near?-1:10.1,near?4.15:3.66,near?-.1:-.055,()=>{
      oval(-1.5,3.75,4.05,2.38,light(-1.5,3.8,3.8,'#d85c526e','#f3765b00'))
      if(m.freckles)for(const [x,y] of [[-3,3.4],[-1.6,4.3],[.4,3.1]])oval(x,y,.36,.29,'#9e5147a4')
      if(!m.sleep)line(focus?'M-3 -5 Q-.5 -5.4 2 -4':'M-3 -4.3 Q-.7 -6 2.2 -4.5',m.hair[1],.88)
      if(m.closed||m.cheer){
        line(m.cheer?'M-3 .7 Q0 -3.8 2.7 .2':'M-3 0 Q-.5 2.6 2.6 .1',ink,1.06)
        return
      }
      p('M-3 -.3 Q-.6 -4 2.8 -1.5 Q4 2 1.2 2.9 Q-2 3.3 -3 -.3Z','#fff4db','#93604d',.45)
      const dx=focus ? .88:.36+sin(m.clock/1170)*.34
      at(dx,focus ? .55:0,0,()=>{
        oval(0,.03,2.31,2.92,wash(0,-2,0,3,'#241f29',m.iris,'#e4964e'),'#312529',.5)
        oval(.12,-.45,1.51,2.03,'#29242a')
        oval(-.86,-1.23,.87,.94,'#fffceb')
        oval(1.27,1.3,.48,.46,'#ffeabc')
      })
      dab('M-4 -2 L-2.9 -2 Q.1 -4 2.1 -2.7 L3.4 -1.1 Q1.3 -2.3 -.9 -1.9 Q-2 -1.6 -3 .6 L-3.5 -.7 L-4.8 -1Z','#33242a')
      if(m.longHair)line('M-3 -1 L-4 -2.5 M-2 -2 L-2.4 -3','#39252c',.51)
    },near?1:.73,near?1:.91)
  }
}
function face(m){
  const {p,dab,oval,line,light}=m.b
  const [tone,shade,lit]=m.skin
  p('M-11 -8 C-8 -16 9 -15 12 -8 C15 -4 12.9 -.1 14 3.8 Q15 7 13.6 9 Q11 14.2 6.1 15.6 Q2.8 15.5 -3.5 12.2 Q-9 9.5 -11 4Z',
    light(6,3,19,lit,tone,shade))
  dab('M-11 -6 L9 -10 L12.7 -.7 L9.3 -3.3 Q6.4 -.6 3.6 -1.2 L4 -3.4 Q-.7 .2 -4.5 1.5 L-4 7 L-6 5 Q-6 10 1 14 L-7 11 L-10 5Z',shade+'89')
  eyes(m)
  dab('M5.7 5.8 L7.2 7.5 L5.4 7.7 L4.9 7.2Z',shade)
  oval(5.9,6.2,.73,.46,lit)
  if(m.accessory==='specs'&&!m.sleep){
    for(const [x,y,r] of [[-.83,4.2,4.96],[10.6,3.7,3.87]]){
      oval(x,y,r,4.6,'#acd5d619','#433337',.93)
      oval(x-1.75,y-2.4,1.37,.58,'#fffcedb2')
    }
    line('M4 3.3 Q5 2.2 7 3.2 M-5.5 3.4 L-10 2','#443235',1.05)
    line('M-4 1.6 Q-3 -.1 -2 0 M7.9 .8 L9 -.1',gold,.72)
  }
  if(m.cheer||m.pose==='approval'){
    p('M1.7 9 Q5.3 10 9 8.8 Q6.4 17 1.7 9Z','#743339',ink,.58)
    dab('M3 9.6 L8.1 9.4 L7.3 10.5 L4 10.6Z','#fff5da')
    oval(5.5,12.2,1.3,.55,'#ff8b7c')
  }else{
    line(m.sleep?'M4 10.5 Q5.5 10 7 10.5':m.pose==='think'?'M4 11 Q5 10 7 10.4':m.smile?'M2 9.9 Q4.7 12.7 8.5 9.6':'M3.7 10.2 Q5.8 11.7 7.8 9.9','#884338',.82)
    line('M4.8 12 L6.2 12',lit,.72)
  }
}

function flower(m){
  const {oval,at}=m.b
  for(let i=0;i<5;i++)at(0,0,i*PI*.4,()=>oval(0,-2,1.45,2,'#fff3df','#c48558',.4))
  oval(0,0,1.27,1.27,gold,'#94502d',.56)
}
function tie(m){
  const {at,p,dab,line,oval,light,wash}=m.b
  const color=m.ribbon
  const [base,dark,hi,rim]=m.hair
  const knot=m.style==='knot'
  if(!knot&&m.style!=='tail')return
  at(m.up?(knot?-2:1):m.back?-9:knot?-11:-14,knot?-10:3.5,m.sway,()=>{
    if(knot){
      p('M4 -1 C9 -5 4 -14 -3 -12 Q-11 -14 -13 -8 C-18 -4 -15 5 -11 6 Q-10 10 -5 9 Q2 10 5 4Z',light(-8,-7,15,rim,base,dark))
      dab('M-13 4 Q-9 7 -4 2 Q2 -1 -2 -8 Q5 -2 0 4 Q-7 10 -13 4Z',dark)
      dab('M-15 -5 Q-11 -11 -7 -6 Q-9 -8 -14 -2 L-14 -5 M-8 -10 Q-3 -10 -4 -5 L-6 -8Z',rim)
      line('M-12 4 C-12 -2 -1 2 -2 -8 M-9 5 Q1 3 0 -6 M-12 -9 Q-11 -14 -5 -13',hi,1.04)
      line('M-9 7 C-19 8 -20 -1 -13 -8 M-1 -9 Q9 -3 2 4',dark,.59)
      line('M-14 1 Q-21 0 -18 6 M-11 5 Q-18 5 -16 12',base,.69)
      line('M-8 8 Q2 10 4 3',color,2.72)
      if(m.outfit==='wrap')at(-9,7,0,()=>flower(m))
      else line('M-6 7.4 L-2 7.5',gold,.95)
    }else{
      p('M2 1 C-17 -2 -8 22 -16 26 Q-13 27 -10 23 C-6 28 -14 33 -6 35 Q-8 31 -3 28 Q6 22 3 15 Q7 20 4 25 C11 17 3 9 2 1Z',
        wash(-10,12,6,17,hi,base,dark))
      dab('M-2 4 C-9 10 -3 19 -10 23 Q-2 21 -3 14 Q.4 22 -6 26 Q6 22 1 12Z',dark+'b0')
      dab('M-1 3 Q-10 5 -8 14 L-7 12 L-7 17 Q-4 9 -1 8 L-4 8Z',rim)
      line('M-9 9 Q-13 15 -12 20 Q-12 23 -15 24 M1 6 Q6 15 4 23 M-5 23 Q-12 26 -9 30',hi,.94)
      if(!m.sleep){
        p('M0 2 Q-10 -5 -11 0 L-10 6 L-5 5 L-8 13 L-3 11 L0 4 L6 12 L7 8 L4 4 L8 6 Q12 -3 8 -3Z',color)
        line('M-9 .3 L-3 2 L-7 3 M3 2 L8 .6',paper,.72)
        oval(.14,1.7,2.54,2.73,gold,ink)
      }
    }
  })
}
function curls(m){
  const {at,p,line,dab,wash}=m.b
  const [base,dark,hi,rim]=m.hair
  const rear=m.back&&m.up
  const locks=rear?
    [[-12,-2],[-10,-9],[-5,-12],[2,-14],[8,-12],[13,-7],[12,0],[9,5],[3,8],[-4,8],[-10,6],[-4,-6],[5,-5],[1,2]]:
    [[-12,1],[-13,-5],[-11,-10],[-5,-13],[2,-14],[8,-11],[12,-7],[8,-5],[2,-6],[-4,-6],[-8,-2]]
  for(const [x,y] of locks){
    at(x,y,x*.07,()=>{
      p('M-5 1 C-9 -5 2 -9 4 -4 Q9 -1 4 3 Q2 7 -3 5 Q-6 4 -5 1',wash(-1,-5,2,5,y<-3?hi:base,base,dark),dark,.63)
      dab('M-5 1 Q-3 -3 1 -3 Q4 -2 3 1 Q0 -2 -5 1 M0 3 Q6 2 4 -2 Q8 3 2 4Z',dark)
      line('M-4 -1 Q-3 -5 1 -4',y<-4&&x<4?rim:hi,1)
    })
  }
  line('M-13 -4 Q-24 -5 -16 -9 M-7 -16 Q-6 -21 -2 -18 M12 -5 Q20 -8 17 -1',base,.85)
}
function headset(m){
  const {at,oval,p,line,wash}=m.b
  if(m.sleep)return
  const phones=m.accessory==='phones',rear=m.back&&m.up
  if(!phones&&m.accessory!=='band')return
  const band=rear?'M-15 4 C-20 -22 18 -23 16 4':m.back?'M-14 -1 C-15 -20 6 -23 9 0':'M-10 4 C-12 -8 -6 -19 8 -15'
  line(band,'#2a232a',phones?4.3:3.8)
  line(band,phones?'#5d6b6d':m.ribbon,phones?2.5:2.7)
  line(band,'#fff4c2b3',.58)
  if(!phones)return
  const positions=rear?[[-15,3],[15,3]]:[[m.back?8:-10,m.back?1:4]]
  for(const [x,y] of positions){
    at(x,y,.11,()=>{
      oval(0,0,5.5,7.67,'#282b34','#26222b',.82)
      oval(-1,.2,4.63,6.36,wash(-3,-3,4,5,'#b4d2c5',m.coat[0],m.coat[1]),gold,.8)
      oval(-1,-.24,3.02,4.29,'#293b4f','#4a5f61',.8)
      p('M-2.6 -.2 L-.8 -2.6 L.7 .1 L-1 2.6Z',gold,'#d68244',.44)
      line('M-5 -.3 Q-4 -5 -2 -5',paper,1.01)
    },rear ? .84 : 1)
  }
}

// Back views are the most frequent seated pose. Fit every cut around the
// ears, carry the parting into the nape and catch monitor light on the rim.
function rearHead(m){
  const {p,dab,oval,line,at,light,wash}=m.b
  const [base,dark,hi,rim]=m.hair
  const {style}=m
  for(const s of [-1,1]){
    oval(13.4*s,4,3.08,4,m.skin[0],ink,.7)
    oval(14.6*s,4,1.38,2,m.skin[1])
    if(m.longHair)oval(14*s,7.2,1,1.55,gold,ink,.42)
  }
  const cut=style==='wave'?
    'M-14 3 Q-19 .2 -17 -6 L-20 -4 Q-19 -10 -12 -13 L-15 -15 L-8 -15 Q-5 -20 3 -19 L0 -17 Q9 -18 12 -13 Q16 -14 17 -17 L15 -11 L20 -8 L16 -7 L18 1 L14 -2 Q17 7 11 8 L12 12 L6 10 L6 14 L1 16 L-3 13 L-3 16 L-7 13 L-10 13 L-9 10 L-15 10 L-12 8Z':
    style==='bob'?'M-16 -1 C-15 -24 17 -23 16 -1 Q15 13 20 16 Q17 17 14 15 L15 19 L10 18 L10 20 L-1 21 L-2 19 L-3 21 L-9 19 L-13 20 L-12 17 L-19 18 Q-15 10 -16 -1Z':
    'M-14 5 Q-19 -6 -11 -13 C-4 -20 8 -18 12 -12 Q18 -6 14 4 L11 8 Q11 13 5 14 L-1 15 L-5 14 Q-12 13 -14 5Z'
  p(cut,light(-7,-10,24,hi,base,dark))
  if(style==='wave'){
    dab('M-16 -7 Q-16 1 -6 3 Q-10 -2 -5 -12 Q-7 -6 -2 -3 Q2 -1 8 -5 Q14 -8 11 -13 Q17 -8 13 -3 Q11 1 6 2 L11 2 Q8 8 1 7 Q4 7 8 6 L4 11 L3 9 L-3 12 L-3 10 L-8 11 L-6 7 Q-13 8 -15 2 L-12 3Z',dark)
    dab('M-9 -14 Q-16 -9 -8 -4 Q-11 -10 -4 -14 L-6 -10 Q-2 -14 3 -12 Q4 -13 7 -11 L5 -8 Q11 -9 11 -13 Q14 -7 4 -6 Q-5 -7 -7 -3 L-8 -1 L-12 -2 Q-18 -10 -9 -14Z',hi)
    dab('M-14 -11 L-14 -5 L-16 -9 L-14 -12 M-10 -12 L-10 -9 L-7 -12 L-7 -14 L-4 -15 L-2 -14 L0 -15 Q-7 -18 -10 -12 M-4 -5 Q-1 -8 3 -7 L1 -5Z',rim)
    line('M-14 -5 Q-13 0 -8 -1 M1 -10 Q10 -4 13 -9 M-5 2 Q-2 5 4 3 M-6 8 L-8 9 M3 9 L7 6',hi,1.06)
  }else if(style==='curly')curls(m)
  else if(style==='bob'){
    dab('M-14 -2 Q-13 9 -16 15 L-11 13 L-11 17 L-8 13 Q-3 15 0 12 L4 13 L8 11 L11 15 L13 13 L15 16 Q11 12 13 6 Q2 10 -14 -2Z',dark+'9d')
    dab('M-15 -3 L-10 -7 L-11 -4 L-9 -5 L-6 -8 L-6 -5 L3 -6 L2 -2 L1 -4 L-4 -2 L-4 -4 L-12 0 L-12 -2Z',rim)
    line('M-13 -8 Q-15 7 -16 13 M-10 -5 Q-9 7 -11 14 M-3 3 Q-5 12 -3 18 M10 4 Q8 12 12 15',hi,1)
    line('M-6 1 L-7 8 M-6 12 L-6 17 M2 5 L4 16 M7 -7 Q10 -3 8 3',dark,.67)
  }else if(style==='crop'){
    dab('M-14 4 Q-6 9 0 5 Q9 4 14 0 Q12 13 3 14 Q-11 15 -14 4Z',dark)
    dab('M-12 -10 Q-4 -18 10 -11 Q4 -12 2 -8 L5 -9 Q-5 -1 -13 -1 Q-10 -4 -10 -7 L-13 -5Z',hi)
    line('M-12 -8 Q-7 -14 -2 -13 M-6 -9 L-10 -5 M-12 5 Q-7 9 2 8 M-7 10 L-3 11',rim,.93)
    line('M-12 1 Q1 0 5 -9 M0 1 Q7 0 12 -8 M5 5 L10 2',dark,.69)
  }else{
    const knot=style==='knot'
    dab(knot?'M-14 -4 Q-10 1 -6 -10 Q-13 2 -6 11 Q-17 6 -14 -4 M-2 -6 C2 9 12 4 13 1 Q9 12 4 11 Q-3 9 -2 -6':'M-14 -5 Q-9 7 -2 7 Q-8 8 -8 10 L-3 11 L-5 13 L-11 9Z M4 6 Q10 4 12 1 Q11 10 3 10Z',dark+'b8')
    line(knot?'M-12 3 Q-13 -4 -7 -9 M-8 9 Q-10 1 -4 -6 M0 12 Q-5 5 -3 -6 M1 -9 Q6 -1 13 -6 M1 -6 Q5 1 12 3':
      'M-14 -3 Q-9 1 -6 1 M-13 -9 Q-10 -14 -4 -12 M-8 -7 Q-6 -3 -2 1 M13 -7 Q11 -3 3 2 M13 2 Q8 7 4 6',hi,1.23)
    dab(knot?'M-15 2 Q-16 -6 -9 -11 L-12 -6 L-11 -5 L-14 -1Z M-11 0 L-9 -3 L-9 -1 L-11 4 M2 -9 L6 -6 L4 -6Z':
      'M-15 -7 Q-12 -15 -2 -15 Q-10 -12 -7 -10 L-11 -11 L-11 -7 L-14 -9 L-12 -6 L-13 -4Z M-6 -11 Q-4 -14 2 -14 L-2 -11Z',rim)
  }
  if(!m.sleep)line('M-11 -9 Q-17 -11 -17 -2 M-4 -16 Q-2 -21 4 -18 M8 -13 Q14 -14 16 -6',base,.61)
  if(m.desk){
    const glint=wash(-9,-19,-6,-3,'#d7ffffc0','#91d4f02b','#76baff00')
    dab('M-14 -7 Q-8 -20 4 -16 Q11 -15 15 -6 L10 -11 Q2 -9 -1 -7 L-3 -10 L-10 -6Z',glint)
    line('M-13 -8 Q-10 -13 -5 -14 M1 -16 Q5 -16 9 -13 M12 -10 L14 -6',m.reflection,1.25)
  }
  headset(m)
  tie(m)
}

function head(m){
  const {p,dab,line,oval,at,light}=m.b
  if(m.up&&m.back)return rearHead(m)
  const [base,dark,hi,rim]=m.hair
  const {style,back}=m
  if(style==='bob'){
    p('M-14 -3 Q-14 9 -18 15 Q-14 17 -11 16 L-14 19 Q-1 17 5 20 L7 15 Q14 18 18 13 Q14 12 14 -4Z',dark)
    dab('M-14 -5 Q-7 5 -11 14 L-8 17 L-16 14Z',hi)
  }
  if(!back){tie(m);face(m)}
  else{
    p('M2 -10 L13 -6 L14 -3 L16 0 L14 1 L14 4 Q13 8 7 10 L5 14 L-6 11Z',m.skin[0])
    line('M12.8 -2 L14 -2 M13.7 3 L13 3',ink)
    if(m.accessory==='specs')line('M5 -1 L15 -3 L14 1',ink,1.13)
  }
  const fringe=back?'M-14 6 Q-20 -8 -9 -14 Q1 -21 11 -13 Q17 -10 14 -4 L11 -5 L7 4 L4 10 L-2 15 L-5 13 L-9 13 L-9 11 Q-14 10 -14 6Z':
    style==='wave'?'M-9 10 Q-14 8 -15 4 L-17 5 L-15 -2 Q-18 -3 -18 -7 L-15 -5 Q-18 -12 -10 -14 L-14 -16 Q-12 -17 -6 -16 Q-3 -21 4 -18 L8 -20 L6 -16 Q15 -17 16 -10 L19 -9 L15 -7 Q18 -4 14 0 Q11 -2 10 -6 L9 -2 L6 -5 Q6 -2 1 0 L3 -6 Q1 -1 -4 1 L-4 6 L-8 3Z':
    style==='bob'?'M-14 12 L-18 15 C-13 10 -22 -5 -12 -13 Q0 -23 12 -12 Q16 -8 14 -.5 L10 -3 L10 -.4 L2 -1 L3 -4 L0 -.5 L-6 0 Q-6 12 -2 15 L-5 14 L-6 17 Q-13 17 -14 12Z':
    style==='crop'?'M-10 10 Q-17 6 -15 -3 Q-14 -16 -6 -16 Q-1 -19 6 -16 Q12 -17 16 -10 L14 -11 Q17 -8 14 -4 Q8 -8 7 -8 Q3 -2 -4 -3 L-6 4 L-9 2Z':
    'M-11 10 Q-17 7 -15 -4 Q-13 -16 -4 -16 Q8 -20 14 -9 Q16 -4 13 -.5 Q9 -5 9 -8 L9 -3 L6 -7 Q5 -2 0 -.6 L2 -3 Q-2 0 -5 0 Q-6 8 -4 12 Q-7 10 -8 4 L-8 7 L-9 4Z'
  p(fringe,light(-7,-11,22,hi,base,dark))
  if(style==='curly')curls(m)
  else{
    if(style==='wave'){
      dab('M-16 -10 Q-12 -11 -9 -11 L-10 -14 L-2 -14 L-5 -11 L1 -11 L6 -15 L9 -13 L7 -10 L11 -11 L9 -9 Q7 -7 4 -10 L-1 -6 L-4 -5 L-5 -7 L-11 -4 L-10 -7 L-13 -6Z',hi)
      dab('M-14 -10 L-11 -11 L-12 -8 L-15 -8 M-10 -9 L-9 -12 L-6 -12 L-8 -9 M-5 -15 Q0 -19 5 -15 L2 -15 L-1 -14Z',rim)
      line('M-8 -1 Q-5 -3 -6 -6 M-3 -2 Q2 -5 2 -8 M3 -3 Q4 -5 4 -7 M7 -8 L8 -5',dark,.72)
    }else{
      dab('M-15 -5 Q-11 -14 -3 -14 Q-8 -12 -9 -8 L-4 -13 L0 -12 L-4 -8 L-4 -10 L-6 -7 L-9 -5 L-9 -7 L-13 -4Z',hi)
      dab('M-14 -8 Q-11 -15 -5 -14 L-8 -13 L-10 -10 L-11 -11Z M-8 -10 L-5 -13 L-4 -12 L-6 -10Z M-1 -10 L2 -12 L0 -10Z',rim)
      line('M-13 -4 Q-7 -6 -7 -11 M-6 -3 Q-.5 -5 1 -10 M8 -11 L12 -8',hi,.82)
      line('M-13 1 Q-8 -2 -8 -4 M-8 -3 Q-3 -3 2 -11 M4 -12 Q9 -13 12 -9',dark,.66)
      if(style==='bob')line('M-14 -3 Q-10 4 -14 12 M-9 -4 Q-12 8 -9 14',hi,1.07)
    }
    if(back){
      dab('M-14 -1 Q-11 5 -5 6 L-7 4 L2 7 L7 4 Q4 13 -2 13 Q-11 12 -14 -1Z',dark)
      line('M-13 -4 Q-10 1 -6 3 M-5 2 Q2 5 6 0',hi,.91)
    }
  }
  if(!m.sleep)line('M-13 -3 Q-17 -14 -5 -16 M-4 -15 Q1 -22 8 -15',base,.63)
  if(back)tie(m)
  const ear=back?7:-8.7
  at(ear,back?1:5,0,()=>{
    p('M2 -1 Q-2 -5 -3 -1 Q-3 2 -1 3 Q2 5 2 1',m.skin[0],ink,.63)
    line('M-1.6 -.9 Q.5 -2 1 .5 L-.5 1',m.skin[1],.91)
    if(m.longHair&&!m.sleep){
      oval(0,2.8,1.04,1.16,gold,ink,.45)
      if(style==='bob')oval(0,4.4,.83,1.35,paper,ink,.52)
    }
  })
  headset(m)
}

function legs(m){
  const {p,line,dab,at,along,wash}=m.b
  const [base,dark,hi]=m.slacks
  for(const side of [1,-1]){
    const far=side>0&&!m.up
    const s=m.step?m.stride*side:0
    const raise=m.step?max(0,cos(m.phase)*side):0
    const hip=side*6,front=m.up||m.down
    let kneeX=hip+(front?0:7*s)+1+4*raise
    let kneeY=15.6+side*(front?0:-1.5)-raise*3
    let toeX=hip+(front?0:16*s)-raise*4
    let toeY=34+side*(front?0:-2)-raise*7+s*(m.up?-6:front?6:3)
    if(m.seated){
      const x=m.up?hip+side*3:m.desk?side*6+13:side*7+11
      kneeX=x+2;kneeY=m.desk?-2:7
      toeX=x+m.stride*1.5;toeY=m.desk?17:21
    }
    const cloth=()=>wash(-6,4,5,6,far?base:hi,base,dark)
    along(hip,-3,kneeX,kneeY,()=>{
      p('M-7 0 L7 0 Q7 9 5 17 Q0 22 -6 17 L-5 15 Q-7 13 -7 0Z',cloth())
      dab('M-5 3 L2 9 L-4 6 L0 15 L-5 11Z',dark+'90')
    })
    along(kneeX,kneeY,toeX,toeY-4,()=>{
      p('M-6 -1 Q-1 -4 5 -1 Q6 8 5 14 L6 16 Q3 17 -5 16 L-5 14 L-6 13 Q-7 7 -6 -1Z',cloth())
      dab('M-6 1 L5 -1 L-1 2 L4 4 L-5 2 L-2 5Z M-5 11 L5 13 L-4 13Z',dark+'bd')
      line('M-4 4 L-4 10 M-4 14 L3 15',hi,.67)
    })
    at(toeX,toeY,((m.up?-.3:.2)*side)*raise,()=>{
      if(m.up){
        p('M-4 -3 Q0 -1 4 -3 L5 3 Q2 6 -4 4Z',shoe)
        line('M-3 2 Q0 4 3 2','#b98358',1.3)
      }else{
        p('M-4 -3 Q-1 -1 3 -3 Q5 -1 8 .2 Q11 1 9 5 Q5 8 -5 3Z',wash(-2,-4,0,6,'#b27c53',shoe,'#29232c'))
        dab('M-3 1 Q5 5 9 3 Q7 7 -3 3Z','#2c2728')
        line('M-4 2 Q5 7 8.8 4',m.outfit==='hood'?paper:'#cd9c6b',1.04)
        line('M1 -1 L4 0 M.6 0 L3 1 M6 1 L7 1.5',paper,.64)
      }
    })
  }
}

function jacket(m){
  const {p,dab,line,oval,at,wash,light}=m.b
  const [coat,shadow,sun,rim]=m.coat
  const {outfit,back,ribbon}=m
  const hood=outfit==='hood',apron=outfit==='smock',wrap=outfit==='wrap'
  const flight=outfit==='flight',vest=outfit==='vest'
  const long=wrap||apron||outfit==='coat'
  if(long&&!m.seated){
    p('M-12 -11 Q-13 0 -19 9 Q-9 14 -1 14 L2 9 L3 14 Q11 14 19 9 Q13 -1 13 -12Z',
      wash(-15,1,14,5,sun,coat,shadow))
    line('M-16 7 Q-6 11 0 10 M4 10 Q11 11 17 8',rim,.97)
    dab('M-9 10 L-6 -3 L-5 9 L-3 6 L-4 12Z M12 12 L8 -6 L8 9Z',shadow)
  }
  p('M-14 -25 Q-12 -31 -4 -33 Q4 -36 12 -30 Q15 -27 13 -22 Q17 -17 12 -15 L14 -9 L13 -6 Q17 -3 14 1 Q10 6 -7 5 L-15 1 L-14 -4 L-15 -7 L-11 -14Z',
    light(-9,-28,34,sun,coat,shadow))
  dab('M-13 -25 L-6 -14 L-10 -15 L-6 -10 L-11 -12 L-12 -8 L-1 -1 L-9 -4 L-5 2 L-14 0 L-12 -4 L-14 -8 L-11 -15Z M13 -20 L7 -14 L12 -15Z',shadow+'ce')
  dab('M-10 -24 Q-7 -28 0 -26 L-2 -24 L5 -22 L-2 -21 L0 -19 L-7 -18Z',sun)
  line('M-13 -25 Q-10 -30 -5 -30 M-14 -7 L-11 -4',rim,1.22)
  if(hood||flight){
    p('M-14 -3 Q-5 2 14 -2 L13 3 Q0 7 -14 2Z',shadow)
    line('M-12 -.5 Q0 3 13 .2',flight?paper:sun,1)
  }else if(long){
    p('M-13 -5 Q0 -1 13 -5 L13 -1 Q2 3 -14 0Z',apron?ivory[0]:shoe,ink,.58)
    if(!back)oval(5,-2,2.22,2.4,gold,ink)
  }
  if(back){
    p('M-7 -32 L6 -34 L8 -28 Q4 -25 -5 -28Z',m.skin[1])
    line('M7 -16 L4 -10 L8 -11 L1 -7 M-10 -10 Q-5 -8 0 -6',shadow,.86)
    if(apron){
      p('M-15 -27 Q-12 -32 -7 -31 L11 -9 L8 -6Z',ivory[0],ink,.67)
      p('M14 -28 L9 -31 L-11 -9 L-8 -5Z',ivory[0],ink,.67)
      oval(1,-19,1.77,1.81,gold,ink)
    }else if(hood){
      p('M-14 -28 Q-5 -35 11 -31 Q15 -30 14 -26 Q12 -21 3 -16 Q-3 -15 -11 -21Z',
        wash(-2,-30,1,-17,sun,coat,shadow))
      line('M-11 -26 Q-2 -19 4 -21 M-5 -20 L1 -18',sun,1.11)
      line('M-13 -28 Q-8 -32 8 -30',rim,1.1)
    }else{
      p('M-11 -31 L-5 -34 L8 -34 L12 -30 L9 -26 Q2 -24 -9 -27Z',
        wash(-9,-31,7,-25,paper,flight?ribbon:ivory[0],flight?shadow:ivory[1]))
      line('M-12 -25 Q1 -20 12 -25 M-3 -22 L-3 -19',shadow)
      if(flight||vest){
        dab('M0 -18 Q-6 -18 -9 -22 L-3 -22 L.5 -19 L7 -22 L10 -22 Q7 -18 2 -17 L1 -14Z',gold)
        oval(1,-19,1.8,2,paper,ink,.54)
      }
    }
  }else{
    p('M-4 -35 L6 -35 L9 -27 L5 -21 L-6 -28Z',m.skin[1])
    if(!hood){
      p('M-6 -30 L6 -25 L9 -30 L12 -28 L9 -12 L4 -15Z',wash(-2,-26,6,-12,paper,ivory[0],ivory[1]))
      p('M-9 -30 L-6 -34 L6 -27 L2 -21 L-8 -26Z',paper)
      p('M8 -33 L11 -32 L12 -24 L7 -27Z',paper)
      if(apron){
        p('M-10 -14 L12 -14 L13 -4 L-11 -5Z',coat)
        line('M-8 -28 L-6 -14 M11 -28 L10 -14',ivory[0],3.4)
        oval(-6,-14,1.63,1.72,gold,ink)
        oval(10,-14,1.63,1.72,gold,ink)
      }else if(!wrap){
        p('M-7 -30 L-13 -25 L-7 -23 L-8 -21 Q0 -14 5 -10 L-3 -25Z',sun)
        line('M5 -12 L7 2 M-8 -8 L-4 -6',shadow,.99)
        for(const y of [-9,-5,-1])oval(5.3,y,.9,1,gold,shadow,.52)
        if(vest){
          p('M6 -25 L1 -28 L2 -22 L6 -24 L10 -22 L10 -28Z',ribbon)
          oval(6,-25,1.6,1.73,gold,ink)
        }else{
          p('M4 -25 L8 -25 L7 -22 L8 -13 L6 -11 L4 -16 L6 -22Z',ribbon)
        }
      }
    }else{
      p('M-8 -32 Q-16 -31 -15 -26 Q-8 -25 5 -21 L11 -25 L12 -32 L4 -26Z',sun)
      line('M1 -23 L1 -15 M9 -23 L10 -16',paper,1.05)
      line('M-6 -10 L-9 -5 Q-2 -3 6 -4 L3 -10Z',shadow)
      at(-3,-17,.1,()=>flower(m),.61,.61)
    }
  }
  if(wrap){
    p('M-10 -29 Q-22 -27 -14 -17 L-9 -20 L-9 -9 L-4 -11 L-6 -22 Q8 -16 14 -24 L14 -29 Q2 -22 -10 -29Z',
      wash(-13,-29,0,-17,paper,ribbon,'#903e32'))
    line('M-13 -25 Q1 -19 9 -23 M-8 -13 L-4 -15',paper,.95)
    oval(-9,-24,2,2.05,gold,ink)
  }
}

// Fingers curl differently around a cup, a page and a weight. Pressing
// knuckles have a second, smaller joint motion on top of the wrist arc.
function hand(m,side,x,y,far,tap){
  const {p,line,at,oval,segment,wash}=m.b
  const [skin,shade,lit]=m.skin
  at(x,y,m.desk?(m.up?-1.54-side*.25:-.64):.2,()=>{
    const tone=wash(-1,-3,2,4,far?skin:lit,skin,shade)
    if(m.desk){
      p('M-4 2 Q-5 -.2 -3 -2 L1 -3.7 L4 -3 Q5 -1 3 2 L-2 3Z',tone,ink,.67)
      at(1,-.4,-tap*.057,()=>{
        p('M-1 -3 Q1 -6 3 -5 L2 -3 L4 -4 Q6 -4 5 -2 L7 -2 Q8 -1 7 0 L6 .4 Q7 1.5 5 2 L3 3 L-.5 3',tone,ink,.66)
        line('M2 -2 L5 -2 M3 0 L6 0 M3 1.5 L5 1.5',shade,.57)
        line('M2 -3 L4 -3.5 M6 -1.6 L6.8 -1.4',m.reflection,.98)
      })
    }else if(m.step||m.pose==='idle'){
      p('M-3 -3 Q-1 -6 2 -3 L3 -1 Q6 2 4 3 L2 1 L2 5 Q1 7 -1 6 L-3 3Z',tone,ink,.66)
      line('M-1 -1 L.2 1.5 M-1 4 L-.3 5',far?skin:lit,.78)
      line('M0 3 L1 6 M-1 3 L-.6 5',shade,.59)
    }else{
      p('M-4 -1 Q-4 -4 -1 -4 L1 -6 Q4 -6 2 -3 Q6 -2 4 2 L1 4 L-2 3Z',tone,ink,.69)
      line('M0 2 L2 2 M1 .4 L3 -.1 M1 -1.2 L3 -1.4',shade,.59)
      line('M-3 -.7 L0 -2',lit,.89)
    }
    if(m.pose==='lift'){
      segment(-8,1,8,1,2.7,'#575763')
      for(const s of [-1,1]){
        oval(s*7,1,2.6,5.7,'#353348',ink)
        oval(s*6.4,-1,1,2,'#87858b')
      }
    }
  },1,m.up&&m.desk?side:1)
}

function arm(m,side){
  const {p,line,dab,at,along,oval,wash}=m.b
  const {outfit}=m
  const knit=outfit==='hood'||outfit==='flight'
  const linen=outfit==='vest'||outfit==='smock'
  const [base,shadow,hi,rim]=linen?ivory:m.coat
  const [skin,shade,lit]=m.skin
  const near=m.back?side===1:side===-1
  const action=m.pose,far=!near&&!m.up
  const swing=m.step?-m.stride*side:0
  const shoulderX=side*10,shoulderY=near?-24:-26
  let elbowX=side*15+swing*4,elbowY=-9
  let handX=side*13+3+swing*11,handY=1-abs(swing)*4
  if(m.up||m.down){
    elbowX=side*15;handX=side*16
    handY+=swing*(m.up?-5:5)
  }
  if(m.seated){
    elbowX=side*14+2;elbowY=-10
    handX=side*7+12;handY=-2
  }
  let tap=0
  if(m.desk){
    tap=(1+sin(m.clock/71+side*1.52))*1.55*m.typing
    const reach=sin(m.clock/620+side)*1.42
    elbowX=m.up?side*(20+reach*.6):near?19:6
    elbowY=(m.up?-16:near?-10:-20)-tap*.46
    handX=(m.up?side*18.25:near?31:22)+reach
    handY=(m.up?-29.5:near?-22:-31)-tap
    if(near&&(action==='think'||action==='approval')){
      handX=m.up?12:17;handY=-38+sin(m.clock/610)
      elbowY=-20;elbowX=m.up?16:23
    }
    if(action==='read')handY-=1
  }else if(action==='read'){
    handX=side*12+6;handY=-13
  }else if(action==='coffee'){
    handX=near?4:16;handY=-15-m.sip*14;elbowY=-11-m.sip*4
  }else if(action==='think'&&near){
    handX=7;handY=-31;elbowX=-6;elbowY=-15
  }else if(m.cheer){
    elbowX=side*20;elbowY=-35;handX=side*22;handY=-46+m.stride*2
  }else if(action==='lift'){
    elbowX=side*15;elbowY=-15;handX=side*(22+sin(m.clock/330)*3);handY=-20+sin(m.clock/330)*12
  }
  const sleeve=()=>wash(-6,5,5,7,far?base:hi,base,shadow)
  along(shoulderX,shoulderY,elbowX,elbowY,()=>{
    p('M-6 2 C-6 -7 4 -9 6 -1 L5 9 L7 13 L5 17 Q2 21 -5 18 L-7 14 L-6 10Z',sleeve())
    dab('M1 1 Q6 3 3 11 L6 12 L-1 15 L-4 13 L2 12 L-2 9Z',shadow+'9c')
    line('M-5 7 Q-6 -2 -1 -4 M-4 -1 L-4 2',far?hi:rim,.97)
    if(outfit==='flight')line('M-5 5 Q0 6 5 5 M-5 8 Q0 9 5 8',paper,1.26)
  })
  along(elbowX,elbowY,handX,handY,()=>{
    p('M-4 4 L4 5 L3 15 L-3 15Z',wash(-3,6,4,9,far?skin:lit,skin,shade),ink,.7)
    p('M-6 -2 Q-.4 -6 6 -2 L5 3 L6 6 L4 10 Q0 12 -5 10 Q-8 4 -6 -2',sleeve())
    dab('M-4 2 L4 -2 L2 1 L4 .6 L-3 5 L-2 3Z',shadow)
    line('M-5 0 L-6 5 M-4 4 L-2 3',far?hi:rim,.98)
  })
  at(elbowX+(handX-elbowX)*.59,elbowY+(handY-elbowY)*.59,Math.atan2(elbowX-handX,handY-elbowY),()=>{
    p('M-5 -1.6 Q.5 -.8 5 -1.6 L5 2 Q0 3 -5 2Z',knit?shadow:paper,ink,.65)
    line('M-4 -.5 Q0 .4 5 -.5',knit?hi:ivory[0],1)
    if(!knit)oval(2.5,1,.78,.84,gold,shadow,.56)
  })
  hand(m,side,handX,handY,far,tap)
}

function objects(m){
  const {p,dab,line,oval,at}=m.b
  if(m.pose==='read'){
    at(6,-15,sin(m.clock/1000)*.05,()=>{
      p('M-12 -6 L0 -3 L11 -6 L10 6 L0 8 L-11 6Z','#97503a')
      p('M-11 -8 Q-6 -8 0 -5 Q6 -8 11 -8 L10 -4 L0 -1 L-11 -4Z',paper)
      line('M0 -3 L0 7 M-9 -3 L-2 -1 M2 -1 L9 -3',gold,.92)
      // Lift one leaf from the book and turn it across the spine.
      const page=Math.min(1,(m.clock%5070)/700)
      at(0,-4,-.46-page*2.22,()=>{
        p('M0 0 L10 -3 L10 -1 L1 1Z',paper,'#9c6d42',.58)
      })
      line('M-8 2 L-6 3 M-8 4 L-4 5',gold)
    })
  }else if(m.pose==='coffee'){
    at(10,-15-m.sip*14,-.28*m.sip,()=>{
      oval(-5,0,3.7,3.8,null,ink,2.5)
      oval(-5,0,3.7,3.8,null,paper,1.55)
      p('M-5 -4 L6 -4 L5 5 Q1 8 -4 5Z','#c9b995')
      dab('M-4 -3 L1 -2 L.5 5 L-3 4Z',paper)
      oval(.5,-4,5.6,2.6,paper,ink)
      oval(.5,-3.8,4.4,1.65,'#764530')
      at(0,-6,sin(m.clock/480)*.23,()=>line('M0 0 Q3 -3 0 -6 T2 -12','#fff5ddaf',.92))
    })
  }
}

function model(c,w,portrait){
  const {team,index=0}=w
  const [style,pigment,tone,jacket,pants,accessory]=cast[team][index%10]
  const guest=Math.floor(index/10)
  const pose=portrait?'portrait':w.pose||'idle'
  const clock=portrait?700:(w.time||0)+index*712+(w.seed||0)
  const step=pose==='walk',desk=!portrait&&(w.desk||pose==='work')
  const sleep=pose==='sleep',cheer=pose==='cheer'
  const seated=desk||pose==='sit'
  const dir=portrait?'down':w.dir
  const up=dir==='up',down=dir==='down'
  const back=desk||step&&(up||w.away)
  const phase=clock*PI/330
  const stride=step?sin(phase):cheer?sin(clock/80):seated?sin(clock/640):0
  const bounce=step?-abs(cos(phase))*2.1:cheer?-abs(sin(clock/160))*7:0
  const breathe=portrait?0:sin(clock/615)
  const typing=desk&&pose==='work'?Math.min(1,max(0,2.4+sin(clock/950)*3)):0
  return {
    b:brushes(c,portrait?color=>color:wash(w.night,w.light)), pose,
    style,outfit:dress[team][index%10],longHair:['tail','knot','bob'].includes(style),
    smile:index%3!==2,freckles:[1,5,7].includes(index%10),iris:gaze[(index+pigment)%5],
    ribbon:team==='claude'?'#843847':index%2?'#c35e3c':'#326661',
    hair:hair[(pigment+guest)%hair.length],skin:skin[(tone+guest)%skin.length],
    coat:coats[team][(jacket+guest)%3],slacks:slacks[pants],accessory,
    desk,sleep,cheer,seated,back,up,down,step,phase,stride,clock,bounce,breathe,typing,
    satchel:guest&&step,
    reflection:w.night>.45?'#9de8f9d6':'#d5f7f57d',
    sway:step?-.18*stride:.044*breathe,
    closed:sleep||clock%4310<120,sip:max(0,sin(clock/1080)*2.35-1.35)
  }
}

function bag(m){
  const {at,p,line,oval}=m.b
  line('M9 -29 Q0 -14 -13 -6',ink,3.9)
  line('M9 -29 Q0 -14 -13 -6','#a46339',2.4)
  at(-10,-6,-.1+m.stride*.15,()=>{
    p('M-9 -3 L6 -5 L8 8 L-8 9Z','#874329')
    p('M-10 -5 L6 -7 L8 1 L-8 3Z','#b26b3e')
    line('M-9 -4 L6 -6','#e7a362')
    oval(0,2,1.3,1.6,gold,ink,.59)
  })
}

function tuckedIn(m){
  const {at,p,line,oval,wash}=m.b
  const [cloth,shadow,lit,trim]=m.coat
  // The bed cover hides the lower edge of the pajama top.
  p('M-18 30 Q-20 12 -7 10 L9 11 Q19 13 19 30Z',wash(-15,17,15,22,lit,cloth,shadow))
  p('M-8 10 L1 18 L10 11 L8 18 L2 22 L-7 17Z',paper,shadow,.72)
  line('M2 22 L2 28 M-15 17 L-16 22',trim,.96)
  oval(5,23,1,1,gold,ink,.5)
  at(0,0,.13+.036*m.breathe,()=>head(m))
  at(-10,16,-.07*m.breathe,()=>{
    p('M-8 12 L-5 2 Q0 0 4 4 L2 12Z',wash(-5,5,6,9,lit,cloth,shadow))
    line('M-5 5 L3 7',paper,1.28)
    hand(m,-1,0,0,false,0)
  })
}

function render(c,w,portrait){
  c.save()
  c.translate(w.x,w.y)
  const m=model(c,w,portrait)
  const {at}=m.b
  if(portrait){
    const scale=(w.size||48)/48
    c.scale(scale,scale)
    c.beginPath();c.ellipse(0,0,24,24,0,0,2*PI);c.clip()
    at(0,40,0,()=>jacket(m))
    at(1,-2,0,()=>head(m),1.08,1.08)
  }else if(m.sleep){
    tuckedIn(m)
  }else{
    if(w.dir==='left'||m.desk&&w.dir!=='right'&&!m.up&&w.team==='claude')c.scale(-1,1)
    c.translate(0,(m.desk?-23:m.seated?-27:-39)+m.bounce)
    if(!m.desk||!m.up)legs(m)
    c.translate(m.step?1.35*m.stride:0,m.breathe*.85)
    const behind=m.back?-1:1
    arm(m,behind)
    if(m.up)arm(m,-behind)
    jacket(m)
    if(m.satchel)bag(m)
    const tilt=m.step ? .046*m.stride : m.pose==='think' ? .18 : m.cheer ? -.12 : .028*m.breathe
    const headX=m.up?0:m.desk?4:1
    const glance=m.desk?(1-m.typing)*sin(m.clock/680):0
    at(headX+glance*1.8,(m.desk&&m.up?-47:-45)+m.breathe*.32,tilt+glance*.14,()=>head(m),1.065,1.065)
    if(!m.up)arm(m,-behind)
    if(!m.desk)objects(m)
  }
  c.restore()
}

export function drawPerson(c,w){render(c,w,false)}
export function drawPortrait(c,w){render(c,w,true)}
