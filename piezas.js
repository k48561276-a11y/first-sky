/* First Sky · piezas del cartel: tamaños de hoja, figuras del mapa, marcos de la hoja, bordes del mapa y textos automáticos. */
(function (raiz) {
  'use strict';
  const nodo = typeof module === 'object' && module.exports,
    usa = (n, g) => (nodo ? require(n) : raiz[g]);
  const C = usa('./cielo.js', 'Cielo'),
    Z = usa('./trazos.js', 'Trazos'),
    L = usa('./letras.js', 'Letras'),
    I = usa('./idioma.js', 'Idioma'),
    A = usa('./adornos.js', 'Adornos'),
    M = usa('./mapa.js', 'Mapa');
  const G = Math.PI / 180,
    { P, mez, circulo, rect, redondo, arco, tramo } = Z,
    { letra } = L;

  /* ---------- hojas: [nombre, ancho y alto en mm, grupo, píxeles] ---------- */
  const HOJAS = {
    '50x70': ['50 × 70 cm', 500, 700, 'Carteles'],
    '50x75': ['50 × 75 cm', 500, 750, 'Carteles'],
    '60x90': ['60 × 90 cm', 600, 900, 'Carteles'],
    '30x40': ['30 × 40 cm', 300, 400, 'Carteles'],
    '40x50': ['40 × 50 cm', 400, 500, 'Carteles'],
    '40x60': ['40 × 60 cm', 400, 600, 'Carteles'],
    '70x100': ['70 × 100 cm', 700, 1000, 'Carteles'],
    '30x30': ['30 × 30 cm', 300, 300, 'Carteles'],
    '50x50': ['50 × 50 cm', 500, 500, 'Carteles'],
    '10x15': ['10 × 15 cm', 100, 150, 'Fotos'],
    '13x18': ['13 × 18 cm', 130, 180, 'Fotos'],
    '15x20': ['15 × 20 cm', 150, 200, 'Fotos'],
    '20x25': ['20 × 25 cm', 200, 250, 'Fotos'],
    '20x30': ['20 × 30 cm', 200, 300, 'Fotos'],
    carta: ['Carta', 215.9, 279.4, 'Hojas'],
    oficio: ['Oficio', 215.9, 340, 'Hojas'],
    tabloide: ['Tabloide', 279.4, 431.8, 'Hojas'],
    a5: ['A5', 148, 210, 'Hojas'],
    a4: ['A4', 210, 297, 'Hojas'],
    a3: ['A3', 297, 420, 'Hojas'],
    a2: ['A2', 420, 594, 'Hojas'],
    a1: ['A1', 594, 841, 'Hojas'],
    b2: ['B2', 500, 707, 'Hojas'],
    '8x10': ['8 × 10 pulgadas', 203.2, 254, 'Pulgadas'],
    '11x14': ['11 × 14 pulgadas', 279.4, 355.6, 'Pulgadas'],
    '12x16': ['12 × 16 pulgadas', 304.8, 406.4, 'Pulgadas'],
    '16x20': ['16 × 20 pulgadas', 406.4, 508, 'Pulgadas'],
    '18x24': ['18 × 24 pulgadas', 457.2, 609.6, 'Pulgadas'],
    '24x36': ['24 × 36 pulgadas', 609.6, 914.4, 'Pulgadas'],
    celular: ['Fondo de celular', 129, 279.6, 'Pantalla', [1290, 2796]],
    historia: ['Historia', 108, 192, 'Pantalla', [1080, 1920]],
    cuadro: ['Publicación cuadrada', 108, 108, 'Pantalla', [1080, 1080]],
    compu: ['Fondo de computadora', 144, 256, 'Pantalla', [1440, 2560]]
  };
  function medidas(d) {
    // ancho y alto finales, y lo que hay que dejar libre arriba y abajo (el reloj del celular)
    let [w, h, px] =
      d.hoja === 'libre' ? [...(d.medida || [500, 700]), null] : [HOJAS[d.hoja][1], HOJAS[d.hoja][2], HOJAS[d.hoja][4]];
    if (d.horizontal) {
      [w, h] = [h, w];
      if (px) px = [px[1], px[0]];
    }
    return {
      W: w,
      H: h,
      px,
      libre:
        d.hoja === 'celular' && !d.horizontal
          ? [h * 0.2, h * 0.055]
          : d.hoja === 'historia' && !d.horizontal
            ? [h * 0.07, h * 0.07]
            : [0, 0]
    };
  }
  const FORMAS = [
    ['circulo', 'Círculo'],
    ['ventana', 'Ventana'],
    ['pliego', 'A toda la hoja'],
    ['domo', 'Domo'],
    ['corazon', 'Corazón'],
    ['cuadro', 'Cuadrado'],
    ['redondeado', 'Redondeado'],
    ['hexagono', 'Hexágono'],
    ['ovalo', 'Óvalo'],
    ['medallon', 'Medallón']
  ];
  const MIRADAS = new Set(['ventana', 'pliego', 'domo']);

  /* ---------- figura y proyección de un mapa ---------- */
  function hazGeo(d, S, forma, caja, u, az) {
    const [x, y, w, h] = caja,
      cx = x + w / 2,
      cy = y + h / 2,
      zoom = d.campo || 1,
      mira = MIRADAS.has(forma) && d.mirada !== 'cenit';
    let F,
      R,
      c = [cx, cy];
    if (forma === 'circulo') {
      F = circulo(cx, cy, w / 2);
      R = w / 2;
    } else if (forma === 'medallon') {
      F = Z.medallon(cx, cy, w / 2);
      R = (w / 2) * 0.945;
    } else if (forma === 'cuadro') {
      F = rect(x, y, w, h);
      R = Math.hypot(w, h) / 2;
    } else if (forma === 'redondeado') {
      F = redondo(x, y, w, h, w * 0.09);
      R = (Math.hypot(w, h) / 2) * 0.95;
    } else if (forma === 'hexagono') {
      F = Z.hexagono(x, y, w, h);
      R = h / 2;
    } else if (forma === 'ovalo') {
      F = Z.elipse(cx, cy, w / 2, h / 2);
      R = h / 2;
    } else if (forma === 'corazon') {
      F = Z.corazon(x, y, w, h);
      c = [cx, y + h * 0.45];
      R = Math.max(h * 0.55, w * 0.515);
    } else if (forma === 'ventana') {
      F = arco(x, y, w, h);
      R = (Math.hypot(w, h) / 2) * 0.93;
    } else if (forma === 'domo') {
      F = Z.domo(x, y, w, h);
      R = (w / 2) * 1.02;
      c = mira ? c : [cx, y + h * 0.55];
    } else {
      F = rect(x, y, w, h);
      R = Math.hypot(w, h) / 2;
    }
    const pr = mira
      ? C.proyeccion({
          tipo: 'mirada',
          az,
          esc: (forma === 'domo' ? w / 2 : forma === 'ventana' ? w * 0.688 : w > h * 1.25 ? w * 0.5 : w * 0.61) * zoom,
          cx,
          cy: y + h
        })
      : C.proyeccion({ tipo: 'cenit', esc: R * zoom, cx: c[0], cy: c[1], proy: d.proy, giro: d.giro, espejo: d.espejo });
    const poli = forma === 'circulo' || forma === 'medallon' || forma === 'pliego' || forma === 'cuadro' ? null : Z.dentroDe(F),
      rr = forma === 'medallon' ? (w / 2) * 0.95 : w / 2;
    const dentro = (p, m = 0) => {
      if (!p) return false;
      const [a, b] = p;
      if (forma === 'circulo' || forma === 'medallon') return Math.hypot(a - cx, b - cy) <= rr - m;
      if (a < x + m || a > x + w - m || b < y + m || b > y + h - m) return false;
      return poli ? poli(a, b, m) : true;
    };
    const geo = { u, forma, tipo: mira ? 'mirada' : 'cenit', F, box: caja, pr, dentro, az: mira ? az : null, radio: rr };
    geo.fondo = M.fondo(d, S, caja, forma === 'circulo' || forma === 'medallon');
    const sil = d.adornos && d.adornos.silueta;
    if (sil && sil !== 'no') {
      if (mira || forma === 'ventana' || forma === 'pliego' || forma === 'domo') {
        geo.siluetas = A.silueta(sil, { recta: [x, y + h, w] }, u * (forma === 'pliego' ? 1 : 0.8), 11);
        geo.ocupado = [[x, y + h - 4.4 * u, w, 4.4 * u]];
      } else if (forma === 'circulo') {
        geo.siluetas = A.silueta(sil === 'volcanes' ? 'montes' : sil, { circulo: [cx, cy, w / 2] }, u * 0.8, 11);
      }
    }
    return geo;
  }
  function elegirMirada(D, S, geoDe) {
    // de los 8 rumbos, el que muestra más: Luna, planetas, su signo y estrellas brillantes
    let m = [-1, 180];
    const E = D.estrellas,
      sig = new Set(D.constelaciones.find(k => k.id === S.signo.id).l.flat()),
      h = i => [S.H[i * 3], S.H[i * 3 + 1], S.H[i * 3 + 2]];
    for (let az = 0; az < 360; az += 45) {
      const g = geoDe(az),
        [bx, by, bw, bh] = g.box,
        ok = v => {
          if (v[2] < 0) return 0;
          const p = g.pr.a(v);
          return p && p[0] > bx + bw * 0.03 && p[0] < bx + bw * 0.97 && p[1] > by + bh * 0.04 && p[1] < by + bh ? 1 : 0;
        };
      let s = 9 * ok(S.luna.h) * (S.luna.ilum > 0.03) + 7 * S.planetas.reduce((a, b) => a + ok(b.h), 0);
      for (let i = 0; i < E.n && E.v[i] < 3; i++) s += ok(h(i)) * (3.2 - E.v[i]) * 0.5;
      for (const x of sig) s += ok(h(E.indice.get(x))) * 0.8;
      if (s > m[0]) m = [s, az];
    }
    return m[1];
  }

  /* ---------- marco de la hoja ---------- */
  const MARCOS = [
    ['no', 'Sin marco'],
    ['fino', 'Fino'],
    ['doble', 'Doble'],
    ['grueso', 'Grueso'],
    ['redondo', 'Redondeado'],
    ['esquinas', 'Esquinas'],
    ['costura', 'Costura'],
    ['naipe', 'Naipe'],
    ['picado', 'Papel picado']
  ];
  function hazMarco(d, W, H, u, uu) {
    const t = d.colores.tinta,
      ac = d.colores.acento,
      k = d.marco || 'no',
      it = [];
    let m = 7.6 * u,
      arriba = 0,
      abajo = 0;
    if (k === 'no') return { m, arriba, abajo, items: it };
    const caja = (g, w, r) =>
      it.push({ d: r ? redondo(g, g, W - 2 * g, H - 2 * g, r) : rect(g, g, W - 2 * g, H - 2 * g), s: t, w });
    m = 8.8 * u;
    if (k === 'fino') caja(3.6 * u, 0.42 * uu);
    if (k === 'doble') {
      caja(3.1 * u, 0.8 * uu);
      caja(4.3 * u, 0.28 * uu);
      m = 9.4 * u;
    }
    if (k === 'grueso') {
      caja(3.8 * u, 1.9 * uu);
      m = 9.4 * u;
    }
    if (k === 'redondo') caja(3.6 * u, 0.46 * uu, 4.6 * u);
    if (k === 'costura') {
      const g = 3.6 * u;
      it.push({ d: redondo(g, g, W - 2 * g, H - 2 * g, 2.4 * u), s: t, w: 0.62 * uu, g: [2.5 * uu, 2.1 * uu] });
    }
    if (k === 'esquinas') {
      const g = 3.6 * u,
        l = 13 * u,
        q = 1.3 * u;
      for (const [x, y, a, b] of [
        [g, g, 1, 1],
        [W - g, g, -1, 1],
        [W - g, H - g, -1, -1],
        [g, H - g, 1, -1]
      ]) {
        it.push(
          {
            d: P('M', x, y + b * l) + P('L', x, y + b * 2.6 * u) + P('M', x + a * 2.6 * u, y) + P('L', x + a * l, y),
            s: t,
            w: 0.42 * uu
          },
          {
            d:
              P('M', x + a * q, y + b * l * 0.72) +
              P('L', x + a * q, y + b * (2.6 * u + q)) +
              P(
                'C',
                x + a * (q + 1.2 * u),
                y + b * (2.6 * u + q),
                x + a * (2.6 * u + q),
                y + b * (q + 1.2 * u),
                x + a * (2.6 * u + q),
                y + b * q
              ) +
              P('L', x + a * l * 0.72, y + b * q),
            s: t,
            w: 0.26 * uu
          },
          { d: Z.destello(x + a * 0.5 * u, y + b * 0.5 * u, 1.6 * u), f: ac }
        );
      }
    }
    if (k === 'naipe') {
      caja(3.2 * u, 0.5 * uu, 5 * u);
      caja(4.2 * u, 0.24 * uu, 4.2 * u);
      m = 11.4 * u;
      const n = String(+d.fecha.split('-')[2]),
        l = letra(d.letraTitulo, n, 5.2 * u),
        s = 1.9 * u,
        x = 7.6 * u,
        y = 10.6 * u;
      for (const g of [1, -1]) {
        const q = g > 0 ? [1, 0, 0, 1, x - l.w / 2, y] : [-1, 0, 0, -1, W - x + l.w / 2, H - y];
        it.push(
          { d: Z.mover(l.d, q), f: t },
          { d: Z.destello(g > 0 ? x : W - x, g > 0 ? y + 3.3 * u : H - y - 3.3 * u, s), f: ac }
        );
      }
      arriba = 3.4 * u;
      abajo = 2.6 * u;
    }
    if (k === 'picado') {
      const n = Math.max(3, Math.round((W - 5 * u) / (15 * u))),
        x = 2.5 * u,
        w = W - 2 * x,
        y = 3 * u,
        h = (w / n) * 0.72;
      it.push(
        { d: P('M', 0, y - 0.2 * u) + P('C', W * 0.3, y + 0.3 * u, W * 0.7, y + 0.3 * u, W, y - 0.2 * u), s: t, w: 0.3 * uu },
        { d: A.picado(x, y, w, h, n, 0), f: ac, eo: 1 },
        { d: A.picado(x, y, w, h, n, 1), f: d.colores.cielo, eo: 1 }
      );
      m = 7.6 * u;
      arriba = y + h - m + 3.6 * u;
    }
    return { m, arriba, abajo, items: it };
  }

  /* ---------- borde del mapa ---------- */
  const ORLAS = [
    ['marcas', 'Marcas'],
    ['linea', 'Línea'],
    ['doble', 'Doble'],
    ['grados', 'Grados'],
    ['rumbos', 'Brújula'],
    ['horas', 'Reloj del día'],
    ['cuentas', 'Cuentas'],
    ['no', 'Ninguno']
  ];
  function hazOrla(d, geo, u, S, momento, igual) {
    const o = [],
      uu = geo.u / 5,
      ti = d.colores.tinta,
      ac = d.colores.acento,
      T = 'n:' + d.letraTexto,
      k = d.orla || 'marcas',
      voz = I.voz(d.idioma),
      card = d.capas.cardinales,
      {
        pr,
        forma,
        box: [bx, by, bw, bh],
        F
      } = geo,
      gu = geo.u;
    const texto = (s, x, y, t, col = ti, giro = 0, tr = 0) => {
      const l = letra(T, s, t, tr);
      if (giro) {
        const c = Math.cos(giro),
          n = Math.sin(giro);
        o.push({ d: Z.mover(l.d, [c, n, -n, c, x - (c * l.w) / 2 - n * t * 0.34, y - (n * l.w) / 2 + c * t * 0.34]), f: col });
      } else o.push({ d: l.d, f: col, o: [x - l.w / 2, y + l.alto * 0.34] });
    };
    if (igual && k !== 'no') o.push({ d: F, s: ti, w: 0.5 * uu });
    if (geo.tipo === 'mirada') {
      // horizonte con rumbos
      if (k !== 'no') {
        if (forma === 'ventana') {
          const g = 1.3 * gu;
          o.push({ d: arco(bx - g, by - g, bw + 2 * g, bh + g).replace(/Z$/, ''), s: ti, w: 0.42 * uu });
          if (k === 'doble')
            o.push({ d: arco(bx - 2 * g, by - 2 * g, bw + 4 * g, bh + 2 * g).replace(/Z$/, ''), s: ti, w: 0.28 * uu });
        }
        if (forma === 'domo') {
          const g = 1.3 * gu;
          o.push({ d: Z.domo(bx - g, by - g, bw + 2 * g, bh + g).replace(/Z$/, ''), s: ti, w: 0.42 * uu });
        }
        if (forma !== 'pliego') {
          const g = 1.3 * gu;
          o.push({ d: P('M', bx - g, by + bh) + P('L', bx + bw + g, by + bh), s: ti, w: 0.7 * uu });
        }
      }
      if (card)
        for (let i = 0; i < 24; i++) {
          const g = i * 15 * G,
            p = pr.a([Math.cos(g), -Math.sin(g), 0]);
          if (!p || p[0] < Math.max(bx, geo.xmin ?? -1e9) + 1.4 * u || p[0] > Math.min(bx + bw, geo.xmax ?? 1e9) - 1.4 * u)
            continue;
          const may = i % 3 === 0;
          o.push({ d: P('M', p[0], p[1] + 0.15 * gu) + P('L', p[0], p[1] + (may ? 0.95 : 0.55) * gu), s: ti, w: 0.32 * uu });
          if (may) {
            const l = letra(T, voz.rumbos[i / 1.5], (i % 6 ? 3.6 : 4.7) * uu);
            o.push({ d: l.d, f: ti, o: [p[0] - l.w / 2, p[1] + 1.4 * gu + l.alto * 0.72] });
          }
        }
      return o;
    }
    const cx = bx + bw / 2,
      cy = by + bh / 2,
      angulo = az => {
        const p = pr.a([Math.cos(az * G), -Math.sin(az * G), 0]);
        return Math.atan2(p[0] - pr.cx, -(p[1] - pr.cy));
      }; // azimut a ángulo en la hoja
    if (forma !== 'circulo' && forma !== 'medallon') {
      const cre = (g, w) => {
        const q = 1 + (2 * g) / bw,
          z = 1 + (2 * g) / bh;
        o.push({
          d:
            forma === 'corazon'
              ? Z.corazon(bx - g * 1.05, by - g * 0.9, bw + 2.1 * g, bh + 2.3 * g)
              : forma === 'cuadro'
                ? rect(bx - g, by - g, bw + 2 * g, bh + 2 * g)
                : forma === 'redondeado'
                  ? redondo(bx - g, by - g, bw + 2 * g, bh + 2 * g, bw * 0.09 + g)
                  : forma === 'hexagono'
                    ? Z.hexagono(bx - g, by - g * 1.155, bw + 2 * g, bh + 2.31 * g)
                    : forma === 'ventana'
                      ? arco(bx - g, by - g, bw + 2 * g, bh + 2 * g)
                      : forma === 'domo'
                        ? Z.domo(bx - g, by - g, bw + 2 * g, bh + 2 * g)
                        : Z.elipse(cx, cy, (bw / 2) * q, (bh / 2) * z),
          s: ti,
          w
        });
      };
      if (forma !== 'pliego' && k !== 'no') {
        cre(1.3 * gu, 0.42 * uu);
        if (k !== 'linea') cre(2.3 * gu, 0.26 * uu);
      }
      if (card && forma !== 'corazon' && forma !== 'pliego')
        for (const [i, az] of [
          [0, 0],
          [4, 90],
          [8, 180],
          [12, 270]
        ]) {
          const a = angulo(az),
            v = [Math.sin(a), -Math.cos(a)],
            g = (k === 'no' ? 2.4 : k === 'linea' ? 3.6 : 4.6) * gu,
            x = cx + v[0] * (bw / 2 + g),
            y = cy + v[1] * (bh / 2 + g);
          texto(voz.rumbos[i], x, y, 4.6 * uu);
        }
      return o;
    }
    const R = forma === 'medallon' ? (bw / 2) * 1.012 : bw / 2,
      r1 = R + 1.7 * gu,
      en = (a, r) => [cx + r * Math.sin(a), cy - r * Math.cos(a)],
      raya = (a, r0, r) => P('M', ...en(a, r0)) + P('L', ...en(a, r)),
      card4 = card ? [0, 90, 180, 270].map(angulo) : [];
    const anillo = (r, w, hueco) => {
      if (!hueco || !card4.length) {
        o.push({ d: circulo(cx, cy, r), s: ti, w });
        return;
      }
      const s = [...card4].sort((a, b) => a - b),
        h = hueco / r;
      let t = '';
      s.forEach((a, i) => {
        const b = i < 3 ? s[i + 1] : s[0] + 2 * Math.PI;
        t += tramo(cx, cy, r, a + h, b - h);
      });
      o.push({ d: t, s: ti, w });
    };
    if (k === 'marcas' || k === 'cuentas' || k === 'linea' || k === 'doble') {
      if (k === 'marcas') {
        anillo(r1, 0.42 * uu, 3.4 * uu);
        let b = '';
        for (let i = 10; i < 360; i += 10) if (i % 90) b += raya(angulo(i), r1, r1 - 0.55 * gu);
        o.push({ d: b, s: ti, w: 0.3 * uu });
      }
      if (k === 'linea') anillo(r1, 0.42 * uu, 3.4 * uu);
      if (k === 'doble') {
        anillo(R + 1.1 * gu, 0.26 * uu, 0);
        anillo(R + 2 * gu, 0.62 * uu, 3.4 * uu);
      }
      if (k === 'cuentas') {
        const p = [];
        for (let i = 0; i < 72; i++) {
          const a = i * 5 * G;
          if (card4.some(q => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < 0.06)) continue;
          p.push(...en(a, r1), i % 6 ? 0.2 * gu : 0.36 * gu);
        }
        o.push({ pt: p, f: ti });
      }
      const rc = k === 'doble' ? R + 2 * gu : r1;
      if (card) [0, 4, 8, 12].forEach((i, j) => texto(voz.rumbos[i], ...en(card4[j], rc), 5.4 * uu));
    }
    if (k === 'grados' || k === 'rumbos') {
      const r2 = R + 1.1 * gu,
        r3 = R + 4.6 * gu;
      anillo(r2, 0.3 * uu);
      anillo(r3, 0.5 * uu);
      let a = '',
        b = '';
      if (k === 'grados') {
        for (let i = 0; i < 360; i += 2) {
          const g = angulo(i);
          if (i % 10) a += raya(g, r2, r2 + 0.5 * gu);
          else b += raya(g, r2, r2 + 0.95 * gu);
        }
        o.push({ d: a, s: ti, w: 0.16 * uu }, { d: b, s: ti, w: 0.3 * uu });
        for (let i = 0; i < 360; i += 15) {
          const g = angulo(i),
            aba = Math.cos(g) < -0.01,
            q = i % 90 === 0;
          if (!card || !q) {
            if (i % 30 === 0 || i % 15 === 0)
              texto(
                String(i),
                ...en(g, R + 3.2 * gu),
                2.75 * uu,
                i % 30 ? mez(d.colores.papel, ti, 0.7) : ti,
                aba ? g + Math.PI : g,
                0.04
              );
          } else texto(voz.rumbos[i / 22.5], ...en(g, R + 3.2 * gu), 4 * uu, ti, aba ? g + Math.PI : g);
        }
      } else
        for (let i = 0; i < 16; i++) {
          const g = angulo(i * 22.5),
            aba = Math.cos(g) < -0.01,
            n = i % 4 === 0 ? 4.4 : i % 2 === 0 ? 3.3 : 2.5;
          texto(
            voz.rumbos[i],
            ...en(g, R + 2.85 * gu),
            n * uu,
            i % 4 ? mez(d.colores.papel, ti, i % 2 ? 0.7 : 0.86) : ti,
            aba ? g + Math.PI : g,
            0.03
          );
          const q = angulo(i * 22.5 + 11.25);
          o.push({ d: raya(q, r2 + 0.5 * gu, r3 - 0.5 * gu), s: ti, w: 0.2 * uu });
        }
    }
    if (k === 'horas' && momento) {
      // las 24 horas de ese día: noche, crepúsculo, día, y la hora marcada. Mediodía arriba
      const r2 = R + 1.2 * gu,
        r3 = R + 3.1 * gu,
        D = momento.dia,
        dur = D.fin - D.ini,
        ang = t => ((t - D.ini) / dur + 0.5) * 2 * Math.PI,
        noche = mez(d.colores.papel, ti, 0.82),
        banda = (t0, t1, f) => o.push({ d: Z.sector(cx, cy, r2, r3, ang(t0), ang(t1)), f });
      o.push({ d: circulo(cx, cy, r3) + circulo(cx, cy, r2), f: noche, eo: 1 });
      const c0 = D.civil.sale,
        c1 = D.civil.pone,
        s0 = D.sol.sale,
        s1 = D.sol.pone;
      if (c0 && c1 && c1 > c0) banda(+c0, +c1, mez(ti, ac, 0.72));
      if (s0 && s1 && s1 > s0) banda(+s0, +s1, mez(ac, d.colores.papel, 0.34));
      let a = '';
      for (let i = 0; i < 24; i++) a += raya((i / 24 + 0.5) * 2 * Math.PI, r3, r3 + (i % 6 ? 0.5 : 0.95) * gu);
      o.push({ d: a, s: ti, w: 0.3 * uu });
      for (const i of [0, 6, 12, 18]) {
        const p = en((i / 24 + 0.5) * 2 * Math.PI, r3 + 2.3 * gu);
        texto(String(i), ...p, 3 * uu);
      }
      const g = ang(+momento.utc),
        t = [en(g, r3 + 0.25 * gu), en(g + 0.017, r3 + 1.75 * gu), en(g - 0.017, r3 + 1.75 * gu)];
      o.push(
        { d: raya(g, r2 - 0.15 * gu, r3 + 0.3 * gu), s: d.colores.papel, w: 0.95 * uu },
        { d: raya(g, r2 - 0.15 * gu, r3 + 0.3 * gu), s: ac, w: 0.5 * uu },
        { d: Z.poligono(t), f: ac }
      );
      if (card)
        [0, 4, 8, 12].forEach((i, j) => {
          const v = en(card4[j], R - 2.2 * gu);
          texto(voz.rumbos[i], ...v, 3.6 * uu, d.colores.estrella);
        });
    }
    return o;
  }

  /* ---------- textos automáticos ---------- */
  const horaUsada = q => (q.sinHora ? '22:00' : q.hora);
  function lineas(d, q = d) {
    // q: el momento (fecha, hora, lugar)
    const i = d.idioma || 'es',
      f = I.fecha(q.fecha, d.formatoFecha || 'larga', i),
      h = q.sinHora || (d.ver && d.ver.hora === false) ? '' : I.hora(q.hora, d.reloj, i),
      co = I.coord(q.lugar.lat, q.lugar.lon, d.formatoCoord, i);
    return {
      lugar: I.lugar(q.lugar, i),
      fecha: f + (h ? (/·/.test(f) ? ' · ' : ', ') + h : ''),
      dia: f,
      hora: h,
      lat: co[0],
      lon: co[1],
      coords: co.join(', ')
    };
  }

  const Piezas = { HOJAS, FORMAS, MARCOS, ORLAS, MIRADAS, medidas, hazGeo, elegirMirada, hazMarco, hazOrla, horaUsada, lineas };
  raiz.Piezas = Piezas;
  if (nodo) module.exports = Piezas;
})(typeof self !== 'undefined' ? self : globalThis);
