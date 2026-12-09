/* =========================================================
   Effects — falling rose petals (front canvas) and drifting
   golden motes (back canvas). Sprites are pre-rendered once,
   so each frame is just a handful of drawImage calls.
   ========================================================= */
(function (global) {
  'use strict';

  const reduceMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PETAL_COLORS = [
    ['#4a0614', '#a3122a', '#e4607a'],
    ['#6e1630', '#d4567a', '#f8b8c6'],
    ['#3a0410', '#8e1029', '#cf3c58'],
    ['#93445a', '#f0a8ba', '#ffe4ea'],
    ['#5a0a1c', '#b8203f', '#f08a98']
  ];

  function makePetalSprite(colors) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 80;
    const g = c.getContext('2d');
    g.beginPath();
    g.moveTo(32, 76);
    g.bezierCurveTo(6, 62, 2, 28, 18, 11);
    g.quadraticCurveTo(26, 3, 32, 10);
    g.quadraticCurveTo(38, 3, 46, 11);
    g.bezierCurveTo(62, 28, 58, 62, 32, 76);
    g.closePath();
    const grad = g.createLinearGradient(32, 76, 32, 4);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(.5, colors[1]);
    grad.addColorStop(1, colors[2]);
    g.fillStyle = grad;
    g.fill();
    g.save();
    g.clip();
    const hl = g.createRadialGradient(22, 26, 2, 22, 26, 30);
    hl.addColorStop(0, 'rgba(255,255,255,.32)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl;
    g.fillRect(0, 0, 64, 80);
    const sh = g.createLinearGradient(64, 0, 30, 0);
    sh.addColorStop(0, 'rgba(20,0,6,.35)');
    sh.addColorStop(1, 'rgba(20,0,6,0)');
    g.fillStyle = sh;
    g.fillRect(0, 0, 64, 80);
    g.restore();
    g.strokeStyle = 'rgba(40,0,10,.25)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(32, 70);
    g.quadraticCurveTo(29, 40, 32, 16);
    g.stroke();
    return c;
  }

  function makeGlowSprite() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,246,220,1)');
    grad.addColorStop(.18, 'rgba(250,220,160,.85)');
    grad.addColorStop(.45, 'rgba(216,170,90,.25)');
    grad.addColorStop(1, 'rgba(216,170,90,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  const rand = (a, b) => a + Math.random() * (b - a);

  function Effects(backCanvas, frontCanvas) {
    this.back = backCanvas;
    this.front = frontCanvas;
    this.bctx = backCanvas.getContext('2d');
    this.fctx = frontCanvas.getContext('2d');
    this.sprites = PETAL_COLORS.map(makePetalSprite);
    this.glow = makeGlowSprite();
    this.petals = [];
    this.motes = [];
    this.W = 0; this.H = 0; this.dpr = 1;
    this.last = 0;
    this.running = false;
    this.tick = this.tick.bind(this);
    this.resize = this.resize.bind(this);
  }

  Effects.prototype.resize = function () {
    const w = global.innerWidth;
    const h = global.innerHeight;
    /* ignore tiny height jitters from mobile URL bars */
    if (w === this.W && Math.abs(h - this.H) < 90) return;
    this.W = w; this.H = h;
    this.dpr = Math.min(global.devicePixelRatio || 1, 1.75);
    [this.back, this.front].forEach((c) => {
      c.width = Math.round(w * this.dpr);
      c.height = Math.round(h * this.dpr);
    });
    this.populate();
  };

  Effects.prototype.populate = function () {
    const small = this.W < 700;
    const petalCount = reduceMotion ? 4 : small ? 10 : 17;
    const moteCount = reduceMotion ? 18 : small ? 38 : 75;
    const ambient = this.petals.filter((p) => !p.burst);
    while (ambient.length < petalCount) ambient.push(this.newPetal(true));
    ambient.length = petalCount;
    this.petals = ambient.concat(this.petals.filter((p) => p.burst));
    this.motes = [];
    for (let i = 0; i < moteCount; i++) this.motes.push(this.newMote(true));
  };

  Effects.prototype.newPetal = function (scatter) {
    const drifter = Math.random() < .3;
    return {
      x: drifter ? rand(-80, this.W * .3) : rand(-20, this.W + 20),
      y: scatter ? rand(-this.H, this.H) : rand(-120, -30),
      size: rand(13, 26),
      vx: drifter ? rand(.6, 1.2) : rand(-.25, .25),
      vy: rand(.35, .85),
      sway: rand(.3, 1.1),
      phase: rand(0, Math.PI * 2),
      freq: rand(.008, .02),
      rot: rand(0, Math.PI * 2),
      vr: rand(-.02, .02),
      flip: rand(0, Math.PI * 2),
      vf: rand(.015, .04),
      alpha: rand(.7, .95),
      sprite: this.sprites[(Math.random() * this.sprites.length) | 0],
      burst: false,
      gravity: 0
    };
  };

  Effects.prototype.newMote = function (scatter) {
    return {
      x: rand(0, this.W),
      y: scatter ? rand(0, this.H) : this.H + 10,
      r: rand(.6, 2.3),
      vx: rand(-.08, .08),
      vy: -rand(.05, .28),
      tw: rand(0, Math.PI * 2),
      vtw: rand(.01, .035),
      a: rand(.25, .85)
    };
  };

  /* A gust of petals: from the left edge, or blooming out from a point */
  Effects.prototype.burst = function (opts) {
    opts = opts || {};
    const count = reduceMotion ? Math.ceil((opts.count || 20) / 4) : (opts.count || 20);
    for (let i = 0; i < count; i++) {
      const p = this.newPetal(false);
      p.burst = true;
      if (opts.x != null) {
        const ang = rand(0, Math.PI * 2);
        const spd = rand(1.2, opts.power || 4.5);
        p.x = opts.x + rand(-10, 10);
        p.y = opts.y + rand(-10, 10);
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd - 1.2;
        p.gravity = .045;
        p.sway = rand(.2, .6);
      } else {
        p.x = rand(-260, -30);
        p.y = rand(this.H * .08, this.H * .85);
        p.vx = rand(3.2, 6.8);
        p.vy = rand(-.6, .9);
        p.size = rand(16, 30);
        p.sway = rand(.6, 1.6);
        p.gravity = .004;
      }
      p.vr = rand(-.05, .05);
      p.vf = rand(.03, .07);
      this.petals.push(p);
    }
  };

  Effects.prototype.start = function () {
    if (this.running) return;
    this.running = true;
    this.resize();
    global.addEventListener('resize', this.resize, { passive: true });
    global.requestAnimationFrame(this.tick);
  };

  Effects.prototype.tick = function (t) {
    const dt = this.last ? Math.min((t - this.last) / 16.667, 3) : 1;
    this.last = t;
    const { W, H, dpr, bctx, fctx } = this;

    /* golden motes */
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, this.back.width, this.back.height);
    bctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      m.x += m.vx * dt + Math.sin(m.tw * .7) * .05;
      m.y += m.vy * dt;
      m.tw += m.vtw * dt;
      if (m.y < -10 || m.x < -10 || m.x > W + 10) this.motes[i] = this.newMote(false);
      const alpha = m.a * (.35 + .65 * (.5 + .5 * Math.sin(m.tw)));
      const s = m.r * 9 * dpr;
      bctx.globalAlpha = alpha;
      bctx.drawImage(this.glow, m.x * dpr - s / 2, m.y * dpr - s / 2, s, s);
    }
    bctx.globalAlpha = 1;
    bctx.globalCompositeOperation = 'source-over';

    /* petals */
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, this.front.width, this.front.height);
    for (let i = this.petals.length - 1; i >= 0; i--) {
      const p = this.petals[i];
      p.phase += p.freq * dt;
      p.vy += p.gravity * dt;
      if (p.burst) { p.vx *= Math.pow(.993, dt); }
      p.x += (p.vx + Math.sin(p.phase) * p.sway) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.flip += p.vf * dt;

      const out = p.y > H + 60 || p.x > W + 80 || p.x < -320 || p.y < -400;
      if (out) {
        if (p.burst) { this.petals.splice(i, 1); continue; }
        this.petals[i] = this.newPetal(false);
        continue;
      }

      const k = p.size / 64 * dpr;
      const fx = Math.cos(p.flip);
      const sx = k * (Math.abs(fx) < .12 ? .12 * Math.sign(fx || 1) : fx);
      const sy = k;
      const cos = Math.cos(p.rot);
      const sin = Math.sin(p.rot);
      fctx.setTransform(cos * sx, sin * sx, -sin * sy, cos * sy, p.x * dpr, p.y * dpr);
      fctx.globalAlpha = p.alpha * (.75 + .25 * Math.abs(fx));
      fctx.drawImage(p.sprite, -32, -40);
    }
    fctx.globalAlpha = 1;

    global.requestAnimationFrame(this.tick);
  };

  global.Effects = Effects;
})(window);
