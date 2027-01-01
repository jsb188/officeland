import {drawHead,headHeight} from './wild-heads.js'
import {drawFruit,drawBranch,harvest} from './fruit-art.js'

// Standing height in world pixels. All poses use the same ground contact.
export const wildHeight=62.775
const figureHeight=196
export const residentNames={
  codex:['Dew','Aster','Glacier','Pebble','Pippin','Mint','Lilac','Floe','Bluebell','Clover'],
  claude:['Ember','Poppy','Prism','Cinnamon','Cedar','Maple','Rose','Peach','Honey','Rowan'],
}
export const poseLabels={
  walk:'Walking',run:'Running',sitCode:'Coding',bellyCode:'Coding on the beach',
  sitThink:'Thinking',bellyThink:'Thinking on the beach',fish:'Fishing',
  stretch:'Stretching',jacks:'Jumping jacks',sleep:'Napping',curl:'Curled up',
  read:'Reading',dream:'Daydreaming',snack:'Having a snack',lounge:'Lounging',cheer:'Celebrating',
  coffee:'Sipping coffee',chat:'Chatting',tackle:'Sorting tackle',
  dangle:'Dangling feet',soak:'Soaking in the springs',harvest:'Picking and eating fruit',
  swim:'Swimming',tread:'Treading water',
}

const {sin,cos,PI,max,min,abs}=Math
const tau=2*PI
const ink='#193348',paper='#fff1c8'
const coats={
  codex:['#40ad94','#659fc7','#63c4cf','#318998','#a0784b','#4d9d75','#8a80b4','#538fbc','#667fb0','#8c6548'],
  claude:['#de763b','#e9b445','#e49b78','#bc623b','#9f5632','#eda237','#d66970','#d88157','#c98943','#9a5138']
}
const collars={
  codex:['#c9ee4d','#94ffe4','#e8fdff','#a2e3d6','#a5d94a','#99f4d7','#ffc5da','#c7fcfc','#dcd5ff','#ffcf63'],
  claude:['#ffaa24','#ff7e23','#fff1ce','#ffc688','#ffaf1b','#fff186','#ffda3e','#fff4aa','#ffe092','#ef7c35']
}

function smooth(start,end,t){
  const v=max(0,min(1,(t-start)/(end-start)))
  return v*v*(3-2*v)
}
function fill(c,color,border,width=4){
  c.fillStyle=color
  c.fill()
  if(border){
    c.lineWidth=width
    c.strokeStyle=border
    c.stroke()
  }
}
function oval(c,x,y,rx,ry,color,border,angle=0,width){
  c.beginPath()
  c.ellipse(x,y,rx,ry,angle,0,tau)
  fill(c,color,border,width)
}
function shape(c,p,color,border=ink,width){
  c.beginPath()
  c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath()
  fill(c,color,border,width)
}
function line(c,color,width,x,y,a,b,ex,ey){
  c.beginPath()
  c.moveTo(x,y)
  if(ex===undefined)c.lineTo(a,b)
  else c.quadraticCurveTo(a,b,ex,ey)
  c.lineWidth=width
  c.strokeStyle=color
  c.stroke()
}
function star(c,x,y,r,color=paper){
  c.beginPath()
  c.moveTo(x,y-r)
  for(const [dx,dy] of [[.74,0],[0,1],[-.74,0],[0,-1]])c.quadraticCurveTo(x,y,x+r*dx,y+r*dy)
  fill(c,color,ink,2)
}
function leg(c,dark,x,y,u,v,fx,fy){
  line(c,dark,9,x,y,u,v,fx,fy)
  oval(c,fx+3,fy,10,6,dark,null,-.18)
  line(c,'#b5d0be73',1.7,fx-3,fy-2,fx+1,fy-4,fx+5,fy-4)
}

// Solve the elbow at the intersection of two equal-radius circles. Only
// the joint angles change, even if the requested hand position is far away.
const bone=22
function arm(c,dark,x,y,tx,ty,bend,bear){
  const distance=Math.hypot(tx-x,ty-y)
  const ux=distance?(tx-x)/distance:0,uy=distance?(ty-y)/distance:1
  const half=min(distance/2,bone)
  const offset=bend*Math.sqrt(bone*bone-half*half)
  const ex=x+ux*half-uy*offset,ey=y+uy*half+ux*offset
  const fx=x+2*ux*half,fy=y+2*uy*half
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(ex+(x-ex)*.28,ey+(y-ey)*.28)
  c.quadraticCurveTo(ex,ey,ex+(fx-ex)*.28,ey+(fy-ey)*.28)
  c.lineTo(fx,fy)
  c.strokeStyle=dark
  c.lineWidth=8
  c.stroke()
  line(c,'#b4d0c440',1.8,ex+(fx-ex)*.3-1,ey+(fy-ey)*.3-1,fx-1,fy-1)
  paw(c,dark,fx,fy,bear)
}
function paw(c,dark,fx,fy,bear){
  oval(c,fx,fy,bear?11:8,bear?11:8,dark)
  if(bear){
    oval(c,fx,fy+2,5,4,paper)
    for(const j of [-1,0,1])oval(c,fx+j*4,fy-4+abs(j),1.6,1.7,paper)
  }else{
    line(c,'#c7dbbe77',1.8,fx-5,fy-2,fx-4,fy-5,fx,fy-5)
  }
}
function coat(c,w,x,y,angle,length){
  const {team,index,away}=w,k=index%10,round=team==='codex'
  const base=coats[team][k],trim=collars[team][k]
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(1,length)
  if(k%5===1)shape(c,[-11,-21,10,-21,12,2,-12,2],base,ink,3)
  c.beginPath()
  c.moveTo(0,-9)
  if(round){
    c.bezierCurveTo(-25,-10,-45,43,-4,44)
    c.bezierCurveTo(45,48,28,-9,0,-9)
  }else{
    c.bezierCurveTo(-11,-10,-34,34,-27,39)
    c.quadraticCurveTo(-3,50,28,39)
    c.bezierCurveTo(35,33,10,-9,0,-9)
  }
  fill(c,base,ink,4)
  shape(c,round?[10,1,20,12,23,26,18,37,8,41,-12,40,-4,37,-6,33,6,31,15,21]:
    [9,0,23,25,26,38,6,42,-17,39,2,35,1,32,12,30,16,22],'#20395651',null)
  line(c,'#fff5b383',2.7,-16,17,-20,25,-20,30)
  if(k%5===3){
    if(!away)oval(c,2,24,14,13,trim)
  }else{
    if(k%5===4){
      line(c,'#693929',2.5,-12,19,-14,33)
      line(c,'#693929',2.5,12,27,14,38)
    }
    // A folded collar follows the shoulders, with a single brass fastening.
    shape(c,[-18,-3,17,-3,19,6,-4,13,-18,7],trim,ink,2.8)
    line(c,'#3148589c',2,-16,3,-6,7,14,3)
    if(!away)oval(c,-4,10,3.5,3.5,'#deb770',ink,0,1.5)
  }
  c.restore()
}

