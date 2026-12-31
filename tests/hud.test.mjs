import test from 'node:test'
import assert from 'node:assert/strict'
import {hud,layout,palette} from '../extension/hud.js'

function contrast(a,b){
  function luminance(color){
    const [r,g,b]=color.slice(1).match(/../g).map(byte=>parseInt(byte,16)/255)
      .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    return .2126*r+.7152*g+.0722*b
  }
  const u=luminance(a),v=luminance(b)
  return (Math.max(u,v)+.05)/(Math.min(u,v)+.05)
}

test('the office controls retain readable ink through both sides of twilight and rain',()=>{
  for(const rain of [false,true]){
    const day=palette(0,rain),night=palette(1,rain)
    assert.ok(contrast(day.paper,night.paper)>7)
    for(let i=0;i<=120;i++){
      const p=palette(i/120,rain)
      for(const ink of ['ink','muted','codex','claude']){
        for(const bg of ['paper','well','hover','shade']){
          assert.ok(contrast(p[ink],p[bg])>=4.5,[rain,i,ink,bg,p[ink],p[bg]].join(' '))
        }
      }
    }
    assert.notEqual(day.paper,palette(.25,rain).paper)
    assert.notEqual(night.paper,palette(.75,rain).paper)
  }
  for(const light of [0,.25,.5,.75,1])assert.notEqual(palette(light).paper,palette(light,true).paper)
})

// Capture text and control borders without the optional poster renderer.
function draw(width,lighting,state,rims=[],capsules=[]){
  const marks=[]
  let plate
  const context=new Proxy({
    createLinearGradient(){return {colors:[],addColorStop(t,color){this.colors.push(color)}}},
    beginPath(){plate=null},
    roundRect(x,y,w,h){
      capsules.push({x,y,w,h})
      if(h>=30)plate=w===h?'gear':'bar'
    },
    stroke(){
      if(plate)rims.push({plate,colors:this.strokeStyle.colors??[this.strokeStyle]})
    },
    measureText(text){return {width:text.length*8}},
    fillText(text,x,y){marks.push({text,x,y,font:this.font,ink:this.fillStyle})}
  },{get(target,key){return target[key]??(()=>{})}})
  hud(context,width,600,palette(lighting),state)
  return marks
}

test('the end highlights follow the bar with an even inset on all exposed edges',()=>{
  for(const lighting of [0,1])for(const name of ['codex','link'])for(const action of ['hover','active']){
    const capsules=[]
    draw(1425,lighting,{codex:1,claude:1,connected:true,[action]:name},[],capsules)
    const bar=capsules[0],highlight=capsules.find(r=>r.w<bar.w/2 && r.w>40 && r.w!==r.h)
    const side=name==='link'?bar.x+bar.w-highlight.x-highlight.w:highlight.x-bar.x
    assert.equal(side,highlight.y-bar.y)
    assert.equal(side,bar.y+bar.h-highlight.y-highlight.h)
  }
})

test('the night bar and gear have subdued rims even when settings are open',()=>{
  for(const light of [.5,.75,1]){
    const rims=[]
    draw(1280,light,{codex:0,claude:2,connected:true,active:'settings'},rims)
    assert.deepEqual(new Set(rims.map(r=>r.plate)),new Set(['bar','gear']))
    for(const {plate,colors} of rims)for(const color of colors){
      assert.ok(contrast(color,palette(light).well)<3,plate+' rim too bright '+color)
    }
  }
})

test('all team, count and status labels share one font and stay in their button',()=>{
  for(const width of [340,375,1280,1567])for(const light of [0,.5,1]){
    const rects=layout(width,600)
    for(const [flags,status] of [[{connected:true},'Live'],[{},'Offline'],[{preview:true},'Demo']]){
      const marks=draw(width,light,{codex:2,claude:124,...flags})
      const offline=status==='Offline'
      assert.deepEqual(marks.map(m=>m.text),['Codex',offline?'–':'2','Claude',offline?'–':'124',status])
      assert.equal(new Set(marks.map(m=>m.font)).size,1)
      assert.match(marks[0].font,/^600 13px /)
      assert.equal(new Set(marks.map(m=>m.y)).size,1)
      for(const [i,{x,y}] of marks.entries()){
        const [left,top,w,h]=rects[['codex','codex','claude','claude','link'][i]]
        assert.ok(x>left && x<left+w && y>top && y<top+h)
      }
    }
  }
})
