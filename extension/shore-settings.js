import {palette} from './hud.js'
import {weatherAt} from './shore-weather.js'
import {watchSync} from './shore-sync.js'

const storageKey='officespace.shore.'
const labels={preview:'Preview',checking:'Checking…',live:'Live',offline:'Offline'}
const messages={
  preview:'Open a new tab with the OfficeSpace extension to connect to local Codex and Claude agents.',
  checking:'Checking the local companion…',
  live:'Active local sessions and subagents. Cloud-only chats may be missing.',
  offline:'The local companion is offline. To set it up, run this command from the OfficeSpace folder on your Mac.',
}

export function createSettings(root,onCast){
  const $=selector=>root.querySelector(selector)
  const button=$('#settings'),panel=$('#panel'),close=$('#close')
  const win=root.ownerDocument.defaultView
  const choices=Array.from(root.querySelectorAll('input[type=radio]'))
  const prefs={lighting:'auto',weather:'auto'}
  let theme,sky,stamp

  function updateTheme(){
    const light=Math.round(sky.night*50)/50
    const key=light+'/'+(sky.rain>.5)
    if(key===theme)return
    theme=key
    const colors=palette(light,sky.rain>.5)
    for(const [name,value] of Object.entries(colors))root.style.setProperty('--'+name,value)
  }

  function updateSync({status,codex,claude,error}){
    $('#sync').dataset.state=status
    $('#status').textContent=labels[status]
    $('#sync-info').textContent=messages[status]
    const showCounts=status==='live'||status==='preview'
    $('#counts').title=status==='live'?'Active local agents':labels[status]
    $('#codex').textContent=showCounts?codex:'–'
    $('#claude').textContent=showCounts?claude:'–'
    $('#setup').hidden=status!=='offline'
    $('#sync-error').textContent=error
  }

  // Counts remain visible when Settings closes. Restore the listener if
  // Chrome brings this page back from the back/forward cache.
  const connect=()=>win.shoreDemo?win.shoreDemo(root,updateSync,onCast):watchSync(updateSync,win.chrome,onCast)
  let sync=connect()
  win.addEventListener('pagehide',()=>{
    sync?.dispose()
    sync=null
  })
  win.addEventListener('pageshow',()=>{sync??=connect()})

  function toggle(open){
    if(open===!panel.hidden)return
    button.setAttribute('aria-expanded',String(open))
    panel.hidden=!open
    if(open){
      panel.scrollTop=0
      close.focus({preventScroll:true})
    }
  }
  function dismiss(){
    toggle(false)
    button.focus({preventScroll:true})
  }
  button.addEventListener('click',()=>toggle(panel.hidden))
  close.addEventListener('click',dismiss)
  $('#reconnect').addEventListener('click',()=>sync?.reconnect())
  for(const type of ['pointerdown','focusin']){
    win.addEventListener(type,event=>{
      if(!panel.hidden&&!root.contains(event.target))toggle(false)
    })
  }
  win.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!panel.hidden)dismiss()
  })

  // Read both preferences synchronously for the very first frame. Separate
  // keys let two tabs change different controls without overwriting each other.
  function restore(){
    for(const name of Object.keys(prefs)){
      let value
      try{value=win.localStorage.getItem(storageKey+name)}catch{}
      prefs[name]=choices.some(c=>c.name===name&&c.value===value)?value:'auto'
    }
    for(const option of choices)option.checked=prefs[option.name]===option.value
    stamp=undefined
  }
  restore()
  win.addEventListener('storage',event=>{
    if(event.key===null||event.key.startsWith(storageKey))restore()
  })
  for(const option of choices)option.addEventListener('change',()=>{
    if(!option.checked)return
    prefs[option.name]=option.value
    try{win.localStorage.setItem(storageKey+option.name,option.value)}catch{}
    stamp=undefined
  })

  return time=>{
    const tick=250*Math.floor(time/250)
    if(stamp===tick)return sky
    stamp=tick
    sky=weatherAt(tick,prefs)
    updateTheme()
    const light=sky.night===0?'Day':sky.night===1?'Night':sky.hour<12?'Dawn':'Dusk'
    const weather=sky.rain>0?'Rain':sky.clouds>.5?'Cloudy':'Clear'
    const a=prefs.lighting==='auto'?light+' · Local time':''
    const b=prefs.weather==='auto'?weather:''
    if($('#current-light').textContent!==a)$('#current-light').textContent=a
    if($('#current-weather').textContent!==b)$('#current-weather').textContent=b
    return sky
  }
}