// Hinged screen and keyboard in a three-quarter view. The lid lies over
// the keys before rotating up around the right edge of the base.
function laptop(c,t,age,think){
  const a=smooth(.28,.95,age)*1.93
  const dx=-59*cos(a),dy=-10*cos(a)-52*sin(a)
  shape(c,[-32,-6,9,-24,74,-15,74,-9,34,9,-32,-1],'#617887')
  shape(c,[-32,-6,8,-25,74,-15,34,3],'#becbc2',ink,3)
  shape(c,[-29,-6,8,-23,41,-18,3,-17,-8,-10],paper,null)
  shape(c,[7,-2,34,-15,62,-16,34,2],'#4c758571',null)
  for(let i=0;i<4;i++)line(c,'#354f61',2.6,3+i*9,-18+i*1.5,-17+i*9,-9+i*1.5)
  line(c,'#f8e6bc',1.6,-27,-3,-10,-1,7,2)
  const x=34+dx,y=3+dy
  shape(c,[34,3,74,-15,x+40,y-18,x,y],a<.5?'#799aa4':'#234455',ink,4)
  line(c,'#ece4c6',1.7,x+1,y,x+12,y-5,x+32,y-15)
  if(a<.5)return
  c.save()
  c.transform(1,-.45,-dx/56,-dy/56,34,3)
  shape(c,[2,-52,30,-52,15,-37,17,-43,3,-27],'#b4e1dc38',null)
  shape(c,[2,-3,38,-27,38,-3],'#101e3977',null)
  for(let i=0;i<5;i++){
    const len=think?12+i%3*6:10+((Math.floor(t*5)+i*7)%17)
    line(c,['#9ce3bf','#f7d490','#a4d2e2'][i%3],3,7,-45+i*8,7+len,-45+i*8)
  }
  if(!think&&sin(10*t)>0)line(c,paper,3,11,-7,14,-7)
  c.restore()
}

function thoughts(c,t,daydream){
  const rise=3*sin(t*2.3)
  for(let i=0;i<(daydream?2:3);i++){
    const r=(4+i*2.6)*(.84+.16*sin(4*t-i*1.8))
    const x=72+i*14,y=-142-i*13+rise
    oval(c,x,y,r*1.04,r,'#c5d6c9',ink,-.2,2.6)
    oval(c,x-r*.16,y-r*.19,r*.76,r*.69,paper,null,-.4)
  }
  if(daydream){
    c.save()
    c.translate(99,-181+rise)
    c.beginPath()
    c.moveTo(-18,12)
    c.bezierCurveTo(-42,8,-32,-14,-16,-12)
    c.bezierCurveTo(-11,-32,14,-31,18,-11)
    c.bezierCurveTo(39,-12,37,12,22,12)
    c.closePath()
    fill(c,'#fff6d9',ink,3)
    shape(c,[-22,8,10,7,7,5,19,5,27,0,31,-6,30,3,22,10,-18,10],'#b2c9c3',null)
    line(c,'#fffef2',2.6,-14,-11,-9,-25,4,-23)
    star(c,0,-4,12+sin(4*t)*2,'#e7b45a')
    c.restore()
  }
}

function book(c,t){
  c.save()
  c.translate(12,-14+1.5*sin(t*2))
  c.rotate(-.08)
  shape(c,[-40,-32,-1,-20,35,-37,35,-1,-1,16,-40,4],'#994a35')
  shape(c,[-34,-35,-21,-32,-2,-24,30,-39,33,-6,15,1,-1,9,-34,0],paper,ink,3)
  shape(c,[-15,-28,-3,-23,12,-27,1,6,-9,4,-7,0],'#9984698c',null)
  line(c,'#796453',2,-1,-22,-3,-11,0,8)
  for(let j=0;j<3;j++)line(c,'#937c64',1.7,-29,-26+j*6,-23,-26+j*6,-9-j*2,-19+j*5)
  shape(c,[6,7,13,4,15,19,11,17,8,22],'#cd6541',ink,1.5)
  const turn=smooth(2,2.95,t%3.8)*PI
  const u=cos(turn),v=sin(turn)
  shape(c,[-1,-24,18*u,-34-7*v,29*u,-37-10*v,29*u,-7-8*v,14*u,-2-5*v,-1,8],
    u>0?'#fff9db':'#eee0b8','#80564a',2)
  for(let j=0;j<3;j++)line(c,'#77654d',1.5,5*u,-20+j*6-3*v,14*u,-25+j*6-6*v,(24-j*3)*u,-28+j*7-8*v)
  c.restore()
}

