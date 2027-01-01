// The branch, reaching paw and simulation use one handoff point and clock.
// Position in world pixels from the feet of a right-facing Wildling.
export const harvest={x:29,y:-67,catchDrop:23,pluck:2000,duration:8500}

const ink='#193348'
const fruit={
  apple:['#ef6040','#a93632','M0-17C-17-28-28-9-20 9Q-12 26 0 20C15 27 23 8 22-5Q20-24 0-17Z'],
  peach:['#ff9b78','#d65352','M-3-18C-21-22-31 3-13 15Q-2 20 3 22C32 10 25-24-3-18Z'],
  pear:['#f4cd4f','#c27528','M-2-24C-12-23-10-11-18-3C-31 17 0 29 16 17Q26 9 16-6C10-14 10-25-2-24Z'],
}
const paths=new Map()
// Cache a small palette so growing fruit doesn't need a new colour mix per frame.
function blend(from,to,u){
  return '#'+[1,3,5].map(i=>{
    const a=parseInt(from.slice(i,i+2),16),b=parseInt(to.slice(i,i+2),16)
    return Math.round(a+(b-a)*u).toString(16).padStart(2,'0')
  }).join('')
}
const colors={}
for(const [kind,[skin,shadow]] of Object.entries(fruit)){
  colors[kind]=Array.from({length:65},(_,i)=>[
    i<32?blend('#aaca4c','#f2d560',i/32):blend('#f2d560',skin,(i-32)/32),
    blend('#538547',shadow,i/64)
  ])
}
function mark(c,d,fill,stroke,width=3.6){
  if(!paths.has(d))paths.set(d,new Path2D(d))
  const path=paths.get(d)
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(path)}
}

// Both the fruit on the tree and the one in the character's paws share the
// same scale and silhouette. The pale scalloped edges appear after each bite.
export function drawFruit(c,kind,x,y,scale=1,bites=0,ripeness=1,flip=false){
  const [skin,shadow]=(colors[kind]??colors.apple)[Math.max(0,Math.min(64,Math.round(64*ripeness)))]
  const whole=(fruit[kind]??fruit.apple)[2]
  c.save()
  c.translate(x,y)
  c.scale((flip?-scale:scale)/3,scale/3)
  c.lineJoin=c.lineCap='round'
  if(!bites){
    mark(c,'M0-15Q-1-26-8-32',null,ink,5)
    mark(c,'M-2-25Q0-37 17-34Q11-19-2-25Z','#a8d652',ink,3)
    mark(c,whole,skin,ink)
    if(kind==='peach')mark(c,'M-3-17Q11-10 4 13Q16-10-3-17Z',shadow)
    mark(c,kind==='pear'?'M-14 2Q-9-3-8-9':'M-15-4Q-14-12-9-12',null,'#fff6ba',5)
  }else if(bites===1){
    mark(c,'M-19 5Q-11 6-10-3Q1 0 0-9Q12-9 10-18C32-12 18 29-1 20Q-16 23-19 5Z',skin,ink)
    mark(c,'M-17 7Q-10 8-9-1Q1 2 2-7Q11-6 12-16Q17 3-17 11Z','#ffedb0')
  }else{
    mark(c,'M-14 8Q-9 12-4 6Q2 12 7 4Q14 8 17-1Q24 12 9 18Q-6 26-14 8Z',skin,ink)
    mark(c,'M-10 11Q-6 12-4 8Q2 14 8 6Q15 10 17 4Q13 15-10 11Z','#ffedb0')
  }
  mark(c,'M-7 17L2 16L1 13L9 13L15 6L17 4Q13 20-7 17Z',shadow)
  c.restore()
}

// An abbreviated branch for the portrait and motion gallery. On the map
// the real tree supplies this part of the animation.
export function drawBranch(c,kind,elapsed){
  c.save()
  c.translate(harvest.x,harvest.y)
  c.lineCap=c.lineJoin='round'
  mark(c,'M-1-9Q7-15 16-15L36-25L37-21L17-13Q9-13-1-9Z','#b8844e',ink,1)
  mark(c,'M9-14Q9-24-3-24Q-2-16 9-14ZM16-13Q25-16 29-7Q19-5 16-13Z','#7cb15d',ink,1)
  mark(c,'M23-18Q30-20 31-29Q21-27 23-18Z','#a5c861',ink,1)
  if(elapsed<harvest.pluck)drawFruit(c,kind,0,0)
  c.restore()
}
