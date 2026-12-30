// The wallpaper owns the clock. No timers run when rendering is paused or hidden.
(() => {
  'use strict';
  const {sin, cos, exp, min, max, hypot, PI} = Math;
  const clamp = n => max(0, min(1, n));
  function smooth(n) {
    n = clamp(n);
    return n * n * (3 - 2 * n);
  }
  function pulse(age, rise, hold, fall) {
    return smooth(age/rise) * (1 - smooth((age-rise-hold)/fall));
  }

  window.tideMotion = (random = Math.random) => {
    const between = (a,b) => a + random() * (b-a);
    let t, lastMove, serial, lookX, lookY, gazeAt, gazeHold, wakeAt, wakeLid, wakeNod, wakeSleep;
    let nextBlink, second, blinkAt, shut, hold, reopen;
    let nextNap, napAt, napHold, nextListen, listenAt, listened, listenEnd;
    let nextWing, wingAt, playAt, smileEnd;
    let breezePhase, breathPhase, tailPhase;

    function reset() {
      t = lastMove = lookX = lookY = 0;
      serial = undefined;
      blinkAt = napAt = listenAt = playAt = wingAt = wakeAt = -100;
      shut = hold = reopen = .1;
      napHold = 0;
      second = false;
      listened = false;
      listenEnd = smileEnd = -100;
      wakeLid = wakeNod = wakeSleep = 0;
      nextBlink = between(3,7);
      nextNap = between(139,151);
      nextListen = Infinity;
      nextWing = between(8,22);
      gazeAt = between(6,14);
      gazeHold = between(1.1,2.3);
      breezePhase = between(0,2*PI);
      breathPhase = between(0,2*PI);
      tailPhase = between(0,2*PI);
    }

    // Sample one wind field at different propagation delays. Even the long strands
    // share the same gust, with more damping on the slower fabric.
    function windAt(s) {
      const a = s + breezePhase;
      const gust = .78 + .14*sin(.43*a) + .08*sin(.251*a + 1.3);
      return gust * (.59*sin(1.69*a + .47*sin(.71*a)) +
                     .26*sin(2.58*a + 1.9) + .15*sin(4.18*a + .8));
    }

    function step(dt, input = {}) {
      dt = Number.isFinite(dt) ? max(0,dt) : 0;
      t += dt;
      const p = input.pointer;
      const sound = input.reactive !== false;
      const playing = !!input.playing && sound;
      if (p && p.serial !== serial) {
        if (t-lastMove > 120) {
          // Sample the previous pose before cancelling the nap, including partly
          // lowered lids. A stream of mouse moves must not restart the wake-up.
          wakeAt = t-dt;
          wakeLid = lastPose.blink;
          wakeNod = lastPose.nod;
          wakeSleep = lastPose.sleep;
          blinkAt = napAt = -100;
          nextBlink = t + between(3,6);
          second = false;
          gazeAt = t + between(5,12);
        }
        serial = p.serial;
        lastMove = t;
      }
      const idle = t-lastMove;
      const sleep = max(smooth((idle-120)/16),wakeSleep*(1-smooth((t-wakeAt)/.94)));
      if (idle < 120 && nextNap < lastMove+139) nextNap = lastMove + between(139,151);
      if (idle >= 139 && t >= nextNap) {
        napAt = t;
        napHold = between(1.25,3.4);
        nextNap = t + between(12,26);
        nextBlink = t + napHold + between(3.4,5.4);
        second = false;
      }
      const nap = pulse(t-napAt, .58, napHold, .82);
      const nod = max(pulse(t-napAt-.15,.95,napHold-.65,.92),
                      wakeNod*(1-smooth((t-wakeAt)/.94)));
      const droop = sleep*(.36+.07*sin(t*.79)+.04*sin(t*1.53));

      if (playing && !listened) nextListen = t+between(8,19);
      if (!playing && listened) {
        listenEnd = t;
        nextListen = Infinity;
      }
      listened = playing;
      if (playing && t >= nextListen && !sleep && t-wakeAt > 2 && t-blinkAt > .65) {
        listenAt = t;
        listenEnd = Infinity;
        nextListen = t+between(19,43);
        nextBlink = t+between(3.5,6.2);
        second = false;
      }
      const enjoy = pulse(t-listenAt,.38,1.18,.56)*(1-smooth((t-listenEnd)/.55));
      if (t >= nextBlink && !nap && !enjoy && t-wakeAt > 1) {
        blinkAt = t;
        const speed = between(.91,1.13)*(1+1.35*sleep);
        shut = .075*speed;
        hold = max(.041*speed, min(.09,dt));
        reopen = .145*speed;
        second = !second && !sleep && random() < .13;
        nextBlink = t+(second ? shut+hold+reopen+between(.08,.17) : between(3,7));
      }
      const blink = max(nap, enjoy, wakeLid*(1-smooth((t-wakeAt)/.72)),
                        droop+(1-droop)*pulse(t-blinkAt,shut,hold,reopen));

      if (t > gazeAt+gazeHold+1.46) {
        gazeAt = t+between(8,21);
        gazeHold = between(.94,2.8);
      }
      const far = pulse(t-gazeAt,.42,gazeHold,.81);
      const dx = p ? p.x-1138 : 0, dy = p ? p.y-237 : 0;
      const near = p ? (1-smooth((hypot(dx,dy*.74)-190)/315))*(1-smooth((idle-1.6)/2.5)) : 0;
      const attention = (1-sleep)*smooth((t-wakeAt-.4)/1.1);
      const gain = 1-exp(-dt/(near > 0 ? .135 : .23));
      lookX += (attention*(.82*near*Math.tanh(dx/165)-.74*(1-near)*far)-lookX)*gain;
      lookY += (attention*(.65*near*Math.tanh(dy/185)-.16*(1-near)*far)-lookY)*gain;

      if (input.play && sound && t-playAt >= 7) {
        playAt = t;
        smileEnd = Infinity;
      }
      if ((!playing && !input.play || !sound) && t < smileEnd) smileEnd = t;
      const smile = pulse(t-playAt,.59,2.65,1.9)*(1-smooth((t-smileEnd)/.6));
      if (t >= nextWing && !sleep) {
        wingAt = t;
        nextWing = t+between(19,42);
      }
      const wing = pulse(t-wingAt,1.04,.3,1.68);
      // Integrate rates so entering/leaving a doze never changes phase abruptly.
      breathPhase += dt*(1.42+.12*sin(t*.48)+.08*sin(t*.173)-.21*sleep);
      tailPhase += dt*(.704+.095*cos(t*.39)-.11*sleep);
      const breath = .86*sin(breathPhase)+.14*sin(2*breathPhase+.31);
      const tail = .78*sin(tailPhase)+.22*sin(tailPhase*1.82+.75);
      const wind = [windAt(t)*.67,windAt(t-.087)*.82,windAt(t-.193),
                    windAt(t-.301)*.92,windAt(t-.382)*.77,windAt(t-.46)*.68];
      lastPose = {blink,gazeX:lookX,gazeY:lookY,smile,nod,breath,wind,wing,tail,sleep};
      return lastPose;
    }
    let lastPose = {blink:0,nod:0};
    reset();
    return {step,reset};
  };
})();