function snack(c,t){
  const cycle=t%4.6, lift=sin(PI*smooth(0,1.65,cycle))**3
  const x=47-lift*20,y=-27-lift*30
  c.save()
  c.translate(x,y)
  c.rotate(-lift*.25)
  c.beginPath()
  if(cycle<.82||cycle>4)c.arc(0,0,22,0,tau)
  else{
    c.arc(0,0,22,-1.5,3.38)
    c.quadraticCurveTo(-10,-1,-11,-12)
    c.quadraticCurveTo(1,-11,22*cos(-1.5),22*sin(-1.5))
  }
  fill(c,'#e6ad5b',ink,3.7)
  shape(c,[-18,6,-11,13,2,15,-1,12,12,9,18,1,18,-8,20,-2,18,8,8,18,0,20,-11,17],'#ac5e36',null)
  if(cycle<.82||cycle>4)line(c,'#ffe9a3',3,-17,-7,-13,-17,-1,-18)
  for(const [u,v] of [[10,-8],[-8,9],[2,2],[10,12]]){
    shape(c,[u-4,v,u,v-4,u+4,v-1,u+2,v+3,u-3,v+2],'#713f31',null)
  }
  c.restore()
  if(cycle>.82&&cycle<1.64){
    const s=(cycle-.82)/.82
    for(let i=0;i<3;i++)oval(c,22-13*s+i*13,-56+44*s*s+5*i,3,3,'#ffcc64',ink,0,1)
  }
  return [x+7,y+19]
}

// A one-shot hop peaks at the instant the branch releases its fruit. Keep
// these beats on elapsed time, independent of the resident's breathing phase.
const bites=[3.7,5.1,6.5]
const units=figureHeight/wildHeight
function harvestMotion(age){
  const at=age-harvest.pluck/1000
  const jump=max(0,1-(at/.55)**2)
  const crouch=smooth(-1.13,-.59,at)*(1-smooth(-.59,-.44,at))+
    smooth(.49,.66,at)*(1-smooth(.66,.97,at))
  const reach=smooth(-.83,-.08,at)*(1-smooth(.03,.78,at))
  let lift=0,chew=0,eaten=0
  for(const bite of bites){
    const u=age-bite
    lift+=smooth(-.48,0,u)*(1-smooth(.06,.58,u))
    chew+=sin(16*u)*smooth(0,.18,u)*(1-smooth(.55,1.03,u))
    if(u>=0)eaten++
  }
  return {jump,crouch,reach,lift,chew,eaten}
}

function pickFruit(c,w,age,motion,neckX,neckY,left,right,dark,bear){
  const {reach,lift,eaten}=motion
  const hold=smooth(2.3,3.1,age)*(1-smooth(6.7,7.32,age))
  left(neckX-37-15*reach+34*hold,neckY+41-26*reach-12*hold,-1)
  // At full extension the paw rests on the lower inside edge of the fruit.
  const hx=neckX+40+14*reach+9*sin(PI*reach)-12*lift
  const hy=neckY+46-55*reach-39*lift-5*hold
  right(hx,hy,-1)
  if(w.elapsed>=harvest.pluck&&eaten<bites.length){
    // At the apex the paw is at (77,-195) in figure coordinates. Roll
    // the fruit onto the palm during the descent, then turn it for each bite.
    const x=hx+(units*harvest.x-77)*reach-11*(1-reach)+(2-eaten*4)*lift
    const y=hy+(units*harvest.y+195)*reach-16*(1-reach)+(7-10*eaten)*lift
    c.save()
    c.translate(x,y)
    c.rotate((eaten?-.12:.59)*lift)
    drawFruit(c,w.fruit,0,0,units,eaten)
    c.restore()
    paw(c,dark,hx,hy,bear)
  }
  if(eaten){
    const f=(age-bites[eaten-1])/.52
    if(f<1)for(const i of [0,1,2]){
      const x=neckX+20+f*(22+i*8),y=neckY-12+48*f*f-i*4
      oval(c,x,y,3.6*(1-f),3.6*(1-f),'#ffe8a0',ink,0,1)
    }
  }
  const glint=sin(PI*smooth(6.86,8.23,age))
  if(glint>.01){
    star(c,77,neckY-57,15*glint,'#ffe375')
    star(c,92,neckY-38,8*glint)
  }
}

function blanket(c,t,color){
  c.save()
  c.scale(1,1+.045*sin(t*2.1))
  c.beginPath()
  c.moveTo(-64,-12)
  c.bezierCurveTo(-59,-58,-35,-57,-9,-50)
  c.quadraticCurveTo(21,-40,43,-44)
  c.quadraticCurveTo(56,-43,58,-16)
  c.bezierCurveTo(59,8,-72,10,-64,-12)
  fill(c,color,ink,4)
  shape(c,[-60,-10,-43,-8,-48,-14,-31,-10,-20,-13,-25,-9,19,-12,35,-15,27,-18,44,-18,47,-37,
    51,-32,56,-16,53,-10,41,-6,24,-3,-2,0,-33,0,-49,-3],'#20365060',null)
  shape(c,[-58,-18,-51,-37,-32,-46,-14,-45,6,-39,-21,-26,-19,-31,-49,-18,-47,-24],'#ffedd343',null)
  line(c,'#1933486b',6,-54,-37,-13,-21,48,-30)
  line(c,paper,8,-52,-41,-12,-24,46,-34)
  line(c,'#fffce8',2,-50,-44,-34,-37,-20,-36)
  line(c,'#254258ae',1.8,-54,-13,-45,-11,-39,-11)
  line(c,'#254258ae',1.8,35,-19,43,-19,49,-22)
  star(c,0,-16,8)
  c.restore()
}
function snores(c,t){
  for(let i=0;i<2;i++){
    const f=(t*.39+i*.5)%1
    const x=65+f*24,y=-104-f*78
    c.save()
    c.globalAlpha*=sin(PI*f)
    c.translate(x,y)
    c.rotate(.16*sin(t*2))
    const r=4+6*f
    for(const [a,b] of [[ink,7],[paper,3.6]]){
      line(c,a,b,-r,-r,r,-r)
      line(c,a,b,r,-r,-r,r)
      line(c,a,b,-r,r,r,r)
    }
    c.restore()
  }
}

