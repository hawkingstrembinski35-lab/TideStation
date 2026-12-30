'use strict';
// GPU renderer. Mesh vertices contain painting coordinates followed by twelve
// XY weights. Each strip shares edges, including the seams between skin zones.
async function tideCharacter(canvas){
  const {min,max}=Math;
  const art={};
  await Promise.all(Object.entries(window.tideAtlas).map(async ([name,url])=>{
    const image=new Image();
    image.src=url; await image.decode(); art[name]=image;
  }));
  const face=tideFace(art.ink,art.lids);
  const rig=tideRig(art.ink,art.plate);
  const motion=tideMotion();
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)throw new Error('WebGL unavailable');
  const vertex='attribute vec2 xy; uniform vec4 bounds; varying vec2 uv;\n'+
    'attribute vec4 a,b,c,d,e,f; uniform vec4 u,v,w;\n'+
    'void main(){uv=(xy-bounds.xy)/bounds.zw;'+
    'vec2 p=xy+a.xy*u.x+a.zw*u.y+b.xy*u.z+b.zw*u.w+'+
    'c.xy*v.x+c.zw*v.y+d.xy*v.z+d.zw*v.w+e.xy*w.x+e.zw*w.y+f.xy*w.z+f.zw*w.w;'+
    'gl_Position=vec4((p.x-480.)/553.-1.,1.-p.y/496.,0.,1.);}';
  const fragment='precision highp float; varying vec2 uv; uniform sampler2D art;'+
    'void main(){gl_FragColor=texture2D(art,uv);}';
  let program,loc,layers,enabled=false,valid=false;
  function upload(layer) {
    const {x,y,w,h,step,bind}=layer;
    const nx=Math.ceil(w/step),ny=Math.ceil(h/step);
    const mesh=new Float32Array((nx+1)*(ny+1)*26), indices=new Uint16Array(nx*ny*6);
    let cursor=0;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const s=j*(nx+1)+i, off=s*26;
      const px=x+min(i*step,w),py=y+min(j*step,h);
      mesh[off]=px;mesh[off+1]=py;
      bind(px,py,mesh.subarray(off+2,off+26));
      if(i<nx&&j<ny){
        const r=s+nx+1;
        indices[cursor++]=s;indices[cursor++]=s+1;indices[cursor++]=r;
        indices[cursor++]=r;indices[cursor++]=s+1;indices[cursor++]=r+1;
      }
    }
    const buffer=gl.createBuffer(),elements=gl.createBuffer(),texture=gl.createTexture();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer.canvas);
    return {x,y,w,h,buffer,elements,texture,count:indices.length};
  }
  function init(){
    program=gl.createProgram();
    for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,src); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    loc=Object.fromEntries(['bounds','u','v','w'].map(k=>[k,gl.getUniformLocation(program,k)]));
    loc.attributes=['xy','a','b','c','d','e','f'].map(name=>gl.getAttribLocation(program,name));
    for(const index of loc.attributes)gl.enableVertexAttribArray(index);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    layers=rig.map(upload);
    valid=true;
  }
  init();
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();valid=false;canvas.hidden=true;
  });
  canvas.addEventListener('webglcontextrestored',init);
  function size(scale,low){
    const resolution=low?1:max(1,min(2,scale));
    const w=Math.round(1106*resolution),h=Math.round(992*resolution);
    if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
  }
  function render(p,strength){
    const s=strength;
    const eyes=face(p.blink,p.gazeX*s,p.gazeY*s);
    gl.useProgram(program);
    if(eyes){
      gl.bindTexture(gl.TEXTURE_2D,layers[0].texture);
      gl.texSubImage2D(gl.TEXTURE_2D,0,600,192,gl.RGBA,gl.UNSIGNED_BYTE,eyes);
    }
    gl.uniform4f(loc.u,p.breath*s,p.nod*s,p.wind[0]*s,p.wind[1]*s);
    gl.uniform4f(loc.v,p.wind[2]*s,p.wind[3]*s,p.wind[4]*s,p.wind[5]*s);
    gl.uniform4f(loc.w,p.wing*s,p.tail*s,0,p.smile*s);
    gl.disable(gl.BLEND);
    for(const layer of layers){
      gl.uniform4f(loc.bounds,layer.x,layer.y,layer.w,layer.h);
      gl.bindTexture(gl.TEXTURE_2D,layer.texture);
      gl.bindBuffer(gl.ARRAY_BUFFER,layer.buffer);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,layer.elements);
      loc.attributes.forEach((a,i)=>gl.vertexAttribPointer(a,i===0?2:4,gl.FLOAT,false,104,i===0?0:8+(i-1)*16));
      gl.drawElements(gl.TRIANGLES,layer.count,gl.UNSIGNED_SHORT,0);
      gl.enable(gl.BLEND);
    }
    canvas.hidden=false;
  }
  let pose=null;
  function frame(dt,input,strength){
    if(!valid||!strength){
      canvas.hidden=true;
      if(enabled){motion.reset();pose=null;enabled=false;}
      return null;
    }
    enabled=true;
    pose=motion.step(dt,input);
    render(pose,strength);
  }
  return {frame,size,state:()=>({valid,enabled,pose})};
}
