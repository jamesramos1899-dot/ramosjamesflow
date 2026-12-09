/* =========================================================
   Main — wires the experience together.
   ========================================================= */
(function () {
  'use strict';

  const body = document.body;
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Opening rosebud ---------- */
  $('introBud').innerHTML = '<defs>' + RoseArt.budDefs('ib') + '</defs>' + RoseArt.budBody('ib');

  /* ---------- Letter-by-letter opening line ---------- */
  (function splitLine() {
    const el = $('introLine');
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    let i = 0;
    text.split(' ').forEach(function (word, w, words) {
      const wordEl = document.createElement('span');
      wordEl.className = 'word';
      wordEl.setAttribute('aria-hidden', 'true');
      Array.from(word).forEach(function (ch) {
        const c = document.createElement('span');
        c.className = 'char';
        c.textContent = ch;
        c.style.setProperty('--i', i++);
        wordEl.appendChild(c);
      });
      el.appendChild(wordEl);
      if (w < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    const ctaDelay = reduceMotion ? .2 : .7 + i * .042 + .6;
    document.querySelector('.intro__cta').style.setProperty('--cta-delay', ctaDelay.toFixed(2) + 's');
  })();

  /* ---------- Bouquet & ambient effects ---------- */
  Bouquet.build($('bouquet'));

  const fx = new Effects($('sky'), $('petals'));
  fx.start();

  /* ---------- Open the surprise ---------- */
  let opened = false;
  $('openBtn').addEventListener('click', function () {
    if (opened) return;
    opened = true;
    this.disabled = true;
    body.classList.add('is-opening');

    const r = document.querySelector('.intro__bud').getBoundingClientRect();
    fx.burst({ x: r.left + r.width / 2, y: r.top + r.height * .3, count: 26, power: 5 });

    setTimeout(function () {
      window.scrollTo(0, 0);
      body.classList.remove('is-intro');
      body.classList.add('is-open');
      $('garden').removeAttribute('aria-hidden');
      $('intro').setAttribute('aria-hidden', 'true');
      if ('inert' in HTMLElement.prototype) $('intro').inert = true;
    }, reduceMotion ? 100 : 950);

    setTimeout(function () { fx.burst({ count: 16 }); }, reduceMotion ? 200 : 2300);
  });

  /* ---------- Tap a flower for a little flurry ---------- */
  $('bouquet').addEventListener('click', function (e) {
    fx.burst({ x: e.clientX, y: e.clientY, count: 8, power: 3.5 });
  });

  /* ---------- Scroll reveals ---------- */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: .2, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  /* ---------- There's something more ---------- */
  $('moreBtn').addEventListener('click', function () {
    const btn = this;
    const wrap = btn.closest('.more');
    const letter = $('letter');
    btn.disabled = true;
    btn.setAttribute('aria-expanded', 'true');
    fx.burst({ count: window.innerWidth < 700 ? 18 : 30 });
    wrap.classList.add('is-leaving');

    setTimeout(function () {
      wrap.hidden = true;
      letter.hidden = false;
      requestAnimationFrame(function () {
        letter.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      });
      setTimeout(function () {
        const c = letter.getBoundingClientRect();
        fx.burst({ x: c.left + c.width / 2, y: c.top + 10, count: 12, power: 4 });
      }, 1300);
    }, 600);
  });

  /* ---------- Music ---------- */
  const musicBtn = $('musicBtn');
  if (!Music.supported) {
    musicBtn.hidden = true;
  } else {
    musicBtn.addEventListener('click', function () {
      const on = Music.toggle();
      musicBtn.setAttribute('aria-pressed', String(on));
      musicBtn.setAttribute('aria-label', on ? 'Mute background music' : 'Play background music');
      musicBtn.querySelector('.music__label').textContent = on ? 'Music on' : 'Play music';
    });
  }

  /* ---------- Glowing cursor (desktop) ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
    const glow = document.querySelector('.cursor-glow');
    const dot = document.querySelector('.cursor-dot');
    let tx = innerWidth / 2, ty = innerHeight / 2;
    let gx = tx, gy = ty, dx = tx, dy = ty;
    let scale = 1, targetScale = 1;
    let active = false;

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!active) { active = true; gx = dx = tx; gy = dy = ty; body.classList.add('has-cursor'); }
      const hovering = !!(e.target.closest && e.target.closest('button, a, .rose'));
      targetScale = hovering ? 2.8 : 1;
      dot.classList.toggle('is-hover', hovering);
    }, { passive: true });
    document.addEventListener('pointerleave', function () { body.classList.remove('has-cursor'); active = false; });

    (function follow() {
      gx += (tx - gx) * .08; gy += (ty - gy) * .08;
      dx += (tx - dx) * .35; dy += (ty - dy) * .35;
      scale += (targetScale - scale) * .18;
      glow.style.transform = 'translate3d(' + gx + 'px,' + gy + 'px,0)';
      dot.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(' + scale.toFixed(3) + ')';
      requestAnimationFrame(follow);
    })();
  }
})();