function workChair(c){
  for(const x of [-38,18]){
    line(c,ink,12,x,-24,x-2,4)
    line(c,'#bd8154',6,x,-24,x-2,4)
  }
  shape(c,[-50,-20,-56,-79,-42,-85,-20,-78,-15,-19],'#a56540')
  line(c,'#f2c781',5,-51,-74,-46,-41)
  oval(c,-10,-18,40,13,'#a56742',ink)
  oval(c,-10,-24,39,13,'#dbab60',ink)
  oval(c,-10,-27,32,9,'#92ac6b',ink,0,2)
}
function chair(c){
  shape(c,[-69,-89,-28,-90,25,-17,-31,-16],'#c96546')
  for(let i=0;i<2;i++)line(c,paper,8,-57+i*16,-85,-21+i*20,-18)
  shape(c,[-41,-34,-20,-29,10,-35,23,-18,-29,-18],'#49394270',null)
  for(const [x,y,u,v] of [[-65,-85,-15,1],[-54,1,37,-40],[-37,-20,41,-21]]){
    line(c,ink,11,x,y,u,v)
    line(c,'#bc8253',5,x,y,u,v)
    line(c,'#f3ca86',2,x,y-1,(x+u)/2,(y+v)/2-1)
  }
}
function drink(c,t){
  c.save()
  c.translate(49,-49+sin(t*1.8)*1.4)
  line(c,ink,5,0,-5,5,-30,15,-34)
  shape(c,[-16,-18,14,-18,10,9,-9,9],paper)
  line(c,'#d76c3c',6,-9,-8,1,-5,9,-8)
  shape(c,[3,-16,12,-16,8,7,-7,7,1,4],'#36526947',null)
  line(c,'#fffce8',2.5,-10,-15,-7,-2)
  oval(c,-11,-20,8,8,'#ecb54b',ink,0,2.6)
  line(c,paper,1.8,-16,-22,-14,-26,-10,-25)
  c.restore()
}

// A stoneware cup with a little swirl of milk. Keep the steam drifting
// upward as the Wildling tips the cup for a sip.
function coffee(c,t,x,y,sip){
  c.save()
  c.translate(x,y)
  for(const i of [-1,1]){
    const f=(t*.63+i*.25+1)%1
    c.save()
    c.globalAlpha*=.87*sin(PI*f)*(1-sip)
    const u=i*7+sin(t*4+i)*3,v=-16-f*38
    line(c,'#fff9df',4,u,v,u+7*i,v-8,u,v-15)
    c.restore()
  }
  c.rotate(-.32*sip)
  oval(c,21,0,11,10,paper,ink,0,3)
  oval(c,22,0,5,4,'#8c5441',ink,0,2)
  c.beginPath()
  c.moveTo(-22,-12)
  c.bezierCurveTo(-21,4,-19,18,0,18)
  c.bezierCurveTo(19,18,21,4,22,-12)
  c.closePath()
  fill(c,'#f9dc8b',ink)
  shape(c,[13,-7,19,-9,16,7,9,14,-3,15,5,9],'#cd764a',null)
  line(c,paper,4,-16,-5,-15,4,-12,6)
  oval(c,0,-12,21,7,paper,ink,0,3)
  oval(c,0,-11,17,4,'#8a4529')
  line(c,paper,2.4,-7,-10,-3,-15,7,-11)
  c.restore()
}

function tackle(c,t){
  // The float comes out of its compartment, then returns to the tray.
  const lift=sin(PI*smooth(.35,3.4,t%4.6))**2
  const x=31+18*lift,y=-13-37*lift
  shape(c,[9,-7,2,-33,72,-39,81,-12],'#6d9f9a')
  shape(c,[12,-12,8,-29,68,-34,75,-17],'#42717b',ink,2)
  shape(c,[-18,-4,13,-17,81,-17,55,-2,55,15,-18,10],'#e9854b')
  shape(c,[55,-2,81,-17,81,4,55,15],'#ad4c38')
  shape(c,[-18,-4,13,-17,81,-17,55,-2],'#fee3a5',ink,3)
  line(c,ink,3,11,-4,35,-16)
  shape(c,[15,-3,25,-3,24,7,15,7],paper,ink,2.4)
  oval(c,0,-11,10,7,'#71afaa',ink,0,3)
  oval(c,0,-11,4,3,paper,ink,0,2)
  line(c,ink,2,x,y+9,70,-8+lift*5,49,-13)
  line(c,ink,4,x,y-15,x,y+13)
  oval(c,x,y,10,12,'#f15c39',ink,0,3)
  oval(c,x,y+4,9,5,paper)
  oval(c,x-3,y-6,2.6,2.6,paper)
  return [x-9,y-5]
}

function wake(c,t,away){
  oval(c,-16,0,77,16,'#14586d66')
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const f=(t*1.1+i/3)%1
      c.save()
      c.globalAlpha*=1-f
      const x=(away?-.38:-1)*(42+90*f),y=(away?57*f:0)+side*(8+19*f)
      line(c,'#e8fffa',4,x+21,y-side*4,x-5,y+side*4,x-23,y)
      oval(c,x-32,y+side*2,4,2,'#b8f7e5')
      c.restore()
    }
    const splash=(t*1.1+(side+1)*.25)%1
    const arc=sin(PI*splash)
    oval(c,side*(45+25*splash),-3-23*arc,4*arc,6*arc,'#e2fff7')
  }
}
function ripples(c,t){
  oval(c,0,0,66,15,'#18526358')
  for(const phase of [0,.5]){
    const f=(t*.39+phase)%1
    c.save()
    c.globalAlpha*=.86*(1-f)
    c.beginPath()
    c.ellipse(0,0,51+54*f,10+16*f,0,.85*f,5.4+.85*f)
    c.strokeStyle='#e5fff2'
    c.lineWidth=3.7
    c.stroke()
    c.restore()
  }
  for(const side of [-1,1]){
    const f=(t*.76+side*.25+1)%1
    oval(c,side*(65+f*11),-6-22*f,4*sin(PI*f),5*sin(PI*f),'#d8fff287','#e5fff2',0,2)
  }
}

