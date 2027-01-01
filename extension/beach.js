// The foot of each chair or lounger is both a route destination and the
// anchor for its occupant. Pairs face each other across the coffee table.
const bay='Central beach',cove='Cove beach'
function seat(area,x,y,dir,seat){
  return {x,y,dir,area,seat}
}
export const beachChairs=[
  seat(bay,1496,1758,'right','beachChair'),
  seat(bay,1612,1764,'left','beachChair'),
  seat(bay,2306,1919,'right','beachChair'),
  seat(bay,2424,1910,'left','beachChair'),
  seat(cove,3118,2085,'right','beachChair'),
  seat(cove,3204,1996,'left','beachChair'),
]
export const beachBeds=[
  seat(bay,1749,1613,'right','beachBed'),
  seat(bay,2328,2070,'left','beachBed'),
  seat(cove,3337,1843,'right','beachBed'),
  seat(cove,3652,1862,'left','beachBed'),
]
export const beachTables=[
  {x:1554,y:1768},{x:2366,y:1927},{x:3166,y:2047},
  {x:3389,y:1832},{x:3705,y:1877},
]
export const parasols=[
  {x:1560,y:1732},{x:2345,y:1861},{x:3111,y:2011},
  {x:3264,y:1845},{x:3580,y:1844},
]

// Atlas rectangles in the unused space below Honey Cottage.
export const beachSprites={
  red:[1264,574,224,224],gold:[1512,574,224,224],
  tealChair:[1264,818,146,178],coralChair:[1512,818,146,178],
  table:[1264,1020,144,140],bed:[1512,1020,210,200],
}
