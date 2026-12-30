// Eyes are bound to the head UVs. Open lashes, pupil, lower lid and closed
// lashes have separate sampling curves; the iris is occluded, never squashed.
function tideFace(ink,lids) {
  'use strict';
  const x0=1080,y0=192,w=128,h=96;
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  g.drawImage(lids,1,0);
  const sleep=g.getImageData(0,0,w,h).data;
  g.drawImage(ink,480-x0,-y0);
  const frame=g.getImageData(0,0,w,h), out=frame.data, base=out.slice();
  const clamp=x=>Math.max(0,Math.min(1,x)), mix=(a,b,k)=>a+(b-a)*k;
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const sample=(a,x,y,c)=>{
    y=Math.min(y0+h-2,Math.max(y0,y));
    const i=Math.floor(x),j=Math.floor(y),p=((j-y0)*w+i-x0)*4+c;
    return mix(mix(a[p],a[p+4],x-i),mix(a[p+w*4],a[p+w*4+4],x-i),y-j);
  };
  // [x, open upper lash, lower waterline, sleeping lash] in painting pixels.
  const eyes=[
   [[1092,246,248,249],[1096,251,254,252],[1100,255,259,257],[1102,255,261,262],
    [1104,251,262,264],[1107,248,262,263],[1110,247,262,262],[1114,247,261,260],
    [1118,248,258,258],[1121,253,256,255],[1125,254,255,254]],
   [[1140,230,232,236],[1145,227,231,238],[1149,224,233,241],[1154,220,234,239],
    [1159,218,233,238],[1164,216.6,231,236],[1170,216,228,234],[1175,217,224,231],
    [1178,217,221,228],[1181,216,219,226],[1185,214,215,224],[1189,213,214,222]]
  ];
  const columns=[];
  for(const keys of eyes){
    for(let x=keys[0][0];x<keys.at(-1)[0];x++){
      const j=keys.findIndex(k=>k[0]>x), a=keys[j-1],b=keys[j];
      const interp=i=>mix(a[i],b[i],(x-a[0])/(b[0]-a[0]));
      columns.push({x,top:interp(1),bottom:interp(2),closed:interp(3),
        mask:smooth((x-keys[0][0])/5)*smooth((keys.at(-1)[0]-x)/5)});
    }
  }
  let previous='';
  return function draw(blink,gazeX,gazeY) {
    const key=[blink,gazeX,gazeY].map(v=>Math.round(v*500)).join('/');
    if(previous===key)return null;
    previous=key;
    out.set(base);
    for(const {x,top,bottom,closed,mask} of columns){
      const shut=mix(top,closed,blink), low=mix(bottom,closed,blink*blink);
      const small=x<1130;
      const center=small?1113:1164, radius=small?8:11;
      const follow=smooth((radius+3-Math.abs(x-center))/4);
      const dx=gazeX*(small?1.82:2.44)*follow,dy=gazeY*1.7*follow;
      for(let y=Math.floor(top-11);y<Math.max(bottom,closed)+7;y++){
        const m=mask*smooth((y-top+11)/5)*smooth((Math.max(bottom,closed)+7-y)/5);
        if(!m) continue;
        const opening=smooth((y-shut-1)/2)*smooth((low-y)/2);
        const gaze=opening*(1-smooth((blink-.6)/.4));
        const p=((y-y0)*w+x-x0)*4;
        // Interpolate the two key drawings along the moving seam of the lid.
        const edge=y-shut;
        const lash=smooth((edge+6)/4)*(1-smooth((edge-.6)/2));
        const upper=smooth((shut+2-y)/3), under=smooth((y-low+1)/3);
        const seal=smooth((blink-.858)/.136);
        for(let c=0;c<3;c++){
          let col=base[p+c];
          if(gaze>0)col=sample(base,x-dx*gaze,y-dy*gaze,c);
          if(blink>0){
            const skin=sample(sleep,x,Math.min(y,closed-4),c);
            const ridge=mix(sample(base,x,top+edge,c),sample(sleep,x,closed+edge,c),blink);
            const lid=mix(mix(col,skin,smooth(blink*6)),ridge,lash);
            col=mix(col,lid,upper);
            const cheek=sample(sleep,x,Math.max(y,closed+5)+.11*Math.min(0,y-closed),c);
            col=mix(col,cheek,under*smooth(blink*2.2)*(1-upper));
            col=mix(col,sleep[p+c],seal);
          }
          out[p+c]=mix(base[p+c],col,m);
        }
      }
    }
    g.putImageData(frame,0,0);
    return canvas;
  };
}
