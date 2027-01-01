// Make a double-clickable offline preview. Data modules avoid a local server
// and keep preview controls entirely out of the Chrome package.
import {fileURLToPath} from 'node:url'
import {writePreview} from './preview-output.mjs'
import {readFileSync,readdirSync} from 'node:fs'
import {landTiles} from '../extension/shore-land.js'
const file=name=>readFileSync(new URL('../extension/'+name,import.meta.url))
const data=(type,content)=>'data:'+type+';base64,'+Buffer.from(content).toString('base64')
const imports={}
for(const id of ['site','paths','world','climate','rain','atlas','people','water','camera','scene','hud','main']){
  const js=String(file(id+'.js')).replaceAll("from './","from 'office/")
  imports['office/'+id+'.js']=data('text/javascript',js)
}
const art={visitor:data('image/png',file('visitor.png'))}
for(const id of readdirSync(new URL('../extension/tiles/',import.meta.url)).filter(f=>f.endsWith('.webp'))){
  art[id.slice(0,-5)]=data('image/webp',file('tiles/'+id))
}
const preview=`
  import {initial,reconcile} from 'office/world.js'
  let state=initial(),render
  window.officePreview={
    art:${JSON.stringify(art)},
    start(apply){render=apply;this.shift(5,3,Date.now()-60000)},
    shift(codex,claude,now=Date.now()){
      const list=Object.entries({codex,claude}).flatMap(([team,n])=>Array.from({length:n},(_,i)=>({
        id:team+i,team,since:state.workers.find(w=>w.agent?.id===team+i)?.agent.since??now,
        activity:['coding','thinking','testing','approval','reading','working'][i%6],
        project:['sunrise','meadow','lighthouse','garden'][i%4]})))
      state=reconcile(state,list,now)
      render({office:state})
    }
  }
  await import('office/main.js')
`
const html=String(file('rain-garden.html'))
  .replaceAll(/<link rel="preload"[^>]*>/g,'')
  .replace('href="icon48.png"','href="'+data('image/png',file('icon48.png'))+'"')
  .replace('<link rel="stylesheet" href="office.css">','<style>'+file('office.css')+'</style>')
  .replace('<title>OfficeSpace</title>','<title>OfficeSpace · Demo</title>')
  .replace('<script type="module" src="main.js"></script>',
    '<script type="importmap">'+JSON.stringify({imports})+'</script>\n<script type="module">'+preview+'</script>')

// The shore preview embeds the same modules and sprite sheets as a new tab.
const shoreImports={},shoreAssets={}
for(const id of ['site','camera','hud','breeze','surf','shore-weather','shore-light','shore-clouds','shore-rain','shore-props','shore-depth','beach','beach-scene','swimming','mansion','mansion-scene','mansion-paths','garden-art','dock-scene','garden-paths','garden-scene','garden-light','village','village-paths','village-walks','village-bridge','village-ground','village-scene','fruit-trees','fruit-branches','fruit-art','orchard','shore-land','shore-art','shore-snapshot','shore-scene','shore-sync','shore-settings','wild-paths','wild-routine','wild-heads','wildlings','wild-inspector','shore']){
  const js=String(file(id+'.js')).replaceAll("from './","from 'office/")
  shoreImports['office/'+id+'.js']=data('text/javascript',js)
}
for(const name of [...landTiles.map(tile=>tile.name),'trees.png','water.webp','foam.png','sprites.json','village-roofs.webp','village-rooms.webp','village-bath.webp','mansion-grounds.webp','mansion-rooms.webp','mansion-garden.webp']){
  const mime=name.endsWith('.json')?'application/json':'image/'+name.split('.').pop()
  shoreAssets[name]=data(mime,file('shore/'+name))
}
// Sample shifts live only in this file preview. They exercise the same
// transition logic as the native snapshots without contacting the helper.
const demo=`
  import {initial,reconcile,currentLayout,shelter,forage} from 'office/wild-routine.js'
  window.shoreDemo=(root,report,onCast)=>{
    const key='officespace.wild.preview'
    const box=root.querySelector('#sync')
    const choices=document.createElement('div')
    choices.className='choices'
    choices.id='shifts'
    box.append(choices)
    const shifts={Rest:[0,0],Work:[4,4],Busy:[13,12]}
    const jobs=(shift,since)=>['codex','claude'].flatMap((team,i)=>
      Array.from({length:shifts[shift][i]},(_,j)=>({
        id:team+j,team,since,activity:j%4<2?'coding':'thinking',
      })))
    let state,current
    window.shoreDemo.forage=request=>{
      const office=forage(state,Date.now(),request)
      if(office!==state)save({shift:current,office})
    }
    window.shoreDemo.shelter=(raining,lighting)=>{
      const office=shelter(state,raining,Date.now(),lighting)
      if(office===state)return
      save({shift:current,office})
    }
    function save(snapshot){
      show(snapshot)
      try{localStorage.setItem(key,JSON.stringify(snapshot))}catch{}
    }
    function show({shift,office}){
      current=shift
      state=office
      const [codex,claude]=shifts[shift]
      report({status:'preview',codex,claude,error:''})
      onCast(state)
      root.querySelector('#sync-info').textContent='Sample shifts for this preview. Open a Chrome new tab for live activity.'
      for(const b of choices.children)b.setAttribute('aria-pressed',String(b.textContent===shift))
    }
    for(const shift of Object.keys(shifts)){
      const b=document.createElement('button')
      b.textContent=shift
      b.onclick=()=>{
        const now=Date.now()
        const next=jobs(shift,now)
        for(const job of next)job.since=state.workers.find(w=>w.agent?.id===job.id)?.agent.since??now
        const snapshot={shift,office:reconcile(state,next,now)}
        save(snapshot)
      }
      choices.append(b)
    }
    function load(){
      try{
        const saved=JSON.parse(localStorage.getItem(key))
        if(Array.isArray(saved?.office?.workers)&&shifts[saved.shift]){
          return show({...saved,office:currentLayout(saved.office)})
        }
      }catch{}
      const start=Math.floor(Date.now()/3600000)*3600000-90000
      const snapshot={shift:'Work',office:reconcile(initial(),jobs('Work',start),start)}
      save(snapshot)
    }
    load()
    const change=e=>{if(e.key===key)load()}
    addEventListener('storage',change)
    return {dispose(){removeEventListener('storage',change);choices.remove()}}
  }
`
const shore=String(file('index.html'))
  .replace('<script src="first-view.js"></script>',()=>'<script>'+file('first-view.js')+'</script>')
  .replace('<script type="module" src="shore-art.js" async></script>\n','')
  .replace('<link rel="stylesheet" href="shore.css">','<style>'+file('shore.css')+'</style>')
  .replace('<script type="module" src="shore.js"></script>',
    '<script type="importmap">'+JSON.stringify({imports:shoreImports})+'</script>\n'+
    '<script type="module">'+demo+'window.shoreAssets='+JSON.stringify(shoreAssets)+
    ';await import("office/shore.js")</script>')
export {html as rainGarden,shore as officeSpace}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  writePreview('Rain Garden Preview.html',html)
  writePreview('OfficeSpace Preview.html',shore)
}
