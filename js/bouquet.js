/* =========================================================
   Bouquet — composes the wrapped bouquet.
   Static layers (paper, stems, leaves, buds, ribbon) are SVG;
   each rose head is its own composited image so the sway and
   bloom animations stay on the GPU and never repaint the scene.
   Coordinates use a 600 x 780 design box.
   ========================================================= */
(function (global) {
  'use strict';

  const W = 600;
  const H = 780;
  const TIE = { x: 300, y: 604 };
  const ROSE_SCALE = 1.14; /* lets neighbouring heads nestle into each other */

  /* back to front */
  const ROSES = [
    { x: 300, y: 200, s: .62, p: 'crimson' },
    { x: 195, y: 236, s: .58, p: 'pink' },
    { x: 405, y: 236, s: .58, p: 'blush' },
    { x: 116, y: 322, s: .54, p: 'crimson' },
    { x: 484, y: 322, s: .54, p: 'pink' },
    { x: 244, y: 300, s: .66, p: 'deep' },
    { x: 358, y: 298, s: .66, p: 'crimson' },
    { x: 160, y: 398, s: .6,  p: 'blush' },
    { x: 440, y: 398, s: .6,  p: 'crimson' },
    { x: 300, y: 374, s: .75, p: 'crimson' },
    { x: 226, y: 452, s: .6,  p: 'pink' },
    { x: 374, y: 452, s: .6,  p: 'deep' }
  ];

  const LEAVES = [
    { x: 240, y: 176, a: -24, l: 92 },
    { x: 360, y: 174, a: 24,  l: 92 },
    { x: 150, y: 252, a: -52, l: 112 },
    { x: 450, y: 252, a: 52,  l: 112 },
    { x: 86,  y: 384, a: -78, l: 104 },
    { x: 514, y: 384, a: 78,  l: 104 },
    { x: 112, y: 446, a: -108, l: 88 },
    { x: 488, y: 446, a: 108,  l: 88 }
  ];

  const BUDS = [
    { x: 246, y: 142, a: -16, s: .42 },
    { x: 362, y: 138, a: 14,  s: .4 },
    { x: 506, y: 234, a: 40,  s: .34 }
  ];

  const SPRIGS = [
    { x: 165, y: 196, a: -34, k: 1 },
    { x: 440, y: 190, a: 30,  k: 1 },
    { x: 78,  y: 292, a: -62, k: .9 },
    { x: 524, y: 300, a: 64,  k: .9 },
    { x: 300, y: 146, a: 2,   k: .8 },
    { x: 92,  y: 214, a: -40, k: .75 }
  ];

  function leaf(l, i) {
    const len = l.l;
    const w = len * .34;
    const g = i % 2 ? 'lfA' : 'lfB';
    let s = '<g transform="translate(' + l.x + ' ' + l.y + ') rotate(' + l.a + ')">' +
      '<path d="M0 0C' + w * .95 + ' ' + -len * .22 + ' ' + w * .85 + ' ' + -len * .72 + ' 0 ' + -len +
      'C' + -w * .85 + ' ' + -len * .72 + ' ' + -w * .95 + ' ' + -len * .22 + ' 0 0Z" fill="url(#' + g + ')"/>' +
      '<path d="M0 ' + -len * .02 + 'Q' + w * .1 + ' ' + -len * .5 + ' 0 ' + -len * .94 +
      '" fill="none" stroke="#b5d29c" stroke-opacity=".38" stroke-width="1.1"/>';
    for (let k = 1; k <= 3; k++) {
      const y = -len * (.18 + k * .18);
      const span = w * (.62 - k * .1);
      s += '<path d="M0 ' + y + 'Q' + span * .5 + ' ' + (y - len * .05) + ' ' + span + ' ' + (y - len * .12) +
        'M0 ' + y + 'Q' + -span * .5 + ' ' + (y - len * .05) + ' ' + -span + ' ' + (y - len * .12) +
        '" fill="none" stroke="#b5d29c" stroke-opacity=".16" stroke-width=".8"/>';
    }
    return s + '</g>';
  }

  function sprig(sp, rnd) {
    const tips = [[-24, -64], [-11, -78], [4, -84], [19, -73], [28, -57], [-30, -44], [15, -52], [-6, -60]];
    let s = '<g transform="translate(' + sp.x + ' ' + sp.y + ') rotate(' + sp.a + ') scale(' + sp.k + ')">' +
      '<path d="M0 40Q2 0 0 -40" stroke="#7d8a62" stroke-width="1.4" fill="none"/>';
    let flowers = '';
    tips.forEach(function (t) {
      s += '<path d="M0 -36Q' + t[0] * .3 + ' ' + (t[1] * .8) + ' ' + t[0] + ' ' + t[1] + '" stroke="#7d8a62" stroke-width=".9" fill="none"/>';
      const n = 3 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) {
        const cx = t[0] + (rnd() - .5) * 9;
        const cy = t[1] + (rnd() - .5) * 9;
        const r = 1.9 + rnd() * 1.6;
        flowers += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) +
          '" fill="#fffaf1" stroke="#e6d6c2" stroke-width=".5"/>';
      }
    });
    return s + flowers + '</g>';
  }

  function backLayer() {
    const rnd = global.RoseArt.rng(42);
    let s = '<svg class="bq-layer bq-back" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><defs>' +
      '<linearGradient id="pb1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fcf3e7"/><stop offset=".55" stop-color="#f1dccb"/><stop offset="1" stop-color="#cfa995"/></linearGradient>' +
      '<linearGradient id="pb2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e4d6"/><stop offset=".6" stop-color="#e1bfae"/><stop offset="1" stop-color="#b98f7d"/></linearGradient>' +
      '<linearGradient id="pb3" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4dfd0"/><stop offset=".6" stop-color="#d8b3a2"/><stop offset="1" stop-color="#a87d6c"/></linearGradient>' +
      '<linearGradient id="lfA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#17321b"/><stop offset=".49" stop-color="#2d5a2c"/><stop offset=".51" stop-color="#4f8044"/><stop offset="1" stop-color="#355f30"/></linearGradient>' +
      '<linearGradient id="lfB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#21422a"/><stop offset=".49" stop-color="#3a6a3a"/><stop offset=".51" stop-color="#5e8f52"/><stop offset="1" stop-color="#2a4d29"/></linearGradient>' +
      global.RoseArt.budDefs('bq') + '</defs>';

    /* fanned tissue paper behind the flowers */
    s += '<path d="M300 612L32 268Q78 168 192 126Z" fill="url(#pb2)"/>' +
      '<path d="M300 612L568 268Q522 168 408 126Z" fill="url(#pb3)"/>' +
      '<path d="M300 612L176 116Q300 78 424 116Z" fill="url(#pb1)"/>' +
      '<path d="M32 268Q78 168 192 126M568 268Q522 168 408 126M176 116Q300 78 424 116" fill="none" stroke="#d8b46a" stroke-opacity=".55" stroke-width="1.2"/>' +
      '<path d="M300 612L176 116M300 612L424 116" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>' +
      '<path d="M300 612L112 190M300 612L488 190" stroke="#8a5a4a" stroke-opacity=".18" stroke-width="1"/>';

    /* stems converging at the tie */
    ROSES.forEach(function (r) {
      const sx = TIE.x + (r.x - 300) * .06;
      const cx = (r.x + TIE.x) / 2 + (r.x - 300) * .12;
      const cy = (r.y + TIE.y) / 2;
      s += '<path d="M' + sx + ' ' + TIE.y + 'Q' + cx + ' ' + cy + ' ' + r.x + ' ' + (r.y + 12) +
        '" stroke="#26421f" stroke-width="5.5" fill="none" stroke-linecap="round"/>';
    });

    SPRIGS.forEach(function (sp) { s += sprig(sp, rnd); });
    LEAVES.forEach(function (l, i) { s += leaf(l, i); });
    BUDS.forEach(function (b) {
      s += '<g transform="translate(' + b.x + ' ' + b.y + ') rotate(' + b.a + ') scale(' + b.s + ') translate(-100 -100)">' +
        global.RoseArt.budBody('bq') + '</g>';
    });

    return s + '</svg>';
  }

  function frontLayer() {
    return '<svg class="bq-layer bq-front" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><defs>' +
      '<linearGradient id="pf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#84183a"/><stop offset=".45" stop-color="#560c22"/><stop offset="1" stop-color="#2a040f"/></linearGradient>' +
      '<linearGradient id="pf2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a02647"/><stop offset=".55" stop-color="#6c1029"/><stop offset="1" stop-color="#3e0716"/></linearGradient>' +
      '<linearGradient id="tis" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde4ea"/><stop offset="1" stop-color="#e9a9b8"/></linearGradient>' +
      '<linearGradient id="gd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a97d38"/><stop offset=".5" stop-color="#f7e5b8"/><stop offset="1" stop-color="#a97d38"/></linearGradient>' +
      '<linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbeecb"/><stop offset=".35" stop-color="#e2bf78"/><stop offset=".7" stop-color="#b08638"/><stop offset="1" stop-color="#f0d9a2"/></linearGradient>' +
      '<linearGradient id="rbd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9b36a"/><stop offset="1" stop-color="#8e6528"/></linearGradient>' +
      '</defs>' +
      /* blush tissue peeking above the wrap */
      '<path d="M96 428Q300 508 504 428L494 448Q300 526 106 448Z" fill="url(#tis)" opacity=".95"/>' +
      /* burgundy paper cone */
      '<path d="M110 440Q300 520 490 440L345 758Q300 772 255 758Z" fill="url(#pf)"/>' +
      '<path d="M490 440Q432 468 372 482L345 758Z" fill="#000" opacity=".2"/>' +
      '<path d="M110 440Q190 478 262 492L300 768Q276 768 255 758Z" fill="url(#pf2)"/>' +
      '<path d="M262 492L300 768" stroke="#f3dca6" stroke-opacity=".3" stroke-width="1"/>' +
      '<path d="M110 440Q300 520 490 440" fill="none" stroke="url(#gd)" stroke-width="2.4"/>' +
      '<path d="M150 470Q220 520 280 700" fill="none" stroke="#fff" stroke-opacity=".06" stroke-width="10"/>' +
      /* satin ribbon */
      '<path d="M184 592Q300 616 416 592L412 612Q300 636 188 612Z" fill="url(#rbd)"/>' +
      '<path d="M186 596Q300 619 414 596" fill="none" stroke="#fff4d6" stroke-opacity=".5" stroke-width="1"/>' +
      '<path d="M296 612C288 642 276 674 262 708L276 702L284 716C294 680 300 646 304 614Z" fill="url(#rbd)"/>' +
      '<path d="M304 612C312 642 324 674 338 708L324 702L316 716C306 680 300 646 296 614Z" fill="url(#rb)"/>' +
      '<path d="M300 606C262 570 222 578 226 600C230 622 268 626 300 606Z" fill="url(#rb)"/>' +
      '<path d="M300 606C338 570 378 578 374 600C370 622 332 626 300 606Z" fill="url(#rb)"/>' +
      '<path d="M300 606C276 590 252 592 251 602C252 612 276 614 300 606Z" fill="#5a3a10" opacity=".32"/>' +
      '<path d="M300 606C324 590 348 592 349 602C348 612 324 614 300 606Z" fill="#5a3a10" opacity=".32"/>' +
      '<path d="M294 598C270 580 242 582 234 596M306 598C330 580 358 582 366 596" fill="none" stroke="#fff6dc" stroke-opacity=".6" stroke-width="1.2"/>' +
      '<ellipse cx="300" cy="607" rx="11" ry="9.5" fill="url(#rb)" stroke="#8e6528" stroke-opacity=".6"/>' +
      '<path d="M294 603Q300 600 306 603" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1"/>' +
      '</svg>';
  }

  function rosesLayer() {
    let s = '';
    ROSES.forEach(function (r, i) {
      const half = 120 * r.s * ROSE_SCALE;
      const left = (r.x - half) / W * 100;
      const top = (r.y - half) / H * 100;
      const width = (half * 2) / W * 100;
      const dur = (5.2 + (i * 1.37) % 3).toFixed(2);
      const delay = (-(i * .83) % 5).toFixed(2);
      const bloom = (1.0 + i * .13).toFixed(2);
      s += '<div class="rose" style="left:' + left.toFixed(3) + '%;top:' + top.toFixed(3) + '%;width:' + width.toFixed(3) +
        '%;--dur:' + dur + 's;--delay:' + delay + 's;--bloom-delay:' + bloom + 's">' +
        '<div class="rose__bloom"><img src="' + global.RoseArt.roseDataURI(r.p, i + 1) + '" alt="" draggable="false" decoding="async"></div></div>';
    });
    return s;
  }

  function build(el) {
    el.innerHTML =
      '<div class="bouquet__glow" aria-hidden="true"></div>' +
      '<div class="bouquet__shadow" aria-hidden="true"></div>' +
      '<div class="bouquet__sway">' +
        backLayer() + frontLayer() + rosesLayer() +
        '<div class="bouquet__light" aria-hidden="true"></div>' +
      '</div>';
  }

  global.Bouquet = { build: build };
})(window);
