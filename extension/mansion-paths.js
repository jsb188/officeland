import {rooms,roomPoint,roomAisle,outdoorWalks,indoorWalks,gardenStops,courtyard} from './mansion.js'
import {gardenSpurs,gardenVisit} from './garden-paths.js'

export {gardenStops}
export const mansionPaths=[...outdoorWalks,...indoorWalks,...gardenSpurs].map(points=>({points}))

export function gardenStop(w,slot,cycle){
  const round=(cycle+w.seed)&7
  if(slot===3){
    if(w.team==='codex'){
      // Their staggered rounds let both residents use the courtyard after a villa visit.
      if(w.index===2&&round%2===1)return courtyard
      if(w.index===9&&round%4===3)return courtyard
      if(w.index===8&&round%4===1)return gardenStops.clearing
    }else if(w.index===7&&round%4===1)return gardenStops.tree
  }
  // Maple spreads the circuit over three breaks on the way from the
  // study to the café, without swapping out a swim or a fishing trip.
  if(w.team==='claude'&&w.index===5){
    if(round===5&&slot===3)return gardenStops.west
    if(round===6&&slot===0)return gardenStops.back
    if(round===6&&slot===1)return gardenStops.east
  }
  if(slot===3)return gardenVisit(w,cycle)
}

// Each turn branches from a shared aisle to the sitting surface of a
// particular piece of furniture. Positions are measured in roomPoint units.
function room(id,pose,dir,...turns){
  const {name}=rooms.find(r=>r.id===id)
  const points=[roomAisle(id),...turns.map(([u,v])=>roomPoint(id,u,v))]
  mansionPaths.push({points})
  return {...points.at(-1),dir,pose,place:'mansion',area:'Forest Villa · '+name}
}
function office(dir,...turns){
  return {...room('books','lounge',dir,...turns),seat:'sofa'}
}

export const mansionVisits={
  codex:{
    2:room('lobby','coffee','right',[171,234],[104,279],[102,332]),
    3:room('break','snack','left',[401,370],[401,334]),
    4:office('right',[204,230],[204,308],[266,316]),
    5:room('books','read','left',[538,218],[728,202],[739,173]),
    6:room('books','read','right',[169,204],[165,173]),
    7:room('office','lounge','left',[561,327],[658,378]),
    8:room('break','snack','right',[332,373],[332,334]),
    9:room('gym','stretch','right',[547,316]),
  },
  claude:{
    1:room('living','coffee','left',[661,222],[764,244],[773,337]),
    2:{...room('conservatory','sleep','left',[645,251]),seat:'hammock'},
    4:room('break','coffee','left',[539,373],[539,334]),
    5:room('office','read','right',[268,219],[257,187]),
    6:office('left',[473,232],[474,310],[403,316]),
    7:room('living','lounge','right',[245,316],[136,341]),
    8:room('office','read','left',[574,218],[583,187]),
    9:room('gym','jacks','left',[292,324]),
  },
}
