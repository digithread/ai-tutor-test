/* かんじ なぞり練習の「しん」の部分（画面に依存しない計算だけ）。
   ・KanjiVG のパス文字列 → 点の列
   ・点の列を同じ数の点にならし直す
   ・書いた1画をお手本の画とくらべて、正しいか／書き順ちがいか／向きが反対か／はみ出しか を判定する
   座標はすべて KanjiVG と同じ 109×109 の中。 */
(function (root) {
  'use strict';
  var N = 32; // くらべるときの点の数

  function parsePath(d) {
    var toks = d.match(/[MmCcSsLl]|-?(?:\d+(?:\.\d*)?|\.\d+)(?:e-?\d+)?/g) || [];
    var i = 0, cmd = null, cx = 0, cy = 0, lcx = null, lcy = null, pts = [];
    function num() { return parseFloat(toks[i++]); }
    function cubic(x1, y1, x2, y2, x, y) {
      var x0 = cx, y0 = cy;
      for (var k = 1; k <= 16; k++) {
        var t = k / 16, mt = 1 - t;
        pts.push([mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x,
                  mt * mt * mt * y0 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y]);
      }
      lcx = x2; lcy = y2; cx = x; cy = y;
    }
    while (i < toks.length) {
      if (/[A-Za-z]/.test(toks[i])) cmd = toks[i++];
      var prev = cmd;
      switch (cmd) {
        case 'M': cx = num(); cy = num(); pts.push([cx, cy]); lcx = null; cmd = 'L'; break;
        case 'm': cx += num(); cy += num(); pts.push([cx, cy]); lcx = null; cmd = 'l'; break;
        case 'L': cx = num(); cy = num(); pts.push([cx, cy]); lcx = null; break;
        case 'l': cx += num(); cy += num(); pts.push([cx, cy]); lcx = null; break;
        case 'C': cubic(num(), num(), num(), num(), num(), num()); break;
        case 'c': (function () { var a = num(), b = num(), c = num(), e = num(), f = num(), g = num(); cubic(cx + a, cy + b, cx + c, cy + e, cx + f, cy + g); })(); break;
        case 'S': case 's': (function () {
          var rx = lcx === null ? cx : 2 * cx - lcx, ry = lcy === null ? cy : 2 * cy - lcy;
          var a = num(), b = num(), c = num(), e = num();
          if (prev === 's') { a += cx; b += cy; c += cx; e += cy; }
          cubic(rx, ry, a, b, c, e);
        })(); break;
        default: i++; // 知らない記号は読みとばす
      }
    }
    return pts;
  }

  function polyLen(p) { var s = 0; for (var i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }

  function resample(p, n) {
    n = n || N;
    if (!p.length) return [];
    var L = polyLen(p);
    if (L < 1e-6) { var o = []; for (var k = 0; k < n; k++) o.push([p[0][0], p[0][1]]); return o; }
    var step = L / (n - 1), out = [[p[0][0], p[0][1]]], acc = 0, i = 1, prev = p[0];
    while (out.length < n - 1 && i < p.length) {
      var cur = p[i], d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
      if (acc + d >= step && d > 0) {
        var t = (step - acc) / d, q = [prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])];
        out.push(q); prev = q; acc = 0;
      } else { acc += d; prev = cur; i++; }
    }
    while (out.length < n) out.push([p[p.length - 1][0], p[p.length - 1][1]]);
    return out;
  }

  function meanDist(a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]); return s / a.length; }
  function centroid(a) { var x = 0, y = 0; for (var i = 0; i < a.length; i++) { x += a[i][0]; y += a[i][1]; } return [x / a.length, y / a.length]; }
  function apply(a, f) { return a.map(function (p) { return [f.s * p[0] + f.tx, f.s * p[1] + f.ty]; }); }

  /* 1字ぶんのお手本を用意する */
  function prepareKanji(entry) {
    return entry.s.map(function (d, i) {
      var raw = parsePath(d);
      return { d: d, raw: raw, pts: resample(raw), len: polyLen(raw), len10: polyLen(resample(raw, 10)), num: entry.n[i] };
    });
  }

  /* 自分で書くマス用：これまで正しく書けた画から、位置と大きさのずれを求める */
  function computeFit(pairs) {
    if (!pairs.length) return null;
    var U = [], M = [];
    pairs.forEach(function (p) { U = U.concat(p.u); M = M.concat(p.m); });
    var cu = centroid(U), cm = centroid(M), s = 1;
    if (pairs.length >= 2) {
      var num = 0, den = 0;
      for (var i = 0; i < U.length; i++) {
        var ux = U[i][0] - cu[0], uy = U[i][1] - cu[1];
        num += ux * (M[i][0] - cm[0]) + uy * (M[i][1] - cm[1]);
        den += ux * ux + uy * uy;
      }
      if (den > 1e-6) s = Math.max(0.65, Math.min(1.5, num / den));
    }
    var tx = cm[0] - s * cu[0], ty = cm[1] - s * cu[1];
    return { s: s, tx: tx, ty: ty };
  }

  function clampOffset(dx, dy, lim) { var m = Math.hypot(dx, dy); if (m > lim) { dx *= lim / m; dy *= lim / m; } return [dx, dy]; }

  /* 書いた1画を判定する。
     opt = {model, next, T, free, fit}
     返り値 {ok, why: 'off'|'dir'|'order'|'len', j, d, u(ならした点・補正後)} */
  function judgeStroke(rawUser, opt) {
    var model = opt.model, k = opt.next, T = opt.T;
    var u0 = resample(rawUser);
    function align(u, target) {
      if (!opt.free) return u;
      if (opt.fit) return apply(u, opt.fit);
      // 自分で書くマスの1画目：形だけを見る（位置は大きく外れていなければよい）
      var cu = centroid(u), cm = centroid(target.pts), o = clampOffset(cm[0] - cu[0], cm[1] - cu[1], 24);
      return u.map(function (p) { return [p[0] + o[0], p[1] + o[1]]; });
    }
    var tgt = model[k], u = align(u0, tgt);
    var dF = meanDist(u, tgt.pts), dR = meanDist(u.slice().reverse(), tgt.pts);
    // 長さは、手のふるえで長くならないよう、点を減らしてから測る
    var lu = polyLen(resample(u, 10)), lm = tgt.len10;
    var lenOK = lu > lm * 0.4 - 2 && lu < lm * 3 + 20;
    if (dF <= T && lenOK) return { ok: true, d: dF, u: u, u0: u0 };
    if (dR <= T && dR < dF && lm > 12) return { ok: false, why: 'dir', d: dF };
    for (var j = k + 1; j < model.length; j++) {
      // 1画目でまだ位置の補正がないときは、だいたい同じ場所に書いた線だけを「書き順ちがい」とみる
      if (opt.free && !opt.fit) { var c0 = centroid(u0), cj = centroid(model[j].pts); if (Math.hypot(c0[0] - cj[0], c0[1] - cj[1]) > 14) continue; }
      var uj = align(u0, model[j]);
      if (meanDist(uj, model[j].pts) <= T * 0.9) return { ok: false, why: 'order', j: j, d: dF };
    }
    if (dF <= T) return { ok: false, why: 'len', d: dF, lu: lu, lm: lm };
    return { ok: false, why: 'off', d: dF };
  }

  var api = { N: N, parsePath: parsePath, resample: resample, polyLen: polyLen, meanDist: meanDist, prepareKanji: prepareKanji, computeFit: computeFit, judgeStroke: judgeStroke };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KanjiCore = api;
})(this);
