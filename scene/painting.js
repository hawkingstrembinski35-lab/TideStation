'use strict';

// The picture is our coordinate system. Only redraw patches with actual motion.
// The uncut still keeps tiny details like the earphone cord crisp at native DPI.
function tidePainting(photo) {
  const ctx = id => document.getElementById(id).getContext('2d');
  const sea = ctx('sea'), bud = ctx('bud'), lamp = ctx('lamp');
  const { sin, cos, abs, pow, min, max, PI } = Math;
  const tau = 2 * PI;
  const saturate = n => max(0, min(1, n));
  let seed = 30231;
  function rand() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  function make(w, h, paint, dpi = 2) {
    const el = document.createElement('canvas');
    el.width = w * dpi;
    el.height = h * dpi;
    const g = el.getContext('2d');
    g.scale(dpi, dpi);
    paint(g);
    return el;
  }
  function aura(inner, middle) {
    return make(96, 96, g => {
      const stops = g.createRadialGradient(48,48,0,48,48,48);
      stops.addColorStop(0, inner);
      stops.addColorStop(.33, middle);
      stops.addColorStop(1, 'rgba(195,130,196,0)');
      g.fillStyle = stops;
      g.fillRect(0,0,96,96);
    },1);
  }
  const amber = aura('#ffe3a5','rgba(255,137,59,.32)');
  const pearl = aura('#fffefa','rgba(205,179,255,.34)');
  const flare = make(114,84,g => {
    g.translate(57,42);
    g.fillStyle = '#fffcfa';
    for (let i = 0; i < 4; ++i) {
      g.rotate(PI*.5);
      g.beginPath();
      g.moveTo(-3,0);
      g.quadraticCurveTo(-.7,-2,0,i%2 ? -39 : -24);
      g.quadraticCurveTo(.6,-2,3,0);
      g.fill();
    }
    g.drawImage(pearl,-55,-40,110,80);
  });
  const hit = (g, img, x, y, w, h, a) => {
    g.globalAlpha = saturate(a);
    g.drawImage(img,x-w*.5,y-h*.5,w,h);
  };

  // Build the train once at high resolution, including the bogies, collector
  // diamonds, silhouettes behind warm windows, gangways and destination panels.
  const train = make(286,76,g => {
    function bar(x,y,w,h,col) {
      g.fillStyle=col;
      g.fillRect(x,y,w,h);
    }
    g.translate(15,60);
    const metal = g.createLinearGradient(0,-29,0,0);
    metal.addColorStop(0,'#a79096');
    metal.addColorStop(.17,'#684e66');
    metal.addColorStop(.59,'#573d59');
    metal.addColorStop(.6,'#457089');
    metal.addColorStop(.8,'#264259');
    metal.addColorStop(1,'#17243d');
    bar(120,-19,18,12,'#212138');
    for (let car=0; car<2; ++car) {
      g.save();
      g.translate(130*car,0);
      g.lineWidth=1.3;
      g.strokeStyle='#31243f';
      g.beginPath();
      g.moveTo(21,-30);
      g.lineTo(30,-39);
      g.lineTo(41,-30);
      g.lineTo(30,-26);
      g.closePath();
      g.stroke();
      bar(22,-40,16,1,'#211f39');
      bar(8,-31,42,3,'#342a45');
      bar(66,-31,40,5,'#3c344f');
      bar(69,-31,38,.8,'#ae8a8e');
      bar(4,-6,118,4,'#171e36');
      bar(38,-4,42,3,'#262742');
      for (const x of [10,93]) bar(x,-5,20,5,'#101631');
      g.fillStyle = metal;
      g.beginPath();
      g.moveTo(0,-5); g.lineTo(0,-23);
      g.quadraticCurveTo(0,-29,7,-29);
      g.lineTo(119,-29);
      g.quadraticCurveTo(126,-29,126,-23);
      g.lineTo(126,-5); g.closePath();
      g.fill();
      bar(4,-29,116,.7,'#e2ac98');
      bar(0,-12,126,1.25,'#f8b368');
      bar(0,-8,126,.6,'#65819b');
      for(let i=0;i<12;++i) {
        const x = 4+i*10;
        const door = i===1||i===6||i===10;
        if (door) {
          bar(x-1,-25,10,20,'#324358');
          bar(x,-24,8,19,'#69505d');
        }
        const h = door?10:8;
        const w = door?6:8;
        bar(x,-23,8,11,'#3f2d45');
        bar(x+1,-22,w,h,rand()>.6?'#ffe895':'#ffaa5e');
        bar(x+1,-22,w,1.5,'#ffefbc');
        bar(x+1+w*.5,-22,.65,h,'#b36541');
        if (rand()>.32) {
          g.fillStyle='#64364c';
          g.beginPath();
          g.arc(x+3+rand()*2,-16.7,1.34,0,tau);
          g.fill();
          bar(x+2,-15.9,4,2,'#6f4048');
        }
        hit(g,amber,x+3,-18,21,21,.39);
        g.globalAlpha=1;
      }
      bar(49,-26,10,2,'#ffc771');
      bar(61,-26,31,1,'#896375');
      g.restore();
    }
    bar(249,-24,6,10,'#ffe198');
    bar(253,-13,3,2,'#ffedb3');
    hit(g,amber,255,-12,24,24,.94);
    hit(g,pearl,255,-12,23,3,.98);
    hit(g,amber,1,-12,12,12,.74);
  },3);

  const track = x => 428.6 + x * .007;
  const depth = x => 1.22 - x * .00078;
  const powerLines = make(808,106, g => {
    g.translate(0,-347);
    const poles = [-10,206,389,540,661,753,801];
    for(let i=1;i<poles.length;++i){
      const x=poles[i], prev=poles[i-1], s=depth(x), y=track(x)-40*s;
      const p=track(prev)-40*depth(prev);
      g.globalAlpha=(.88-i*.082)*(i===1?.48:i===2?.75:1);
      g.fillStyle='#0e1a36';
      g.fillRect(x,y-23*s,1.8*s,65*s);
      g.fillRect(x-14*s,y-18*s,27*s,1.2*s);
      g.fillRect(x-12*s,y-21*s,2*s,4*s);
      g.fillRect(x+7*s,y-21*s,2*s,4*s);
      g.strokeStyle='#15152d';
      g.lineWidth=.92*s;
      g.beginPath();
      g.moveTo(x,y);g.lineTo(x-13*s,y-11*s);
      g.lineTo(x+7*s,y-11*s);
      g.moveTo(prev,p);g.lineTo(x,y);
      g.moveTo(prev,p-17*depth(prev));
      g.quadraticCurveTo((x+prev)*.5,(p+y)*.5+6*s,x,y-17*s);
      g.stroke();
    }
  });

  // Hand-traced mask excludes her knees and hair, the station deck and mooring.
  const water = new Path2D(
    'M 0 469 L 555 469 L 730 463 L 805 450 L 986 450 '+
    'L 981 486 L 990 509 L 995 531 L 961 537 '+
    'L 853 535 L 832 554 Q 794 554 771 580 L 743 644 L 699 730 '+
    'L 596 751 L 594 722 L 509 725 L 507 762 L 0 838 Z'
  );
  const rails = new Path2D('M0 334 H805 V447 H0 Z');
  const glints=[];
  for(let i=0;i<215;++i) {
    const d=rand()**1.6;
    const x=[310,403,554,655,656,829,901,964][i%8]+(rand()-.5)*(51+d*51);
    glints.push({x,y:467+268*d,w:1+rand()*(6+7*d),v:rand()*2+1.4,p:rand()*tau});
  }
  const streaks=[];
  const reflection = make(30,10,g=>{
    g.drawImage(amber,-1,0,32,10);
    g.fillStyle='rgba(255,128,44,.63)';
    g.fillRect(3,4.15,23,1.3);
    g.fillStyle='#ffa13c';
    g.fillRect(7,4,10,1.92);
    g.fillRect(21,4,4,1.58);
    g.fillStyle='#ffdc79';
    g.fillRect(10,4.5,5,.88);
  });
  for(let i=0;i<460;++i){
    const d=pow(rand(),1.6);
    streaks.push({x:(i%4)*60+35+(rand()+rand()-1)*(31+31*d), d, w:rand()*18+6,
      v:1.5+rand()*3.8,p:rand()*tau});
  }
  let dpi=0;
  function scale(displayScale,low) {
    const d=low?1:Math.ceil(max(1,min(2,displayScale))*4)/4;
    if (dpi===d) return;
    dpi=d;
    sea.canvas.width=1056*dpi;
    sea.canvas.height=534*dpi;
    sea.setTransform(dpi,0,0,dpi,0,-318*dpi);
    sea.imageSmoothingEnabled=true;
  }
  function seaMotion(t,force,bass,x,y,pass) {
    sea.globalAlpha=1;
    sea.clearRect(0,318,1056,534);
    const center = 1140-1316*Math.exp(-pass*.123);
    const s = depth(center);
    const opacity = saturate((839-center)/118);
    const visible = pass>=0 && opacity>0 && center>-176;
    sea.save();
    sea.clip(water);
    // Subpixel strip refraction. The amplitude grows toward the near plane.
    // Round all draw destinations to physical pixels so no seams shine through.
    let r=0;
    while(r < 396*dpi) {
      const sy=449+r/dpi;
      const d=(sy-449)/396;
      const dh=(dpi===1?3: (d>.35?5:3))/dpi;
      const wave=sin(sy*.455+t*1.56)+.62*sin(sy*.798-t*1.82)+.56*sin(sy*.14+t);
      const dx=force*(.85+2*d+bass*.48)*wave;
      const dy=force*.58*sin(sy*.24+t*.92);
      sea.drawImage(photo,6,sy+dy,1045,dh,6+dx,sy,1045,dh);
      r+=Math.round(dh*dpi);
    }
    sea.globalCompositeOperation='lighter';
    for (let col=0;col<3;col++){
      sea.fillStyle=col===0?'#efaa82':col===1?'#ffddbd':'#a9b4f8';
      for(let i=col;i<glints.length;i+=3){
        const a=glints[i];
        const v=t*a.v+a.p;
        const k=sin(v)*cos(v*.33);
        if (k<.26) continue;
        sea.globalAlpha=(k-.26)*force*(.42+.25*bass);
        sea.drawImage(reflection,a.x+sin(v*.47)*5,a.y+sin(t+a.p)*1.55,a.w*k*2,6);
      }
    }
    // Lamps on each carriage travel together with four broken vertical reflections.
    if(visible){
      for(let i=0;i<4;++i){
        const xx=center+s*(i*60-93);
        hit(sea,amber,xx,490,67*s,204*s,.34*opacity);
      }
      sea.fillStyle='#ffae63';
      for(let i=0;i<streaks.length;i++){
        const a=streaks[i],v=t*a.v+a.p;
        const k=.52+.48*sin(v);
        const xx=center+(a.x-128)*s+(4+5*a.d)*sin(v*.5);
        const yy=470+a.d*162*s+sin(v*.65)*1.6;
        const q=a.w*s*(.64+k*.7);
        sea.globalAlpha=saturate(k*(1.18-a.d)*opacity*.53);
        sea.drawImage(reflection,xx-.5*q,yy,q,4+k*4);
      }
    }
    sea.restore();
    sea.save();
    sea.clip(rails);
    sea.translate(x*.23,y*.12);
    if(visible) {
      sea.save();
      sea.globalAlpha=opacity;
      sea.translate(center,track(center)+2);
      sea.transform(s,.007*s,0,s,0,0);
      sea.drawImage(train,-143,-60,286,76);
      sea.restore();
    }
    sea.globalAlpha=.91;
    sea.drawImage(powerLines,0,347,808,106);
    sea.restore();
  }

  const flecks = [];
  for(let i=0;i<23;++i){
    flecks.push({x:56+rand()*145,y:83+rand()*114,r:.52+rand(),p:rand()*tau});
  }
  function lampMotion(t,force,x,y) {
    lamp.setTransform(1.5,0,0,1.5,0,0);
    lamp.clearRect(0,0,290,296);
    if(force===0) return;
    hit(lamp,amber,141,106,209,196,force*(.27+.044*sin(t*2.31)+.032*cos(t*1.75)));
    hit(lamp,amber,141+x,115+y,191,9,force*(.19+.07*sin(t)));
    lamp.fillStyle='#fff0cd';
    for(let i=0;i<flecks.length;i++) {
      const f=flecks[i];
      const v=f.p+t*.54;
      const dx=(6+f.p)*sin(v*.94);
      lamp.globalAlpha=force*.92*max(0,cos(v*1.75));
      lamp.beginPath();
      lamp.arc(f.x+dx+x*f.r,f.y+10*cos(v)+y*f.r,f.r*.69,0,tau);
      lamp.fill();
    }
    // A single bead from the station canopy every now and then.
    const u=(t+6.93)%14;
    if (u<2.48) {
      const z=max(0,u-1.72);
      lamp.globalAlpha=force*.78*saturate(u)*saturate((2.48-u)*4);
      lamp.beginPath();
      lamp.ellipse(42+x+z*6,39+y+z*z*406,1.24,1.1+u*.73+z*8,0,0,tau);
      lamp.fill();
    }
  }
  let lit = false;
  function flash(age,force) {
    if(age>=1.85 || age<0 || !force) {
      if(lit) bud.clearRect(0,0,178,148);
      lit=false;
      return;
    }
    lit=true;
    bud.setTransform(1.5,0,0,1.5,0,0);
    bud.clearRect(0,0,178,148);
    const u=age/1.85, k=sin(PI*pow(u,.64));
    hit(bud,pearl,87,73,143*k,138*k,force*.72*k);
    hit(bud,flare,79+u*16,66-u*5,90*k*k,66*k*k,force*k);
  }
  return { scale, seaMotion, lampMotion, flash };
}
