// Only the supplied JPEG has grid lines baked in. Each 72 px boundary
// has two light pixels and a faint dark fringe on either side. Remove
// both before sampling the trees or sharpening the assembled painting.
export function removeSourceGrid({width,height,data}){
  const transmission=[1,1,1,1.045,.865,.82,1.045,1,1,1]
  const light=i=>.2126*data[i]+.7152*data[i+1]+.0722*data[i+2]
  function sweep(length,lines,step,stride){
    for(let edge=0;edge<=length;edge+=72)for(let row=0;row<lines;row++){
      const center=row*stride+edge*step
      const a=edge<6?center+5*step:center-6*step
      const b=edge+5>=length?a:center+5*step
      const start=light(a),range=light(b)-start
      for(let k=-5;k<5;k++){
        if(edge+k<0||edge+k>=length)continue
        const p=center+k*step,t=transmission[k+5],u=(k+6)/11
        // JPEG colour bleed extends beyond the bright line. Use one
        // luminance decision for all three channels, even in turquoise
        // water where the red channel alone differs substantially.
        const contrast=Math.abs(251+(light(p)-251)/t-(start+u*range))
        const keep=Math.min(1,Math.max(0,(contrast-10)/15,(Math.abs(range)-14)/18))
        for(let c=0;c<3;c++){
          // Interpolate smooth washes. Where a pen stroke crosses the
          // line, undo its opacity instead so the ink stays continuous.
          const wash=data[a+c]+(data[b+c]-data[a+c])*u
          const ink=251+(data[p+c]-251)/t
          data[p+c]=wash+keep*(ink-wash)
        }
      }
    }
  }
  sweep(width,height,4,4*width)
  sweep(height,width,4*width,4)
}

// Sample a 1:2:1 kernel in both axes. The wider pass brings out the
// softer painted details, while the narrow pass resolves thin ink.
function blur(luma,i,x,y){
  return (4*luma[i]+2*(luma[i-x]+luma[i+x]+luma[i-y]+luma[i+y])+
    luma[i-y-x]+luma[i-y+x]+luma[i+y-x]+luma[i+y+x])/16
}

// Do this once, before sprite extraction, so moving edges and the ground
// beneath them receive the same treatment.
export function sharpen({width:w,height:h,data}){
  const luma=new Float32Array(w*h)
  for(let i=0;i<luma.length;i++){
    const p=i*4
    luma[i]=.2126*data[p]+.7152*data[p+1]+.0722*data[p+2]
  }
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
    const i=y*w+x,v=luma[i],fine=blur(luma,i,1,w),wide=blur(luma,i,2,2*w)
    const detail=1.65*(v-fine)+.48*(fine-wide)
    if(Math.abs(detail)<1)continue
    // Restrict contrast to the nearby colour range to avoid bright fringes
    // around rocks, leaves and foam. Discard sub-level compression noise.
    const a=luma[i-1],b=luma[i+1],c=luma[i-w],d=luma[i+w]
    const lo=Math.min(v,a,b,c,d),hi=Math.max(v,a,b,c,d)
    // A soft transition covers several pixels. Steepen it a bit more than
    // a native, single-pixel line without accentuating flat paper grain.
    const soft=Math.min(1,(hi-lo)/24,Math.abs(fine-wide)/(1+Math.abs(v-fine)))
    const boost=detail*Math.min(1,(Math.abs(detail)-1)/3)*(1+.85*soft)
    const shift=Math.max(-29,lo-v-3,Math.min(29,hi-v+3,boost))
    for(let p=i*4;p<i*4+3;p++)data[p]+=shift
  }
}

// Increase colour around the existing luminance, preserving hue. Ease off
// in the ink, pale foam and already vivid colours to avoid clipping.
export function enrichColors({data}){
  for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2]
    const light=.2126*r+.7152*g+.0722*b
    const low=Math.min(r,g,b),high=Math.max(r,g,b)
    const weight=Math.min(1,(light-35)/55,(235-light)/35,
      (210-(high-low))/110,low/36,(255-high)/36)
    if(weight<=0)continue
    const gain=.14*weight
    data[i]+=gain*(r-light)
    data[i+1]+=gain*(g-light)
    data[i+2]+=gain*(b-light)
  }
}
