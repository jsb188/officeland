// Package an offline inspection sheet using the same character rig as the map.
import {fileURLToPath} from 'node:url'
import {writePreview} from './preview-output.mjs'
import {readFileSync} from 'node:fs'

const imports={}
for(const name of ['wild-heads','fruit-art','wildlings']){
  const src=readFileSync(new URL('../extension/'+name+'.js',import.meta.url),'utf8')
    .replaceAll("from './","from 'office/")
  imports['office/'+name+'.js']='data:text/javascript;base64,'+Buffer.from(src).toString('base64')
}

function gallery(drawHead,drawWildling,poseLabels,residentNames,harvest){
  const $=q=>document.querySelector(q)
  const cast={
    codex:['Dew sprout','Forget-me-not','Frost','Blue bear','Apple tree',
      'Mint sprout','Violet','Glacier','Daisy bear','Lemon tree'],
    claude:['Ember sprout','Poppy','Crystal','Cinnamon bear','Autumn fir',
      'Amber sprout','Cosmos','Sunstone','Honey bear','Berry fir']
  }
  const work={
    sitCode:'Coding while seated',bellyCode:'Coding on belly',
    sitThink:'Thinking while seated',bellyThink:'Thinking on belly'
  }
  const pause=$('#pause'),restart=$('#restart')
  let active,raf,previous
  let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
  let elapsed=playing?0:1420

  function surface(parent,width,height){
    const canvas=document.createElement('canvas')
    canvas.width=width*2
    canvas.height=height*2
    canvas.setAttribute('aria-hidden','true')
    parent.append(canvas)
    const ctx=canvas.getContext('2d')
    ctx.scale(2,2)
    return ctx
  }

  for(const [team,names] of Object.entries(cast)){
    const group=$('#'+team)
    const title=group.querySelector('h2').textContent
    names.forEach((name,index)=>{
      const label=document.createElement('label'),radio=document.createElement('input')
      label.title=title+' · '+residentNames[team][index]+' · '+name
      radio.type='radio'
      radio.name='resident'
      radio.setAttribute('aria-label',label.title)
      label.append(radio)
      group.append(label)
      const c=surface(label,48,44)
      c.translate(24,39)
      c.scale(.25,.25)
      drawHead(c,team,index)
      function choose(){
        active={team,index,seed:(index*997+(team==='codex'?57:491))%10007,dir:'right'}
        $('#selected').textContent=label.title
        $('#selected').dataset.team=team
      }
      if(!active){radio.checked=true;choose()}
      radio.onchange=()=>{
        choose()
        if(playing)elapsed=0
        paint()
      }
    })
  }

  // Keep all the drawings at the same scale except where the fishing
  // line and confetti need more vertical space. Anchors are ground points.
  const frames={
    sitCode:[93,144],bellyCode:[97,144],sitThink:[95,144],bellyThink:[97,144],
    walk:[98,149],run:[94,149],fish:[78,77,74],curl:[80,141],
    lounge:[126,148],dream:[97,148],cheer:[106,158,113],
    dangle:[106,132],soak:[106,128],swim:[113,114],tread:[106,114],tackle:[98,136],harvest:[83,156,94]
  }
  const order=['harvest','sitCode','bellyCode','sitThink','bellyThink',
    'walk','run','stretch','jacks','read','dream','snack','lounge','sleep','curl','fish','cheer',
    'coffee','chat','tackle','dangle','soak','swim','tread',
    {pose:'sitCode',desk:true,label:'Coding at a desk'},
    {pose:'sitThink',desk:true,label:'Thinking at a desk'},
    {pose:'walk',away:true,label:'Walking away'}]
  const cells=order.map(entry=>{
    const {pose,desk,away,label}=typeof entry==='string'?{pose:entry}:entry
    const figure=document.createElement('figure')
    const ctx=surface(figure,212,174)
    const caption=document.createElement('figcaption')
    caption.textContent=label||work[pose]||poseLabels[pose]
    figure.append(caption)
    $('#poses').append(figure)
    const [x,y,height=125]=frames[pose]||[106,144]
    return {ctx,pose,x,y,height,desk,away}
  })

  function oval(c,x,y,w,h,color){
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,2*Math.PI)
    c.fill()
  }
  function paint(){
    for(const {ctx:c,pose,x,y,height,desk,away} of cells){
      c.clearRect(0,0,212,174)
      if(pose==='fish'){
        oval(c,142,152,54,17,'#c3e2d8')
        oval(c,143,153,41,11,'#87c7c4')
        oval(c,x,y+1,21,4,'#27464121')
      }else if(pose==='soak'||pose==='swim'||pose==='tread'){
        oval(c,x,y,78,21,'#b7e5d9')
        oval(c,x,y,64,16,'#78c8c1')
      }else if(pose!=='dangle'){
        const wide=pose==='curl'||pose==='sleep'||pose.startsWith('belly')
        if(pose==='harvest')oval(c,x,y+1,24,4,'#27464117')
        else oval(c,106,y+1,wide?59:39,6,'#27464117')
      }
      if(pose==='harvest'){
        const fruit=['apple','pear','peach'][Math.floor(elapsed/harvest.duration)%3]
        drawWildling(c,{...active,pose,showBranch:true,fruit,elapsed:elapsed%harvest.duration},x,y,height)
        continue
      }
      // The completion is a one-shot in the simulation. Give it a beat
      // to settle before replaying. Replay laptop opening less frequently.
      const age=pose==='cheer'?Math.min(2500,elapsed%3300):work[pose]?elapsed%8000:elapsed
      drawWildling(c,{...active,pose,desk,away,elapsed:age},x,y,height)
    }
  }

  function tick(time){
    if(previous===undefined||time-previous>=1000/30-1){
      if(previous!==undefined)elapsed+=time-previous
      previous=time
      paint()
    }
    raf=requestAnimationFrame(tick)
  }
  function playback(){
    cancelAnimationFrame(raf)
    previous=undefined
    pause.dataset.playing=String(playing)
    pause.querySelector('span').textContent=playing?'Pause':'Play'
    if(playing&&!document.hidden)raf=requestAnimationFrame(tick)
  }
  pause.onclick=()=>{playing=!playing;playback()}
  restart.onclick=()=>{elapsed=0;playing=true;paint();playback()}
  document.addEventListener('visibilitychange',playback)
  paint()
  playback()
}

