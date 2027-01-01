// Show a picture of the last view while the scene loads. This has to run
// before the first paint, so it's a plain script instead of a module.
// shore-snapshot.js takes the pictures.
window.firstView=(()=>{
  const slot='officespace.first-view'
  const map={width:3888,height:2880,scale:.7}
  const north=-2592 // Same northern edge as mansion.js, before modules load.
  const root=document.documentElement
  const read=name=>{
    try{return localStorage.getItem(name)}catch{return null}
  }
  const parse=name=>{
    try{return JSON.parse(read(name))}catch{return null}
  }
  const load=()=>parse(slot)
  // The time zone sets the local hour, and with it the light.
  const key=()=>[read('officespace.shore.lighting'),read('officespace.shore.weather'),
    new Date().getTimezoneOffset(),'villa-forest-garden-shelves'].join('|')

  // Where a tab opened now puts the top left of its view, in world pixels.
  // Follows the way camera.js restores a camera and keeps it on the map.
  function origin(){
    let camera=parse('officespace.camera.shore')
    if(!Number.isFinite(camera?.x)||!Number.isFinite(camera?.y))
      camera={x:map.width/2,y:map.height/2}
    const preferred=Number.isFinite(camera.scale)&&camera.scale>0
      ?Math.max(map.scale*70/100,Math.min(map.scale*120/100,camera.scale)):map.scale
    const scale=Math.max(preferred,innerWidth/map.width,innerHeight/(map.height-north))
    const axis=(n,size,css)=>{
      const screen=Math.min(size,Math.ceil(css/scale)),room=(size-screen)/2
      return size/2+Math.max(-room,Math.min(room,n-size/2))-screen/2
    }
    return {x:axis(camera.x,map.width,innerWidth),
      y:north+axis(camera.y-north,map.height-north,innerHeight),scale}
  }
  // A picture stays on file for two days. Each character in sky says if the
  // light and weather match it during that part of the two days.
  function current(saved,now){
    return saved?.key===key()&&saved.sky?.[Math.floor((now-saved.taken)/saved.step)]==='1'
  }
  // Only reuse a picture that covers the whole window after alignment.
  function place(saved){
    const {x,y,scale}=origin()
    if((saved.scale??map.scale)!==scale)return
    const snap=n=>Math.round(n*scale*devicePixelRatio)/devicePixelRatio
    const left=snap(saved.x)-snap(x),top=snap(saved.y-north)-snap(y-north)
    if(left<=0&&top<=0&&left+saved.width>=innerWidth&&top+saved.height>=innerHeight)
      return {left,top}
  }
  function show(){
    const saved=load()
    const at=current(saved,Date.now())&&place(saved)
    if(!at)return
    root.style.background='#0a1326 url('+saved.image+') '+at.left+'px '+at.top+'px/'+
      saved.width+'px '+saved.height+'px no-repeat fixed'
  }
  function hide(){
    root.style.background=''
  }
  try{show()}catch{ /* A damaged picture is optional. */ }
  // Never leave the picture standing in for a scene that failed to start.
  addEventListener('error',hide,true)
  addEventListener('unhandledrejection',hide)
  return {slot,key,origin,load,current,hide}
})()
