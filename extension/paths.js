// Painting annotations use a 768 x 512 local grid. Routes, targets and
// animation share these landmarks, independently of browser size.
import {location,doors} from './site.js'
export const at=(room,x,y)=>location(room,x*2,y*2)
const markers=new Map()
const edges=new Map()
function mark(id,room,x,y){
  markers.set(id,at(room,x,y))
  edges.set(id,[])
}
function link(a,b,points=[]){
  const path=[markers.get(a),...points,markers.get(b)]
  let length=0
  for(let i=1;i<path.length;i++)length+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
  edges.get(a).push({to:b,path,length})
  edges.get(b).push({to:a,path:path.slice().reverse(),length})
}
function inside(room,a,b,...points){
  link(a,b,points.map(([x,y])=>at(room,x,y)))
}
for(const r of ['codex','claude','library','board','lobby','gym','cafe'])mark(r,r,384,256)
mark('park','park',507,251)
mark('arch','park',235,259)
mark('west','studio',234,213)
mark('east','studio',555,282)
mark('north','studio',311,217)
mark('south','studio',344,329)
mark('sunroom','sunroom',384,269)
mark('landing','lobby',142,245)
inside('studio','west','north',[263,213],[292,219])
inside('studio','north','south',[312,269],[313,304])
inside('studio','south','east',[395,317],[453,284],[500,280])
inside('park','arch','park',[261,265],[303,249],[342,238],[375,235],[417,241],[462,257],[492,265])
// The same gates are used by the artist's path brush and the walking graph.
export const lanes=[]
function lane(a,ra,b,rb,exit,entry,from=[],to=[]){
  const p=at(ra,...exit),q=at(rb,...entry)
  lanes.push([p,q])
  link(a,b,[...from.map(pt=>at(ra,...pt)),p,q,...to.map(pt=>at(rb,...pt))])
}
// The work wings now share a wall. Their source paintings overlap at the
// jambs, so route through one common threshold instead of both outer edges.
link('library','west',[doors.west,at('studio',87,254),at('studio',101,213)])
link('east','board',[at('studio',555,222),at('studio',678,222),at('studio',686,252),doors.east])
lane('codex','codex','arch','park',[768,255],[0,255])
lane('park','park','claude','claude',[768,255],[0,255])
lane('codex','codex','library','library',[384,512],[384,0],[[342,279],[342,425],[384,431]])
lane('claude','claude','board','board',[384,512],[384,0],[[341,278],[341,411],[384,417]])
lane('park','park','north','studio',[384,512],[380,0],
  [[532,276],[548,307],[572,347],[566,384],[504,410],[438,427],[386,433]],[[376,60],[340,106],[291,162]])
