import test from 'node:test'
import assert from 'node:assert/strict'
import {enrichColors,removeSourceGrid,sharpen} from '../scripts/shore-finish.mjs'
import {clearCrests,featherShallows} from '../scripts/shore-water.mjs'

function sample(color){
  const width=144,height=144,data=new Uint8ClampedArray(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4
    data.set(color(x,y),i)
    data[i+3]=255
  }
  return {width,height,data}
}

test('moving foam leaves no fixed fill or ink behind and preserves the rocks',()=>{
  const sea=[122,197,171],rock=[67,66,77]
  const {data,width,height}=sample(()=>sea)
  const mask=data.slice(),foam=new Uint8Array(width*height)
  for(let y=20;y<=42;y++)for(let x=0;x<=23;x++){
    const i=y*width+x
    const white=y>=22&&y<=40&&x<=21
    data.set(white?[240,255,249]:[40,55,72],i*4)
    if(white)foam[i]=255
  }
  const stone=(30*width+24)*4,opposite=(31*width-1)*4
  data.set(rock,stone)
  mask[stone+3]=0
  data.set(rock,opposite)
  clearCrests(data,mask,foam,width)
  assert.deepEqual(data,sample((x,y)=>y===30&&(x===24||x===width-1)?rock:sea).data)
})

test('shallow water feathers at the shoreline but stays opaque at the map edges',()=>{
  const {data,width}=sample(()=>[125,189,173])
  const index=x=>4*x+3
  data[index(60)]=0
  featherShallows(data,width)
  assert.equal(data[index(60)],0)
  assert.ok(data[index(61)]<data[index(70)]&&data[index(70)]<data[index(80)])
  assert.equal(data[index(82)],255)
  assert.equal(data[index(0)],255)
  assert.equal(data.at(-1),255)
})

test('source grid and its dark fringes disappear before sharpening',()=>{
  const tint=n=>[.83,1.04][n%72]??[1.04,.87][n%72-70]??1
  const paint=[151,185,121]
  const tile=sample((x,y)=>paint.map(c=>251+(c-251)*tint(x)*tint(y)))
  removeSourceGrid(tile)
  sharpen(tile)
  assert.deepEqual(tile.data,sample(()=>paint).data)
})

test('thin ink crossing the source grid survives cleanup',()=>{
  const tile=sample((x,y)=>x===y?[28,42,48]:[185,186,149])
  removeSourceGrid(tile)
  for(let x=70;x<=73;x++)assert.ok(tile.data[(x*tile.width+x)*4]<50)
})

test('vibrance preserves light, neutrals, ink and alpha',()=>{
  const colors=[[66,138,80],[193,176,113],[62,195,171],[120,120,120],[14,28,46],[247,245,237]]
  const data=new Uint8ClampedArray(colors.flatMap(rgb=>[...rgb,192]))
  const light=([r,g,b])=>.2126*r+.7152*g+.0722*b
  const span=rgb=>Math.max(...rgb)-Math.min(...rgb)
  enrichColors({data})
  for(const [i,before] of colors.entries()){
    const after=Array.from(data.slice(4*i,4*i+3))
    assert.equal(data[4*i+3],192)
    assert.ok(Math.abs(light(before)-light(after))<=.5)
    if(i<3)assert.ok(span(after)>span(before)&&span(after)<=span(before)*1.15)
    else assert.deepEqual(after,before)
  }
})

test('soft strokes gain contrast without halos or coloured edges',()=>{
  const tile=sample(x=>{
    const value=[41,87,151][Math.abs(x-40)]??182
    return [value,value+10,value+20]
  })
  const {data,width}=tile
  const index=x=>4*(width*30+x)
  const before=data.slice()
  sharpen(tile)
  assert.ok(data[index(42)]-data[index(41)]>before[index(42)]-before[index(41)])
  for(let x=34;x<=46;x++){
    const p=index(x)
    assert.ok(data[p]>=38 && data[p]<=185)
    assert.equal(data[p+1]-data[p],10)
    assert.equal(data[p+2]-data[p],20)
    assert.equal(data[p+3],255)
  }
})
