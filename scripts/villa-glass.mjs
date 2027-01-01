import {createRequire} from 'node:module'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')

// Assemble the panes at the painting's resolution so the narrow ink lines
// meet without seams when the whole greenhouse is scaled onto the roof.
export function greenhouse(c,villa){
  const glass=createCanvas(373,296).getContext('2d')
  glass.translate(-1035,-365)
  function crop(dx,outline){
    glass.save()
    glass.translate(dx,0)
    glass.beginPath()
    for(const [x,y] of outline)glass.lineTo(x,y)
    glass.closePath()
    glass.clip()
    glass.drawImage(villa,0,0)
    glass.restore()
  }

  // Leave both lintels clear for the new vines. Fill the two corners
  // with clear glass and railing from the same painting.
  glass.drawImage(villa,1048,416,115,240,1048,416,115,240)
  glass.drawImage(villa,1184,416,114,240,1282,416,114,240)
  glass.drawImage(villa,1118,416,38,12,1051,416,38,12)
  glass.drawImage(villa,1198,416,36,12,1353,416,36,12)
  glass.drawImage(villa,1119,466,45,32,1058,427,46,32)
  glass.drawImage(villa,1240,539,39,33,1346,427,39,33)
  glass.drawImage(villa,1048,497,10,50,1048,416,10,50)
  glass.drawImage(villa,1286,497,12,42,1384,416,12,42)
  glass.drawImage(villa,1048,532,56,41,1048,457,56,41)
  glass.drawImage(villa,1048,573,50,38,1048,497,50,38)
  glass.drawImage(villa,1285,535,13,83,1383,418,13,83)
  glass.drawImage(villa,1188,539,46,31,1340,465,46,31)

  // Each slope gains a 49 px bay. The original two inner panes travel
  // together with the brass ridge from column 1173 to column 1222.
  crop(49,[
    [1117,416],[1161,416],[1163,412],[1167,410],[1180,410],[1184,414],[1184,416],
    [1228,416],[1228,656],[1184,656],[1180,660],[1167,660],[1163,656],[1117,656],
  ])
  glass.drawImage(villa,1110,416,7,240,1159,416,7,240)
  glass.drawImage(villa,1228,416,7,240,1277,416,7,240)
  for(const [y,h] of [[416,11],[644,12]]){
    glass.drawImage(villa,1217,y,26,h,1275,y,26,h)
  }

  // Alternate flower clusters behind the new bays. Use the original
  // reflections in their painted direction, leaving the crossbars intact.
  const rows=[[427,32],[466,29],[502,29],[539,29],[576,29],[612,32]]
  const left=[[1063,612],[1242,502],[1186,429],[1186,576],[1237,539],[1243,612]]
  const right=[[1120,612],[1064,539],[1120,539],[1119,466],[1186,502],[1119,427]]
  for(const [i,[y,h]] of rows.entries()){
    glass.drawImage(villa,...left[i],42,h,1117,y,42,h)
    glass.drawImage(villa,...right[i],42,h,1284,y,42,h)
  }
  c.save()
  c.shadowColor='#10283f83'
  c.shadowOffsetX=3
  c.shadowOffsetY=5
  c.shadowBlur=2
  c.drawImage(glass.canvas,1035,365)
  c.restore()
}
