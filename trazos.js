/* First Sky · figuras y colores.
   Las figuras son trazos con M, L, C y Z en coordenadas absolutas (milímetros), así sirven igual para pantalla, PDF, SVG y DXF. */
(function (raiz) {
  'use strict';
  const n2 = x => Math.round(x * 100) / 100,
    n3 = x => Math.round(x * 1000) / 1000,
    K = 0.5522847498;
  const P = (c, ...a) => c + a.map(n3).join(' ');

  /* ---------- colores ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a =>
    '#' +
    a
      .map(x =>
        Math.max(0, Math.min(255, Math.round(x)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('');
  const mez = (a, b, t) => {
    const x = rgb(a),
      y = rgb(b);
    return hex(x.map((v, i) => v + (y[i] - v) * t));
  };
  const lum = h => {
    const [r, g, b] = rgb(h).map(v => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contraste = (a, b) => {
    const x = lum(a),
      y = lum(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  function colorEstrella(bv) {
    // índice B-V a temperatura (Ballesteros 2012) y a color aproximado
    const T = 46 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
    const r = T <= 66 ? 255 : 329.7 * (T - 60) ** -0.1332,
      g = T <= 66 ? 99.47 * Math.log(T) - 161.12 : 288.12 * (T - 60) ** -0.0755;
    return hex([r, g, T >= 66 ? 255 : T <= 19 ? 0 : 138.52 * Math.log(T - 10) - 305.04]);
  }
  const temperatura = bv => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  // degradado: {g:'v'|'r', x0,y0,x1,y1 | cx,cy,r, c:[[0,color],...]}
  function colorEn(f, x, y) {
    if (typeof f === 'string') return f;
    let t;
    if (f.g === 'r') t = Math.hypot(x - f.cx, y - f.cy) / f.r;
    else {
      const dx = f.x1 - f.x0,
        dy = f.y1 - f.y0;
      t = ((x - f.x0) * dx + (y - f.y0) * dy) / (dx * dx + dy * dy);
    }
    t = Math.max(0, Math.min(1, t));
    let i = 0;
    while (i < f.c.length - 2 && t > f.c[i + 1][0]) i++;
    const [a, ca] = f.c[i],
      [b, cb] = f.c[i + 1];
    return mez(ca, cb, Math.max(0, Math.min(1, (t - a) / (b - a || 1))));
  }

  /* ---------- figuras ---------- */
  const circulo = (x, y, r) =>
    P('M', x + r, y) +
    P('C', x + r, y + r * K, x + r * K, y + r, x, y + r) +
    P('C', x - r * K, y + r, x - r, y + r * K, x - r, y) +
    P('C', x - r, y - r * K, x - r * K, y - r, x, y - r) +
    P('C', x + r * K, y - r, x + r, y - r * K, x + r, y) +
    'Z';
  const elipse = (x, y, a, b, g = 0) => {
    const c = Math.cos(g),
      s = Math.sin(g),
      q = (u, v) => [x + u * a * c - v * b * s, y + u * a * s + v * b * c];
    return (
      P('M', ...q(1, 0)) +
      P('C', ...q(1, K), ...q(K, 1), ...q(0, 1)) +
      P('C', ...q(-K, 1), ...q(-1, K), ...q(-1, 0)) +
      P('C', ...q(-1, -K), ...q(-K, -1), ...q(0, -1)) +
      P('C', ...q(K, -1), ...q(1, -K), ...q(1, 0)) +
      'Z'
    );
  };
  const poligono = p => p.map((q, i) => P(i ? 'L' : 'M', q[0], q[1])).join('') + 'Z';
  const linea = p => p.map((q, i) => (i ? 'L' : 'M') + n2(q[0]) + ' ' + n2(q[1])).join('');
  const rect = (x, y, w, h) =>
    poligono([
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h]
    ]);
  const redondo = (x, y, w, h, r) => {
    const k = r * (1 - K);
    return (
      P('M', x + r, y) +
      P('L', x + w - r, y) +
      P('C', x + w - k, y, x + w, y + k, x + w, y + r) +
      P('L', x + w, y + h - r) +
      P('C', x + w, y + h - k, x + w - k, y + h, x + w - r, y + h) +
      P('L', x + r, y + h) +
      P('C', x + k, y + h, x, y + h - k, x, y + h - r) +
      P('L', x, y + r) +
      P('C', x, y + k, x + k, y, x + r, y) +
      'Z'
    );
  };
  const arco = (x, y, w, h) => {
    const r = w / 2,
      k = r * (1 - K);
    return (
      P('M', x, y + h) +
      P('L', x, y + r) +
      P('C', x, y + k, x + k, y, x + r, y) +
      P('C', x + w - k, y, x + w, y + k, x + w, y + r) +
      P('L', x + w, y + h) +
      'Z'
    );
  };
  const domo = (x, y, w, h) => {
    const r = w / 2;
    return (
      P('M', x, y + h) +
      P('C', x, y + h - h * K, x + r - r * K, y, x + r, y) +
      P('C', x + r + r * K, y, x + w, y + h - h * K, x + w, y + h) +
      'Z'
    );
  };
  const hexagono = (x, y, w, h) =>
    poligono(
      [
        [0.5, 0],
        [1, 0.25],
        [1, 0.75],
        [0.5, 1],
        [0, 0.75],
        [0, 0.25]
      ].map(([a, b]) => [x + a * w, y + b * h])
    );
  const corazon = (x, y, w, h) => {
    const q = (...a) => a.map((v, i) => (i % 2 ? y + v * h : x + v * w));
    return (
      P('M', ...q(0.5, 1)) +
      P('C', ...q(0.37, 0.87, 0, 0.64, 0, 0.315)) +
      P('C', ...q(0, 0.125, 0.13, 0, 0.285, 0)) +
      P('C', ...q(0.385, 0, 0.465, 0.055, 0.5, 0.15)) +
      P('C', ...q(0.535, 0.055, 0.615, 0, 0.715, 0)) +
      P('C', ...q(0.87, 0, 1, 0.125, 1, 0.315)) +
      P('C', ...q(1, 0.64, 0.63, 0.87, 0.5, 1)) +
      'Z'
    );
  };
  function medallon(x, y, r, n = 28, hondo = 0.055) {
    // círculo de ondas
    let d = '';
    const r0 = r * (1 - hondo),
      p = (a, q) => [x + q * Math.sin(a), y - q * Math.cos(a)],
      t = Math.PI / n;
    for (let i = 0; i < n; i++) {
      const a = 2 * i * t;
      if (!i) d += P('M', ...p(-t, r0));
      d += P('C', ...p(a - t * 0.82, r * 1.012), ...p(a + t * 0.82, r * 1.012), ...p(a + t, r0));
    }
    return d + 'Z';
  }
  const destello = (x, y, r, giro = 0) => {
    const c = Math.cos(giro),
      s = Math.sin(giro),
      q = (u, v) => [x + (u * c - v * s) * r, y + (u * s + v * c) * r],
      a = 0.13,
      b = 0.208;
    return (
      P('M', ...q(0, -1)) +
      P('C', ...q(a, -b), ...q(b, -a), ...q(1, 0)) +
      P('C', ...q(b, a), ...q(a, b), ...q(0, 1)) +
      P('C', ...q(-a, b), ...q(-b, a), ...q(-1, 0)) +
      P('C', ...q(-b, -a), ...q(-a, -b), ...q(0, -1)) +
      'Z'
    );
  };
  const puntas = (x, y, r, n, k = 0.42, giro = 0) =>
    poligono(
      [...Array(2 * n)].map((_, i) => {
        const a = giro + (i * Math.PI) / n,
          q = i % 2 ? r * k : r;
        return [x + q * Math.sin(a), y - q * Math.cos(a)];
      })
    );
  function faseLuna(x, y, r, k, ang) {
    // parte iluminada; ang: hacia dónde está el Sol, en radianes de pantalla
    const a = r * (1 - 2 * k),
      c = Math.cos(ang),
      s = Math.sin(ang),
      q = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    return (
      P('M', ...q(0, -r)) +
      P('C', ...q(r * K, -r), ...q(r, -r * K), ...q(r, 0)) +
      P('C', ...q(r, r * K), ...q(r * K, r), ...q(0, r)) +
      P('C', ...q(a * K, r), ...q(a, r * K), ...q(a, 0)) +
      P('C', ...q(a, -r * K), ...q(a * K, -r), ...q(0, -r)) +
      'Z'
    );
  }
  // arco de circunferencia. Los ángulos van desde arriba y en sentido horario
  function tramo(cx, cy, r, a0, a1, mueve = true) {
    const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 1.2)),
      da = (a1 - a0) / n,
      k = (4 / 3) * Math.tan(da / 4),
      p = a => [cx + r * Math.sin(a), cy - r * Math.cos(a)],
      t = a => [Math.cos(a), Math.sin(a)];
    let d = P(mueve ? 'M' : 'L', ...p(a0));
    for (let i = 0; i < n; i++) {
      const a = a0 + i * da,
        b = a + da,
        A = p(a),
        B = p(b),
        ta = t(a),
        tb = t(b);
      d += P('C', A[0] + k * r * ta[0], A[1] + k * r * ta[1], B[0] - k * r * tb[0], B[1] - k * r * tb[1], ...B);
    }
    return d;
  }
  const sector = (cx, cy, r0, r1, a0, a1) => tramo(cx, cy, r1, a0, a1) + tramo(cx, cy, r0, a1, a0, false) + 'Z';
  function suave(p) {
    // polígono cerrado a curva
    const n = p.length,
      g = i => p[(i + n) % n];
    let d = P('M', ...p[0]);
    for (let i = 0; i < n; i++) {
      const a = g(i - 1),
        b = g(i),
        c = g(i + 1),
        e = g(i + 2);
      d +=
        'C' +
        [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]]
          .map(n2)
          .join(' ');
    }
    return d + 'Z';
  }

  /* ---------- utilidades de trazos ---------- */
  const partes = d => {
    const s = [];
    d.replace(/([MLCZ])([^MLCZ]*)/g, (_, c, a) => {
      s.push([
        c,
        a.trim()
          ? a
              .trim()
              .split(/[\s,]+/)
              .map(Number)
          : []
      ]);
      return '';
    });
    return s;
  };
  function mover(d, m) {
    // m = [a, b, c, d, e, f], como en SVG
    return partes(d)
      .map(([c, a]) => {
        let s = c;
        for (let i = 0; i < a.length; i += 2)
          s += (i ? ' ' : '') + n3(m[0] * a[i] + m[2] * a[i + 1] + m[4]) + ' ' + n3(m[1] * a[i] + m[3] * a[i + 1] + m[5]);
        return s;
      })
      .join('');
  }
  function aplanar(d, tol = 0.05) {
    // curvas a segmentos: lista de {p:[[x,y]...], cierra}
    const s = [];
    let l = null,
      x = 0,
      y = 0;
    for (const [c, a] of partes(d)) {
      if (c === 'M') {
        l = { p: [[a[0], a[1]]], cierra: false };
        s.push(l);
        [x, y] = a;
      } else if (c === 'L') {
        l.p.push([a[0], a[1]]);
        [x, y] = a;
      } else if (c === 'C') {
        const largo =
            Math.hypot(a[0] - x, a[1] - y) + Math.hypot(a[2] - a[0], a[3] - a[1]) + Math.hypot(a[4] - a[2], a[5] - a[3]),
          n = Math.max(2, Math.min(64, Math.ceil(Math.sqrt(largo / tol) * 0.55)));
        for (let i = 1; i <= n; i++) {
          const t = i / n,
            u = 1 - t,
            b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
          l.p.push([b[0] * x + b[1] * a[0] + b[2] * a[2] + b[3] * a[4], b[0] * y + b[1] * a[1] + b[2] * a[3] + b[3] * a[5]]);
        }
        x = a[4];
        y = a[5];
      } else {
        l.cierra = true;
        [x, y] = l.p[0];
      }
    }
    return s;
  }
  function caja(d) {
    let a = 1e9,
      b = 1e9,
      c = -1e9,
      e = -1e9;
    for (const s of aplanar(d, 0.4))
      for (const [x, y] of s.p) {
        a = Math.min(a, x);
        b = Math.min(b, y);
        c = Math.max(c, x);
        e = Math.max(e, y);
      }
    return [a, b, c - a, e - b];
  }
  function dentroDe(d) {
    // prueba si un punto está dentro de una figura cerrada, a más de m del borde
    const p = aplanar(d, 0.3)[0].p,
      n = p.length;
    return (x, y, m = 0) => {
      let si = false,
        min = 1e18;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [ax, ay] = p[i],
          [bx, by] = p[j];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) si = !si;
        if (m) {
          const dx = bx - ax,
            dy = by - ay,
            t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
            q = (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2;
          if (q < min) min = q;
        }
      }
      return m > 0 ? si && min >= m * m : m < 0 ? si || min <= m * m : si;
    };
  }

  /* ---------- curvas de nivel (marching squares) ---------- */
  function contornos(f, x0, y0, x1, y1, paso, niveles, minimo = 34) {
    const nx = Math.ceil((x1 - x0) / paso) + 2,
      ny = Math.ceil((y1 - y0) / paso) + 2,
      v = new Float32Array((nx + 1) * (ny + 1)).fill(-1),
      X = i => x0 + (i - 1) * paso,
      Y = j => y0 + (j - 1) * paso,
      id = (i, j) => j * (nx + 1) + i;
    for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) v[id(i, j)] = f(X(i), Y(j));
    return niveles.map(L => {
      const nb = new Map(),
        pt = new Map(),
        une = (a, b) => {
          (nb.get(a) || nb.set(a, []).get(a)).push(b);
          (nb.get(b) || nb.set(b, []).get(b)).push(a);
        };
      const eh = (i, j) => {
        const k = 2 * id(i, j);
        if (!pt.has(k)) {
          const a = v[id(i, j)],
            b = v[id(i + 1, j)];
          pt.set(k, [X(i) + (paso * (L - a)) / (b - a), Y(j)]);
        }
        return k;
      };
      const ev = (i, j) => {
        const k = 2 * id(i, j) + 1;
        if (!pt.has(k)) {
          const a = v[id(i, j)],
            b = v[id(i, j + 1)];
          pt.set(k, [X(i), Y(j) + (paso * (L - a)) / (b - a)]);
        }
        return k;
      };
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const a = v[id(i, j)] >= L,
            b = v[id(i + 1, j)] >= L,
            c = v[id(i + 1, j + 1)] >= L,
            d = v[id(i, j + 1)] >= L,
            m = a * 8 + b * 4 + c * 2 + d * 1;
          if (!m || m === 15) continue;
          const T = () => eh(i, j),
            B = () => eh(i, j + 1),
            I = () => ev(i, j),
            D = () => ev(i + 1, j);
          if (m === 5 || m === 10) {
            const alto = (v[id(i, j)] + v[id(i + 1, j)] + v[id(i + 1, j + 1)] + v[id(i, j + 1)]) / 4 >= L;
            if ((m === 10) === alto) {
              une(T(), D());
              une(B(), I());
            } else {
              une(T(), I());
              une(B(), D());
            }
          } else {
            const s = [];
            if (a !== b) s.push(T());
            if (b !== c) s.push(D());
            if (c !== d) s.push(B());
            if (d !== a) s.push(I());
            une(s[0], s[1]);
          }
        }
      let d = '';
      const visto = new Set();
      for (const k of nb.keys()) {
        if (visto.has(k)) continue;
        const p = [];
        let a = k;
        while (a !== undefined && !visto.has(a)) {
          visto.add(a);
          p.push(pt.get(a));
          a = nb.get(a).find(z => !visto.has(z));
        }
        let ar = 0;
        for (let z = 0; z < p.length; z++) {
          const q = p[(z + 1) % p.length];
          ar += p[z][0] * q[1] - q[0] * p[z][1];
        }
        if (p.length > 5 && Math.abs(ar) / 2 > paso * paso * minimo) d += suave(p);
      }
      return d;
    });
  }

  const Trazos = {
    n2,
    n3,
    K,
    P,
    rgb,
    hex,
    mez,
    lum,
    contraste,
    colorEstrella,
    temperatura,
    colorEn,
    circulo,
    elipse,
    poligono,
    linea,
    rect,
    redondo,
    arco,
    domo,
    hexagono,
    corazon,
    medallon,
    destello,
    puntas,
    faseLuna,
    tramo,
    sector,
    suave,
    partes,
    mover,
    aplanar,
    caja,
    dentroDe,
    contornos
  };
  raiz.Trazos = Trazos;
  if (typeof module === 'object' && module.exports) module.exports = Trazos;
})(typeof self !== 'undefined' ? self : globalThis);
