import {north,gardenJunctions as junction} from './mansion.js'

// The painter and walkers follow the same stones up to each landing.
// All points here are in world coordinates, measured from the northern edge.
const at=(x,y)=>({x,y:north+y})
export const gardenApproaches={
  hammock:[junction.hammock,at(1375,1280)],
  bath:[junction.bath,at(1362,780)],
  apple:[junction.apple,at(1400,1582),at(1400,1640)],
  swing:[junction.swing,at(3076,1610)],
  picnic:[junction.picnic,at(1998,2160)],
  bench:[junction.bench,at(3100,1128)],
}
export const gardenSpurs=Object.values(gardenApproaches)
function seat(area,pose,dir,...points){
  if(points.length>1)gardenSpurs.push(points)
  return {...points.at(-1),area:'Forest Villa · '+area,pose,dir}
}

const near=at(1473,2058),far=at(1473,1868)
gardenSpurs.push([junction.supper,near,at(1360,2058),at(1360,1868),far])
// Enter both benches from behind. Leave the west end of the table open
// for the last diner even while three friends are already sitting down.
export const supper=[far,near].flatMap((aisle,i)=>[
  seat('Supper terrace',i?'snack':'coffee','right',aisle,at(1473,i?2024:1902)),
  seat('Supper terrace',i?'coffee':'snack','left',aisle,at(1570,i?2058:1868),at(1570,i?2024:1902)),
])

export const cushions=[2986,3057].map((x,i)=>({
  ...seat('Reading pavilion','read',i?'left':'right',junction.pavilion,at(3032,2098),at(x,2020)),
  seat:'sofa',place:'pavilion',
}))
export const pavilionFor=w=>w.team==='codex'?cushions[0]:cushions[1]
export const hammock=seat('Hammock grove','sleep','right',gardenApproaches.hammock.at(-1),at(1375,1400))
export const bath=seat('Cedar bath','soak','right',gardenApproaches.bath.at(-1),at(1362,650))
const herbs=seat('Kitchen garden','snack','left',junction.herbs)
const swing=seat('Tree swing','dream','left',gardenApproaches.swing.at(-1))
const picnic=seat('Picnic meadow','snack','right',gardenApproaches.picnic.at(-1))
const bench=seat('Forest bench','read','left',gardenApproaches.bench.at(-1))
export const gardenSeats=[...supper,hammock,bath,herbs,swing,picnic,bench]

// At 36-second intervals Honey, Lilac, Clover and Peach arrive in order
// for a shared meal. Keep every other visit on its own seat.
export function gardenVisit(w,cycle){
  const round=(cycle+w.seed)&3
  if(w.team==='codex'){
    if((cycle&7)===2){
      if(w.index===6)return supper[1]
      if(w.index===9)return supper[2]
    }
    if(w.index===2&&round===0)return picnic
    if(w.index===5&&(cycle&7)===1)return bench
    if(w.index===6&&round===3)return pavilionFor(w)
  }else{
    if((cycle&7)===2){
      if(w.index===8)return supper[0]
      if(w.index===7)return supper[3]
    }
    if(w.index===2&&round===1)return hammock
    if(w.index===4&&round===3)return herbs
    if(w.index===7&&round===3)return swing
    if(w.index===8&&round===3)return pavilionFor(w)
    if(w.index===9&&round===1)return bath
  }
}
