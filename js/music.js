/* =========================================================
   Music — a gentle, generative instrumental played live with
   the Web Audio API: warm string-like pads, a soft music-box
   arpeggio and a few drifting melody notes, through reverb.
   Nothing plays until the visitor asks for it.
   ========================================================= */
(function (global) {
  'use strict';

  /* I – vi – IV – V in D major, voiced softly */
  const PROGRESSION = [
    [50, 57, 62, 66, 69, 74],
    [47, 54, 59, 62, 66, 71],
    [43, 50, 55, 59, 62, 67],
    [45, 52, 57, 61, 64, 69]
  ];
  const MELODY = [78, 76, 74, 81, 78, 83, 81, 76];
  const BAR = 4.8; /* seconds per chord */

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  let ctx = null;
  let master, dry, wet, echo;
  let timer = null;
  let nextTime = 0;
  let step = 0;
  let playing = false;
  let suspendTimer = null;

  function impulse(seconds, decay) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function init() {
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    master = ctx.createGain();
    master.gain.value = 0;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 4200;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    master.connect(tone);
    tone.connect(comp);
    comp.connect(ctx.destination);

    const reverb = ctx.createConvolver();
    reverb.buffer = impulse(4, 2.4);
    const reverbOut = ctx.createGain();
    reverbOut.gain.value = .6;
    reverb.connect(reverbOut);
    reverbOut.connect(master);
    wet = reverb;

    dry = ctx.createGain();
    dry.gain.value = .65;
    dry.connect(master);

    const delay = ctx.createDelay(2);
    delay.delayTime.value = BAR / 8 * 1.5;
    const feedback = ctx.createGain();
    feedback.gain.value = .3;
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(reverb);
    echo = ctx.createGain();
    echo.gain.value = .22;
    echo.connect(delay);
    return true;
  }

  function pad(notes, t, dur) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(700, t);
    filter.frequency.linearRampToValueAtTime(1300, t + dur * .5);
    filter.frequency.linearRampToValueAtTime(800, t + dur + 2);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(.045, t + 1.8);
    env.gain.setValueAtTime(.045, t + dur - .2);
    env.gain.linearRampToValueAtTime(0, t + dur + 2.6);
    filter.connect(env);
    env.connect(dry);
    env.connect(wet);

    notes.slice(0, 4).forEach(function (m) {
      [-5, 5].forEach(function (cents, j) {
        const o = ctx.createOscillator();
        o.type = j ? 'triangle' : 'sine';
        o.frequency.value = mtof(m);
        o.detune.value = cents;
        o.connect(filter);
        o.start(t);
        o.stop(t + dur + 2.8);
      });
    });
  }

  function pluck(m, t, vel) {
    const f0 = mtof(m);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vel, t + .012);
    env.gain.exponentialRampToValueAtTime(vel * .35, t + .35);
    env.gain.exponentialRampToValueAtTime(.0001, t + 2.8);
    env.connect(dry);
    env.connect(wet);
    env.connect(echo);
    [[1, 1, 'sine'], [2, .28, 'sine'], [3, .07, 'triangle']].forEach(function (h) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = h[2];
      o.frequency.value = f0 * h[0];
      g.gain.value = h[1];
      o.connect(g);
      g.connect(env);
      o.start(t);
      o.stop(t + 3);
    });
  }

  function bass(m, t) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = mtof(m - 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(.09, t + .4);
    g.gain.exponentialRampToValueAtTime(.0001, t + BAR + .5);
    o.connect(g);
    g.connect(dry);
    o.start(t);
    o.stop(t + BAR + .6);
  }

  function scheduleBar(t) {
    const chord = PROGRESSION[step % PROGRESSION.length];
    pad(chord, t, BAR);
    bass(chord[0], t);

    const arp = [chord[2], chord[3], chord[4], chord[5], chord[4], chord[3]].map((n) => n + 12);
    const stepLen = BAR / 8;
    for (let i = 0; i < 8; i++) {
      if (i > 0 && Math.random() < .22) continue;
      pluck(arp[i % arp.length], t + i * stepLen + Math.random() * .02, .05 + Math.random() * .025);
    }
    if (step % 2 === 1 || Math.random() < .4) {
      const note = MELODY[(step * 3 + ((Math.random() * 2) | 0)) % MELODY.length];
      pluck(note, t + stepLen * (2 + ((Math.random() * 3) | 0)), .06);
    }
    step++;
  }

  function scheduler() {
    while (nextTime < ctx.currentTime + 1.5) {
      scheduleBar(nextTime);
      nextTime += BAR;
    }
  }

  function play() {
    if (!ctx && !init()) return false;
    clearTimeout(suspendTimer);
    const resume = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    resume.then(function () {
      if (!playing) return;
      const now = ctx.currentTime;
      if (nextTime < now) nextTime = now + .1;
      scheduler();
      if (!timer) timer = setInterval(scheduler, 300);
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(.6, now + 3);
    });
    playing = true;
    return true;
  }

  function pause() {
    if (!ctx) return;
    playing = false;
    clearInterval(timer);
    timer = null;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + .9);
    suspendTimer = setTimeout(function () {
      if (!playing) ctx.suspend();
    }, 1000);
  }

  global.Music = {
    toggle: function () {
      if (playing) { pause(); return false; }
      return play();
    },
    get playing() { return playing; },
    get supported() { return !!(global.AudioContext || global.webkitAudioContext); }
  };
})(window);
