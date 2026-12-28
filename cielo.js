/* First Sky · qué había en el cielo en un momento y un lugar.
   Entradas: hora local + zona IANA + coordenadas. Salidas: direcciones sobre el horizonte.
   Vectores de horizonte: [norte, oeste, arriba], unitarios.
   Sol, Luna, planetas y rotación de la Tierra: Astronomy Engine. Estrellas: Hipparcos (ESA). */
(function (raiz, fabrica) {
  const m = fabrica(typeof module === 'object' && module.exports ? require('./lib/astronomy.browser.min.js') : raiz.Astronomy);
  raiz.Cielo = m;
  if (typeof module === 'object' && module.exports) module.exports = m;
})(typeof self !== 'undefined' ? self : globalThis, function (A) {
  'use strict';
  const G = Math.PI / 180,
    C_UA_DIA = 173.1446326846693,
    EPOCA_HIP = 2448349.0625;
  const norm = v => {
    const n = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / n, v[1] / n, v[2] / n];
  };
  const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const deRaDec = (ra, dec) => [Math.cos(dec * G) * Math.cos(ra * G), Math.cos(dec * G) * Math.sin(ra * G), Math.sin(dec * G)];

  /* ---------- hora local a hora universal ---------- */
  const relojes = {};
  function reloj(zona) {
    return (
      relojes[zona] ||
      (relojes[zona] = {
        n: new Intl.DateTimeFormat('en-US', {
          timeZone: zona,
          hourCycle: 'h23',
          year: 'numeric',
          month: 'numeric',
          day: 'numeric',
          hour: 'numeric',
          minute: 'numeric',
          second: 'numeric'
        }),
        t: new Intl.DateTimeFormat('en-US', { timeZone: zona, timeZoneName: 'long' })
      })
    );
  }
  function desfase(ms, zona) {
    // minutos al este de Greenwich
    const p = {};
    for (const x of reloj(zona).n.formatToParts(ms)) p[x.type] = +x.value;
    return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000) / 60000);
  }
  function aUTC(fecha, hora, zona) {
    const [a, m, d] = fecha.split('-').map(Number),
      [h, mi] = hora.split(':').map(Number);
    const local = Date.UTC(a, m - 1, d, h, mi);
    const antes = desfase(local - 864e5, zona),
      despues = desfase(local + 864e5, zona);
    const valido = o => desfase(local - o * 6e4, zona) === o;
    let o = antes,
      nota = '';
    if (valido(antes)) {
      if (antes !== despues && valido(despues)) nota = 'repetida';
    } else if (valido(despues)) o = despues;
    else nota = 'inexistente'; // el reloj se adelantó y esa hora no existió
    const utc = new Date(local - o * 6e4);
    const nombre =
      (
        reloj(zona)
          .t.formatToParts(utc)
          .find(x => x.type === 'timeZoneName') || {}
      ).value || '';
    return { utc, desfase: o, verano: /Daylight|Summer/.test(nombre), nota };
  }

  /* ---------- catálogo ---------- */
  function leerEstrellas(...csv) {
    // uno o varios archivos; quedan de la más brillante a la más tenue
    const L = csv.flatMap(t => t.trim().split('\n').slice(1)),
      brilla = l => +l.split(',', 6)[5];
    if (csv.length > 1) {
      const v = new Map(L.map(l => [l, brilla(l)]));
      L.sort((a, b) => v.get(a) - v.get(b));
    }
    const n = L.length,
      E = {
        n,
        hip: new Int32Array(n),
        v: new Float32Array(n),
        bv: new Float32Array(n),
        plx: new Float32Array(n),
        eplx: new Float32Array(n),
        desig: new Array(n),
        p: new Float64Array(n * 3),
        m: new Float64Array(n * 3),
        indice: new Map()
      };
    const MAS = G / 3.6e6;
    L.forEach((l, i) => {
      const c = l.split(','),
        ra = +c[1] * G,
        de = +c[2] * G,
        sa = Math.sin(ra),
        ca = Math.cos(ra),
        sd = Math.sin(de),
        cd = Math.cos(de),
        a = c[3] * MAS,
        b = c[4] * MAS;
      E.hip[i] = +c[0];
      E.v[i] = +c[5];
      E.bv[i] = c[6] === '' || c[6] === undefined ? 0.5 : +c[6];
      E.plx[i] = +c[7] || 0;
      E.eplx[i] = +c[8] || 0;
      E.desig[i] = c[9] || '';
      E.indice.set(+c[0], i);
      E.p.set([cd * ca, cd * sa, sd], i * 3);
      E.m.set([-sa * a - sd * ca * b, ca * a - sd * sa * b, cd * b], i * 3); // radianes por año
    });
    return E;
  }

  /* ---------- el cielo de un momento ---------- */
  const PLANETAS = [
    ['Mercury', 'Mercurio'],
    ['Venus', 'Venus'],
    ['Mars', 'Marte'],
    ['Jupiter', 'Júpiter'],
    ['Saturn', 'Saturno']
  ];
  const LEJANOS = [
    ['Uranus', 'Urano'],
    ['Neptune', 'Neptuno']
  ];
  const SIGNOS = [
    ['Ari', 'Aries'],
    ['Tau', 'Tauro'],
    ['Gem', 'Géminis'],
    ['Cnc', 'Cáncer'],
    ['Leo', 'Leo'],
    ['Vir', 'Virgo'],
    ['Lib', 'Libra'],
    ['Sco', 'Escorpio'],
    ['Sgr', 'Sagitario'],
    ['Cap', 'Capricornio'],
    ['Aqr', 'Acuario'],
    ['Psc', 'Piscis']
  ];
  function nombreFase(g, ilum) {
    if (g < 6 || g > 354) return 'Luna nueva';
    if (Math.abs(g - 180) < 7) return 'Luna llena';
    if (Math.abs(g - 90) < 5) return 'Cuarto creciente';
    if (Math.abs(g - 270) < 5) return 'Cuarto menguante';
    return g < 180
      ? ilum < 0.5
        ? 'Luna creciente'
        : 'Luna gibosa creciente'
      : ilum < 0.5
        ? 'Luna menguante'
        : 'Luna gibosa menguante';
  }
  function calcular(E, utc, lat, lon) {
    const t = A.MakeTime(utc),
      obs = new A.Observer(lat, lon, 0),
      M = A.Rotation_EQJ_HOR(t, obs).rot;
    const girar = v => [
      M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2],
      M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2],
      M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]
    ];
    const desgirar = h => [0, 1, 2].map(i => M[i][0] * h[0] + M[i][1] * h[1] + M[i][2] * h[2]);
    // estrellas: movimiento propio desde 1991.25 y aberración por la velocidad de la Tierra
    const an = (t.tt + 2451545 - EPOCA_HIP) / 365.25,
      b = A.BaryState(A.Body.Earth, t),
      w = [b.vx / C_UA_DIA, b.vy / C_UA_DIA, b.vz / C_UA_DIA];
    const H = new Float64Array(E.n * 3);
    for (let i = 0; i < E.n; i++) {
      const k = i * 3,
        v = norm([E.p[k] + E.m[k] * an + w[0], E.p[k + 1] + E.m[k + 1] * an + w[1], E.p[k + 2] + E.m[k + 2] * an + w[2]]),
        h = girar(v);
      H[k] = h[0];
      H[k + 1] = h[1];
      H[k + 2] = h[2];
    }
    const cuerpo = (id, nombre) => {
      const q = A.Equator(id, t, obs, false, true),
        j = norm([q.vec.x, q.vec.y, q.vec.z]),
        h = girar(j),
        il = A.Illumination(id, t);
      return {
        id,
        nombre,
        h,
        alt: Math.asin(h[2]) / G,
        az: (Math.atan2(-h[1], h[0]) / G + 360) % 360,
        mag: il.mag,
        ilum: il.phase_fraction,
        dist: q.dist,
        constelacion: A.Constellation(q.ra, q.dec).symbol
      };
    };
    const sol = cuerpo('Sun', 'Sol'),
      luna = cuerpo('Moon', 'Luna'),
      planetas = PLANETAS.map(p => cuerpo(...p)),
      lejanos = LEJANOS.map(p => cuerpo(...p));
    const g = A.MoonPhase(t);
    luna.angulo = g;
    luna.fase = nombreFase(g, luna.ilum);
    // orientación del borde iluminado de la Luna: vista con el cenit arriba (o el norte, si estaba bajo el horizonte)
    const arriba = luna.alt > 0 ? [0, 0, 1] : girar([0, 0, 1]),
      pr = (x, m) => {
        const e = punto(x, m);
        return norm([x[0] - m[0] * e, x[1] - m[1] * e, x[2] - m[2] * e]);
      };
    const up = pr(arriba, luna.h),
      der = cruz(luna.h, up),
      s = pr(sol.h, luna.h);
    luna.brillo = Math.atan2(punto(s, der), punto(s, up)) / G; // grados desde arriba, sentido horario
    const el = A.SunPosition(t).elon,
      si = SIGNOS[Math.floor(el / 30) % 12];
    return {
      utc,
      lat,
      lon,
      H,
      girar,
      desgirar,
      sol,
      luna,
      planetas,
      lejanos,
      signo: { id: si[0], nombre: si[1], grado: el % 30 },
      luz: sol.alt > -0.27 ? 'dia' : sol.alt > -18 ? 'crepusculo' : 'noche'
    };
  }

  /* ---------- proyecciones ----------
     Todas miran desde un centro: el cenit o un punto del horizonte. RADIAL dice qué tan lejos del centro cae un punto a θ grados; a 90° siempre queda en 1.
     estereo conserva la forma de las figuras; equidistante, las distancias al centro; areas, las superficies; orto es la vista de una esfera por fuera. */
  const RADIAL = {
    equidistante: [t => (t * 2) / Math.PI, r => (r * Math.PI) / 2],
    areas: [t => Math.SQRT2 * Math.sin(t / 2), r => 2 * Math.asin(Math.min(1, r / Math.SQRT2))],
    orto: [t => (t > Math.PI / 2 ? NaN : Math.sin(t)), r => Math.asin(Math.min(1, r))]
  };
  function proyeccion(o) {
    // o: {tipo:'cenit'|'mirada', az, esc, cx, cy, proy, giro, espejo}
    const a = (o.az || 0) * G,
      cen = o.tipo === 'cenit',
      F = RADIAL[o.proy],
      g = (o.giro || 0) * G,
      cg = Math.cos(g),
      sg = Math.sin(g),
      ex = o.espejo ? -1 : 1;
    const f = cen ? [0, 0, 1] : [Math.cos(a), -Math.sin(a), 0],
      r = cen ? [0, 1, 0] : [-Math.sin(a), -Math.cos(a), 0],
      u = cen ? [1, 0, 0] : [0, 0, 1];
    return {
      f,
      r,
      u,
      esc: o.esc,
      cx: o.cx,
      cy: o.cy,
      giro: o.giro || 0,
      espejo: !!o.espejo,
      a(h) {
        const c = punto(h, f),
          p = punto(h, r) * ex,
          q = punto(h, u);
        let k;
        if (!F) {
          if (1 + c < 0.06) return null;
          k = 1 / (1 + c);
        } else {
          const t = Math.acos(Math.max(-1, Math.min(1, c))),
            s = Math.sin(t),
            d = F[0](t);
          if (d !== d || c < -0.97) return null;
          k = s < 1e-9 ? F[0](1e-6) / 1e-6 : d / s;
        }
        return [o.cx + o.esc * k * (p * cg + q * sg), o.cy - o.esc * k * (q * cg - p * sg)];
      },
      de(x, y) {
        const X = (x - o.cx) / o.esc,
          Y = (o.cy - y) / o.esc,
          p = (X * cg - Y * sg) * ex,
          q = X * sg + Y * cg,
          m = Math.hypot(p, q);
        let i, j, k;
        if (!F) {
          const d = 1 + m * m;
          i = (2 * p) / d;
          j = (2 * q) / d;
          k = (2 - d) / d;
        } else {
          const t = F[1](m),
            s = m < 1e-9 ? 0 : Math.sin(t) / m;
          i = p * s;
          j = q * s;
          k = Math.cos(t);
        }
        return [i * r[0] + j * u[0] + k * f[0], i * r[1] + j * u[1] + k * f[1], i * r[2] + j * u[2] + k * f[2]];
      }
    };
  }

  /* ---------- Vía Láctea: densidad de estrellas de Tycho-2 en coordenadas galácticas ---------- */
  const GAL = [
    [-0.0548755604, -0.8734370902, -0.4838350155],
    [0.4941094279, -0.44482963, 0.7469822445],
    [-0.867666149, -0.1980763734, 0.4559837762]
  ];
  function leerViaLactea(j) {
    const s = atob(j.datos),
      a = new Uint8Array(s.length);
    for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i);
    return { f: j.filas, c: j.columnas, p: j.paso, a };
  }
  function brillo(vl, q) {
    // q: vector ecuatorial J2000
    const x = punto(GAL[0], q),
      y = punto(GAL[1], q),
      z = punto(GAL[2], q);
    const l = ((Math.atan2(y, x) / G + 360) % 360) / vl.p - 0.5,
      b = (Math.asin(Math.max(-1, Math.min(1, z))) / G + 90) / vl.p - 0.5;
    const i = Math.max(0, Math.min(vl.f - 2, Math.floor(b))),
      dj = Math.max(0, Math.min(1, b - i)),
      k = Math.floor(l),
      di = l - k,
      c0 = (k + vl.c) % vl.c,
      c1 = (k + 1) % vl.c;
    const v = (r, c) => vl.a[r * vl.c + c];
    return ((v(i, c0) * (1 - di) + v(i, c1) * di) * (1 - dj) + (v(i + 1, c0) * (1 - di) + v(i + 1, c1) * di) * dj) / 255;
  }

  /* ---------- lo que pasó ese día ---------- */
  function dia(fecha, zona, lat, lon) {
    // salidas, puestas y crepúsculos entre dos medianoches locales
    const obs = new A.Observer(lat, lon, 0),
      ini = aUTC(fecha, '00:00', zona).utc,
      sig = new Date(Date.parse(fecha + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10),
      fin = aUTC(sig, '00:00', zona).utc;
    const busca = (b, dir, alt) => {
      let r = null;
      try {
        r = alt === undefined ? A.SearchRiseSet(b, obs, dir, ini, 1.1) : A.SearchAltitude(b, obs, dir, ini, 1.1, alt);
      } catch (e) {}
      return r && r.date < fin ? r.date : null;
    };
    const s = 'Sun',
      astro = b => ({ sale: busca(b, 1), pone: busca(b, -1) });
    return {
      ini,
      fin,
      sol: astro(s),
      civil: { sale: busca(s, 1, -6), pone: busca(s, -1, -6) },
      nautico: { sale: busca(s, 1, -12), pone: busca(s, -1, -12) },
      astronomico: { sale: busca(s, 1, -18), pone: busca(s, -1, -18) },
      luna: astro('Moon'),
      planetas: PLANETAS.map(([id, nombre]) => ({ id, nombre, ...astro(id) }))
    };
  }
  const CUARTOS = ['Luna nueva', 'Cuarto creciente', 'Luna llena', 'Cuarto menguante'];
  function fases(utc, n = 4) {
    const L = [];
    let q = A.SearchMoonQuarter(A.MakeTime(utc));
    for (let i = 0; i < n; i++) {
      L.push({ cuarto: q.quarter, nombre: CUARTOS[q.quarter], utc: q.time.date });
      q = A.NextMoonQuarter(q);
    }
    return L;
  }
  function lunaEn(utc) {
    const t = A.MakeTime(utc),
      g = A.MoonPhase(t),
      il = A.Illumination('Moon', t);
    return { angulo: g, ilum: il.phase_fraction, fase: nombreFase(g, il.phase_fraction) };
  }
  function altura(id, utc, lat, lon) {
    const t = A.MakeTime(utc),
      o = new A.Observer(lat, lon, 0),
      q = A.Equator(id, t, o, true, true);
    return A.Horizon(t, o, q.ra, q.dec).altitude;
  }

  /* ---------- estrellas con nombre y distancia ---------- */
  const PC_AL = 3261.563777; // años luz por milisegundo de arco inverso
  const distancia = (E, i) =>
    E.plx[i] > 0 && E.eplx[i] / E.plx[i] < 0.2
      ? { al: PC_AL / E.plx[i], error: ((PC_AL / E.plx[i]) * E.eplx[i]) / E.plx[i] }
      : null;
  function estrellaLuz(E, anos, S) {
    // estrellas a simple vista cuya luz tarda más o menos esos años; primero las que estaban arriba en ese momento
    const L = [];
    for (let i = 0; i < E.n && E.v[i] <= 6.5; i++) {
      const q = distancia(E, i);
      if (!q || q.error / q.al > 0.05) continue;
      const arriba = !S || S.H[i * 3 + 2] > 0.06,
        dif = Math.abs(q.al - anos);
      L.push({
        i,
        ...q,
        dif,
        arriba,
        k: dif + (arriba ? 0 : 1) + Math.max(0, E.v[i] - 5) * 0.15 + (E.desig[i] ? 0 : 0.25)
      });
    }
    return L.sort((a, b) => a.k - b.k).slice(0, 8);
  }
  function estrellaCenit(E, S, nombres) {
    let m = null;
    for (let i = 0; i < E.n && E.v[i] < 3.6; i++) {
      if (!nombres.has(E.hip[i])) continue;
      const z = S.H[i * 3 + 2];
      if (!m || z > m.z) m = { i, z };
    }
    return m && { i: m.i, dist: Math.acos(Math.min(1, m.z)) / G };
  }
  const GRIEGAS = {
    Alp: ['Alfa', 'α', 'Alpha'],
    Bet: ['Beta', 'β', 'Beta'],
    Gam: ['Gamma', 'γ', 'Gamma'],
    Del: ['Delta', 'δ', 'Delta'],
    Eps: ['Épsilon', 'ε', 'Epsilon'],
    Zet: ['Zeta', 'ζ', 'Zeta'],
    Eta: ['Eta', 'η', 'Eta'],
    The: ['Theta', 'θ', 'Theta'],
    Iot: ['Iota', 'ι', 'Iota'],
    Kap: ['Kappa', 'κ', 'Kappa'],
    Lam: ['Lambda', 'λ', 'Lambda'],
    Mu: ['Mu', 'μ', 'Mu'],
    Nu: ['Nu', 'ν', 'Nu'],
    Xi: ['Xi', 'ξ', 'Xi'],
    Omi: ['Ómicron', 'ο', 'Omicron'],
    Pi: ['Pi', 'π', 'Pi'],
    Rho: ['Rho', 'ρ', 'Rho'],
    Sig: ['Sigma', 'σ', 'Sigma'],
    Tau: ['Tau', 'τ', 'Tau'],
    Ups: ['Ípsilon', 'υ', 'Upsilon'],
    Phi: ['Fi', 'φ', 'Phi'],
    Chi: ['Ji', 'χ', 'Chi'],
    Psi: ['Psi', 'ψ', 'Psi'],
    Ome: ['Omega', 'ω', 'Omega']
  };
  const GENITIVO = Object.fromEntries(
    'And Andromedae|Ant Antliae|Aps Apodis|Aqr Aquarii|Aql Aquilae|Ara Arae|Ari Arietis|Aur Aurigae|Boo Boötis|Cae Caeli|Cam Camelopardalis|Cnc Cancri|CVn Canum Venaticorum|CMa Canis Majoris|CMi Canis Minoris|Cap Capricorni|Car Carinae|Cas Cassiopeiae|Cen Centauri|Cep Cephei|Cet Ceti|Cha Chamaeleontis|Cir Circini|Col Columbae|Com Comae Berenices|CrA Coronae Australis|CrB Coronae Borealis|Crv Corvi|Crt Crateris|Cru Crucis|Cyg Cygni|Del Delphini|Dor Doradus|Dra Draconis|Equ Equulei|Eri Eridani|For Fornacis|Gem Geminorum|Gru Gruis|Her Herculis|Hor Horologii|Hya Hydrae|Hyi Hydri|Ind Indi|Lac Lacertae|Leo Leonis|LMi Leonis Minoris|Lep Leporis|Lib Librae|Lup Lupi|Lyn Lyncis|Lyr Lyrae|Men Mensae|Mic Microscopii|Mon Monocerotis|Mus Muscae|Nor Normae|Oct Octantis|Oph Ophiuchi|Ori Orionis|Pav Pavonis|Peg Pegasi|Per Persei|Phe Phoenicis|Pic Pictoris|Psc Piscium|PsA Piscis Austrini|Pup Puppis|Pyx Pyxidis|Ret Reticuli|Sge Sagittae|Sgr Sagittarii|Sco Scorpii|Scl Sculptoris|Sct Scuti|Ser Serpentis|Sex Sextantis|Tau Tauri|Tel Telescopii|Tri Trianguli|TrA Trianguli Australis|Tuc Tucanae|UMa Ursae Majoris|UMi Ursae Minoris|Vel Velorum|Vir Virginis|Vol Volantis|Vul Vulpeculae'
      .split('|')
      .map(x => [x.slice(0, 3), x.slice(4)])
  );
  function designacion(s, idioma = 'es') {
    // de la forma corta de estrellas.csv, "9Alp CMa", a "Alfa Canis Majoris"
    const m = /^(\d+)?\s?([A-Z][a-z]{1,2})?\s?(\d)?\s?([A-Z][A-Za-z]{2})$/.exec(s || '');
    if (!m || !GENITIVO[m[4]]) return s || '';
    return (
      (m[2] && GRIEGAS[m[2]] ? GRIEGAS[m[2]][idioma === 'es' ? 0 : 2] + (m[3] ? ' ' + m[3] : '') : m[1]) + ' ' + GENITIVO[m[4]]
    );
  }
  const nombreEstrella = (E, i, nombres, idioma) => nombres.get(E.hip[i]) || designacion(E.desig[i], idioma) || 'HIP ' + E.hip[i];
  function enConstelacion(q) {
    const n = norm(q);
    return A.Constellation(((Math.atan2(n[1], n[0]) / G + 360) % 360) / 15, Math.asin(n[2]) / G).symbol;
  }
  const leerMessier = csv =>
    csv
      .trim()
      .split('\n')
      .slice(1)
      .map(l => {
        const c = l.split(',');
        return { m: +c[0], otro: c[1], p: deRaDec(+c[2], +c[3]), v: c[4] === '' ? 99 : +c[4], tipo: c[5], nombre: c[6] || '' };
      });

  const Cielo = {
    G,
    norm,
    punto,
    cruz,
    deRaDec,
    desfase,
    aUTC,
    leerEstrellas,
    calcular,
    proyeccion,
    leerViaLactea,
    brillo,
    SIGNOS,
    nombreFase,
    dia,
    fases,
    lunaEn,
    altura,
    distancia,
    estrellaLuz,
    estrellaCenit,
    designacion,
    nombreEstrella,
    enConstelacion,
    leerMessier,
    motor: A
  };
  return Cielo;
});
