// The land is cut into tiles that decode side by side when a tab opens. The
// cuts sit on multiples of 100 world pixels, which are whole device pixels
// at every density. Each image also holds a few pixels of its neighbours,
// so smoothing reads the same colours on both sides of a cut.
const width=3888,height=2880,size=1000,overlap=4

export const landTiles=[]
for(let y=0;y<height;y+=size)for(let x=0;x<width;x+=size){
  const left=Math.max(0,x-overlap),top=Math.max(0,y-overlap)
  landTiles.push({
    name:'land-'+y/size+x/size+'.webp',x,y,
    w:Math.min(size,width-x),h:Math.min(size,height-y),
    image:{x:left,y:top,
      w:Math.min(width,x+size+overlap)-left,h:Math.min(height,y+size+overlap)-top},
  })
}

export function drawLand(c,images,view){
  for(const [i,{x,y,w,h,image}] of landTiles.entries()){
    if(x>=view.x+view.width||y>=view.y+view.height||x+w<=view.x||y+h<=view.y)continue
    c.drawImage(images[i],x-image.x,y-image.y,w,h,x,y,w,h)
  }
}