const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wildlings · OfficeSpace</title>
<style>
:root{color-scheme:light;--paper:#faf6ec;--ink:#182b3a;--accent:#146156;--rust:#a94326;--line:#d8d9ca}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font:500 14px/1.4 system-ui,sans-serif}
main{width:min(100%,1104px);margin:0 auto;padding:0 clamp(12px,3vw,36px) 30px}
header{position:sticky;top:0;z-index:1;background:var(--paper);border-bottom:1px solid var(--line);padding:22px 0 14px}
.bar,.tools,button{display:flex;align-items:center}
.bar{justify-content:space-between;gap:8px}
h1,h2,p,figure{margin:0}
h1{font-size:clamp(26px,3vw,36px);letter-spacing:-.045em;line-height:1.12}
#selected{font-size:13px;font-weight:600;color:var(--accent);margin-top:4px}
#selected[data-team=claude],#claude h2{color:var(--rust)}
.tools{gap:8px}
button{justify-content:center;gap:6px;border:1px solid var(--line);border-radius:5px;background:transparent;
  color:var(--ink);font:600 13px system-ui,sans-serif;cursor:pointer;height:35px;padding:0 12px}
button:hover{background:#f2ecdf}
#pause{background:var(--accent);color:#fff;border-color:transparent;min-width:89px}
#pause:hover{background:#0d5046}
button svg{width:14px;height:14px}
#pause[data-playing=true] .play,#pause[data-playing=false] .hold{display:none}
nav{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:16px}
.team{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:3px;align-items:center}
h2{grid-column:1/-1;font-size:12px;font-weight:650;color:var(--accent);margin-left:3px}
label{position:relative}
input{position:absolute;inset:0;margin:0;width:100%;height:100%;opacity:0;cursor:pointer}
canvas{display:block;width:100%;height:auto}
label canvas{border-radius:5px}
input:hover+canvas{background:#edece1}
input:checked+canvas{background:#dceee5;box-shadow:inset 0 0 0 1.5px var(--accent)}
#claude input:checked+canvas{background:#ffe3d4;box-shadow:inset 0 0 0 1.5px var(--rust)}
button:focus-visible,input:focus-visible+canvas{outline:2px solid var(--ink);outline-offset:2px}
#poses{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));text-align:center}
figure{padding:10px 0 14px;border-bottom:1px solid var(--line)}
figure canvas{max-width:212px;margin:auto}
figcaption{font-size:13px}
@media(max-width:880px){
 nav{grid-template-columns:1fr;gap:5px;margin-top:12px}
 .team{grid-template-columns:56px repeat(10,minmax(0,1fr))}
 label{width:100%;max-width:44px;justify-self:center}
 h2{grid-column:auto;margin:0}
 header{padding-top:14px}
}
@media(max-width:680px){
 #poses{grid-template-columns:repeat(2,minmax(0,1fr))}
 header{padding:12px 0}
 figcaption{font-size:12px}
}
@media(max-width:475px){
 button{font-size:12px;gap:4px;padding:0 7px;height:32px}
 #pause{min-width:73px}
 .tools{gap:5px}
 #selected{font-size:11px}
 .team{grid-template-columns:repeat(10,minmax(0,1fr));gap:2px}
 h2{grid-column:1/-1;font-size:11px}
}
@media(max-height:510px){header{position:static}}
</style>
<script type="importmap">${JSON.stringify({imports})}</script>
</head>
<body>
<main>
<header>
<div class="bar">
  <div><h1>Wildlings</h1><p id="selected" aria-live="polite"></p></div>
  <div class="tools">
    <button id="restart" type="button" title="Play every animation from the beginning">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 2v4h4M2 6a6.1 6.1 0 1 1 .4 5"/></svg>Restart
    </button>
    <button id="pause" type="button">
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path class="hold" d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z"/><path class="play" d="M3 1l11 7-11 7z"/></svg><span>Pause</span>
    </button>
  </div>
</div>
<nav aria-label="Choose a character">
  <div class="team" id="codex"><h2>Codex</h2></div>
  <div class="team" id="claude"><h2>Claude</h2></div>
</nav>
</header>
<section id="poses" aria-label="Animations"></section>
</main>
<script type="module">
import {drawHead} from 'office/wild-heads.js'
import {harvest} from 'office/fruit-art.js'
import {drawWildling,poseLabels,residentNames} from 'office/wildlings.js'
(${gallery.toString()})(drawHead,drawWildling,poseLabels,residentNames,harvest)
</script>
</body>
</html>`
export {html as wildlings}

if(process.argv[1]===fileURLToPath(import.meta.url))writePreview('Wildlings.html',html)
