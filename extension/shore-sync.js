// Only the background worker owns a native port. Keep session details out of
// the settings panel, including during the worker's disconnect grace period.
function summary(office){
  const result={status:'offline',codex:0,claude:0,error:''}
  if(!office?.connected || !Array.isArray(office.workers)){
    if(typeof office?.error==='string')result.error=office.error
    return result
  }
  result.status='live'
  for(const worker of office.workers){
    if(!worker?.agent)continue
    if(worker.team==='codex'||worker.team==='claude')result[worker.team]++
  }
  return result
}

export function watchSync(onUpdate,api=globalThis.chrome,onCast=()=>{}){
  if(!api?.storage?.local || !api.storage.onChanged || !api.runtime?.sendMessage){
    onUpdate({...summary(),status:'preview'})
    onCast(null)
    return {reconnect(){},dispose(){}}
  }

  let disposed=false,revision=-1,timer,last
  let current=summary()
  function show(next){
    if(disposed || (last && next.status===last.status && next.error===last.error &&
      next.codex===last.codex && next.claude===last.claude))return
    last=next
    onUpdate(next)
  }
  function apply(office){
    if(disposed || (office && office.revision<revision))return
    revision=office?.revision??-1
    current=summary(office)
    // Activity and route changes can arrive without changing either counter.
    // Leave session identifiers and project names out of the rendering state.
    if(Array.isArray(office?.workers)){
      const workers=office.workers.map(({agent,...worker})=>({
        ...worker,agent:agent?{since:agent.since,activity:agent.activity}:null,
      }))
      const cast={layout:office.layout,workers}
      if(typeof office.raining==='boolean')cast.raining=office.raining
      if(office.orchard)cast.orchard=office.orchard
      onCast(cast)
    }else onCast(null)
    clearTimeout(timer)
    show(current)
  }
  let changed=false
  function change(changes,area){
    if(area!=='local' || !changes.office)return
    changed=true
    apply(changes.office.newValue)
  }
  async function reconnect(){
    if(disposed)return
    show({...summary(),status:'checking'})
    // A repeat failure with the same reason produces no storage event.
    clearTimeout(timer)
    timer=setTimeout(()=>show(current),1800)
    // The worker reports the result through storage, not a message reply.
    try{await api.runtime.sendMessage({type:'connect'})}catch{}
  }
  api.storage.onChanged.addListener(change)
  reconnect()
  api.storage.local.get('office').then(({office})=>{
    // A newer broadcast may have overtaken the initial read.
    if(changed || disposed)return
    if(office)apply(office)
    else onCast(null)
  },()=>{if(!changed)apply({error:'Unable to read the companion status.'})})
  return {reconnect,dispose(){
    disposed=true
    clearTimeout(timer)
    api.storage.onChanged.removeListener(change)
  }}
}
