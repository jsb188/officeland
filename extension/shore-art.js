import {landTiles} from './shore-land.js'

// index.html also loads this module on its own, so the artwork is already
// decoding while the browser fetches the rest of the scene.
const url=name=>window.shoreAssets?.[name] ?? 'shore/'+name

// Bitmaps decode in parallel off the main thread, and only once. An <img>
// decodes one at a time, then again on the way to the canvas.
async function bitmap(name){
  const response=await fetch(url(name))
  return createImageBitmap(await response.blob())
}

async function load(){
  const [map,land,trees,water,foam,roofs,rooms,bath,grounds,interior,garden]=await Promise.all([
    fetch(url('sprites.json')).then(response=>response.json()),
    Promise.all(landTiles.map(tile=>bitmap(tile.name))),
    ...['trees.png','water.webp','foam.png','village-roofs.webp','village-rooms.webp','village-bath.webp'].map(bitmap),
    bitmap('mansion-grounds.webp'),bitmap('mansion-rooms.webp'),bitmap('mansion-garden.webp'),
  ])
  return {map,land,trees,water,foam,village:{roofs,rooms,bath},estate:{grounds,interior,garden}}
}

export const art=load()
// shore.js reports a failure. This module can finish long before it listens.
art.catch(()=>{})
