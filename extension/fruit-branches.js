import {fruitTrees} from './fruit-trees.js'

// Use the geometric mean of the crown dimensions so an elongated or
// partially cropped sprite is judged by its area, not its longest side.
export function capacity({w,h}){
  const size=Math.sqrt(w*h)
  return size<130?1:size<170?2:size<220?3:size<255?4:5
}

// Extra hanging points relative to the low fruit at the end of each path.
// Set against the painted foliage to avoid gaps, rocks and neighboring roofs.
// The smallest crowns keep just their original fruit.
const offsets={
  42:[[-59,-43],[-28,-105],[45,-124],[61,-38]],
  47:[[-42,-44],[-115,-16],[-65,38]],
  48:[[-75,17],[-32,-37],[1,-75]],
  43:[[-89,4],[-70,-91],[9,-59]],
  1:[[-47,-56],[26,-88]],
  0:[[-64,-56],[-75,-128],[14,-162],[80,-75]],
  3:[[51,-42],[118,2],[40,39]],
  87:[[-68,19],[-21,40]],
  9:[[-60,14]],
  7:[[-44,-73],[-121,-60],[-135,12],[-69,38]],
  5:[[-18,-73],[48,-109],[92,-21]],
  16:[[62,35]],
  67:[[2,-76],[-32,-45],[-31,10],[3,-37]],
  71:[[-39,-69],[21,-111],[75,-40]],
  79:[[-78,-28],[-23,-84]],
  85:[[-50,-24]],
  82:[[-59,-39],[-71,27]],
  81:[[-25,-41],[-81,8]],
  80:[[76,-55],[127,-26],[103,37],[34,34]],
  90:[[-87,11],[-41,40]],
  201:[[-75,14],[-56,-52]],
  202:[[-36,-56],[-87,-9]],
  203:[[-63,32]],
}

// Slot zero retains the tree ID so saved harvests and trips still refer
// to the original branch when a village upgrades.
export const fruitBranches=fruitTrees.flatMap(spot=>
  [[0,0],...(offsets[spot.tree]??[])].map(([dx,dy],slot)=>({
    ...spot,id:spot.tree+1000*slot,dx,dy,
  }))
)