// A low writing table with tapered feet. Its far edge lines up with the
// back hinge of the laptop, so the lid can still open on arrival.
function desk(c){
  for(const [x,y] of [[4,-15],[99,-32],[72,-12]]){
    shape(c,[x-7,y,x+6,y,x+4,y+31,x-5,y+31],'#a45435',ink,3)
    line(c,'#eca758',2.4,x-3,y+12,x-3,y+28)
  }
  shape(c,[-12,-29,113,-41,113,-28,72,-4,-12,-15],'#a45835')
  shape(c,[-12,-29,31,-53,113,-41,72,-17],'#f3ba6c')
  line(c,'#ffde8b',3,-6,-29,23,-26,69,-20)
  line(c,'#7a412a',3,71,-17,71,-6)
  line(c,'#dc864e',2,0,-20,22,-18,36,-15)
  oval(c,55,-13,3,2,'#fff1b3',ink,0,1.8)
}

// The rod springs back on a nibble. Keep the bobber down in the shallows.
function fishing(c,t){
  const cycle=t%6.4
  const tip=sin(PI*smooth(3.7,4.6,cycle))**3
  const x=181+4*sin(t),y=204+5*sin(t*3)+13*tip
  const u=159+16*tip,v=-95+55*tip+3*sin(t)
  line(c,ink,6,27,-30,97,-128+19*tip,u,v)
  line(c,'#f2c576',2.8,27,-30,97,-128+19*tip,u,v)
  line(c,'#193348ca',3.8,u,v,x+10,36,x,y)
  line(c,paper,2,u,v,x+10,36,x,y)
  oval(c,42,-49,8,8,'#d87b4c',ink,0,3)
  oval(c,40,-51,3,2,paper,null,-.6)
  for(const phase of [0,.5]){
    const f=(t*.72+phase)%1
    c.save()
    c.globalAlpha*=.85*(1-f)
    c.beginPath()
    c.ellipse(x,y,14+23*f,5+8*f,-.05,.4+f,4.6+f)
    c.strokeStyle='#eaffea';c.lineWidth=2.7;c.stroke()
    line(c,'#edffe6',2,x+11+19*f,y-2,x+13+23*f,y+1,x+9+19*f,y+4)
    c.restore()
  }
  oval(c,x+4,y+3,10,3,'#21485659')
  oval(c,x,y-6,8,12,'#e95135',ink,0,3)
  oval(c,x-2,y-11,2,3,paper,null,.55)
  oval(c,x,y-1,7,5,paper)
}
function confetti(c,t){
  for(let i=0;i<12;i++){
    const f=(t-.14-(i%3)*.07)/1.69
    if(f<=0||f>=1)continue
    const side=i%2===1?1:-1
    const x=side*(68+((i*13)%52+27)*f)
    const y=-111-(122+33*cos(i*3.42))*4*f*(1-f)+89*f
    c.save()
    c.globalAlpha*=1-smooth(.6,1,f)
    if(i%3===0)star(c,x,y,12+sin(f*9)*4,'#ffe550')
    else{
      c.translate(x,y);c.rotate(i*3+f*10)
      line(c,['#f25958','#00ceaa','#ffc94d','#5b97ff'][i%4],6,-3,-4,3,4)
    }
    c.restore()
  }
}

