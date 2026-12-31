// World units are the same in the camera, the paintings and the walking graph.
// The origin stays at the lily pool in the main studio.
export const rooms={
  studio:[0,0],library:[-1368,-14],board:[1368,-12],
  codex:[-1660,-1270],park:[0,-1172],claude:[1660,-1270],
  cafe:[-1640,1220],lobby:[0,1252],gym:[1680,1230],
  spring:[0,-2608],cove:[0,2608],
}
export const retreats={
  camper:[-2820,-681],ruins:[2820,-710],potager:[-2780,700],gazebo:[2830,674]
}
// Measurements at the floor of the three shared indoor openings.
export const doors={
  west:[-674,-3],east:[676,-6],
  galleryLeft:[rooms.cafe[0]+680,rooms.cafe[1]-4],
  galleryRight:[rooms.lobby[0]-638,rooms.lobby[1]-36],
}
const sunroom=doors.galleryLeft.map((value,i)=>(value+doors.galleryRight[i])/2)
export const places={...rooms,sunroom,...retreats}
export const names={
  studio:'Rain Garden studio',library:'West library',board:'East design office',
  park:'Glasshouse park',codex:'Codex dorm',claude:'Claude dorm',
  cafe:'Café & lounge',sunroom:'Sunroom',lobby:'Welcome hall',gym:'Fitness pavilion',
  spring:'Forest spring',cove:'Rowboat cove',
  camper:'Camper meadow',ruins:'Old stone arch',potager:'Kitchen garden',gazebo:'Wisteria gazebo',
}
export const bounds={x:3840,y:3120}
export const location=(room,x,y)=>[places[room][0]+x-768,places[room][1]+y-512]

export const tileWidth=1536,tileHeight=1248
export function *tiles(view,margin=0){
  const {x,y,width,height}=view
  for(let row=-2;row<=2;row++)for(let col=-2;col<=2;col++){
    const left=tileWidth*(col-.5),top=tileHeight*(row-.5)
    if(left>=x+width+margin||top>=y+height+margin||
      left+tileWidth<=x-margin||top+tileHeight<=y-margin)continue
    yield {left,top,id:'tile-'+(row+2)+(col+2)}
  }
}
