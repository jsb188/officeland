// Build the eaves in the original painting's coordinate system. Keep the
// same shingle pitch on the corner pavilions, long wings and lobby.
import {greenhouse} from './villa-glass.mjs'
import {villaPoint,courtPoint,deckLights,porchLights,skylights} from '../extension/mansion.js'

function shade(c,x,y,blur,color='#10283f83'){
  c.shadowColor=color
  c.shadowBlur=blur
  c.shadowOffsetX=x
  c.shadowOffsetY=y
}

// Twelve loose, hand-painted slates. Reduce each once for the build, so
// the pencil marks survive the final rotation and sampling at map size.
function slatesFrom(sheet,surface){
  return [
    [38,96,311,260],[383,96,315,258],[747,97,309,259],[1100,92,311,264],
    [31,427,319,260],[382,427,322,263],[742,425,321,259],[1100,426,314,259],
    [27,757,318,266],[385,753,320,267],[737,757,324,263],[1098,754,324,265],
  ].map(crop=>{
    const tile=surface(93,82)
    tile.drawImage(sheet,...crop,0,0,93,82)
    return tile.canvas
  })
}

// Lay the slates from the eave up. The café's average shingle covers
// 29 × 27 map pixels. Keep that pitch, but give each course a little
// droop and vary the tilt, overlap and exposed lip of individual slates.
function slateField(c,tiles,surface,l,t,r,b,seed,hip){
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const jitter=amount=>(2*random()-1)*amount
  const w=r-l,h=b-t,pad=9
  const field=surface((w+pad*2)*2,(h+pad*2)*2)
  field.scale(2,2)
  field.translate(pad,pad)
  // Deep shade shows only in the triangular gaps between chipped edges.
  field.fillStyle='#293e54'
  field.fillRect(6,6,w-12,h-12)
  const rows=Math.round(h/32.2),step=h/rows
  const sag=6+random()*6,phase=random()*Math.PI*2
  for(let row=rows-1;row>=0;row--){
    const y=(row+1)*step
    const columns=Math.round(w/35+jitter(.68))
    const slope=jitter(7),bow=sag+jitter(3)
    let start=jitter(3)
    for(let i=0;i<columns;i++){
      const end=i===columns-1?w+jitter(3):(i+1)*w/columns+jitter(5)
      const x=(start+end)/2,u=x/w
      const lean=jitter(.105)+.064*(1-2*u)
      const lip=y+4*bow*u*(1-u)-sag*.63+slope*(u-.5)+2*Math.sin(phase+u*9+row*.46)+jitter(2.4)
      const height=row===0?lip+3-4*bow*u*(1-u)-jitter(2):step*1.36+jitter(2)
      const tile=tiles[Math.floor(random()*tiles.length)]
      const width=end-start+(row===0?14:11)
      field.save()
      field.translate(x,lip)
      field.rotate(lean)
      const mirror=random()<.5?-1:1
      const shear=i===columns-1?-.09:.1
      field.transform(mirror,0,shear+jitter(.105),1,0,0)
      shade(field,0,2.3,1.5,'#101d32ad')
      field.drawImage(tile,-width/2,-height,width,height)
      field.restore()
      start=end
    }
  }
  field.globalCompositeOperation='source-atop'
  if(hip){
    for(const side of [0,w]){
      field.beginPath()
      field.moveTo(side,0)
      field.lineTo(w/2,h/2)
      field.lineTo(side,h)
      field.fillStyle=side?'#071d4347':'#a7c4cc22'
      field.fill()
    }
  }
  const light=field.createLinearGradient(0,0,0,h)
  light.addColorStop(0,'#a3cfdb17')
  light.addColorStop(.46,'#13264608')
  light.addColorStop(.54,'#081c3938')
  light.addColorStop(.92,'#13284903')
  light.addColorStop(1,'#03163331')
  field.fillStyle=light
  field.fillRect(-pad,-pad,w+pad*2,h+pad*2)
  c.save()
  shade(c,0,1,2,'#091d39ed')
  c.drawImage(field.canvas,l-pad,t-pad,w+pad*2,h+pad*2)
  c.restore()
}

// A slight dip in the long ridges and staggered joints between the caps.
// The endpoints still meet on the center of each hip.
function ridge(c,slates,x,y,u,v){
  const length=Math.hypot(u-x,v-y)
  c.save()
  c.translate(x,y)
  c.rotate(Math.atan2(v-y,u-x))
  const n=Math.max(1,Math.round((length-38)/40))
  const phase=x*.29+y*.36
  const bend=Math.min(6,length*.021)*Math.cos(phase)
  function section(sx,w,start,end){
    const middle=(start+end)*.5/length,dy=4*bend*middle*(1-middle)
    const height=48+2*Math.sin(phase+start)
    c.save()
    c.translate((start+end)/2,dy)
    c.rotate(4*bend*(1-2*middle)/length+.027*Math.sin(phase+end))
    c.drawImage(slates,sx,654,w,64,(start-end)/2-1,-height/2,end-start+2,height)
    c.restore()
  }
  section(27,51,-17,23)
  let start=22
  for(let i=0;i<n;i++){
    const end=i===n-1?length-17:22+(length-39)*(i+1)/n+5*Math.sin(phase+i*2.4)
    section(80+(i%6)*54,56,start,end)
    start=end
  }
  section(445,63,start-1,length+28)
  c.restore()
}

