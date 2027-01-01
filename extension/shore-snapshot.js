import {weatherAt} from './shore-weather.js'

const step=5*60*1000,steps=2*24*60/5
const refresh=10*60*1000

// Mark the parts of the next two days with much the same light and weather.
export function matchingSky(time,prefs){
  const now=weatherAt(time,prefs)
  let sky=''
  for(let i=0;i<steps;i++){
    const next=weatherAt(time+i*step,prefs)
    sky+=['night','clouds','rain'].every(k=>Math.abs(next[k]-now[k])<.15)?1:0
  }
  return sky
}

function dataURL(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

// Keep a picture of the visible part of the scene for the next tab. Take it
// while the camera is still, never on the way out, so closing stays instant.
export function createSnapshot(canvas,camera,view=window.firstView){
  let last=view?.load(),checked,busy=false

  async function take(time,{x,y,scale}){
    const width=innerWidth,height=innerHeight,key=view.key()
    const [lighting,weather]=key.split('|')
    const box=canvas.getBoundingClientRect(),density=canvas.width/box.width
    const w=Math.min(1600,Math.round(width*devicePixelRatio)),h=Math.round(w*height/width)
    const copy=new OffscreenCanvas(w,h),c=copy.getContext('2d')
    c.imageSmoothingQuality='high'
    c.drawImage(canvas,-box.left*density,-box.top*density,width*density,height*density,0,0,w,h)
    const image=await dataURL(await copy.convertToBlob({type:'image/webp',quality:.8}))
    last={key,x,y,scale,width,height,taken:time,step,sky:matchingSky(time,{lighting,weather})}
    localStorage.setItem(view.slot,JSON.stringify({...last,image}))
  }

  return time=>{
    // Look once a second, starting a second after the tab opens.
    checked??=time
    if(!view||busy||time-checked<1000)return
    checked=time
    // A new tab opens at the saved camera. Only the tab showing that view
    // can picture it. During a pan, or once another tab has moved, the
    // saved camera is somewhere else.
    const here=camera.origin(),next=view.origin()
    if(camera.scale!==next.scale||Math.abs(here.x-next.x)>.5||Math.abs(here.y-next.y)>.5)return
    if(view.current(last,time)&&time-last.taken<refresh&&last.x===here.x&&last.y===here.y&&
      last.scale===camera.scale&&last.width===innerWidth&&last.height===innerHeight)return
    busy=true
    // Storage can be full or turned off. The next tab then starts plain.
    take(time,{...here,scale:camera.scale}).catch(()=>{}).finally(()=>{busy=false})
  }
}
