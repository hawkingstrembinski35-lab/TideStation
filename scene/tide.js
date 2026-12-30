(() => {
  'use strict';
  const photo = document.getElementById('sky');
  const stage = document.querySelector('main');
  const options = { motion:68, parallax:true, reactive:true, lowpower:false, pure:false, train:true,character:true,characterstrength:80 };
  const {min, max, exp} = Math;
  const film = tidePainting(photo);
  let character=null, renderError='', view={x:0,y:0,s:1},pointer=null,serial=0;
  let onPlay=false;
  const fit = () => {
    const w = innerWidth, h = innerHeight;
    const s = max(w/1586,h/992);
    // Keep both horns within 16:9 and reserve the lower margin for the Dock.
    const x = (w-1586*s)*.5;
    const y = (h-992*s)*.2;
    view={x,y,s};
    stage.style.transform='translate('+x+'px,'+y+'px) scale('+s+')';
    film.scale(s*(devicePixelRatio||1),battery||options.lowpower);
    character?.size(s*(devicePixelRatio||1),battery||options.lowpower);
    dirty=true;
    schedule();
  };
  let time=0, frameCount=0, last=0, then=0, request=0, cap=30, dirty=true;
  let battery=false, paused=false, loaded=false, frozen=false;
  let earAt=-10, playState=0, sinceStopped=-100;
  let mouseX=0, mouseY=0, x=0, y=0, bass=0, peak=.09, level=0, heardAt=-10;
  const active = () => options.reactive && !options.pure;
  const fps = () => min(cap,options.lowpower || battery ? 12 : 30);
  const hidden = () => paused || document.hidden;
  function draw(dt) {
    const follow=1-exp(-dt*3.6);
    const intensity=options.motion/100;
    const depth=options.parallax?intensity:0;
    x+=(mouseX*depth-x)*follow;
    y+=(mouseY*depth-y)*follow;
    const sample=active() && time-heardAt<.25 && playState!==2 ? level:0;
    peak=max(.09,sample,peak*exp(-dt*.54));
    const goal=Math.sqrt(min(1,sample/peak));
    bass+=(goal-bass)*(1-exp(-dt*(goal>bass?14:3.4)));
    const pass=options.train && intensity>0 ? (time+1.75)%76 : -1;
    film.seaMotion(time,intensity,bass,x,y,pass);
    film.lampMotion(time,intensity,x,y);
    character?.frame(dt,{pointer,playing:playState===1,play:onPlay,reactive:active()},
      options.character && intensity>0 ? options.characterstrength/100 : 0);
    onPlay=false;
    film.flash(active()?time-earAt:100,intensity);
    ++frameCount;
    dirty=false;
  }
  function schedule(){
    if (loaded && !request && !hidden() && !frozen && (options.motion>0 || dirty))
      request=requestAnimationFrame(tick);
  }
  function tick(now) {
    request=0;
    if (hidden() || frozen) return;
    const step=1000/fps();
    const elapsed=now-then;
    if (!last || elapsed+.05>=step) {
      const dt=last?min((now-last)*.001, max(.16,step*.001)):0;
      then=last?now-max(0,elapsed%step):now;
      if (elapsed<step) then=now;
      last=now;
      time+=dt;
      draw(dt);
    }
    schedule();
  }
  function wake(){
    cancelAnimationFrame(request);
    request=0;
    last=0;
    then=0;
    schedule();
  }
  function play(state) {
    if(state===playState) return;
    if(state===1){
      // A momentary stop between tracks is not a new listening session.
      if(active() && !hidden() && time-sinceStopped>6) {earAt=time;onPlay=true;}
    } else sinceStopped=time;
    playState=state;
  }
  function audio(samples) {
    if(!active() || hidden() || !samples || samples.length<128) return;
    let sum=0;
    for(let i=1;i<8;++i) sum+=samples[i]+samples[i+64];
    level=min(1,max(0,sum/14||0));
    heardAt=time;
  }
  window.wallpaperPropertyListener = {
    applyGeneralProperties(p){
      if(Number(p.fps)>0) cap=max(1,Number(p.fps));
      wake();
    },
    applyUserProperties(props){
      for(const name of Object.keys(options)){
        if(!props[name]) continue;
        const v=props[name].value;
        options[name]=(name==='motion'||name==='characterstrength')?max(0,min(100,Number(v)||0)) : v===true || v==='true' || v===1;
      }
      if(!active()) { bass=0; level=0; earAt=-10; onPlay=false; }
      fit();
    },
    setPaused(value){
      paused=Boolean(value);
      wake();
    }
  };
  if (window.wallpaperRegisterAudioListener)
    window.wallpaperRegisterAudioListener(audio);
  if (window.wallpaperRegisterMediaStatusListener)
    window.wallpaperRegisterMediaStatusListener(e=>{if(!e.enabled)play(0);});
  if (window.wallpaperRegisterMediaPlaybackListener)
    window.wallpaperRegisterMediaPlaybackListener(e=>play(e.state));
  addEventListener('mousemove',e=>{
    const px=(e.clientX-view.x)/view.s,py=(e.clientY-view.y)/view.s;
    if(!pointer||px!==pointer.x||py!==pointer.y)pointer={x:px,y:py,serial:++serial};
    mouseX=(e.clientX/innerWidth-.5)*6;
    mouseY=(e.clientY/innerHeight-.5)*4;
  },{ passive:true });
  document.addEventListener('visibilitychange',wake);
  addEventListener('resize',fit);
  if(navigator.getBattery) navigator.getBattery().then(b=>{
    const change=()=>{ battery=!b.charging; fit(); };
    b.addEventListener('chargingchange',change);
    change();
  }).catch(()=>{});
  fit();
  const ready=photo.decode().then(async ()=>{
    if(window.tideCharacter)try{
      character=await window.tideCharacter(document.getElementById('character'));
      fit();
    }catch(error){
      renderError=String(error);console.warn('Character fallback',error);
    }
    loaded=true;
    draw(0);
    schedule();
  });
  // In-page deterministic captures and event regression tests. No URL
  // parameters, command channel, filesystem paths or network listeners.
  window.tideTest=Object.freeze({
    ready,
    frame(seconds=time) {
      if(!loaded || !Number.isFinite(seconds)) return;
      frozen=true;
      time=max(0,seconds);
      wake();
      draw(0);
    },
    resume(){ frozen=false; wake(); },
    state:()=>({time,frames:frameCount,paused,frozen,cap:fps(),bass,playState,earAt,battery,
      rig:character?.state(),renderError,...options}),
    play, audio
  });
})();

