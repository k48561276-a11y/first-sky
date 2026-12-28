/* First Sky · el mapa del cielo. Convierte un cielo calculado en trazos dentro de una figura.
   Las estrellas, los astros y las figuras van donde dice el cálculo; aquí solo se decide cómo se ven. */
(function (raiz) {
  'use strict';
  const nodo = typeof module === 'object' && module.exports,
    usa = (n, g) => (nodo ? require(n) : raiz[g]);
  const C = usa('./cielo.js', 'Cielo'),
    T = usa('./trazos.js', 'Trazos'),
    L = usa('./letras.js', 'Letras'),
    I = usa('./idioma.js', 'Idioma'),
    A = usa('./adornos.js', 'Adornos');
  const G = Math.PI / 180,
    { punto, norm } = C,
    { n2, mez, lum, colorEn, circulo } = T;

  const NATURAL = {
    Mercury: '#CDBBA6',
    Venus: '#FFF0C4',
    Mars: '#F08A5D',
    Jupiter: '#F2D5AA',
    Saturn: '#EBD193',
    Uranus: '#A8E2E6',
    Neptune: '#86AEFF'
  };
  /* ---------- color del cielo según la altura del Sol, del cenit al horizonte ---------- */
  const HORAS = [
    [-18, '#060A1C', '#0B1233', '#141C45'],
    [-12, '#0A1236', '#16245A', '#33407A'],
    [-6, '#13265C', '#34508F', '#C08A8E'],
    [-1, '#2B4B8C', '#8184B4', '#F3A15F'],
    [4, '#3C6DB4', '#8DB2DB', '#F9CF9C'],
    [16, '#2B6CC0', '#66A0DC', '#CBE2F4']
  ];
  function colorHora(alt) {
    let i = 0;
    while (i < HORAS.length - 2 && alt > HORAS[i + 1][0]) i++;
    const a = HORAS[i],
      b = HORAS[i + 1],
      t = Math.max(0, Math.min(1, (alt - a[0]) / (b[0] - a[0])));
    return [1, 2, 3].map(k => mez(a[k], b[k], t));
  }
  function fondo(d, S, caja, circular) {
    // color liso o degradado para una caja [x, y, w, h]
    const g = d.grad,
      co = d.colores;
    if (!g || !g.tipo || g.tipo === 'no') return co.cielo;
    const [x, y, w, h] = caja;
    let c = g.tipo === 'hora' ? colorHora(S.sol.alt) : [co.cielo, g.c2, g.c3 || ''];
    c = c.filter(Boolean);
    const paradas = c.map((k, i) => [i / (c.length - 1), k]);
    if (g.tipo === 'radial' || (g.tipo === 'hora' && circular))
      return { g: 'r', cx: x + w / 2, cy: y + h / 2, r: Math.max(w, h) / 2, c: paradas };
    if (g.tipo === 'diagonal') return { g: 'v', x0: x, y0: y, x1: x + w, y1: y + h, c: paradas };
    return { g: 'v', x0: x, y0: y, x1: x, y1: y + h, c: paradas };
  }
  const medioTono = f => (typeof f === 'string' ? f : f.c.map(q => q[1]).reduce((a, b, i) => mez(a, b, 1 / (i + 1))));

  // disco de la Luna. En un cielo claro la parte oscura va con tinta y la iluminada queda del color del papel
  const luna = (x, y, r, k, ang, cielo, luz, uu) =>
    lum(cielo) < 0.4
      ? [
          { d: circulo(x, y, r), f: mez(cielo, luz, 0.24) },
          { d: T.faseLuna(x, y, r, k, ang), f: luz }
        ]
      : [
          { d: circulo(x, y, r), f: mez(cielo, luz, 0.86) },
          { d: T.faseLuna(x, y, r, k, ang), f: cielo },
          { d: circulo(x, y, r), s: luz, w: Math.min(0.32 * uu, r * 0.16) }
        ];
  const radioDe = (d, uu, v) => {
    const ct = d.contraste || 1;
    return uu * d.tamEstrella * (v > 6.5 ? 0.19 - 0.055 * (v - 6.5) : 0.19 + 0.135 * ct * (6.5 - v) ** (1.5 + 0.22 * (ct - 1)));
  };
  // geo: {u, forma, tipo, F: trazo de la figura, box, pr: proyección, dentro(p, margen)}
  function dibujar(d, D, S, geo) {
    const { u, box, pr, dentro, tipo } = geo,
      co = d.colores,
      c = d.capas,
      uu = u / 5,
      base = [],
      est = [],
      rot = [],
      E = D.estrellas,
      H = S.H,
      voz = I.voz(d.idioma);
    const [bx, by, bw, bh] = box,
      cielo = geo.fondo,
      liso = typeof cielo === 'string' && !d.encima,
      sobre = medioTono(cielo),
      oscuro = lum(sobre) < 0.4,
      en = p => colorEn(cielo, p[0], p[1]);
    const h = i => [H[i * 3], H[i * 3 + 1], H[i * 3 + 2]],
      tono = t => mez(sobre, co.estrella, t),
      LC = d.lineasC || {},
      VL = d.via || {},
      AS = d.astros || {};
    const cultura = d.cultura && d.cultura !== 'iau' ? D.culturas && D.culturas[d.cultura] : null,
      figuras = cultura || D.constelaciones;

    // Vía Láctea
    if (c.viaLactea && D.viaLactea && VL.estilo === 'trama') {
      // puntos de imprenta: más grandes donde hay más estrellas
      const s = 2.3 * uu,
        cg = Math.cos(0.52),
        sg = Math.sin(0.52),
        cx = bx + bw / 2,
        cy = by + bh / 2,
        n = Math.ceil(Math.hypot(bw, bh) / 2 / s),
        f = Math.min(1.25, 0.55 + 0.45 * (VL.fuerza ?? 1)),
        pt = [];
      for (let i = -n; i <= n; i++)
        for (let j = -n; j <= n; j++) {
          const x = cx + (i * cg - j * sg) * s,
            y = cy + (i * sg + j * cg) * s;
          if (!dentro([x, y])) continue;
          const b = (C.brillo(D.viaLactea, S.desgirar(pr.de(x, y))) - 0.17) / 0.72;
          if (b > 0.02) pt.push(x, y, Math.min(0.49, 0.47 * Math.sqrt(b) * f) * s);
        }
      base.push(liso ? { pt, f: tono(0.26) } : { pt, f: co.estrella, a: 0.24 });
    } else if (c.viaLactea && D.viaLactea) {
      const paso = Math.max(bw, bh) / 118,
        f = VL.fuerza ?? 1,
        curvas = VL.estilo === 'curvas',
        niv = curvas ? [0.14, 0.22, 0.32, 0.43, 0.55, 0.68, 0.82] : [0.2, 0.38, 0.58, 0.8];
      const q = T.contornos(
        (x, y) => C.brillo(D.viaLactea, S.desgirar(pr.de(x, y))),
        bx - paso * 2,
        by - paso * 2,
        bx + bw + paso * 2,
        by + bh + paso * 2,
        paso,
        niv
      );
      q.forEach(
        (t, i) =>
          t &&
          base.push(
            curvas
              ? { d: t, s: tono(Math.min(0.9, (0.16 + i * 0.04) * f)), w: 0.16 * uu }
              : liso
                ? { d: t, f: tono(Math.min(0.8, [0.055, 0.105, 0.16, 0.22][i] * f)), eo: 1 }
                : { d: t, f: co.estrella, a: Math.min(0.5, 0.055 * f), eo: 1 }
          )
      );
    }

    // líneas de referencia
    const guiones = { continua: null, guiones: [1.6, 1.1], puntos: [0.01, 1.15] };
    const linea = (pts, s, w, g) => {
      let t = '',
        on = false;
      for (const v of pts) {
        const p = v && v[2] > -0.25 ? pr.a(v) : null;
        if (!p) {
          on = false;
          continue;
        }
        t += (on ? 'L' : 'M') + n2(p[0]) + ' ' + n2(p[1]);
        on = true;
      }
      if (t.includes('L')) base.push({ d: t, s, w, g });
    };
    const ec = (ra, de) => S.girar(C.deRaDec(ra, de)),
      serie = (n, f) => [...Array(n + 1).keys()].map(f);
    if (c.cuadricula) {
      const s = tono(0.22),
        w = 0.16 * uu,
        denso = d.cuad && d.cuad.paso === 'fina';
      if (d.cuad && d.cuad.tipo === 'altazimut') {
        const surcos = d.cuad.paso === 'surcos',
          da = surcos ? 3 : denso ? 10 : 30;
        for (let a = da; a < 90; a += da)
          linea(
            serie(120, i => {
              const g = i * 3 * G,
                k = Math.cos(a * G);
              return [k * Math.cos(g), k * Math.sin(g), Math.sin(a * G)];
            }),
            s,
            w
          );
        if (!surcos)
          for (let z = 0; z < 360; z += denso ? 15 : 45)
            linea(
              serie(30, i => {
                const a = ((i * (z % 90 ? 80 : 90)) / 30) * G,
                  g = z * G;
                return [Math.cos(a) * Math.cos(g), -Math.cos(a) * Math.sin(g), Math.sin(a)];
              }),
              s,
              w
            );
      } else {
        for (let de = denso ? -80 : -60; de <= 80; de += denso ? 10 : 20)
          linea(
            serie(90, i => ec(i * 4, de)),
            s,
            w
          );
        for (let ra = 0; ra < 360; ra += denso ? 15 : 30)
          linea(
            serie(40, i => ec(ra, -80 + i * 4)),
            s,
            w
          );
      }
    }
    if (c.ecuador)
      linea(
        serie(180, i => ec(i * 2, 0)),
        tono(0.5),
        0.22 * uu
      );
    if (c.ecliptica) {
      const e = 23.4393 * G;
      linea(
        serie(180, i => {
          const l = i * 2 * G;
          return S.girar([Math.cos(l), Math.sin(l) * Math.cos(e), Math.sin(l) * Math.sin(e)]);
        }),
        mez(sobre, co.acento, 0.78),
        0.28 * uu,
        [2.2 * uu, 1.7 * uu]
      );
    }
    if (c.fronteras && D.fronteras)
      for (const f of D.fronteras)
        linea(
          f.p.map(p => ec(p[0], p[1])),
          tono(0.26),
          0.15 * uu,
          [0.9 * uu, 0.7 * uu]
        );

    // estrellas: radio según el brillo
    const radio = v => radioDe(d, uu, v);
    const aire = i => {
      if (!d.atenua) return 0;
      const a = Math.max(0, Math.asin(H[i * 3 + 2]) / G);
      return 0.28 * (1 / (Math.sin(a * G) + 0.50572 * (a + 6.07995) ** -1.6364) - 1);
    }; // extinción: masa de aire de Kasten y Young
    const ps = new Map(),
      ocupado = [...(geo.ocupado || [])],
      R = [],
      tenues = new Map();
    let visibles = 0;
    for (let i = 0; i < E.n; i++) {
      if (E.v[i] > d.magnitud) break;
      if (H[i * 3 + 2] < -0.02) continue;
      const p = pr.a(h(i));
      if (!p || !dentro(p, 0)) continue;
      const v = E.v[i] + aire(i);
      if (v > d.magnitud) continue;
      visibles++;
      if (v > 6.5) {
        const k = Math.round((v - 6.5) * 5);
        let t = tenues.get(k);
        if (!t) tenues.set(k, (t = []));
        t.push(p[0], p[1]);
        continue;
      }
      const r = radio(v);
      R.push([i, p, r, v]);
      ps.set(E.hip[i], [p, r]);
    }
    for (const [k, t] of tenues) est.push({ pu: t, w: 2 * radio(6.5 + k / 5), f: mez(sobre, co.estrella, 0.82 - k * 0.035) });

    // trazos de las constelaciones, con un respiro junto a cada estrella
    const sg = S.signo.id,
      enSigno = new Set(),
      marcadas = new Set(cultura ? [] : [...(d.resaltar ? [sg] : []), ...(d.resaltarMas || [])]);
    let totalS = 0,
      dentroS = 0;
    for (const k of D.constelaciones)
      if (k.id === sg)
        for (const x of new Set(k.l.flat())) {
          totalS++;
          const i = E.indice.get(x),
            q = pr.a(h(i));
          if (H[i * 3 + 2] > 0 && q && dentro(q, 0)) dentroS++;
        }
    const corta = (o, z, r) => {
      const l = Math.hypot(z[0] - o[0], z[1] - o[1]);
      return l < 1e-6 ? o : [o[0] + (z[0] - o[0]) * Math.min(0.45, r / l), o[1] + (z[1] - o[1]) * Math.min(0.45, r / l)];
    };
    const estiloL = LC.estilo || 'continua',
      gL = guiones[estiloL] && guiones[estiloL].map(x => x * uu * (estiloL === 'puntos' ? 1 + 0.3 * (LC.grosor || 1) : 1));
    for (const k of figuras) {
      const es = marcadas.has(k.id);
      if (es) for (const x of k.l.flat()) enSigno.add(x);
      if (!c.lineas && !es) continue;
      let t = '';
      for (const l of k.l)
        for (let j = 0; j < l.length - 1; j++) {
          const a = E.indice.get(l[j]),
            b = E.indice.get(l[j + 1]);
          if (a === undefined || b === undefined) continue;
          const P = h(a),
            Q = h(b);
          if (P[2] < 0 && Q[2] < 0) continue;
          const n = Math.max(1, Math.ceil(Math.acos(Math.min(1, punto(P, Q))) / G / 6)),
            W = serie(n, q => pr.a(norm([0, 1, 2].map(w => P[w] + ((Q[w] - P[w]) * q) / n))));
          if (W.some(q => !q)) continue;
          const hueco = i => radio(Math.min(6.5, E.v[i])) + 0.75 * uu,
            q0 = corta(W[0], W[1], hueco(a)),
            q1 = corta(W[n], W[n - 1], hueco(b));
          W[0] = q0;
          W[n] = q1;
          t += T.linea(W);
        }
      if (t)
        base.push(
          es
            ? { d: t, s: co.acento, w: 0.62 * uu * Math.max(1, LC.grosor || 1), g: gL, z: 1 }
            : {
                d: t,
                s: tono(Math.min(1, 0.46 * (LC.fuerza ?? 1))),
                w: 0.3 * uu * (LC.grosor || 1) * (estiloL === 'puntos' ? 1.5 : 1),
                g: gL
              }
        );
    }
    base.sort((a, b) => (a.z || 0) - (b.z || 0));

    // estrellas brillantes según el estilo elegido
    const color = new Map(),
      pon = (k, ...o) => {
        let g = color.get(k);
        if (!g) color.set(k, (g = { pt: [], f: k }));
        g.pt.push(...o);
      },
      luces = new Map(),
      figs = [],
      es = d.estilo;
    for (const [i, p, r, v] of R) {
      const f = enSigno.has(E.hip[i])
        ? co.acento
        : c.colorReal
          ? mez(co.estrella, T.colorEstrella(Math.round(E.bv[i] * 9) / 9), oscuro ? 0.62 : 0)
          : co.estrella;
      let ancho = r;
      if (es === 'destello' && v < 1.7) {
        ancho = r * 1.35;
        figs.push({ d: T.destello(p[0], p[1], r * 2.7), f });
        pon(f, p[0], p[1], r * 0.62);
      } else if (es === 'rayos' && v < 2.6) {
        const q = r * (v < 1.3 ? 4.4 : 3.1);
        figs.push({
          d: `M${n2(p[0] - q)} ${n2(p[1])}L${n2(p[0] + q)} ${n2(p[1])}M${n2(p[0])} ${n2(p[1] - q)}L${n2(p[0])} ${n2(p[1] + q)}`,
          s: f,
          w: Math.max(0.12, r * 0.13)
        });
        pon(f, p[0], p[1], r * 0.92);
      } else if (es === 'resplandor' && v < 4) {
        for (const [m, a] of [
          [5.2, 0.055],
          [3.5, 0.09],
          [2.3, 0.15]
        ]) {
          const k = f + a;
          if (!luces.has(k)) luces.set(k, { pt: [], f, a });
          luces.get(k).pt.push(p[0], p[1], r * m);
        }
        pon(f, p[0], p[1], r * 0.9);
      } else if (es === 'atlas' && v < 4.4) {
        const n = v < 1.5 ? 8 : v < 2.5 ? 6 : v < 3.5 ? 5 : 4;
        ancho = r * 1.2;
        figs.push({ d: T.puntas(p[0], p[1], r * 1.62, n, n > 5 ? 0.5 : 0.42, 0), f });
      } else if (es === 'anillo' && v < 3) {
        figs.push({ d: circulo(p[0], p[1], r * 1.1), s: f, w: r * 0.3 });
        pon(f, p[0], p[1], r * 0.5);
        ancho = r * 1.25;
      } else pon(f, p[0], p[1], r);
      if (v < 5.2) ocupado.push([p[0] - ancho, p[1] - ancho, 2 * ancho, 2 * ancho]);
    }
    est.push(...luces.values(), ...color.values(), ...figs);

    // objetos Messier con los signos que usan los atlas
    if (c.messier && D.messier)
      for (const m of D.messier) {
        const v = S.girar(m.p),
          p = v[2] > 0.02 && pr.a(v);
        if (!p || !dentro(p, 1.2 * uu)) continue;
        const r = 1.05 * uu,
          s = mez(sobre, co.acento, 0.9),
          w = 0.2 * uu,
          [x, y] = p;
        const f =
          m.tipo === 'galaxia'
            ? T.elipse(x, y, r * 1.35, r * 0.66, -0.5)
            : m.tipo === 'nebulosa'
              ? T.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7)
              : circulo(x, y, r);
        est.push({ d: f, s, w, g: m.tipo === 'abierto' ? [0.01, 0.62 * uu] : null });
        if (m.tipo === 'globular' || m.tipo === 'planetaria')
          est.push({ d: `M${n2(x - r)} ${n2(y)}L${n2(x + r)} ${n2(y)}M${n2(x)} ${n2(y - r)}L${n2(x)} ${n2(y + r)}`, s, w });
        ocupado.push([x - r, y - r, 2 * r, 2 * r]);
        rot.push([m.nombre && m.v < 5 && d.idioma === 'es' ? m.nombre : 'M' + m.m, p, r + 0.2 * uu, -1]);
      }

    // Sol, Luna y planetas: más grandes que a escala para que se distingan
    const ast = [],
      arribaDe = [],
      ta = AS.tam || 1,
      colorA = id =>
        AS.color === 'natural' && oscuro ? NATURAL[id] || co.acento : AS.color === 'estrella' ? co.estrella : co.acento;
    const cuerpo = (b, fn) => {
      if (b.alt < 0) return;
      arribaDe.push(b.id);
      const p = pr.a(b.h);
      if (p && dentro(p, 1.5 * uu)) fn(p);
    };
    if (S.sol.alt > 0)
      cuerpo(S.sol, p => {
        if (!c.sol) return;
        const r = 4.2 * uu * ta,
          k = AS.color === 'natural' ? '#FFD66B' : co.acento;
        ast.push({ d: circulo(...p, r), f: k });
        let t = '';
        for (let i = 0; i < 24; i++) {
          const a = i * 15 * G,
            q = i % 2 ? 1.32 : 1.55;
          t += `M${n2(p[0] + r * 1.2 * Math.sin(a))} ${n2(p[1] - r * 1.2 * Math.cos(a))}L${n2(p[0] + r * q * Math.sin(a))} ${n2(p[1] - r * q * Math.cos(a))}`;
        }
        ast.push({ d: t, s: k, w: 0.34 * uu });
        rot.push([voz.astros.Sun, p, r * 1.5, 1]);
      });
    cuerpo(S.luna, p => {
      if (!c.luna) return;
      const real = AS.real,
        r = real ? pr.esc * Math.tan((0.2592 * G) / 2) : 5.4 * uu * ta,
        e = punto(S.sol.h, S.luna.h),
        s = norm([0, 1, 2].map(i => S.sol.h[i] - S.luna.h[i] * e)),
        q = pr.a(norm([0, 1, 2].map(i => S.luna.h[i] + s[i] * 0.03))) || p;
      if (es === 'resplandor' && !real)
        for (const [m, a] of [
          [2.1, 0.05],
          [1.6, 0.07],
          [1.28, 0.1]
        ])
          ast.push({ d: circulo(...p, r * m), f: co.estrella, a: a * (0.3 + S.luna.ilum) });
      ast.push(
        { d: circulo(...p, r + (real ? 0.3 : 0.9) * uu), f: en(p) },
        ...luna(...p, r, S.luna.ilum, Math.atan2(q[1] - p[1], q[0] - p[0]), en(p), co.estrella, uu)
      );
      rot.push([voz.astros.Moon, p, r + 0.6 * uu, 1]);
    });
    for (const b of [...S.planetas, ...(AS.lejanos ? S.lejanos : [])])
      cuerpo(b, p => {
        if (!c.planetas) return;
        const r = Math.max(1.15 * uu, radio(Math.min(4, b.mag)) * 0.92) * ta,
          k = colorA(b.id);
        ast.push(
          { d: circulo(...p, r + 1.5 * uu), f: en(p) },
          { d: circulo(...p, r), f: k },
          {
            d: b.id === 'Saturn' ? T.elipse(...p, r + 1.7 * uu, r * 0.62, -0.42) : circulo(...p, r + 1.05 * uu),
            s: k,
            w: 0.34 * uu
          }
        );
        rot.push([voz.astros[b.id], p, r + 1.6 * uu, 1]);
      });

    // estrellas especiales: un anillo y su nombre
    const marca = (hip, texto) => {
      const i = E.indice.get(hip);
      if (i === undefined || H[i * 3 + 2] < 0) return false;
      const p = pr.a(h(i));
      if (!p || !dentro(p, 1 * uu)) return false;
      const r = Math.max(2.1 * uu, radio(Math.min(6.5, E.v[i])) + 1.1 * uu),
        k = r * 1.34;
      ast.push(
        { d: circulo(...p, radio(Math.min(5, E.v[i]))), f: co.acento },
        { d: circulo(...p, r), s: co.acento, w: 0.42 * uu }
      );
      let t = '';
      for (const [x, y] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0]
      ])
        t += `M${n2(p[0] + x * r)} ${n2(p[1] + y * r)}L${n2(p[0] + x * k)} ${n2(p[1] + y * k)}`;
      ast.push({ d: t, s: co.acento, w: 0.42 * uu });
      if (texto) rot.push([texto, p, k + 0.2 * uu, 2]);
      return true;
    };
    const especiales = {};
    for (const m of geo.marcas || []) especiales[m.id] = marca(m.hip, m.texto);

    for (const r of rot) ocupado.push([r[1][0] - r[2], r[1][1] - r[2], 2 * r[2], 2 * r[2]]);
    const yaMarcadas = new Set((geo.marcas || []).map(m => m.hip)),
      tr = (d.tamRotulo || 1) * Math.min(1.4, Math.max(1, 0.52 / uu)); // en hojas chicas los rótulos crecen un poco para que se lean
    if (c.nombres)
      for (const [i, p, r, v] of R) {
        if (E.v[i] > (d.nombresHasta || 2.15)) break;
        if (yaMarcadas.has(E.hip[i])) continue;
        const n = D.nombres.get(E.hip[i]);
        if (n) rot.push([n, p, (es === 'destello' || es === 'atlas') && v < 1.7 ? r * 2.15 : r + 0.3 * uu, 0]);
      }

    // rótulos: buscan un hueco libre alrededor
    const rotulos = [],
      F = d.letraTexto,
      celda = 14 * uu,
      malla = new Map(),
      celdas = (b, f) => {
        for (let i = Math.floor(b[0] / celda); i <= (b[0] + b[2]) / celda; i++)
          for (let j = Math.floor(b[1] / celda); j <= (b[1] + b[3]) / celda; j++) f(i * 8192 + j);
      };
    let vuelta = 0;
    const anota = b => {
      const q = { b, v: 0 };
      celdas(b, k => {
        const L = malla.get(k);
        if (L) L.push(q);
        else malla.set(k, [q]);
      });
    };
    ocupado.forEach(anota); // lo ocupado va en una cuadrícula para no comparar todo contra todo
    const cruce = a => {
      let s = 0;
      vuelta++;
      celdas(a, k => {
        const L = malla.get(k);
        if (L)
          for (const q of L) {
            if (q.v === vuelta) continue;
            q.v = vuelta;
            const b = q.b,
              x = Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]);
            if (x <= 0) continue;
            const y = Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]);
            if (y > 0) s += x * y;
          }
      });
      return s;
    };
    const poner = (t, cand, f, w, fuerza) => {
      let mejor = null;
      for (const [x, y] of cand) {
        const sube = t.sube ?? t.alto * 0.74,
          b = [x - 0.4 * uu, y - sube, w + 0.8 * uu, sube + (t.baja ?? t.alto * 0.24)],
          malo = [
            [b[0], b[1]],
            [b[0] + b[2], b[1]],
            [b[0], b[1] + b[3]],
            [b[0] + b[2], b[1] + b[3]]
          ].some(p => !dentro(p, 1.2 * uu))
            ? 1e4
            : 0,
          k = malo + cruce(b);
        if (!mejor || k < mejor.k - 0.5) mejor = { k, x, y, b };
      }
      if (!mejor || (mejor.k > 14 * uu * uu && !fuerza) || mejor.k > 9e3) return;
      ocupado.push(mejor.b);
      anota(mejor.b);
      const o = [mejor.x, mejor.y];
      rotulos.push({ d: t.d, o, s: en([mejor.x + w / 2, mejor.y]), w: (fuerza ? 0.9 : 0.5) * uu }, { d: t.d, o, f });
    };
    const nombraFiguras = () => {
      if (c.constelaciones || marcadas.size) for (const k of figuras) nombraFigura(k);
    };
    if (cultura) nombraFiguras();
    rot.sort((a, b) => b[3] - a[3]);
    for (const [s, p, r, nivel] of rot) {
      const fuerte = nivel > 0,
        t = L.letra((fuerte ? 'n:' : 't:') + F, s, (nivel === 2 ? 3.9 : fuerte ? 3.7 : nivel < 0 ? 2.5 : 2.9) * uu * tr),
        w = t.w,
        g = 0.8 * uu,
        m = t.alto * 0.32;
      poner(
        t,
        [
          [p[0] + r + g, p[1] + m],
          [p[0] - r - g - w, p[1] + m],
          [p[0] - w / 2, p[1] + r + g + t.alto * 0.72],
          [p[0] - w / 2, p[1] - r - g - t.alto * 0.06],
          [p[0] + r * 0.7 + g, p[1] + r + t.alto * 0.6],
          [p[0] - r * 0.7 - g - w, p[1] - r * 0.4],
          [p[0] + r * 0.7 + g, p[1] - r * 0.7],
          [p[0] - r * 0.7 - g - w, p[1] + r + t.alto * 0.6]
        ],
        nivel === 2 ? co.acento : fuerte ? co.estrella : nivel < 0 ? mez(sobre, co.acento, 0.85) : tono(0.74),
        w,
        fuerte
      );
    }
    function nombraFigura(k) {
      const si = marcadas.has(k.id),
        todas = [...new Set(k.l.flat())];
      if (!c.constelaciones && !si) return;
      const glosa = cultura && (d.idioma === 'es' ? k.es : k.en),
        nc = cultura
          ? d.nombresC === 'es' || k.la === k.es
            ? glosa
            : k.la
          : d.nombresC === 'abr'
            ? k.id
            : k[d.nombresC] || k.la;
      const v = todas
        .map(x => E.indice.get(x))
        .filter(i => {
          if (i === undefined || H[i * 3 + 2] < 0.02) return false;
          const q = pr.a(h(i));
          return q && dentro(q, 0);
        });
      if (v.length < Math.min(todas.length, si ? 3 : 2) || (!si && v.length < todas.length * 0.5)) return;
      const m = pr.a(norm(v.map(h).reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]))),
        t = L.letra(
          (si ? 'n:' : 't:') + F,
          d.mayRotulo ? nc.toUpperCase() : nc,
          (si ? 3.9 : 3.05) * uu * tr * (d.mayRotulo ? 0.82 : 1),
          d.mayRotulo ? 0.12 : 0.05
        ),
        w = t.w,
        q = [];
      for (const y of [0, 5, -5, 10, -10, 15, -15]) for (const x of [0, 9, -9]) q.push([m[0] - w / 2 + x * uu, m[1] + y * uu]);
      if (cultura || si) {
        const e = v.map(i => pr.a(h(i))),
          X = e.map(z => z[0]),
          Y = e.map(z => z[1]),
          x0 = Math.min(...X),
          x1 = Math.max(...X),
          y0 = Math.min(...Y),
          y1 = Math.max(...Y),
          a = 3.6 * uu * tr;
        for (const x of [(x0 + x1) / 2, x0, x1]) q.push([x - w / 2, y0 - 1.3 * a], [x - w / 2, y1 + 1.35 * a]);
        for (const y of [(y0 + y1) / 2, y0, y1]) q.push([x1 + a, y], [x0 - a - w, y]);
      } // si adentro no hay lugar, alrededor de la figura
      if (!cultura) return poner(t, q, si ? co.acento : tono(0.66), w, si);
      const n = L.letra('n:' + F, nc, 3.5 * uu * tr),
        s = nc === glosa ? null : L.letra('t:' + F, glosa, 2.35 * uu * tr),
        an = Math.max(n.w, s ? s.w : 0),
        dos = {
          d: s ? T.mover(n.d, [1, 0, 0, 1, (an - n.w) / 2, 0]) + T.mover(s.d, [1, 0, 0, 1, (an - s.w) / 2, 3.1 * uu * tr]) : n.d,
          alto: n.alto,
          ...(s ? { baja: 3.1 * uu * tr + s.alto * 0.26 } : {})
        };
      poner(
        dos,
        q.map(([x, y]) => [x + w / 2 - an / 2, y]),
        co.acento,
        an,
        true
      );
    }
    if (!cultura) nombraFiguras();

    // adornos pedidos por la persona: no son datos
    const ador = [],
      AD = d.adornos || {};
    if (AD.cometa) {
      const x = bx + bw * (AD.cx ?? 0.3),
        y = by + bh * (AD.cy ?? 0.3),
        s = Math.min(bw, bh) * 0.3 * (AD.ct || 1);
      ador.push(...A.cometa(x, y, s, (AD.ca ?? 25) * G, co.acento, co.estrella));
      if ((AD.cn || '').trim()) {
        const t = L.letra('n:' + F, AD.cn.trim(), 3.7 * uu * tr),
          g = 0.05 * s + 0.8 * uu,
          m = t.alto * 0.32;
        poner(
          t,
          [
            [x - g - t.w, y + m],
            [x - t.w / 2, y + g + t.alto * 0.8],
            [x - t.w / 2, y - g - t.alto * 0.1],
            [x + g, y + m]
          ],
          co.acento,
          t.w,
          true
        );
      }
    }
    if (AD.fugaz)
      ador.push(
        ...A.fugaz(
          bx + bw * (AD.fx ?? 0.66),
          by + bh * (AD.fy ?? 0.26),
          Math.min(bw, bh) * 0.22 * (AD.ft || 1),
          (AD.fa ?? -38) * G,
          co.estrella
        )
      );
    const tierra = (geo.siluetas || []).map(q => ({
      d: q.d,
      f: q.t === 'luz' ? co.acento : q.t === 1 ? co.papel : mez(sobre, co.papel, q.t * 0.86)
    }));
    return {
      items: [...base, ...est, ...ador, ...ast, ...rotulos, ...tierra],
      visibles,
      arriba: arribaDe,
      signoVisible: totalS ? dentroS / totalS : 0,
      especiales,
      ocupado
    };
  }

  /* ---------- la figura real de una constelación, sola y con el norte celeste arriba ---------- */
  function figura(k, D, x, y, s, o) {
    // o: {estrella, linea, w, cielo, escala}
    const E = D.estrellas,
      v = new Map();
    for (const h of new Set(k.l.flat())) {
      const i = E.indice.get(h);
      if (i !== undefined) v.set(h, [E.p[i * 3], E.p[i * 3 + 1], E.p[i * 3 + 2]]);
    }
    const c = norm([...v.values()].reduce((a, b) => a.map((q, i) => q + b[i]))),
      e = norm([-c[1], c[0], 0]),
      n = C.cruz(c, e),
      p = new Map(
        [...v].map(([h, q]) => {
          const z = 1 + punto(q, c);
          return [h, [-punto(q, e) / z, -punto(q, n) / z]];
        })
      );
    const X = [...p.values()].map(a => a[0]),
      Y = [...p.values()].map(a => a[1]),
      x0 = Math.min(...X),
      x1 = Math.max(...X),
      y0 = Math.min(...Y),
      y1 = Math.max(...Y),
      g = s / Math.max(x1 - x0, y1 - y0),
      q = h => {
        const a = p.get(h);
        return [x + (a[0] - (x0 + x1) / 2) * g, y + (a[1] - (y0 + y1) / 2) * g];
      };
    let t = '';
    for (const l of k.l)
      for (let j = 0; j < l.length - 1; j++) if (p.has(l[j]) && p.has(l[j + 1])) t += T.linea([q(l[j]), q(l[j + 1])]);
    const u = [],
      z = o.escala;
    for (const h of p.keys()) u.push(...q(h), z * (0.32 + 0.17 * Math.max(0, 5.2 - E.v[E.indice.get(h)])));
    return [
      { d: t, s: o.linea, w: o.w },
      { pt: u.map((a, i) => (i % 3 === 2 ? a + 0.35 * z : a)), f: o.cielo },
      { pt: u, f: o.estrella }
    ];
  }

  const Mapa = { dibujar, radioDe, luna, fondo, medioTono, colorHora, figura, NATURAL };
  raiz.Mapa = Mapa;
  if (nodo) module.exports = Mapa;
})(typeof self !== 'undefined' ? self : globalThis);