// Draw one rig at any resolution. elapsed belongs to the shared simulation
// clock, so a tab opened mid-stride or mid-celebration joins the same beat.
export function drawWildling(c,w,x,y,height=wildHeight){
  const {team,index,pose,elapsed=0,seed=0}=w
  const dark=team==='codex'?'#193448':'#402e39'
  const bear=index%5===3
  const age=max(0,elapsed)/1000,t=age+(seed%113)*.179
  const work=pose==='sitCode'||pose==='sitThink'||pose==='bellyCode'||pose==='bellyThink'
  const think=pose==='sitThink'||pose==='bellyThink'
  const seating=w.seating!==undefined
  const seat=seating?smooth(0,1,w.seating):work?smooth(0,.37,age):1
  const belly=pose==='bellyCode'||pose==='bellyThink'
  const atDesk=work&&!belly&&w.desk
  const soak=pose==='soak',dangle=pose==='dangle',chat=pose==='chat'
  const swim=pose==='swim',tread=pose==='tread',wet=swim||tread||soak
  const depth=swim?smooth(0,1,w.immersion??1):1
  const stroke=t*tau*(swim?1.1:.6)
  const sip=pose==='coffee'?sin(PI*smooth(.55,2.85,t%5))**2:0
  const talk=chat?sin(PI*smooth(0,2.7,t%4))**2:0
  const nap=pose==='sleep',curl=pose==='curl',chairPose=pose==='lounge'
  const deckChair=w.seat==='beachChair',sunbed=w.seat==='beachBed'
  const moving=pose==='run'||pose==='walk',run=pose==='run'
  const striding=moving&&!seating
  const speed=t*(run?16:10)
  const stride=sin(speed),breath=sin(t*2.18)
  const cheer=pose==='cheer'
  const picking=pose==='harvest'?harvestMotion(age):null
  const jack=pose==='jacks'
  const stretch=pose==='stretch'
  const spring=cheer?max(0,sin(age*7.4-.75))*max(0,1-age*.31):0
  const open=jack?.5-.5*cos(t*5.7):0
  const reach=stretch?.5-.5*cos(t*1.48):0
  const lift=picking?107*picking.jump:cheer?60*spring:jack?abs(sin(t*5.7))*17:striding?abs(cos(speed))*(run?12:5):0
  const lean=stretch?sin(t*.74)*reach:0
  const standing=striding||cheer||stretch||jack||chat&&!seating||!!picking
  const sitting=standing?0:seat
  // On long shifts the body rolls between poses while the lid stays open.
  const sinceTurn=age-(w.postureStart||0)/1000
  const settle=work&&w.postureStart?smooth(0,.65,sinceTurn):1
  const prone=atDesk?0:seat*(belly?settle:1-settle)
  const lie=curl?1:prone
  let angle=striding?(run?.2:.07):-.34*lean
  let neckX=(striding?7:0)-lean*17
  const standingNeck=headHeight-figureHeight
  let neckY=standingNeck*(1-sitting)-51*sitting+15*prone-lift+breath*1.4
  let tilt=.025*sin(t*2)
  let blink=(t%3.46<.14?1:0)
  let gaze=0
  if(picking){
    const {jump,crouch,reach,lift,chew}=picking
    angle=.28*jump+.12*crouch
    neckX=23*jump+4*crouch+5*lift
    neckY+=16*crouch-1.4*breath*jump+3.5*lift+2*chew
    tilt+=-.22*(1-smooth(2,2.73,age))-.21*jump+.14*lift+.07*chew
    gaze=-1+2*smooth(2,2.8,age)-smooth(6.6,7.3,age)
    if(lift>.86||abs(chew)>.57||(age>6.9&&age<7.75))blink=1
  }else if(work){
    neckX=5-19*prone
    tilt=think?-.11-.05*sin(t*2.1):.08+.022*sin(t*11)
    gaze=think?-1:1
    neckY+=think?sin(t*1.7)*2:sin(t*8)*1.2
    if(atDesk)neckY-=16*seat
    angle=prone*1.35
  }else if(nap){
    neckY=-38+breath*3;tilt=-.26;blink=1
  }else if(curl){
    neckX=17;neckY=-41+breath*2;tilt=.87+.08*sin(t*1.4);angle=1.37;blink=1
  }else if(chairPose){
    neckX=-18;neckY=-63+breath;angle=-.48;tilt=-.19;gaze=-.5
  }else if(pose==='dream'){
    gaze=-1;tilt=-.18+.12*sin(t*1.7)
  }else if(swim){
    neckX=9+3*sin(stroke)
    neckY=standingNeck*(1-depth)+(-24+4*cos(2*stroke))*depth
    angle=.07+depth*(.61+.09*sin(stroke))
    tilt=depth*(-.38+.09*cos(stroke))
    gaze=.4
  }else if(tread){
    neckY=-26+5*sin(stroke)
    tilt=.055*sin(stroke*.5)
  }else if(soak){
    neckY=-14+breath*3;tilt=-.09+.06*sin(t*1.1)
    if(sin(t*.85)>-.75)blink=1
  }else if(pose==='coffee'){
    tilt=.04-.2*sip;gaze=1-sip
    if(sip>.68)blink=1
  }else if(chat){
    neckX=4*talk;neckY+=4*talk*sin(t*9)
    tilt=.08*sin(t*2)+.06*talk*sin(t*7)
  }else if(dangle){
    tilt=-.12+.09*sin(t*1.6);neckY+=2*breath
    gaze=sin(t*.74)
  }else if(pose==='read'||pose==='snack'||pose==='tackle'){
    tilt=.08+.05*sin(t*2);gaze=1
  }else if(striding){
    tilt+=.025*stride
  }else if(cheer){
    tilt=.1*sin(age*11);gaze=-1
  }
  c.save()
  c.translate(x,y)
  c.scale((w.dir==='left'?-1:1)*height/figureHeight,height/figureHeight)
  // The seat supports the hips above the sand. On a sunbed the shoulders
  // rest against the pillow and the legs follow the diagonal mattress.
  if(deckChair)c.translate(0,-22*sitting)
  if(sunbed){
    c.translate((nap?18:14)*sitting,(nap?-48:-39)*sitting)
    c.rotate((nap?-.82:-.16)*sitting)
  }
  c.lineJoin='round'
  c.lineCap='round'
  if(picking&&w.showBranch){
    c.save()
    c.scale(units,units)
    drawBranch(c,w.fruit,elapsed)
    c.restore()
  }else if(picking&&w.fruitId!==undefined&&w.fruitId!==w.tree){
    // Catch a shaken fruit below the low branch with a shorter hop.
    c.translate(0,units*harvest.catchDrop*picking.jump)
  }
  if(work&&w.bringChair)workChair(c)
  if(chairPose&&!deckChair&&!sunbed)chair(c)
  if(dangle){
    shape(c,[-54,-12,41,-12,49,-1,49,6,-49,6,-49,-2],'#965437')
    shape(c,[-54,-12,41,-12,49,-1,-49,-1],'#d99453',ink,3)
    line(c,'#ffdf91',2,-44,-4,-22,-5,28,-4)
    line(c,'#73412b',2,10,-8,30,-9)
  }
  if(atDesk){
    line(c,ink,12,-19,-26,-22,-1)
    line(c,'#b27242',6,-19,-26,-22,-1)
    oval(c,-2,-26,34,10,'#c17548',ink)
  }
  if(wet){
    if(swim&&depth>.65)wake(c,t,w.away)
    else ripples(c,t)
    c.save()
    c.beginPath()
    c.moveTo(-90,-250)
    c.lineTo(-90,-8)
    c.quadraticCurveTo(0,16,90,-8)
    c.lineTo(90,-250)
    c.clip()
  }
  if((nap||curl)&&!sunbed){
    const px=nap?0:60
    oval(c,px,-16,72,24,'#ffedc5',ink)
    line(c,'#edbc96',3,px-49,-7,px-21,5,px+39,-6)
  }
  const coatLength=1+.14*(1-sitting)
  const hipX=neckX-32*coatLength*sin(angle),hipY=neckY+34*coatLength*cos(angle)
  for(const side of [-1,1]){
    const xx=hipX+side*11
    if(striding){
      const swing=side*stride
      const rise=max(0,side*cos(speed))*(run?24:14)
      // Keep the planted foot still on the ground in the stance phase.
      const fx=xx+swing*(run?25:15)-rise*.6,fy=-6-rise-lift*(run ? .5 : 0)
      leg(c,dark,xx,hipY,xx+8+swing*18,hipY+15-rise,fx,fy)
    }else if(depth<1){
      const foot=-6+depth*52-max(0,side*cos(speed))*13
      leg(c,dark,xx,hipY,xx+8+side*stride*16,hipY+15,xx+side*stride*14,foot)
    }else if(wet){
      continue
    }else if(dangle){
      const swing=side*sin(3.2*t)
      leg(c,dark,xx,hipY,xx+11+side*6,-2,xx+5+side*4+11*swing,18+7*swing)
    }else if(picking){
      const {jump,crouch}=picking
      const fx=side*(19+8*jump)
      leg(c,dark,xx,hipY,xx+side*7+13*(crouch+jump),hipY+10,
        fx,-6-lift-(side<0?17:6)*jump)
    }else if(standing){
      const fx=side*(19+28*open+12*reach+16*spring)
      leg(c,dark,xx,hipY,xx+side*7,hipY+10,fx,-6-lift)
    }else if(sunbed&&!moving){
      // The blanket covers both feet during a nap.
      if(!nap)leg(c,dark,xx,hipY,xx+13,7,39+side*10,18-side*8)
    }else if(lie>0){
      const kick=curl?0:9*sin(t*3.7+side)
      const dx=hipX-39*lie+side*9
      const foot=dx-10*lie+(1-lie)*(12+side*17)*sitting
      leg(c,dark,xx,hipY,dx,-3,foot,-6+side*3*(1-lie)*sitting-(curl?0:lie*(26+side*9+kick)))
    }else{
      const fx=xx+(12+side*15)*sitting+(chairPose?18:0)
      const fy=-6-(chairPose?10:0)+side*3*sitting
      leg(c,dark,xx,hipY,xx+side*7,-3,fx,fy)
    }
  }
  coat(c,w,neckX,neckY,angle,coatLength)
  const left=(fx,fy,bend=1)=>arm(c,dark,neckX-16,neckY+14,fx,fy,bend,bear)
  const right=(fx,fy,bend=1)=>arm(c,dark,neckX+17-16*lie,neckY+12-6*lie,fx,fy,bend,bear)
  if(moving){
    const swing=striding?stride*(run?16:11):0
    left(-34-swing,neckY+32-swing)
    right(48-swing,neckY+32+swing,-1)
  }
  c.save()
  c.translate(neckX+(curl?1:prone*12),neckY+prone*4)
  c.rotate(tilt+angle*(lie?0:.7))
  drawHead(c,team,index,{blink,gaze,away:(moving||swim)&&w.away})
  c.restore()
  if(standing&&!moving&&!chat&&!picking){
    const raised=cheer?smooth(0,.28,age)*(1-smooth(1.72,2.4,age)):jack?open:reach
    for(const side of [-1,1]){
      const theta=.42+1.72*raised+side*lean*.37
      const span=2*bone-(cheer?4:2)*(1-raised)
      const sx=neckX+side*16,sy=neckY+13
      arm(c,dark,sx,sy,sx+side*span*sin(theta),sy+span*cos(theta),-side,bear)
    }
  }
  if(work){
    const press=sin(t*18),typing=think?0:7*smooth(.7,.95,age)
    const rise=atDesk?26:deckChair?10:0
    if(atDesk)desk(c)
    c.save()
    c.translate(18+prone*10,-rise)
    laptop(c,t,age,think)
    c.restore()
    if(think&&age>.85){
      left(neckX-9,neckY-8+breath,-1)
      thoughts(c,t,false)
    }else left(14-8*prone,-12+typing*press-18*(1-seat)-rise)
    right(33-4*prone,-17-typing*press-20*(1-seat)-rise)
  }else if(picking){
    pickFruit(c,w,age,picking,neckX,neckY,left,right,dark,bear)
  }else if(chat){
    left(-40+7*breath,neckY+40-22*talk)
    right(51-talk*7*sin(t*8),neckY+37-talk*(49+7*breath),-1)
    if(talk>.2){
      for(const i of [-1,0,1]){
        const x=74,y=neckY-22+i*12
        line(c,ink,6,x,y,x+13*talk,y+i*7*talk)
        line(c,paper,3,x,y,x+13*talk,y+i*7*talk)
      }
    }
  }else if(wet){
    if(swim){
      // Alternate the forward reach and underwater pull on each side.
      const hand=(neckY+32)*(1-depth)-6*depth
      left(-34+depth*(20-35*cos(stroke)),hand-19*sin(stroke)*depth,-1)
      right(48+depth*(-13+33*cos(stroke)),hand+19*sin(stroke)*depth)
    }else if(tread){
      const sweep=46+11*sin(stroke*2)
      left(-sweep,-6+4*cos(stroke*2),-1)
      right(sweep,-6+4*cos(stroke*2))
    }else{
      left(-48,-4+breath*2,-1)
      right(48,-4-breath*2)
    }
    c.restore()
    line(c,'#dffff3',4,-58,-1+breath,0,10,57,-1-breath)
    line(c,'#dffff3',2,-29,11,-17,14,3,13)
  }else if(pose==='coffee'){
    const x=24-16*sip,y=-26-29*sip
    const gripX=x+23,gripY=y+3-7*sip
    left(15-21*sip,-12-25*sip)
    right(gripX,gripY)
    coffee(c,t,x,y,sip)
    paw(c,dark,gripX,gripY,bear)
  }else if(pose==='tackle'){
    left(-9,-10)
    right(...tackle(c,t),-1)
  }else if(dangle){
    left(-43,-4)
    right(41,-5,-1)
  }else if(pose==='fish'){
    fishing(c,t)
    left(22,-24)
    right(34,-36)
  }else if(pose==='read'){
    left(-24,-21)
    right(43,-27)
    book(c,t)
    paw(c,dark,-24,-21,bear)
    paw(c,dark,43,-27,bear)
  }else if(pose==='snack'){
    left(-34,-9)
    right(...snack(c,t))
  }else if(nap){
    if(sunbed){
      c.save()
      c.translate(0,24)
      c.scale(.86,1.5)
    }
    blanket(c,t,team==='codex'?'#38899c':'#ed7750')
    if(sunbed)c.restore()
    snores(c,t)
  }else if(curl){
    left(-5,-12)
    right(24,-12)
    snores(c,t)
  }else if(pose==='dream'){
    left(-38,-6)
    right(14,neckY-8)
    thoughts(c,t,true)
  }else if(chairPose){
    left(-48,-23)
    drink(c,t)
    right(40,-40)
  }else if(cheer)confetti(c,age)
  c.restore()
}

