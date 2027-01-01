// Source rectangles on the shared garden and fishing dock sheet.
export const gardenFrames={
  hammock:[2,2,288,288],boat:[298,2,108,161],
  duck:[412,2,84,60],chick:[412,67,44,39],telescope:[298,168,120,150],
  swing:[424,168,152,145],
}

// The posts stand just in front of their trees. Draw them after the
// canopy so leaves frame the nest box without obscuring its entrance.
for(let i=0;i<9;i++)gardenFrames['nest'+i]=[3+(i%5)*119,324+Math.floor(i/5)*125,113,119]
export const birdhouses=[
  [0,3382,1914,106],[1,3071,1787,92],[5,3349,1547,102],
  [3,2963,1442,106],[8,3396,1320,94],[6,3222,1226,89],
  [7,3358,981,117],[2,2952,835,95],[4,3111,739,91],
  [0,3410,548,94],[5,3110,479,92],[1,1218,552,86],
]