function roofs(c,villa,slates,tiles,surface){
  // Lift individual painted features at their original size. Cut out the
  // irregular silhouettes before casting a single shadow on the slates.
  function place(dx,dy,points){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
    const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t
    const art=surface(w,h)
    art.translate(-l,-t)
    art.beginPath()
    for(const [x,y] of points)art.lineTo(x,y)
    art.closePath()
    art.clip()
    art.drawImage(villa,0,0)
    c.drawImage(art.canvas,l+dx,t+dy)
  }
  function rect(l,t,r,b,dx=0,dy=0){
    c.drawImage(villa,l,t,r-l,b-t,l+dx,t+dy,r-l,b-t)
  }
  const field=(...box)=>slateField(c,tiles,surface,...box)
  const cap=(...ends)=>ridge(c,slates,...ends)
  const shadow=()=>shade(c,5,8,3,'#0a1b36a1')
  c.save()
  // Assemble the two long side roofs, including the western lookout.
  field(-50,265,295,796,93)
  field(1048,265,1396,796,662)
  shadow()
  cap(122,303,122,760)
  cap(1222,303,1222,760)
  rect(206,341,266,421,-30)
  rect(82,665,141,745,-86)
  rect(206,660,267,741,-30)
  rect(1089,329,1145,393,21)
  rect(1089,675,1147,737,21)
  for(const {u,v} of skylights)c.drawImage(slates,350,804,126,125,u-31.5,v-31,63,62.5)
  c.save()
  c.shadowColor='transparent'
  field(-57,442,306,641,490)
  c.restore()
  for(const [x,y] of [[-46,453],[292,453],[-46,627],[292,627]])cap(122,544,x,y)
  cap(-44,544,291,544)
  place(-56,0,[[137,526],[159,501],[196,501],[220,526],[220,565],[196,585],[159,585],[137,566]])
  greenhouse(c,villa)

  // The north and south ridgelines bisect their respective depths.
  field(295,-34,1049,304,57)
  field(291,785,1051,1117,373)
  cap(312,135,1028,135)
  cap(302,951,1043,951)
  function dormer(x,y,dx,dy){
    place(dx,dy,[[x-10,y],[x+10,y],[x+11,y+23],[x+43,y+65],[x+43,y+88],[x+32,y+81],
      [x+32,y+109],[x-32,y+109],[x-32,y+81],[x-43,y+88],[x-43,y+65],[x-11,y+23]])
  }
  for(const x of [380,464,884,965]){
    // The white-flowered gable is the one unobstructed by the old leaves.
    dormer(464,165,x-464,-42)
    if(x===380||x===884)rect(351,253,411,276,x-380,-42)
  }
  function chimney(x,y,dx,dy){
    place(dx,dy,[[x+11,y],[x+60,y],[x+73,y+11],[x+73,y+65],[x+69,y+77],
      [x+69,y+98],[x+58,y+106],[x+11,y+106],[x+3,y+98],[x+3,y+77],[x,y+69],[x,y+11]])
  }
  // The northern cupola and the single remaining wheel window.
  const cupola=surface(272,272)
  cupola.beginPath()
  cupola.arc(136,136,134,0,Math.PI*2)
  cupola.clip()
  slateField(cupola,tiles,surface,0,0,272,272,645,true)
  cupola.strokeStyle='#17253a'
  cupola.lineWidth=6
  cupola.stroke()
  c.drawImage(cupola.canvas,538,-1)
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4
    cap(674,135,674+133*Math.cos(a),135+133*Math.sin(a))
  }
  place(1,-42,[[627,156],[654,132],[693,132],[720,156],[720,196],[692,222],[652,222],[627,196]])
  place(0,47,[[899,830],[918,811],[949,811],[968,831],[968,859],[949,879],[918,879],[899,858]])

  // Four pavilions. Each pair of hips starts and ends on opposite
  // corners of the new field, so its crossing is the exact midpoint.
  function pavilion(l,t,r,b,seed,leftInset=9,rightInset=9){
    field(l,t,r,b,seed,true)
    const slope=(b-t)/(r-l)
    cap(l+6,t+6*slope,r-rightInset,b-rightInset*slope)
    cap(r-6,t+6*slope,l+leftInset,b-leftInset*slope)
  }
  // Keep the rounded tips of the two inner hips clear of the courtyard deck.
  pavilion(-76,-60,330,312,354,9,26)
  pavilion(1009,-60,1420,312,754,26)
  pavilion(1009,761,1420,1136,156)
  function finial(x,y){
    c.save()
    c.beginPath()
    c.arc(x,y,16,0,Math.PI*2)
    c.clip()
    rect(172,136,205,169,x-188,y-152)
    c.restore()
  }
  rect(129,215,248,244,-61,-26)
  rect(1109,946,1227,975,47,53)
  finial(127,126)
  finial(1215,949)
  finial(1215,126)

  field(-76,761,331,1136,615,true)
  for(const [x,y,u,v] of [[-69,766,67,949],[324,766,187,949],[67,949,-66,1129],[187,949,321,1129]])cap(x,y,u,v)
  cap(-67,949,321,949)
  chimney(94,776,-57,44)
  rect(142,945,224,1002,-56,29)

  // Lobby roof. The sun, sleeping cat and both dormers travel together.
  field(484,749,862,1184,390)
  for(const [x,y,u,v] of [[502,764,625,966],[843,764,724,966],[625,966,494,1174],[724,966,852,1174]])cap(x,y,u,v)
  cap(497,966,846,966)
  c.save()
  c.beginPath()
  c.arc(674,966,51,0,Math.PI*2)
  c.clip()
  rect(621,874,727,977,0,40)
  c.restore()
  place(0,40,[[759,914],[769,904],[793,904],[802,922],[795,937],[768,939],[759,934]])
  chimney(346,70,0,-42)
  chimney(923,72,0,-42)
  for(const x of [376,446,897,972])dormer(x,889,0,41)
  dormer(609,956,0,40)
  dormer(742,956,0,40)
  c.restore()
}