// The rocks and shrubs in this part of the map all cast broken-edged
// blue-green shadows toward the lower right, independent of facing.
let shadePath
function groundShadow(c,x,y,wide,dir){
  shadePath??=new Path2D('M-18 -2Q-14 -6 -6 -6L-7 -7L7 -6Q16 -6 18 -3L22 -3L21 -2Q31 0 32 6L29 9L30 10Q25 14 17 12L15 14L4 12L5 11Q-7 10 -10 6L-14 6L-13 4Q-21 2 -18 -2Z')
  c.save()
  c.translate(x,y)
  c.scale(wildHeight/54,wildHeight/54)
  c.scale(wide?1.18:.93,wide?.78:1)
  c.fillStyle='#1939494f'
  c.fill(shadePath)
  oval(c,-dir,0,wide?18:13,4,'#142f4560',null,.08)
  c.restore()
}

// The ground shadow follows the pose but always falls away from the light.
// Flatten the silhouette about the feet without flipping it with the walk.
function castShadow(c,image,x,y,size,foot,{lean,reach,strength}){
  c.save()
  c.translate(x,y)
  c.transform(1,0,-lean*reach,-reach,0,0)
  c.drawImage(image,-size/2,-foot,size,size)
  c.setTransform(1,0,0,1,0,0)
  c.globalCompositeOperation='source-in'
  c.fillStyle='rgba(25,57,73,'+strength*.76+')'
  c.fillRect(0,0,size,size)
  c.restore()
  oval(c,x,y,15,4,'#142f4560',null,.08)
}

