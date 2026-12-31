// The door openings use the same coordinates as the walk graph. Material
// samples are from the office paintings, so the new joinery matches them.
import {doors} from '../extension/site.js'

export function connectRooms(c,textures){
  const panel=(name,x,y,w,h,u,v,width=w,height=h)=>
    c.drawImage(textures[name],x,y,w,h,u,v,width,height)
  function shade(x,y,w,h,colors,vertical=false){
    const ramp=c.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0))
    for(const [k,color] of colors)ramp.addColorStop(k,color)
    c.fillStyle=ramp
    c.fillRect(x,y,w,h)
  }

  // Small bound runners span the parquet seams, between the existing posts.
  for(const [x,y] of [doors.west,doors.east]){
    c.save()
    c.translate(x,y)
    c.shadowColor='#2d1809aa';c.shadowOffsetY=2;c.shadowBlur=5
    panel('studio',622,876,111,72,-46,-22,92,44)
    c.shadowColor='transparent'
    shade(-46,-22,92,44,[[0,'#fff7d101'],[.53,'#4827164a'],[1,'#ffe28b03']])
    c.restore()
  }

  // A sunroom connects the café to reception. The doorway edges remain
  // open, with the window seat at the back and planted stone sill in front.
  const [left,y]=doors.galleryLeft,x=left-26,width=doors.galleryRight[0]+21-x
  c.save()
  c.translate(x,y)
  c.shadowColor='#191f18b5';c.shadowBlur=21;c.shadowOffsetY=13
  c.fillStyle='#5d503a'
  c.fillRect(2,-224,width-4,335)
  c.shadowColor='transparent'
  panel('gym',651,305,286,198,0,-74,width,169)
  // Daylight through the arched transoms.
  shade(0,-70,width,160,[[0,'#51341d70'],[.35,'#ffe6a01f'],[1,'#46331d49']],true)
  panel('library',204,481,475,151,54,-36,width-108,88)
  for(const u of [0,width-7]){
    // Edge binding on the change from ceramic tiles to parquet.
    panel('gym',679,335,91,16,u,-59,7,117)
    shade(u,-59,7,117,[[0,'#40290bd0'],[.24,'#ffd7818f'],[.85,'#8d5d1b8c'],[1,'#482709d4']])
  }
  c.save()
  c.beginPath();c.rect(0,-67,width,148);c.clip()
  c.transform(1,0,.76,1,0,0)
  for(let i=0;i<7;i++){
    for(let j=0;j<4;j++)shade(68+i*40,-65+j*31,36,27,[[0,'#ffefa337'],[1,'#ffeab847']],true)
  }
  c.restore()
  shade(0,-78,width,175,[[0,'#23180f5f'],[.15,'#26180000'],[.85,'#26180000'],[1,'#23180f65']])
  panel('library',288,57,427,225,0,-244,width,181)
  shade(0,-64,width,23,[[0,'#48321ac7'],[1,'#563a1400']],true)
  // Dress the existing doorway columns with ivy and lanterns. The caps
  // project past each post and the narrow front face recedes at the base.
  function post(cx,dy,height){
    c.save();c.translate(cx,dy)
    c.beginPath()
    for(const [u,v] of [[-15,0],[16,1],[18,19],[14,21],[13,height],[12,height+3],[-14,height],[-14,21],[-18,20]])
      c.lineTo(u,v)
    c.closePath();c.clip()
    panel('studio',763,800,40,124,-18,0,36,height)
    c.restore()
  }
  for(const u of [2,width-19]){
    panel('library',86,84,20,122,u,-226,18,194)
    panel('library',75,65,34,35,u-6,-250,30,28)
    post(u+9,-121,94)
  }
  // A planting strip above the stone sill has a soft edge against the
  // exterior garden. Keep the whole walking surface clear.
  c.save()
  c.beginPath()
  for(let i=0;i<=width;i++){
    c.lineTo(i,78+3*Math.sin(i*.2)+2*Math.sin(i*.7)+2*Math.cos(i*3))
  }
  c.lineTo(width,141)
  for(let i=width;i>=0;i--)c.lineTo(i,135+4*Math.sin(i*.33)+3*Math.cos(i*4))
  c.closePath();c.clip()
  panel('park',183,856,408,80,0,70,width,74)
  c.restore()
  for(const u of [14,width-13])post(u,38,101)
  c.restore()
}
