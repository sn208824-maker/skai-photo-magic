/* SKAi Photo Magic — бесплатная раскраска по фото прямо в браузере (без ключа, офлайн).
   Конвейер: уменьшение → оттенки серого → сглаживание (bilateral + гаусс) →
   XDoG-линии (разность гауссиан с мягким порогом) + адаптивный порог тёмных контуров →
   очистка мелких пятен → толщина линий. */
(function () {
  'use strict';

  function grayOf(canvas) {
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    var g = new Float32Array(canvas.width * canvas.height);
    for (var i = 0, p = 0; i < d.length; i += 4, p++) {
      var a = d[i + 3] / 255;
      var v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      g[p] = v * a + 255 * (1 - a);
    }
    return g;
  }

  function gaussKernel(sigma) {
    var r = Math.max(1, Math.ceil(sigma * 3));
    var k = new Float32Array(2 * r + 1), s = 0;
    for (var i = -r; i <= r; i++) { var v = Math.exp(-(i * i) / (2 * sigma * sigma)); k[i + r] = v; s += v; }
    for (var j = 0; j < k.length; j++) k[j] /= s;
    return { k: k, r: r };
  }

  function gaussian(src, w, h, sigma) {
    if (sigma <= 0.05) return src.slice();
    var gk = gaussKernel(sigma), k = gk.k, r = gk.r;
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    var x, y, t, xx, yy, acc;
    for (y = 0; y < h; y++) {
      var row = y * w;
      for (x = 0; x < w; x++) {
        acc = 0;
        for (t = -r; t <= r; t++) { xx = x + t; if (xx < 0) xx = 0; else if (xx >= w) xx = w - 1; acc += src[row + xx] * k[t + r]; }
        tmp[row + x] = acc;
      }
    }
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        acc = 0;
        for (t = -r; t <= r; t++) { yy = y + t; if (yy < 0) yy = 0; else if (yy >= h) yy = h - 1; acc += tmp[yy * w + x] * k[t + r]; }
        out[y * w + x] = acc;
      }
    }
    return out;
  }

  // Быстрый bilateral: небольшое окно, сохраняет края и убирает шум/текстуру.
  function bilateral(src, w, h, radius, sigmaR) {
    if (radius < 1) return src.slice();
    var out = new Float32Array(w * h);
    var spatial = new Float32Array((2 * radius + 1) * (2 * radius + 1));
    var ss = 2 * radius * radius * 0.6 + 0.5;
    var idx = 0;
    for (var dy0 = -radius; dy0 <= radius; dy0++) for (var dx0 = -radius; dx0 <= radius; dx0++) spatial[idx++] = Math.exp(-(dx0 * dx0 + dy0 * dy0) / ss);
    var inv2r = 1 / (2 * sigmaR * sigmaR);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var c = src[y * w + x], acc = 0, ws = 0; idx = 0;
        for (var dy = -radius; dy <= radius; dy++) {
          var yy = y + dy; if (yy < 0 || yy >= h) { idx += 2 * radius + 1; continue; }
          for (var dx = -radius; dx <= radius; dx++, idx++) {
            var xx = x + dx; if (xx < 0 || xx >= w) continue;
            var v = src[yy * w + xx];
            var diff = v - c;
            var wgt = spatial[idx] * Math.exp(-(diff * diff) * inv2r);
            acc += v * wgt; ws += wgt;
          }
        }
        out[y * w + x] = acc / ws;
      }
    }
    return out;
  }

  function boxMean(src, w, h, r) {
    // интегральное изображение
    var iw = w + 1;
    var integ = new Float64Array((w + 1) * (h + 1));
    for (var y = 0; y < h; y++) {
      var rs = 0;
      for (var x = 0; x < w; x++) {
        rs += src[y * w + x];
        integ[(y + 1) * iw + x + 1] = integ[y * iw + x + 1] + rs;
      }
    }
    var out = new Float32Array(w * h);
    for (y = 0; y < h; y++) {
      var y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r);
      for (x = 0; x < w; x++) {
        var x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r);
        var sum = integ[(y1 + 1) * iw + x1 + 1] - integ[y0 * iw + x1 + 1] - integ[(y1 + 1) * iw + x0] + integ[y0 * iw + x0];
        out[y * w + x] = sum / ((y1 - y0 + 1) * (x1 - x0 + 1));
      }
    }
    return out;
  }

  function dilate(mask, w, h, r) {
    if (r < 1) return mask;
    var tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var v = 0;
      for (var t = -r; t <= r && !v; t++) { var xx = x + t; if (xx >= 0 && xx < w && mask[y * w + xx]) v = 1; }
      tmp[y * w + x] = v;
    }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var v2 = 0;
      for (var t2 = -r; t2 <= r && !v2; t2++) { var yy = y + t2; if (yy >= 0 && yy < h && tmp[yy * w + x]) v2 = 1; }
      out[y * w + x] = v2;
    }
    return out;
  }
  function erode(mask, w, h, r) {
    if (r < 1) return mask;
    var inv = new Uint8Array(w * h);
    for (var i = 0; i < mask.length; i++) inv[i] = mask[i] ? 0 : 1;
    var d = dilate(inv, w, h, r);
    for (i = 0; i < d.length; i++) d[i] = d[i] ? 0 : 1;
    return d;
  }

  // Удаление мелких связных чёрных пятен (8-связность).
  function despeckle(mask, w, h, minArea) {
    if (minArea <= 1) return mask;
    var seen = new Uint8Array(w * h);
    var stack = new Int32Array(w * h);
    var comp = new Int32Array(w * h);
    for (var start = 0; start < mask.length; start++) {
      if (!mask[start] || seen[start]) continue;
      var sp = 0, n = 0;
      stack[sp++] = start; seen[start] = 1;
      while (sp > 0) {
        var p = stack[--sp];
        comp[n++] = p;
        var px = p % w, py = (p / w) | 0;
        for (var dy = -1; dy <= 1; dy++) {
          var yy = py + dy; if (yy < 0 || yy >= h) continue;
          for (var dx = -1; dx <= 1; dx++) {
            var xx = px + dx; if (xx < 0 || xx >= w) continue;
            var q = yy * w + xx;
            if (mask[q] && !seen[q]) { seen[q] = 1; stack[sp++] = q; }
          }
        }
      }
      if (n < minArea) for (var k = 0; k < n; k++) mask[comp[k]] = 0;
    }
    return mask;
  }

  /* source: canvas или image. opts:
     thickness 1..6, detail 1..10, clean 0..10, softness 0..10, invert bool */
  function makeLineArt(source, opts) {
    opts = opts || {};
    var thickness = opts.thickness == null ? 2 : +opts.thickness;
    var detail = opts.detail == null ? 6 : +opts.detail;
    var clean = opts.clean == null ? 5 : +opts.clean;
    var softness = opts.softness == null ? 2 : +opts.softness;
    var maxSide = opts.maxSide || 1300;

    var sw = source.naturalWidth || source.width, sh = source.naturalHeight || source.height;
    var s = Math.min(1, maxSide / Math.max(sw, sh));
    var w = Math.max(1, Math.round(sw * s)), h = Math.max(1, Math.round(sh * s));
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);

    var g = grayOf(c);
    // 1. сглаживание: чем выше «Чистота фона», тем сильнее подавляем текстуры
    var radius = clean >= 7 ? 3 : clean >= 3 ? 2 : 1;
    var sm = bilateral(g, w, h, radius, 18 + clean * 4);
    if (clean > 0) sm = gaussian(sm, w, h, 0.4 + clean * 0.12);

    // 2. Контуры Собеля с подавлением немаксимумов (тонкие линии в 1 пиксель).
    var n = w * h;
    var sm2 = gaussian(sm, w, h, 0.7 + clean * 0.08);
    var mag = new Float32Array(n), GX = new Float32Array(n), GY = new Float32Array(n);
    for (var y = 1; y < h - 1; y++) {
      for (var x = 1; x < w - 1; x++) {
        var i0 = y * w + x;
        var tl = sm2[i0 - w - 1], tc = sm2[i0 - w], tr = sm2[i0 - w + 1];
        var ml = sm2[i0 - 1], mr = sm2[i0 + 1];
        var bl = sm2[i0 + w - 1], bc = sm2[i0 + w], br = sm2[i0 + w + 1];
        var gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
        var gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
        GX[i0] = gx; GY[i0] = gy;
        mag[i0] = Math.sqrt(gx * gx + gy * gy) / 4 / 255;
      }
    }
    var nms = new Float32Array(n);
    for (y = 1; y < h - 1; y++) {
      for (x = 1; x < w - 1; x++) {
        var c0 = y * w + x, m0 = mag[c0];
        if (m0 <= 0) continue;
        var ax = Math.abs(GX[c0]), ay = Math.abs(GY[c0]);
        var a1, a2;
        if (ax >= ay * 2.414) { a1 = mag[c0 - 1]; a2 = mag[c0 + 1]; }
        else if (ay >= ax * 2.414) { a1 = mag[c0 - w]; a2 = mag[c0 + w]; }
        else if (GX[c0] * GY[c0] > 0) { a1 = mag[c0 - w - 1]; a2 = mag[c0 + w + 1]; }
        else { a1 = mag[c0 - w + 1]; a2 = mag[c0 + w - 1]; }
        nms[c0] = (m0 >= a1 && m0 >= a2) ? m0 : 0;
      }
    }
    // DoG: тонкие тёмные линии (например, карандашные штрихи на рисунке)
    var sigma = 0.8 + (10 - detail) * 0.06;
    var g1 = gaussian(sm, w, h, sigma);
    var g2 = gaussian(sm, w, h, sigma * 2.0);
    var resp = new Float32Array(n), dog = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      dog[i] = -(g1[i] - 0.99 * g2[i]) / 255 * 5;
      resp[i] = Math.max(nms[i], dog[i]);
    }

    // 3. Пороги с гистерезисом: сильные контуры + слабые, соединённые с сильными.
    var hi = 0.10 - detail * 0.0065 + clean * 0.006;
    if (hi < 0.015) hi = 0.015;
    var lo = hi * 0.4;
    var strong = new Uint8Array(n), weak = new Uint8Array(n);
    for (i = 0; i < n; i++) { if (resp[i] >= hi) strong[i] = 1; else if (resp[i] >= lo) weak[i] = 1; }
    var mask = strong.slice();
    var stack = new Int32Array(n), sp = 0;
    for (i = 0; i < n; i++) if (strong[i]) stack[sp++] = i;
    while (sp > 0) {
      var pp = stack[--sp], px = pp % w, py = (pp / w) | 0;
      for (var dy = -1; dy <= 1; dy++) {
        var yy = py + dy; if (yy < 0 || yy >= h) continue;
        for (var dx = -1; dx <= 1; dx++) {
          var xx = px + dx; if (xx < 0 || xx >= w) continue;
          var q = yy * w + xx;
          if (weak[q] && !mask[q]) { mask[q] = 1; stack[sp++] = q; }
        }
      }
    }

    // 4. очистка мелких пятен и коротких обрывков
    var minArea = Math.round(4 + clean * clean * 0.7);
    mask = despeckle(mask, w, h, minArea);

    // Мягкость: полутона карандашного наброска вокруг линий
    var softMix = Math.max(0, (softness - 3) / 7);
    var line = new Float32Array(n);
    if (softMix > 0) {
      for (i = 0; i < n; i++) { var t = 1 - Math.min(1, resp[i] / (hi * 1.2)); line[i] = t; }
    }

    // 5. толщина
    var tr = Math.round((thickness - 1) / 2.2);
    if (tr >= 1) mask = dilate(mask, w, h, tr);
    if (thickness > 1 && thickness < 2.2) {
      // лёгкое утолщение диагоналями не нужно
    }

    var out = document.createElement('canvas');
    out.width = w; out.height = h;
    var octx = out.getContext('2d');
    var img = octx.createImageData(w, h);
    var od = img.data;
    for (i = 0; i < n; i++) {
      var val;
      if (mask[i]) val = 0;
      else if (softMix > 0) val = 255 * (1 - softMix * (1 - line[i]));
      else val = 255;
      if (opts.invert) val = 255 - val;
      var o = i * 4;
      od[o] = od[o + 1] = od[o + 2] = val;
      od[o + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    return out;
  }

  // Декоративная рамка А4 с именем.
  function ornamentBand(ctx, x, y, w, h, color) {
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2;
    var step = h * 1.1;
    for (var cx = x + step / 2; cx < x + w; cx += step) {
      var cy = y + h / 2, r = h * 0.34;
      ctx.beginPath();
      // стилизованный «қошқар мүйіз» — ромб с завитками
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath();
      ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - step * 0.32, cy, r * 0.22, Math.PI * 0.2, Math.PI * 1.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + step * 0.32, cy, r * 0.22, Math.PI * 1.2, Math.PI * 0.8); ctx.stroke();
    }
    ctx.restore();
  }

  /* Собирает лист A4 (портрет) 2480x3508 @300dpi или меньше. */
  function composeA4(art, opts) {
    opts = opts || {};
    var W = opts.width || 1754, H = Math.round(W * Math.SQRT2);
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    var frame = !!opts.frame;
    var name = (opts.name || '').trim();
    var m = Math.round(W * (frame ? 0.07 : 0.04));
    var top = m;
    if (frame) {
      var col = '#1d1d1d';
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(3, W * 0.006); ctx.strokeRect(m * 0.45, m * 0.45, W - m * 0.9, H - m * 0.9);
      ctx.lineWidth = Math.max(1.5, W * 0.002); ctx.strokeRect(m * 0.62, m * 0.62, W - m * 1.24, H - m * 1.24);
      var bandH = W * 0.035;
      ornamentBand(ctx, m * 0.8, m * 0.7, W - m * 1.6, bandH, col);
      ornamentBand(ctx, m * 0.8, H - m * 0.7 - bandH, W - m * 1.6, bandH, col);
      top = m + bandH * 0.6;
    }
    var captionH = 0;
    if (name) {
      captionH = Math.round(W * 0.09);
      ctx.fillStyle = '#111';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var fs = Math.round(W * 0.055);
      ctx.font = '700 ' + fs + 'px "Nunito", "Segoe UI", Arial, sans-serif';
      while (ctx.measureText(name).width > W - m * 2.4 && fs > 20) { fs -= 2; ctx.font = '700 ' + fs + 'px "Nunito", "Segoe UI", Arial, sans-serif'; }
      ctx.fillText(name, W / 2, top + captionH * 0.5);
    }
    var availW = W - m * 2, availH = H - top - m - captionH - (frame ? W * 0.04 : 0);
    var sc = Math.min(availW / art.width, availH / art.height);
    var dw = art.width * sc, dh = art.height * sc;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(art, (W - dw) / 2, top + captionH + (availH - dh) / 2, dw, dh);
    if (frame) {
      ctx.strokeStyle = '#222'; ctx.lineWidth = Math.max(2, W * 0.003);
      ctx.strokeRect((W - dw) / 2 - 8, top + captionH + (availH - dh) / 2 - 8, dw + 16, dh + 16);
    }
    return c;
  }

  window.SKAI_COLORING = { makeLineArt: makeLineArt, composeA4: composeA4 };
})();
