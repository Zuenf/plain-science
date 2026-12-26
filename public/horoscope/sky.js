/* ============================================================
   Живая карта звёздного неба (canvas #sky)
   ------------------------------------------------------------
   • Реальные звёзды (экваториальные координаты J2000, до 5.5m)
     и контуры всех 89 созвездий из SKY_DATA (sky-data.js).
   • Камера непрерывно и плавно дрейфует по небу (независимо от
     прокрутки), поэтому на фоне всегда проплывают разные созвездия.
   • Звёзды и созвездия под курсором подсвечиваются чуть ярче.
   • При prefers-reduced-motion анимация выключена, но подсветка
     под курсором работает.
   ============================================================ */
(function () {
  "use strict";
  if (typeof SKY_DATA === "undefined") return;

  var DEG = Math.PI / 180;
  var TAU = Math.PI * 2;

  /* ---------- параметры ---------- */
  var RA_START = 84;        // прямое восхождение в центре стартового вида (Орион)
  var DEC_START = 6;        // склонение в центре старта
  var DRIFT_RA = 0.5;       // °/с — медленный дрейф по прямому восхождению
  var DEC_AMP = 44;         // амплитуда колебаний по склонению, °
  var DEC_W = 0.0113;       // рад/с — период ~9 минут
  var DEC_PH = 0.1367;      // фаза, чтобы стартовать с dec0 = +6°
  var R_STAR = 120;         // радиус подсветки звёзд под курсором, px
  var R_CONST = 112;        // радиус подсветки созвездий, px

  /* ---------- палитра звёзд по показателю цвета B−V ---------- */
  /* Ночная тема — натуральные цвета звёзд */
  var ANCH = [
    [-0.4, [150, 188, 255]],
    [0.0, [182, 208, 255]],
    [0.35, [220, 232, 255]],
    [0.65, [255, 248, 232]],
    [1.0, [255, 228, 180]],
    [1.4, [255, 200, 150]],
    [2.0, [255, 168, 128]]
  ];
  /* Светлая тема — «чернильные» оттенки для дневного атласа: звёзды остаются
     читаемыми на светлом фоне и не спорят с текстом */
  var ANCH_DAY = [
    [-0.4, [30, 58, 138]],
    [0.0, [29, 78, 216]],
    [0.35, [30, 64, 175]],
    [0.65, [15, 118, 110]],
    [1.0, [146, 64, 14]],
    [1.4, [154, 52, 18]],
    [2.0, [190, 18, 60]]
  ];
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function starColor(anchors, bv) {
    bv = clamp(Number(bv) || 0, anchors[0][0], anchors[anchors.length - 1][0]);
    for (var i = 1; i < anchors.length; i++) {
      if (bv <= anchors[i][0]) {
        var a = anchors[i - 1], b = anchors[i], f = (bv - a[0]) / (b[0] - a[0]);
        return Math.round(a[1][0] + (b[1][0] - a[1][0]) * f) + "," +
               Math.round(a[1][1] + (b[1][1] - a[1][1]) * f) + "," +
               Math.round(a[1][2] + (b[1][2] - a[1][2]) * f);
      }
    }
    var c = anchors[anchors.length - 1][1];
    return c[0] + "," + c[1] + "," + c[2];
  }
  function vec(lon, lat) {
    var a = lon * DEG, d = lat * DEG, cd = Math.cos(d);
    return [cd * Math.cos(a), cd * Math.sin(a), Math.sin(d)];
  }

  /* ---------- состояние ---------- */
  var canvas = null, ctx = null;
  var W = 1, H = 1, DPR = 1, S = 1000, k = 1, magCut = 5.5;
  var stars = [], figFlags = null;
  var cPts = [], cDefs = [];
  var sX, sY, sVis, starCB;
  var cSX, cSY, cOK;
  var labX, labY, labOK, cVis, cAct;
  var pointer = { x: -1e5, y: -1e5, active: false };
  var t0 = 0, reduced = false, running = false;
  var lastDraw = 0, pendingDraw = 0;
  var theme = "dark";
  function isDay() { return theme === "light"; }

  /* ---------- подготовка данных ---------- */
  function prepare() {
    stars = SKY_DATA.stars.map(function (row) {
      var v = vec(row[0], row[1]);
      return {
        x: v[0], y: v[1], z: v[2],
        mag: row[2], rgb: starColor(ANCH, row[3]), rgbD: starColor(ANCH_DAY, row[3]),
        tw: (Math.sin(row[0] * 12.9898 + row[1] * 78.233) * 43758.5453 % 1) * TAU,
        ts: 0.55 + Math.abs(Math.sin(row[1] * 3.7 + row[0] * 1.3)) * 0.75
      };
    });
    figFlags = new Uint8Array(stars.length);
    cPts = []; cDefs = [];
    SKY_DATA.constellations.forEach(function (c) {
      c.fig.forEach(function (idx) { figFlags[idx] = 1; });
      var pts = [], segs = [];
      c.lines.forEach(function (line) {
        var start = pts.length;
        line.forEach(function (pt) { pts.push(vec(pt[0], pt[1])); });
        for (var j = 1; j < line.length; j++) segs.push([start + j - 1, start + j]);
      });
      var offset = cPts.length;
      pts.forEach(function (p) { cPts.push(p); });
      cDefs.push({
        ru: c.ru, la: c.la,
        lab: vec(c.label[0], c.label[1]),
        fig: c.fig || [],
        segs: segs.map(function (s) { return [s[0] + offset, s[1] + offset]; }),
        first: offset, last: offset + pts.length
      });
    });
  }

  function alloc() {
    var n = stars.length, m = cPts.length, q = cDefs.length;
    sX = new Float32Array(n); sY = new Float32Array(n); sVis = new Uint8Array(n); starCB = new Float32Array(n);
    cSX = new Float32Array(m); cSY = new Float32Array(m); cOK = new Uint8Array(m);
    labX = new Float32Array(q); labY = new Float32Array(q); labOK = new Uint8Array(q);
    cVis = new Uint8Array(q); cAct = new Float32Array(q);
  }

  /* ---------- камера ---------- */
  function getView(now) {
    var t = reduced ? 0 : Math.max(0, (now - t0) / 1000);
    var ra = RA_START + DRIFT_RA * t;
    var dec = reduced ? DEC_START : DEC_AMP * Math.sin(t * DEC_W + DEC_PH);
    ra = ((ra % 360) + 360) % 360;
    dec = clamp(dec, -72, 72);
    var a = ra * DEG, d = dec * DEG, cd = Math.cos(d);
    var fx = cd * Math.cos(a), fy = cd * Math.sin(a), fz = Math.sin(d);
    var rx = fy / cd, ry = -fx / cd;
    // up = cross(right, forward)
    var ux = ry * fz, uy = -rx * fz, uz = cd;
    return {
      t: t,
      fx: fx, fy: fy, fz: fz,
      rx: rx, ry: ry, rz: 0,
      ux: ux, uy: uy, uz: uz
    };
  }

  function segDist(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    var l2 = dx * dx + dy * dy;
    var t = l2 > 1e-6 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    var qx = x1 + t * dx, qy = y1 + t * dy;
    return Math.sqrt((px - qx) * (px - qx) + (py - qy) * (py - qy));
  }

  /* ---------- отрисовка кадра ---------- */
  function draw(now) {
    if (!ctx) return;
    var cam = getView(now);
    var t = cam.t;
    var cx = W / 2, cy = H / 2;
    var day = isDay();
    var hasPtr = pointer.active;
    var px = pointer.x, py = pointer.y;
    var i, j, n;

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    /* --- 1. Проекция звёзд --- */
    n = stars.length;
    for (i = 0; i < n; i++) {
      var s = stars[i];
      if (s.mag > magCut && !figFlags[i]) { sVis[i] = 0; continue; }
      var zc = s.x * cam.fx + s.y * cam.fy + s.z * cam.fz;
      if (zc <= 0.02) { sVis[i] = 0; continue; }
      var f = S / (1 + zc);
      var X = cx + (s.x * cam.rx + s.y * cam.ry) * f;
      var Y = cy - (s.x * cam.ux + s.y * cam.uy + s.z * cam.uz) * f;
      if (X < -40 || X > W + 40 || Y < -40 || Y > H + 40) { sVis[i] = 0; continue; }
      sX[i] = X; sY[i] = Y; sVis[i] = 1;
    }

    /* --- 2. Проекция вершин созвездий и меток --- */
    var m = cPts.length;
    for (i = 0; i < m; i++) {
      var p = cPts[i];
      var pz = p[0] * cam.fx + p[1] * cam.fy + p[2] * cam.fz;
      if (pz <= 0.03) { cOK[i] = 0; continue; }
      var pf = S / (1 + pz);
      cSX[i] = cx + (p[0] * cam.rx + p[1] * cam.ry) * pf;
      cSY[i] = cy - (p[0] * cam.ux + p[1] * cam.uy + p[2] * cam.uz) * pf;
      cOK[i] = 1;
    }
    var q = cDefs.length;
    starCB.fill(0);
    for (i = 0; i < q; i++) {
      var c = cDefs[i];
      var lz = c.lab[0] * cam.fx + c.lab[1] * cam.fy + c.lab[2] * cam.fz;
      if (lz > 0.05) {
        var lf = S / (1 + lz);
        labX[i] = cx + (c.lab[0] * cam.rx + c.lab[1] * cam.ry) * lf;
        labY[i] = cy - (c.lab[0] * cam.ux + c.lab[1] * cam.uy + c.lab[2] * cam.uz) * lf;
        labOK[i] = 1;
      } else { labOK[i] = 0; }
    }

    /* --- 3. Активность созвездий (близость курсора к линиям/метке) --- */
    for (i = 0; i < q; i++) {
      var cd = cDefs[i];
      var visible = 0, minD = 1e9;
      for (j = 0; j < cd.segs.length; j++) {
        var a = cd.segs[j][0], b = cd.segs[j][1];
        if (!cOK[a] || !cOK[b]) continue;
        var ax = cSX[a], ay = cSY[a], bx = cSX[b], by = cSY[b];
        if ((ax > -120 && ax < W + 120 && ay > -120 && ay < H + 120) ||
            (bx > -120 && bx < W + 120 && by > -120 && by < H + 120)) visible = 1;
        if (hasPtr) {
          var d = segDist(px, py, ax, ay, bx, by);
          if (d < minD) minD = d;
        }
      }
      if (labOK[i]) {
        var lx = labX[i], ly = labY[i];
        if (lx > -100 && lx < W + 100 && ly > -40 && ly < H + 40) {
          visible = 1;
          if (hasPtr) {
            var dl = Math.sqrt((px - lx) * (px - lx) + (py - ly) * (py - ly)) - 34;
            if (dl < minD) minD = dl;
          }
        }
      }
      cVis[i] = visible;
      var act = hasPtr && minD < R_CONST ? smooth(1 - Math.max(0, minD) / R_CONST) : 0;
      cAct[i] = act;
      if (act > 0.01) {
        for (j = 0; j < cd.fig.length; j++) {
          var fi = cd.fig[j];
          if (act > starCB[fi]) starCB[fi] = act;
        }
      }
    }

    /* --- 4. Линии созвездий --- */
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (i = 0; i < q; i++) {
      if (!cVis[i]) continue;
      var cc = cDefs[i], act2 = cAct[i];
      var any = false, path = [];
      for (j = 0; j < cc.segs.length; j++) {
        var s0 = cc.segs[j][0], s1 = cc.segs[j][1];
        if (cOK[s0] && cOK[s1]) { path.push([cSX[s0], cSY[s0], cSX[s1], cSY[s1]]); any = true; }
      }
      if (!any) continue;
      if (act2 > 0.02) {
        ctx.beginPath();
        for (j = 0; j < path.length; j++) { ctx.moveTo(path[j][0], path[j][1]); ctx.lineTo(path[j][2], path[j][3]); }
        ctx.strokeStyle = day
          ? "rgba(37,99,235," + (0.05 * act2).toFixed(3) + ")"
          : "rgba(125,220,255," + (0.11 * act2).toFixed(3) + ")";
        ctx.lineWidth = (5.5 + 4.5 * act2) * k;
        ctx.stroke();
      }
      ctx.beginPath();
      for (j = 0; j < path.length; j++) { ctx.moveTo(path[j][0], path[j][1]); ctx.lineTo(path[j][2], path[j][3]); }
      if (day) {
        var rd = Math.round(78 - 28 * act2), gd = Math.round(110 - 30 * act2), bd = Math.round(180 + 15 * act2);
        ctx.strokeStyle = "rgba(" + rd + "," + gd + "," + bd + "," + (0.075 + 0.42 * act2).toFixed(3) + ")";
      } else {
        var r0 = Math.round(148 + 10 * act2), g0 = Math.round(184 + 46 * act2);
        ctx.strokeStyle = "rgba(" + r0 + "," + g0 + ",255," + (0.14 + 0.63 * act2).toFixed(3) + ")";
      }
      ctx.lineWidth = (1.0 + 0.75 * act2) * k;
      ctx.stroke();
    }

    /* --- 5. Названия созвездий --- */
    var fs = Math.max(10, 11.5 * k);
    var fsLa = Math.max(10, 10.5 * k);
    var hasSpacing = typeof ctx.letterSpacing === "string";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (i = 0; i < q; i++) {
      var cb = cDefs[i];
      if (!cVis[i] || !labOK[i]) continue;
      var x = labX[i], y = labY[i], a2 = cAct[i];
      if (x < -40 || x > W + 40 || y < 14 || y > H - 16) continue;
      ctx.font = "600 " + fs.toFixed(1) + "px \"Segoe UI\", system-ui, -apple-system, sans-serif";
      if (hasSpacing) ctx.letterSpacing = (1.3 + 0.9 * a2).toFixed(1) + "px";
      if (a2 > 0.05) {
        ctx.shadowColor = day
          ? "rgba(37,99,235," + (0.16 * a2).toFixed(3) + ")"
          : "rgba(130,225,255," + (0.55 * a2).toFixed(3) + ")";
        ctx.shadowBlur = (day ? 4 : 10) * a2;
      } else { ctx.shadowBlur = 0; }
      if (day) {
        ctx.fillStyle = "rgba(" + Math.round(30 + 15 * a2) + "," + Math.round(48 + 20 * a2) + "," + Math.round(110 + 22 * a2) + "," + (0.055 + 0.5 * a2).toFixed(3) + ")";
      } else {
        ctx.fillStyle = "rgba(" + Math.round(182 + 18 * a2) + "," + Math.round(202 + 32 * a2) + "," + Math.round(255) + "," + (0.16 + 0.74 * a2).toFixed(3) + ")";
      }
      ctx.fillText(cb.ru.toUpperCase(), x, y);
      ctx.shadowBlur = 0;
      if (a2 > 0.04) {
        if (hasSpacing) ctx.letterSpacing = "0.5px";
        ctx.font = "italic " + fsLa.toFixed(1) + "px Georgia, \"Times New Roman\", serif";
        ctx.fillStyle = day
          ? "rgba(51,65,120," + (0.5 * a2).toFixed(3) + ")"
          : "rgba(196,226,255," + (0.8 * a2).toFixed(3) + ")";
        ctx.fillText(cb.la, x, y + fs + 2);
      }
    }
    if (hasSpacing) ctx.letterSpacing = "0px";

    /* --- 6. Звёзды --- */
    for (i = 0; i < n; i++) {
      if (!sVis[i]) continue;
      var st = stars[i];
      var sx = sX[i], sy = sY[i];
      var boostP = 0;
      if (hasPtr) {
        var ddx = sx - px, ddy = sy - py;
        if (ddx > -R_STAR && ddx < R_STAR && ddy > -R_STAR && ddy < R_STAR) {
          var dist = Math.sqrt(ddx * ddx + ddy * ddy);
          if (dist < R_STAR) boostP = smooth(1 - dist / R_STAR);
        }
      }
      var cb2 = starCB[i];
      var baseR = Math.max(0.55, (6.05 - st.mag) * 0.52) * k;
      var tw = st.mag < 4.6 ? 1 + 0.13 * Math.sin(t * st.ts + st.tw) : 1;
      var alpha = Math.max(0.15, Math.min(0.95, 0.95 - (st.mag + 1.5) * 0.105)) * tw;
      if (day) alpha = Math.max(0.10, Math.min(0.78, 0.13 + (5.5 - st.mag) * 0.05)) * tw;
      var col = day ? st.rgbD : st.rgb;

      if (boostP > 0.002) {
        var gr = baseR * (2.8 + 3.4 * boostP) + 4.5;
        var g = ctx.createRadialGradient(sx, sy, 0, sx, sy, gr);
        g.addColorStop(0, "rgba(" + col + "," + ((day ? 0.30 : 0.44) * boostP).toFixed(3) + ")");
        g.addColorStop(0.4, "rgba(" + col + "," + ((day ? 0.10 : 0.15) * boostP).toFixed(3) + ")");
        g.addColorStop(1, "rgba(" + col + ",0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(sx, sy, gr, 0, TAU); ctx.fill();
        alpha = Math.min(1, alpha + (day ? 0.2 : 0.45) * boostP);
      } else if (cb2 > 0.02) {
        var gr2 = baseR * (2.6 + 2.2 * cb2) + 3;
        var g2 = ctx.createRadialGradient(sx, sy, 0, sx, sy, gr2);
        g2.addColorStop(0, "rgba(" + col + "," + ((day ? 0.22 : 0.3) * cb2).toFixed(3) + ")");
        g2.addColorStop(1, "rgba(" + col + ",0)");
        ctx.fillStyle = g2;
        ctx.beginPath(); ctx.arc(sx, sy, gr2, 0, TAU); ctx.fill();
        alpha = Math.min(1, alpha + (day ? 0.16 : 0.35) * cb2);
      } else if (st.mag < 2.2) {
        var gr3 = baseR * 3.4;
        var ha = (2.2 - st.mag) * (day ? 0.03 : 0.05);
        var g3 = ctx.createRadialGradient(sx, sy, 0, sx, sy, gr3);
        g3.addColorStop(0, "rgba(" + col + "," + ha.toFixed(3) + ")");
        g3.addColorStop(1, "rgba(" + col + ",0)");
        ctx.fillStyle = g3;
        ctx.beginPath(); ctx.arc(sx, sy, gr3, 0, TAU); ctx.fill();
      }

      var rr = baseR * (1 + 0.8 * boostP + 0.3 * cb2);
      ctx.fillStyle = "rgba(" + col + "," + alpha.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(sx, sy, rr, 0, TAU); ctx.fill();
    }
  }

  /* ---------- цикл анимации ---------- */
  function loop(now) {
    if (!running) return;
    if (now - lastDraw >= 30) {
      lastDraw = now;
      draw(now);
    }
    requestAnimationFrame(loop);
  }
  function schedule() {
    if (running || pendingDraw) return;
    pendingDraw = requestAnimationFrame(function (now) {
      pendingDraw = 0;
      draw(now);
    });
  }

  /* ---------- события ---------- */
  function onPointer(e) {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
    if (!running) schedule();
  }
  function onPointerEnd(e) {
    if (!e || e.pointerType === "touch" || e.type === "blur") {
      pointer.active = false;
      if (!running) schedule();
    }
  }
  function resize() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    S = Math.max(W * 1.30, H * 0.98);
    k = clamp(S / 1872, 0.68, 1.65);
    magCut = W < 620 ? 4.6 : (W < 1000 ? 5.05 : 5.5);
    alloc();
    if (!running) draw(performance.now()); else lastDraw = 0;
  }

  function init() {
    canvas = document.getElementById("sky");
    if (!canvas) return;
    ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    prepare();
    reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    t0 = performance.now();
    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("pointerup", onPointerEnd, { passive: true });
    window.addEventListener("pointercancel", onPointerEnd, { passive: true });
    window.addEventListener("blur", onPointerEnd);
    document.addEventListener("mouseleave", function () { pointer.active = false; if (!running) schedule(); });
    if (!reduced) {
      running = true;
      requestAnimationFrame(loop);
    }
  }

  /* Смена палитры неба вместе с темой оформления */
  function setTheme(t) {
    var next = t === "light" ? "light" : "dark";
    if (next === theme) return;
    theme = next;
    if (!ctx) return;
    if (running) lastDraw = 0;
    else schedule();
  }

  window.Sky = { init: init, setTheme: setTheme };
})();
