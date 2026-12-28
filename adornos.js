/* First Sky · adornos. Nada de lo que hay aquí es un dato: son dibujos que se agregan si alguien los pide.
   Las siluetas se arman en una franja (x a lo largo del horizonte, y hacia arriba, en milímetros) y luego se acomodan en línea recta o alrededor de un círculo. */
(function (raiz) {
  'use strict';
  const T = typeof module === 'object' && module.exports ? require('./trazos.js') : raiz.Trazos,
    { P, n3 } = T;
  const azar = s => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  function cresta(r, n, aspereza) {
    // perfil de montaña que empieza y termina a la misma altura
    let a = [0, 0],
      amp = 1;
    while (a.length < n) {
      const b = [];
      for (let i = 0; i < a.length - 1; i++) b.push(a[i], (a[i] + a[i + 1]) / 2 + (r() - 0.5) * amp);
      b.push(a[a.length - 1]);
      a = b;
      amp *= aspereza;
    }
    const m = Math.min(...a),
      M = Math.max(...a);
    return a.map(v => (v - m) / (M - m));
  }
  const loma = (L, h, a, r, n = 129, asp = 0.56) => {
    const c = cresta(r, n, asp);
    return [[0, -2], ...c.map((v, i) => [(i * L) / (c.length - 1), h * (1 - a) + h * a * v]), [L, -2]];
  };
  const ovalo = (x, y, a, b, g, n = 18) =>
    [...Array(n)].map((_, i) => {
      const t = (i * 2 * Math.PI) / n,
        u = a * Math.cos(t),
        v = b * Math.sin(t);
      return [x + u * Math.cos(g) - v * Math.sin(g), y + u * Math.sin(g) + v * Math.cos(g)];
    });
  const caja = (x, y, w, h) => [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h]
  ];

  const SILUETAS = {
    montes(L, u, r) {
      return [
        { t: 0.22, p: [loma(L, 13 * u, 0.62, r)] },
        { t: 0.48, p: [loma(L, 8.6 * u, 0.66, r)] },
        { t: 1, p: [loma(L, 4.6 * u, 0.7, r)] }
      ];
    },
    volcanes(L, u, r) {
      // Iztaccíhuatl acostada y Popocatépetl, como se ven desde el valle de México
      const k = Math.min(L * 0.012, 1.18 * u),
        izta = [
          [0, 0],
          [5, 3.2],
          [9, 6.4],
          [11.5, 8.6],
          [13, 9.6],
          [14.6, 9.9],
          [16, 9.1],
          [17, 8.1],
          [18.6, 8.3],
          [21.4, 10.3],
          [24, 11.6],
          [26.6, 11.1],
          [29.6, 9.4],
          [33, 8.8],
          [36.4, 9.3],
          [39, 9.7],
          [41.6, 8.8],
          [45, 7.3],
          [48, 7],
          [50.4, 5.9],
          [54, 3.4],
          [58, 1.6]
        ];
      const popo = [...Array(41)]
        .map((_, i) => {
          const t = i / 20 - 1;
          return [58 + 18 * (t + 1) * 0.86, 1.6 + 12.4 * Math.max(0, 1 - Math.abs(t)) ** 1.5];
        })
        .map(([x, y]) => [x, Math.min(y, 13.1 + (x - 73.5) * 0.12)]);
      const x0 = L / 2 - 46 * k,
        tiembla = ([x, y], i) => [x0 + x * k + (i % 2 ? 0.12 * u : 0), 2.2 * u + y * k * 1.12];
      return [
        {
          t: 0.3,
          p: [
            [
              [-1, -2],
              [-1, 2.4 * u],
              [x0 - 10 * k, 2.3 * u],
              ...izta.map(tiembla),
              ...popo.map(tiembla),
              [x0 + 104 * k, 2.4 * u],
              [L + 1, 2.2 * u],
              [L + 1, -2]
            ]
          ]
        },
        { t: 0.6, p: [loma(L, 4.6 * u, 0.5, r, 129, 0.5)] },
        { t: 1, p: [loma(L, 2.8 * u, 0.6, r)] }
      ];
    },
    bosque(L, u, r) {
      const pino = (x, h, w) => {
        const p = [
            [x - w * 0.06, -1],
            [x - w * 0.06, h * 0.1]
          ],
          n = 6;
        for (let i = 0; i < n; i++) {
          const a = (w / 2) * (1 - i / n) * (0.9 + r() * 0.2),
            y = h * (0.1 + (0.9 * i) / n);
          p.push([x - a, y], [x - a * 0.48, y + h * 0.1]);
        }
        p.push([x, h]);
        for (let i = n - 1; i >= 0; i--) {
          const a = (w / 2) * (1 - i / n) * (0.9 + r() * 0.2),
            y = h * (0.1 + (0.9 * i) / n);
          p.push([x + a * 0.48, y + h * 0.1], [x + a, y]);
        }
        p.push([x + w * 0.06, h * 0.1], [x + w * 0.06, -1]);
        return p;
      };
      const fila = (h0, h1, paso) => {
        const p = [caja(0, -2, L, h0 * 0.2 + 2)];
        for (let x = paso * 0.2; x < L - paso * 0.2; x += paso * (0.55 + r() * 0.75)) {
          const h = h0 + (h1 - h0) * r() ** 1.4;
          p.push(pino(x, h, h * (0.4 + r() * 0.1)));
        }
        return p;
      };
      return [
        { t: 0.3, p: fila(6 * u, 12 * u, 2.6 * u) },
        { t: 0.56, p: fila(4.4 * u, 9 * u, 2.5 * u) },
        { t: 1, p: fila(2.8 * u, 6.4 * u, 2.2 * u) }
      ];
    },
    ciudad(L, u, r) {
      const fila = (h0, h1, a0, a1, luces) => {
        const p = [caja(0, -2, L, 2 + h0 * 0.4)],
          l = [];
        for (let x = 0; x < L;) {
          const w = Math.min(L - x, (a0 + (a1 - a0) * r()) * u),
            h = (h0 + (h1 - h0) * r() ** 1.6) * 1;
          p.push(caja(x, -1, w, h + 1));
          const q = r();
          if (q < 0.16) p.push(caja(x + w * 0.3, h - 0.1, w * 0.4, h * 0.12));
          else if (q < 0.28)
            p.push([
              [x + w * 0.44, h - 0.1],
              [x + w * 0.5, h * 1.28],
              [x + w * 0.56, h - 0.1]
            ]);
          else if (q < 0.36)
            p.push([
              [x, h - 0.05],
              [x + w, h - 0.05],
              [x + w, h * 1.1]
            ]);
          if (luces)
            for (let yy = h * 0.3; yy < h - 0.7 * u; yy += 0.82 * u)
              for (let xx = x + 0.42 * u; xx < x + w - 0.6 * u; xx += 0.72 * u)
                if (r() < 0.2) l.push(caja(xx, yy, 0.26 * u, 0.36 * u));
          x += w;
        }
        return [p, l];
      };
      const a = fila(5 * u, 14 * u, 2, 5, 0),
        b = fila(3.4 * u, 9.6 * u, 2, 4.8, 1),
        c = fila(1.8 * u, 4.6 * u, 2.4, 5.4, 0);
      return [
        { t: 0.28, p: a[0] },
        { t: 0.58, p: b[0] },
        { t: 'luz', p: b[1] },
        { t: 1, p: c[0] }
      ];
    },
    desierto(L, u, r) {
      // nopales, órganos y magueyes
      const nopal = (x, y, s) => {
        // cada penca carga dos más chicas, y las últimas llevan tunas
        const p = [],
          penca = (a, b, g, n, e) => {
            const at = (u, v) => [a + u * Math.cos(g) * e - v * Math.sin(g) * e, b + u * Math.sin(g) * e + v * Math.cos(g) * e];
            p.push(ovalo(...at(0, 1.05), 0.66 * e, 1.15 * e, g));
            if (n > 0) {
              const q = r();
              penca(...at(0.3, 1.95), g - 0.5 - r() * 0.3, n - 1, e * 0.84);
              if (q < 0.92) penca(...at(-0.32, 1.9), g + 0.52 + r() * 0.3, n - 1, e * 0.82);
            } else
              for (const t of [-0.34, 0, 0.34])
                if (r() < 0.6) p.push(ovalo(...at(t, 2.26 - Math.abs(t) * 0.5), 0.12 * e, 0.2 * e, g, 10));
          };
        penca(x, y - 0.2 * s, (r() - 0.5) * 0.2, 2, s * 1.12);
        return p;
      };
      const organo = (x, y, s) =>
        [-1, 0, 1, 2].map(i => {
          const h = s * (5.6 - Math.abs(i - 0.4) * 1.1 + r()),
            w = 0.36 * s,
            a = x + i * 0.86 * s;
          return [
            [a - w, y - 1],
            [a - w, y + h - w],
            ...ovalo(a, y + h - w, w, w, 0, 12)
              .filter(q => q[1] >= y + h - w - 0.01)
              .reverse(),
            [a + w, y + h - w],
            [a + w, y - 1]
          ];
        });
      const maguey = (x, y, s) =>
        [...Array(9)].map((_, i) => {
          const g = (i - 4) * 0.33,
            l = s * (2.6 - Math.abs(i - 4) * 0.16),
            w = 0.24 * s,
            dx = Math.sin(g),
            dy = Math.cos(g);
          return [
            [x - dy * w, y - 0.1 + dx * w],
            [x + dx * l * 0.5 - dy * w * 1.2, y + dy * l * 0.5 + dx * w * 1.2],
            [x + dx * l, y + dy * l],
            [x + dx * l * 0.5 + dy * w * 1.2, y + dy * l * 0.5 - dx * w * 1.2],
            [x + dy * w, y - 0.1 - dx * w]
          ];
        });
      const p = [loma(L, 3 * u, 0.5, r, 65, 0.42)],
        q = [loma(L, 2 * u, 0.4, r, 65, 0.4)];
      for (let x = 5 * u; x < L - 5 * u; x += (9 + r() * 9) * u) {
        const z = r(),
          s = u * (0.9 + r() * 0.5);
        (z < 0.42 ? nopal(x, 1.2 * u, s) : z < 0.7 ? organo(x, 1 * u, s * 1.1) : maguey(x, 1.1 * u, s * 1.25)).forEach(a =>
          q.push(a)
        );
      }
      return [
        { t: 0.24, p: [loma(L, 9 * u, 0.5, r, 65, 0.46)] },
        { t: 0.5, p },
        { t: 1, p: q }
      ];
    }
  };
  const gira = p => {
    let a = 0;
    for (let i = 0; i < p.length; i++) {
      const q = p[(i + 1) % p.length];
      a += p[i][0] * q[1] - q[0] * p[i][1];
    }
    return a < 0 ? [...p].reverse() : p;
  }; // mismo sentido, para que las figuras encimadas no se recorten
  // forma: {recta:[x0,y0,ancho]} o {circulo:[cx,cy,r]}. Devuelve capas {t, d} de atrás hacia adelante
  function silueta(cual, forma, u, semilla = 7) {
    const f = SILUETAS[cual];
    if (!f) return [];
    const r = azar(semilla);
    if (forma.recta) {
      const [x0, y0, L] = forma.recta;
      return f(L, u, r).map(c => ({ t: c.t, d: c.p.map(p => T.poligono(gira(p).map(([x, y]) => [x0 + x, y0 - y]))).join('') }));
    }
    const [cx, cy, R] = forma.circulo,
      L = 2 * Math.PI * R,
      q = ([x, y]) => {
        const a = x / R;
        return [cx + (R - y) * Math.sin(a), cy - (R - y) * Math.cos(a)];
      };
    const fina = p => {
      const s = [];
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          n = Math.max(1, Math.ceil(Math.abs(b[0] - a[0]) / (R * 0.05)));
        for (let j = 0; j < n; j++) s.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
      });
      return s;
    };
    return f(L, u * 0.86, r).map(c => ({ t: c.t, d: c.p.map(p => T.poligono(fina(gira(p)).map(q))).join('') }));
  }

  function cometa(x, y, s, ang, color, claro) {
    // cabeza, cola de polvo curva y cola de gas recta, en capas muy tenues
    const c = Math.cos(ang),
      n = Math.sin(ang),
      q = (a, b) => [x + (a * c - b * n) * s, y + (a * n + b * c) * s];
    const cola = (l, w, g) =>
      P('M', ...q(0, -0.012)) +
      P('C', ...q(l * 0.3, -w * 0.35 + g * 0.1), ...q(l * 0.72, -w * 0.62 + g * 0.5), ...q(l, g - w * 0.1)) +
      P('C', ...q(l * 1.02, g + w * 0.1), ...q(l * 0.98, g + w * 0.34), ...q(l * 0.93, g + w * 0.42)) +
      P('C', ...q(l * 0.66, w * 0.62 + g * 0.5), ...q(l * 0.3, w * 0.4 + g * 0.1), ...q(0, 0.012)) +
      'Z';
    const S = [];
    for (let i = 0; i < 7; i++) S.push({ d: cola(1 - i * 0.115, 0.2 - i * 0.022, 0.13 - i * 0.02), f: color, a: 0.085 });
    for (let i = 0; i < 4; i++) S.push({ d: cola(1.14 - i * 0.2, 0.05 - i * 0.008, -0.09 + i * 0.017), f: claro, a: 0.1 });
    return [
      ...S,
      { d: T.circulo(x, y, 0.05 * s), f: color, a: 0.16 },
      { d: T.circulo(x, y, 0.034 * s), f: color, a: 0.3 },
      { d: T.circulo(x, y, 0.021 * s), f: claro, a: 0.55 },
      { d: T.circulo(x, y, 0.013 * s), f: claro }
    ];
  }
  function fugaz(x, y, s, ang, claro) {
    const c = Math.cos(ang),
      n = Math.sin(ang),
      q = (a, b) => [x + (a * c - b * n) * s, y + (a * n + b * c) * s];
    return [
      {
        d:
          P('M', ...q(0, -0.011)) +
          P('C', ...q(0.4, -0.009), ...q(0.8, -0.003), ...q(1, 0)) +
          P('C', ...q(0.8, 0.003), ...q(0.4, 0.009), ...q(0, 0.011)) +
          'Z',
        f: claro,
        a: 0.8
      },
      { d: T.destello(...q(0, 0), 0.075 * s, ang), f: claro }
    ];
  }

  function picado(x, y, w, h, n, par) {
    // tira de papel picado: banderines con recortes. par: 0 o 1 para pintar uno sí y otro no
    const a = w / n;
    let d = '';
    for (let i = 0; i < n; i++) {
      if (par !== undefined && i % 2 !== par) continue;
      const x0 = x + i * a,
        m = 0.035 * a,
        L = x0 + m,
        W = a - 2 * m,
        q = (u, v) => [L + u * W, y + v * h],
        o = 7;
      d += P('M', ...q(0, 0)) + P('L', ...q(1, 0)) + P('L', ...q(1, 0.84));
      for (let j = o; j > 0; j--) {
        const u1 = (j - 1) / o,
          um = (j - 0.5) / o;
        d += P('C', ...q(um + 0.055, 0.84 + 0.115), ...q(um - 0.055, 0.84 + 0.115), ...q(u1, 0.84));
      }
      d += 'Z';
      const rombo = (u, v, a0, b0) => {
        d += T.poligono([q(u, v - b0), q(u + a0, v), q(u, v + b0), q(u - a0, v)]);
      };
      for (let j = 0; j < 9; j++) rombo((j + 0.5) / 9, 0.075, 0.026, 0.028);
      for (let j = 0; j < 7; j++) rombo((j + 0.5) / 7, 0.775, 0.034, 0.036);
      if (i % 2) {
        const [cx, cy] = q(0.5, 0.43),
          r = 0.2 * W;
        for (let j = 0; j < 8; j++) {
          const g = (j * Math.PI) / 4,
            p = (r0, t) => [cx + r0 * Math.sin(g + t), cy - r0 * Math.cos(g + t)];
          d +=
            P('M', ...p(r * 0.36, 0)) +
            P('C', ...p(r * 0.8, -0.42), ...p(r * 1.3, -0.26), ...p(r * 1.5, 0)) +
            P('C', ...p(r * 1.3, 0.26), ...p(r * 0.8, 0.42), ...p(r * 0.36, 0)) +
            'Z';
        }
        d += T.circulo(cx, cy, r * 0.22);
      } else {
        const [cx, cy] = q(0.5, 0.43),
          r = 0.2 * W;
        d +=
          T.destello(cx, cy, r * 1.55) +
          [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1]
          ]
            .map(([u, v]) => T.destello(cx + u * r * 1.12, cy + v * r * 1.12, r * 0.46))
            .join('');
      }
      for (const [u, v] of [
        [0.12, 0.22],
        [0.88, 0.22],
        [0.12, 0.64],
        [0.88, 0.64]
      ])
        d += T.circulo(...q(u, v), 0.036 * W);
    }
    return d;
  }
  const Adornos = { SILUETAS: Object.keys(SILUETAS), silueta, cometa, fugaz, picado, azar, n3 };
  raiz.Adornos = Adornos;
  if (typeof module === 'object' && module.exports) module.exports = Adornos;
})(typeof self !== 'undefined' ? self : globalThis);