function maskSprite(c,{shade,cover,strength},size){
  c.save()
  if(shade){
    c.globalCompositeOperation='source-atop'
    c.globalAlpha=strength
    c.drawImage(shade,0,0,size,size)
    c.globalAlpha=1
  }
  if(cover){
    c.globalCompositeOperation='destination-out'
    c.drawImage(cover,0,0,size,size)
  }
  c.restore()
}

// Cache the unlit animation separately. Two walks can share a frame but
// have different shade and cover, even between animation ticks.
export function createCast(){
  const tiles=new Map()
  let ground
  // Leave room above the head for confetti and below the feet for the float.
  const size=Math.ceil(wildHeight*3)
  const anchor=size/2
  const supersample=2
  return function drawCast(c,people,view,sky,selected,depth){
    const visible=[]
    for(const person of people){
      const {x,y,pose,dir,index,team,elapsed,away}=person
      // Use the empty space below the feet for extra headroom during the hop.
      const foot=pose==='harvest'?anchor+20:anchor
      if(x<view.x-anchor||x>view.x+view.width+anchor||y<view.y-anchor||y>view.y+view.height+foot)continue
      const key=team+index
      let tile=tiles.get(key)
      if(!tile){
        const canvas=new OffscreenCanvas(size*supersample,size*supersample)
        const ctx=canvas.getContext('2d')
        ctx.scale(supersample,supersample)
        tile={ctx,canvas}
        tiles.set(key,tile)
      }
      const rate=pose==='run'||pose==='walk'||pose==='swim'||pose==='cheer'||pose==='harvest'?30:15
      const frame=Math.floor(elapsed*rate/1000)
      if(frame!==tile.frame||pose!==tile.pose||dir!==tile.dir||away!==tile.away||person.immersion!==tile.immersion||
        person.seating!==tile.seating||person.seat!==tile.seat||person.desk!==tile.desk||person.bringChair!==tile.bringChair||
        person.fruit!==tile.fruit||person.fruitId!==tile.fruitId){
        tile.ctx.clearRect(0,0,size,size)
        drawWildling(tile.ctx,{...person,elapsed:frame*1000/rate},anchor,foot)
        tile.immersion=person.immersion
        Object.assign(tile,{frame,pose,dir,away,seating:person.seating,seat:person.seat,desk:person.desk,bringChair:person.bringChair,fruit:person.fruit,fruitId:person.fruitId})
      }
      const wide=pose==='curl'||pose.startsWith('belly')||pose==='sleep'
      const dx=dir==='left'?-1:1
      const left=x-anchor,top=y-foot
      const effects=depth?.(person,left,top,size)
      if(depth){
        ground??=new OffscreenCanvas(size,size).getContext('2d')
        ground.setTransform(1,0,0,1,-left,-top)
        ground.clearRect(left,top,size,size)
      }
      const floor=depth?ground:c
      if(pose!=='soak'&&pose!=='dangle'&&pose!=='swim'&&pose!=='tread'){
        if(depth)castShadow(floor,tile.canvas,x,y,size,foot,effects)
        else groundShadow(floor,x,y,wide,dx)
      }
      if(person===selected){
        oval(floor,x,y,wildHeight*.75,wildHeight*.3,'#fff4b352','#111a38a0',0,4)
        floor.strokeStyle='#fff5ce'
        floor.lineWidth=2
        floor.stroke()
      }
      if(person.desk&&(pose==='sitCode'||pose==='sitThink')){
        oval(floor,x+dx*18,y+4,23,6,'#17344c44')
      }
      if(depth){
        ground.setTransform(1,0,0,1,0,0)
        if(effects.cover)maskSprite(ground,{cover:effects.cover},size)
        c.drawImage(ground.canvas,left,top,size,size)
      }
      let image=tile.canvas
      if(effects?.cover||effects?.shade){
        tile.scene??=new OffscreenCanvas(image.width,image.height).getContext('2d')
        const scene=tile.scene
        scene.clearRect(0,0,image.width,image.height)
        scene.drawImage(image,0,0)
        maskSprite(scene,effects,image.width)
        image=scene.canvas
      }
      visible.push({image,x:left,y:top})
    }
    if(tiles.size>people.length){
      const keep=new Set(people.map(w=>w.team+w.index))
      for(const k of tiles.keys())if(!keep.has(k))tiles.delete(k)
    }
    function paint(alpha){
      c.save()
      c.globalAlpha=alpha
      for(const {image,x,y} of visible)c.drawImage(image,x,y,size,size)
      c.restore()
    }
    paint(1)
    return ()=>paint(.22+sky.night*.36)
  }
}