export function extendRoof(villa,slates,shingles,surface,openCourt){
  const padX=116,padY=105
  const {x:left,y:top}=villaPoint(-padX,-padY)
  const end=villaPoint(1464,1225)
  const c=surface(padX+1464,padY+1225)
  c.translate(padX,padY)
  roofs(c,villa,slates,slatesFrom(shingles,surface),surface)
  openCourt(c)
  return {roof:c.canvas,left,top,width:end.x-left,height:end.y-top,padX,padY}
}

function lamps(c,oak,places){
  for(const {x,y} of places)c.drawImage(oak,1320,757,165,246,x-15,y-26,30,45)
}

// Four-board modules. Expose the finished lip facing the lawn.
function decking(c,oak,x,y,angle,length,depth){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  const bays=Math.ceil(length/(depth*4.3))
  const w=length/bays
  for(let i=0;i<bays;i++)c.drawImage(oak,38,767,946,229,w*i,-depth,w+1,depth)
  c.restore()
}

export function gardenDeck(c,oak,stairs){
  const {x,y}=courtPoint(0,0)
  c.save()
  c.translate(x,y)
  shade(c,3,5,3)
  decking(c,oak,-265,199,-Math.PI/2,401,63)
  decking(c,oak,269,-202,Math.PI/2,401,58)
  decking(c,oak,-323,-178,0,652,38)
  decking(c,oak,323,158,Math.PI,652,55)
  // Use the center of the side steps for the short flights from the
  // level oak galleries. The lowest tread faces the garden on each side.
  for(const [u,v,angle,w] of [[-267,11,-Math.PI/2,94],[267,11,Math.PI/2,94],
    [0,-178,0,94],[0,154,Math.PI,94]]){
    c.save()
    c.translate(u,v)
    c.rotate(angle)
    c.drawImage(stairs,182,781,406,135,-w/2,-11,w,26)
    c.restore()
  }
  for(const [u,v] of [[-262,-174],[266,-60],[263,-177],[-72,-175]]){
    c.drawImage(oak,1032,755,228,252,u-21,v-23,42,46)
  }
  c.restore()
  c.save()
  shade(c,3,4,3)
  lamps(c,oak,deckLights)
  c.restore()
}

export function verandas(c,oak,stairs){
  c.save()
  shade(c,4,6,3)
  // The source starts below the slate border. Repeat the top of the
  // first limestone course behind the eaves so the gold inlays stay
  // clear of the shingles, and the bottom tread stays on the path.
  function porch(x,y,sx,sy,w,h,size,depth){
    c.drawImage(stairs,sx,sy,w,18,x-size/2,y-10,size,11)
    c.drawImage(stairs,sx,sy,w,h,x-size/2,y,size,depth)
  }
  for(const [u,v,sx,sy,w,h,size,depth] of [
    [127,1136,38,683,692,243,158,66],
    [674,1184,20,147,1496,404,312,84],
    [1215,1136,806,683,692,243,158,66],
  ]){
    const {x,y}=villaPoint(u,v)
    porch(x,y,sx,sy,w,h,size,depth)
  }
  // The kitchen wall is 42 px north of the roof. The steps face
  // the back path and stay visible above both silhouettes.
  const {x,y}=villaPoint(674,-34)
  c.save()
  c.translate(x,y)
  c.rotate(Math.PI)
  shade(c,-3,-4,3)
  porch(0,0,38,683,692,243,144,81)
  c.restore()
  lamps(c,oak,porchLights)
  c.restore()
}
