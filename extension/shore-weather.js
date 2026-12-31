// The time slot is the random seed so a new tab, refresh or long sleep
// lands in the same weather, including partway through a transition.
const interval=20*60*1000
const transition=90*1000
const mix=(a,b,t)=>a+(b-a)*t
function smooth(start,end,n){
  const u=Math.min(1,Math.max(0,(n-start)/(end-start)))
  return u*u*(3-2*u)
}

export function hash(n){
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return (n^(n>>>16))>>>0
}
function forecast(slot){
  const chance=hash(slot)/4294967296
  return chance<.60 ? 'clear' : chance<.85 ? 'cloudy' : 'rain'
}

export function weatherAt(time,{lighting,weather}={}){
  const date=new Date(time)
  const hour=lighting==='day'||lighting==='twilight' ? 12 : lighting==='night' ? 23 :
    date.getHours()+date.getMinutes()/60+date.getSeconds()/3600
  // The 2½-hour fades reach twilight at 06:30 and 19:00 local time.
  const night=lighting==='twilight' ? .5 : 1-smooth(5.25,7.75,hour)+smooth(17.75,20.25,hour)
  if(weather==='clear'||weather==='cloudy'||weather==='rain'){
    return {night,clouds:weather==='clear'?0:1,rain:weather==='rain'?1:0,hour}
  }
  const slot=Math.floor(time/interval)
  const from=forecast(slot-1),to=forecast(slot)
  const progress=(time-slot*interval)/transition
  // The shade arrives before the first drops and lifts after the last.
  const cloudy=to!=='clear'
  const clouds=mix(+(from!=='clear'),+cloudy,
    cloudy?smooth(0,.7,progress):smooth(.3,1,progress))
  const wet=to==='rain'
  const rain=mix(+(from==='rain'),+wet,
    wet?smooth(.3,1,progress):smooth(0,.7,progress))
  return {night,clouds,rain,hour}
}
