/* =========================================================
   RoseArt — procedural, layered SVG roses and rosebuds.
   Each rose is built from rings of hand-shaped petals with
   per-petal gradients, rolled edges, cast shadows and a
   spiral heart, then returned as a self-contained SVG.
   ========================================================= */
(function (global) {
  'use strict';

  const PALETTES = {
    crimson: { base: '#3b0410', mid: '#8e0f26', light: '#d23a52', edge: '#f39aa6', heart: '#24020a' },
    deep:    { base: '#2a020b', mid: '#6e0a1d', light: '#b01e38', edge: '#e2687a', heart: '#170106' },
    pink:    { base: '#6b1a33', mid: '#c84a6c', light: '#ee93a9', edge: '#fdd8e0', heart: '#450d20' },
    blush:   { base: '#8a3a50', mid: '#de889e', light: '#f6c0cc', edge: '#fff1f3', heart: '#5e1f33' }
  };

  /* Small seeded PRNG so every rose is unique but stable between visits */
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const f = (n) => (Math.round(n * 10) / 10).toString();

  /* A rose petal: base at origin, growing upward, with a soft notched crown */
  function petalPath(w, h) {
    return 'M0 0' +
      'C' + f(w * .62) + ' ' + f(-h * .08) + ' ' + f(w * .72) + ' ' + f(-h * .72) + ' ' + f(w * .36) + ' ' + f(-h * .96) +
      'Q' + f(w * .14) + ' ' + f(-h * 1.04) + ' 0 ' + f(-h * .93) +
      'Q' + f(-w * .14) + ' ' + f(-h * 1.04) + ' ' + f(-w * .36) + ' ' + f(-h * .96) +
      'C' + f(-w * .72) + ' ' + f(-h * .72) + ' ' + f(-w * .62) + ' ' + f(-h * .08) + ' 0 0Z';
  }

  /* Lighter crescent that reads as the petal's edge rolling back */
  function curlPath(w, h) {
    return 'M' + f(-w * .44) + ' ' + f(-h * .88) +
      'Q0 ' + f(-h * .78) + ' ' + f(w * .44) + ' ' + f(-h * .88) +
      'Q' + f(w * .2) + ' ' + f(-h * 1.0) + ' 0 ' + f(-h * .93) +
      'Q' + f(-w * .2) + ' ' + f(-h * 1.0) + ' ' + f(-w * .44) + ' ' + f(-h * .88) + 'Z';
  }

  function spiralPath(turns, rMax, rot) {
    let d = '';
    const N = 56;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const th = rot + t * turns * Math.PI * 2;
      const r = 1 + t * rMax;
      d += (i ? 'L' : 'M') + f(Math.cos(th) * r) + ' ' + f(Math.sin(th) * r);
    }
    return d;
  }

  /* A curved sliver of petal wrapping around the heart (seen edge-on from above) */
  function crescentPath(r, start, span, thick) {
    const N = 14;
    let outer = '';
    let inner = '';
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const th = start + t * span;
      const w = Math.sin(Math.PI * t) * thick;
      const ro = r + w;
      const ri = r - w * .35;
      outer += (i ? 'L' : 'M') + f(Math.cos(th) * ro) + ' ' + f(Math.sin(th) * ro);
      inner = 'L' + f(Math.cos(th) * ri) + ' ' + f(Math.sin(th) * ri) + inner;
    }
    return outer + inner + 'Z';
  }

  const LIGHT = -2.3; /* light falls from the upper left (radians) */

  const LAYERS = [
    { n: 5, h: 98, w: 66, g: 'o', shadow: 0,   curl: .34 },
    { n: 5, h: 85, w: 60, g: 'o', shadow: .34, curl: .3 },
    { n: 5, h: 70, w: 52, g: 'm', shadow: .4,  curl: .26 },
    { n: 4, h: 54, w: 44, g: 'm', shadow: .45, curl: .22 },
    { n: 4, h: 40, w: 34, g: 'i', shadow: .5,  curl: .16 },
    { n: 3, h: 27, w: 25, g: 'i', shadow: .55, curl: 0 }
  ];

  function roseSVG(paletteKey, seed) {
    const p = PALETTES[paletteKey] || PALETTES.crimson;
    const rnd = rng(seed * 9973 + 17);
    const id = 'r' + seed;

    const defs =
      '<defs>' +
      '<linearGradient id="' + id + 'o" x1="0" y1="1" x2="0" y2="0">' +
        '<stop offset="0" stop-color="' + p.base + '"/><stop offset=".4" stop-color="' + p.mid + '"/>' +
        '<stop offset=".8" stop-color="' + p.light + '"/><stop offset="1" stop-color="' + p.edge + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'm" x1="0" y1="1" x2="0" y2="0">' +
        '<stop offset="0" stop-color="' + p.heart + '"/><stop offset=".5" stop-color="' + p.mid + '"/>' +
        '<stop offset=".88" stop-color="' + p.light + '"/><stop offset="1" stop-color="' + p.edge + '" stop-opacity=".9"/></linearGradient>' +
      '<linearGradient id="' + id + 'i" x1="0" y1="1" x2="0" y2="0">' +
        '<stop offset="0" stop-color="' + p.heart + '"/><stop offset=".6" stop-color="' + p.base + '"/>' +
        '<stop offset="1" stop-color="' + p.light + '"/></linearGradient>' +
      '<radialGradient id="' + id + 's"><stop offset="0" stop-color="#1a0008" stop-opacity=".55"/>' +
        '<stop offset=".7" stop-color="#1a0008" stop-opacity=".18"/><stop offset="1" stop-color="#1a0008" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'k"><stop offset="0" stop-color="#000"/><stop offset=".6" stop-color="' + p.heart + '"/>' +
        '<stop offset="1" stop-color="' + p.base + '" stop-opacity="0"/></radialGradient>' +
      '</defs>';

    let body = '';
    let angle = rnd() * 360;

    LAYERS.forEach(function (L) {
      angle += 360 / L.n / 2 + (rnd() - .5) * 24;
      let shadows = '';
      let petals = '';
      for (let i = 0; i < L.n; i++) {
        const a = f(angle + i * 360 / L.n + (rnd() - .5) * 16);
        const h = L.h * (.9 + rnd() * .15);
        const w = L.w * (.9 + rnd() * .18);
        const d = petalPath(w, h);
        if (L.shadow) {
          shadows += '<path d="' + d + '" transform="rotate(' + a + ') translate(0 4) scale(1.08)" fill="#100008" opacity="' + L.shadow + '"/>';
        }
        /* petals turned away from the light fall into soft shade */
        const dir = (Number(a) - 90) * Math.PI / 180;
        const lit = Math.cos(dir - LIGHT);
        petals += '<g transform="rotate(' + a + ')">' +
          '<path d="' + d + '" fill="url(#' + id + L.g + ')" stroke="' + p.edge + '" stroke-opacity=".26" stroke-width=".7"/>';
        if (lit < .2) {
          petals += '<path d="' + d + '" fill="#14000a" opacity="' + f((.2 - lit) * .22) + '"/>';
        } else if (lit > .5) {
          petals += '<path d="' + d + '" fill="#fff" opacity="' + f((lit - .5) * .12) + '"/>';
        }
        if (L.curl) {
          petals += '<path d="' + curlPath(w, h) + '" fill="' + p.edge + '" opacity="' + L.curl + '"/>';
        }
        /* faint crease down the petal */
        petals += '<path d="M0 ' + f(-h * .12) + 'Q' + f((rnd() - .5) * w * .3) + ' ' + f(-h * .5) + ' 0 ' + f(-h * .82) +
          '" fill="none" stroke="' + p.heart + '" stroke-opacity=".22" stroke-width=".9"/>';
        petals += '</g>';
      }
      body += shadows + petals;
    });

    /* the tightly furled heart: dark well, wrapped petal slivers, a last curl */
    body += '<circle r="22" fill="url(#' + id + 'k)" opacity=".85"/>';
    const wraps = [[25, 5.5], [20, 5], [15.5, 4.5], [11.5, 4], [8, 3.4], [5, 2.6]];
    let start = rnd() * Math.PI * 2;
    wraps.forEach(function (wr, i) {
      start += 2.1 + rnd() * .8;
      const span = 2.6 + rnd() * 1.2;
      body += '<path d="' + crescentPath(wr[0], start, span, wr[1]) + '" fill="url(#' + id + (i < 2 ? 'm' : 'i') + ')"' +
        ' stroke="' + p.light + '" stroke-opacity="' + (i < 3 ? .55 : .4) + '" stroke-width=".8"/>';
    });
    body += '<path d="' + spiralPath(1.4, 4.5, rnd() * 6) + '" fill="none" stroke="' + p.heart + '" stroke-opacity=".7" stroke-width="1" stroke-linecap="round"/>';

    const tilt = f((rnd() - .5) * 30);

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -120 240 240">' + defs +
      '<ellipse cx="6" cy="12" rx="98" ry="86" fill="url(#' + id + 's)"/>' +
      '<g transform="rotate(' + tilt + ') scale(1 .86)">' + body + '</g>' +
      '</svg>';
  }

  function roseDataURI(paletteKey, seed) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(roseSVG(paletteKey, seed));
  }

  /* ---------- Rosebud (coordinates in a 200 x 300 box) ---------- */

  function budDefs(P) {
    return '' +
      '<linearGradient id="' + P + 'bk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2506a"/>' +
        '<stop offset=".45" stop-color="#9e1431"/><stop offset="1" stop-color="#3f0511"/></linearGradient>' +
      '<linearGradient id="' + P + 'wl" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="#4f0716"/>' +
        '<stop offset=".6" stop-color="#b01d3c"/><stop offset="1" stop-color="#ee7187"/></linearGradient>' +
      '<linearGradient id="' + P + 'wr" x1="1" y1="0" x2="0" y2=".3"><stop offset="0" stop-color="#3e0511"/>' +
        '<stop offset=".55" stop-color="#97162f"/><stop offset="1" stop-color="#d9475f"/></linearGradient>' +
      '<linearGradient id="' + P + 'gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d8a45"/>' +
        '<stop offset="1" stop-color="#1d3a1c"/></linearGradient>' +
      '<radialGradient id="' + P + 'tp" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#ffa3b4"/>' +
        '<stop offset="1" stop-color="#c22a48"/></radialGradient>';
  }

  function budBody(P, withStem) {
    let s = '';
    if (withStem !== false) {
      s += '<path d="M100 158C98 200 106 245 101 300" stroke="#2c4d24" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
        '<path d="M100 158C98 200 106 245 101 300" stroke="#6f9a58" stroke-opacity=".45" stroke-width="1.2" fill="none" transform="translate(-1.2 0)"/>' +
        '<path d="M102 236C120 218 146 214 164 222C148 236 124 244 102 236Z" fill="url(#' + P + 'gr)"/>' +
        '<path d="M104 235Q132 226 160 222" stroke="#a7c98f" stroke-opacity=".45" stroke-width=".9" fill="none"/>' +
        '<path d="M103 196l7-5-5 8z" fill="#2c4d24"/>';
    }
    s += '<path d="M100 40C142 44 152 100 141 140C131 166 69 166 59 140C48 100 58 44 100 40Z" fill="url(#' + P + 'bk)"/>' +
      '<path d="M84 56C94 44 116 46 120 62C110 57 96 57 84 56Z" fill="url(#' + P + 'tp)" opacity=".9"/>' +
      '<path d="M60 140C54 100 70 70 102 60C90 86 92 126 113 165C90 169 66 159 60 140Z" fill="url(#' + P + 'wl)"/>' +
      '<path d="M140 140C149 104 136 74 110 64C121 96 116 136 95 167C118 169 136 158 140 140Z" fill="url(#' + P + 'wr)"/>' +
      '<path d="M102 61C91 87 93 126 112 163" stroke="#ffb3c0" stroke-opacity=".55" stroke-width="1.3" fill="none"/>' +
      '<path d="M110 65C120 96 116 134 96 165" stroke="#ff9aab" stroke-opacity=".32" stroke-width="1" fill="none"/>' +
      '<path d="M100 160C85 155 64 146 48 116C70 127 88 138 100 150Z" fill="url(#' + P + 'gr)"/>' +
      '<path d="M100 160C115 155 136 147 154 119C130 129 112 139 100 150Z" fill="url(#' + P + 'gr)"/>' +
      '<path d="M98 163C90 150 84 130 82 104C95 122 102 140 105 157Z" fill="url(#' + P + 'gr)"/>' +
      '<path d="M84 108Q92 132 100 156" stroke="#a7c98f" stroke-opacity=".35" stroke-width=".8" fill="none"/>' +
      '<ellipse cx="100" cy="159" rx="14" ry="8" fill="#2e5226"/>';
    return s;
  }

  global.RoseArt = {
    PALETTES: PALETTES,
    rng: rng,
    roseSVG: roseSVG,
    roseDataURI: roseDataURI,
    budDefs: budDefs,
    budBody: budBody
  };
})(window);