lane('library','library','cafe','cafe',[384,512],[384,0])
lane('board','board','gym','gym',[384,512],[384,0])
lane('south','studio','lobby','lobby',[330,512],[384,0],[[331,414]])
link('cafe','sunroom',[doors.galleryLeft])
link('sunroom','landing',[doors.galleryRight])
inside('lobby','landing','lobby',[264,240])
lane('lobby','lobby','gym','gym',[768,241],[0,254],[[477,240],[494,157],[635,157],[682,180],[683,241]])
export const threshold=at('lobby',384,421)
export const entry=at('lobby',384,489)
const memo=new Map()
function pathBetween(start,end) {
  if(start===end)return [markers.get(start)]
  const key=start+'/'+end
  if(memo.has(key))return memo.get(key)
  const queue=new Set(markers.keys()),dist=new Map([[start,0]]),pred=new Map()
  while(queue.size){
    const next=[...queue].reduce((a,b)=>(dist.get(a)??Infinity)<(dist.get(b)??Infinity)?a:b)
    if(next===end)break
    queue.delete(next)
    for(const e of edges.get(next)){
      const d=dist.get(next)+e.length
      if(d<(dist.get(e.to)??Infinity)){
        dist.set(e.to,d)
        pred.set(e.to,{from:next,points:e.path.slice(1)})
      }
    }
  }
  const path=[]
  for(let k=end;k!==start;){
    const {from,points}=pred.get(k)
    path.unshift(...points)
    k=from
  }
  path.unshift(markers.get(start))
  memo.set(key,path)
  return path
}
const pillows={
  codex:[[155,115],[269,115],[388,115],[506,115],[623,115],[147,330],[267,330],[388,330],[509,330],[630,330]],
  claude:[[176,139],[278,139],[381,139],[483,139],[586,139],[176,314],[278,314],[381,314],[483,314],[586,314]]
}
export const bed=(team,i)=>at(team,...pillows[team][i])
// Chair centre, top of chair back and bounding rectangle of screen glass.
// Chairs are painted back over the seated figure after the hands and shirt.
const studio={
  codex:[[156,263,141,226,30,18],[166,177,152,142,29,17],[148,353,133,316,30,17]],
  claude:[[631,269,616,233,28,17],[621,184,602,147,28,17],[630,359,612,319,29,17]]
}
const wing={
  codex:[[307,187,293,147],[458,187,442,147],[166,187,150,147],[598,187,581,147],
    [307,380,290,337],[460,380,443,337],[162,380,145,337],[608,380,590,337]],
  claude:[[309,187,290,146],[464,187,446,146],[174,187,157,146],[602,187,583,146],
    [308,369,290,327],[465,369,447,327],[177,369,158,327],[601,369,583,327]]
}
const office=team=>team==='codex'?'library':'board'
export function station(team,i){
  if(i>=11)return null
  const room=i<3?'studio':office(team)
  const [x,y,u,v,w=34,h=19]=i<3?studio[team][i]:wing[team][i-3]
  return {room,x,y,chair:at(room,x,y),screen:[...at(room,u,v),w*2,h*2],width:i<3?44:50}
}
function overflow(team,i){
  // Visitors bring folding desks. Extend into neighbouring pavilions in
  // staggered rows when a single team has more than one extra shift.
  const k=i-11,slot=k%15,turn=Math.floor(k/15)
  const side=team==='codex'?-1:1
  let room,x,y
  if(slot<3){
    // Portable seats leave the reception counter and piano unobstructed.
    room='lobby'
    const west=[[317,198],[307,308],[235,302]]
    const east=[[450,196],[460,284],[460,349]]
    const pos=side<0?west:east
    x=pos[slot][0];y=pos[slot][1]
  }else if(slot<9){
    // Keep a central passage clear in the studies and dormitories.
    room=office(team)
    x=[215,555,126,644,304,466][slot-3];y=298
  }else{
    room=team;x=[220,525,145,600,295,450][slot-9];y=274
  }
  return {room,x:x+((turn*17)%53),y:y+(turn*19)%65}
}
export function desk(team,i){
  const s=station(team,i)
  if(s)return [s.chair[0],s.chair[1]+40]
  const {room,x,y}=overflow(team,i)
  return at(room,x,y)
}
// Each leisure route starts at a named junction and ends at a distinct
// resting place. Seating coordinates are at the feet, as for walkers.
const retreats={
  codex:[
    ['read','park','arch',[199,261],[149,244]],
    ['coffee','studio','west',[226,142],[228,109]],
    ['coffee','cafe','cafe',[296,248],[246,232]],
    ['read','studio','west',[224,302],[216,363]],
    ['think','lobby','landing',[219,226]],
    ['idle','park','park',[546,256],[605,227]],
    ['coffee','studio','south',[352,355],[321,391]],
    ['lift','gym','gym',[302,254],[245,229]],
    ['sit','park','park',[547,243],[538,207]],
    ['read','library','library',[531,261],[675,257],[674,210]]
  ],
  claude:[
    ['coffee','studio','east',[550,204],[560,147],[578,118]],
    ['lift','gym','gym',[391,298],[458,349],[537,353]],
    ['read','studio','east',[545,333],[515,380]],
    ['coffee','cafe','cafe',[392,218],[412,158]],
    ['sit','studio','east',[547,213],[520,191],[478,197]],
    ['idle','board','board',[653,256],[675,208]],
    ['think','studio','south',[366,331],[423,303]],
    ['idle','park','park',[527,278],[559,312]],
    ['read','sunroom','sunroom',[421,250]],
    ['lift','gym','gym',[377,231],[322,170]]
  ]
}
export function spot(team,i){
  const [pose,room,...tail]=retreats[team][i]
  return [...at(room,...tail.at(-1)),pose]
}
function endPoint(team,i,kind){
  if(kind==='door')return ['lobby',threshold,entry]
  if(kind==='bed'){
    const [x,y]=pillows[team][i]
    const aisle=x-(team==='codex'?42:38)
    return [team,at(team,aisle,256),at(team,aisle,y+21),bed(team,i)]
  }
  if(kind==='break'){
    const [,room,start,...tail]=retreats[team][i]
    return [start,...tail.map(p=>at(room,...p))]
  }
  const seat=desk(team,i),s=station(team,i)
  if(!s){
    const {room,x,y}=overflow(team,i)
    return [room,at(room,384,y),seat]
  }
  if(i<3){
    const left=team==='codex'
    return [left?'west':'east',at('studio',left?226:554,s.y+30),at('studio',s.x,s.y+30),seat]
  }
  if(i<7)return [s.room,at(s.room,s.x,252),seat]
  const aisle=s.x<235?94:s.x<380?236:s.x<550?533:679
  return [s.room,at(s.room,aisle,255),at(s.room,aisle,s.y+27),at(s.room,s.x,s.y+27),seat]
}
export function journey(team,i,from,to){
  const [a,...start]=endPoint(team,i,from),[b,...end]=endPoint(team,i,to)
  if(from===to)return [start.at(-1)]
  return [...start.reverse(),...pathBetween(a,b),...end]
}
export const destination=(team,i,kind)=>endPoint(team,i,kind).at(-1)
