/* First Sky · letras a trazos. La imprenta no necesita las tipografías porque todo texto sale dibujado. */
(function (raiz) {
  'use strict';
  const nodo = typeof module === 'object' && module.exports,
    OT = nodo ? require('./lib/opentype.min.js') : raiz.opentype;
  const { n3 } = nodo ? require('./trazos.js') : raiz.Trazos;

  // [archivo, factor de tamaño para que todas se vean parejas]. t: texto corrido, n: texto en negrita
  const LETRAS = {
    Rufina: ['rufina-700.woff', 1],
    'Young Serif': ['young-serif-400.woff', 0.92],
    Gloock: ['gloock-400.woff', 0.94],
    Italiana: ['italiana-400.woff', 1.06],
    Marcellus: ['marcellus-400.woff', 0.97],
    Spectral: ['spectral-600.woff', 0.96],
    Jost: ['jost-600.woff', 0.92],
    'Familjen Grotesk': ['familjen-600.woff', 0.94],
    'League Gothic': ['league-400.woff', 1.22],
    'Poiret One': ['poiret-400.woff', 1.02],
    'Spline Sans Mono': ['spline-600.woff', 0.8],
    'La Belle Aurore': ['belle-400.woff', 1.18],
    Sacramento: ['sacramento-400.woff', 1.34],
    'Pinyon Script': ['pinyon-400.woff', 1.24],
    't:Familjen Grotesk': ['familjen-400.woff', 1],
    't:Jost': ['jost-400.woff', 1],
    't:Spectral': ['spectral-400.woff', 1.04],
    't:Rufina': ['rufina-400.woff', 1.02],
    't:Marcellus': ['marcellus-400.woff', 1],
    't:Spline Sans Mono': ['spline-400.woff', 0.86],
    'n:Familjen Grotesk': ['familjen-600.woff', 1],
    'n:Jost': ['jost-600.woff', 1],
    'n:Spectral': ['spectral-600.woff', 1.04],
    'n:Rufina': ['rufina-700.woff', 1.02],
    'n:Marcellus': ['marcellus-400.woff', 1.04],
    'n:Spline Sans Mono': ['spline-600.woff', 0.86]
  };
  const TITULARES = [
    'Rufina',
    'Young Serif',
    'Gloock',
    'Italiana',
    'Marcellus',
    'Spectral',
    'Jost',
    'Familjen Grotesk',
    'League Gothic',
    'Poiret One',
    'Spline Sans Mono',
    'La Belle Aurore',
    'Sacramento',
    'Pinyon Script'
  ];
  const TEXTOS = ['Familjen Grotesk', 'Jost', 'Spectral', 'Rufina', 'Marcellus', 'Spline Sans Mono'];
  const PROPIA = 'Tu letra';

  const fuentes = {},
    cache = new Map(),
    hechas = new Map();
  let faltan = new Set();
  const leeBytes = async b => OT.parse(b.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b);
  async function cargar(leer, nombres) {
    await Promise.all(
      nombres.map(async n => {
        const a = LETRAS[n] && LETRAS[n][0];
        if (a && a !== 'propia' && !fuentes[a]) fuentes[a] = await leeBytes(await leer('fuentes/' + a));
      })
    );
  }
  async function cargarPropia(bytes) {
    // una tipografía .ttf, .otf o .woff del usuario
    const F = await leeBytes(bytes),
      alto = F.tables.os2 && F.tables.os2.sCapHeight ? F.tables.os2.sCapHeight / F.unitsPerEm : 0.7,
      k = Math.max(0.7, Math.min(1.5, 0.7 / alto));
    fuentes.propia = F;
    for (const p of ['', 't:', 'n:']) LETRAS[p + PROPIA] = ['propia', k];
    cache.clear();
    hechas.clear();
    return (F.names.fullName && (F.names.fullName.en || Object.values(F.names.fullName)[0])) || PROPIA;
  }
  const lista = n => !!(LETRAS[n] && fuentes[LETRAS[n][0]]);
  const suplente = n => {
    const s = n[1] === ':' ? n[0] + ':Familjen Grotesk' : 'Rufina';
    return lista(s) ? s : Object.keys(LETRAS).find(lista) || s;
  };
  function molde(a, s, tr) {
    // contorno y medidas de un renglón a tamaño 1; de aquí sale cualquier otro tamaño
    const k = a + '|' + tr + '|' + s;
    let r = cache.get(k);
    if (r) return r;
    const F = fuentes[a],
      e = 1 / F.unitsPerEm,
      falta = [...new Set(s)].filter(q => q.trim() && F.charToGlyphIndex(q) === 0),
      O = [];
    let x = 0,
      prev = null,
      y0 = 0,
      y1 = 0;
    for (const g of F.stringToGlyphs(s.replace(/\u00a0/g, ' '), tr ? { features: { liga: false } } : undefined)) {
      if (g.index === 0) continue;
      if (prev) x += F.getKerningValue(prev, g) * e;
      let px = 0,
        py = 0;
      for (const c of g.getPath(x * 1000, 0, 1000).commands) {
        if (c.type === 'M' || c.type === 'L') O.push([c.type, c.x, c.y]);
        else if (c.type === 'C') O.push(['C', c.x1, c.y1, c.x2, c.y2, c.x, c.y]);
        else if (c.type === 'Q')
          O.push([
            'C',
            px + ((c.x1 - px) * 2) / 3,
            py + ((c.y1 - py) * 2) / 3,
            c.x + ((c.x1 - c.x) * 2) / 3,
            c.y + ((c.y1 - c.y) * 2) / 3,
            c.x,
            c.y
          ]);
        else {
          O.push(['Z']);
          continue;
        }
        px = c.x;
        py = c.y;
        if (py < y0) y0 = py;
        if (py > y1) y1 = py;
      }
      x += g.advanceWidth * e + tr;
      prev = g;
    }
    r = { O, w: Math.max(0, x - tr), y0: y0 / 1000, y1: y1 / 1000, falta };
    if (cache.size > 2400) cache.clear();
    cache.set(k, r);
    return r;
  }
  // un renglón: {d: contorno, w: ancho, y0, y1, alto}. tr: espacio extra entre letras, en proporción al tamaño
  function letra(nombre, s, tam, tr = 0) {
    if (!lista(nombre)) nombre = suplente(nombre);
    const k = nombre + '|' + tam + '|' + tr + '|' + s,
      r = hechas.get(k);
    if (r) {
      r.falta.forEach(q => faltan.add(q));
      return r;
    }
    const [a, fac] = LETRAS[nombre],
      m = molde(a, s, tr),
      t = tam * fac;
    m.falta.forEach(q => faltan.add(q));
    let d = null;
    if (hechas.size > 3000) hechas.clear();
    const n = {
      w: m.w * t,
      y0: m.y0 * t,
      y1: m.y1 * t,
      alto: t,
      falta: m.falta,
      get d() {
        if (d === null) {
          const e = t / 1000;
          d = '';
          for (const o of m.O) {
            d += o[0];
            for (let i = 1; i < o.length; i++) d += (i > 1 ? ' ' : '') + n3(o[i] * e);
          }
        }
        return d;
      }
    };
    hechas.set(k, n);
    return n;
  }
  const dividir = (f, s, tam, ancho, tr = 0) => {
    // respeta los saltos escritos y corta por palabra
    const L = [];
    for (const p of s.split('\n')) {
      let l = '';
      for (const w of p.split(/[ \t\r]+/)) {
        const t = l ? l + ' ' + w : w;
        if (l && letra(f, t, tam, tr).w > ancho) {
          L.push(l);
          l = w;
        } else l = t;
      }
      L.push(l);
    }
    return L;
  };
  function parejo(f, s, tam, ancho, tr = 0) {
    // reparte las líneas para que no quede una palabra sola
    const L = dividir(f, s, tam, ancho, tr);
    if (L.length < 2 || s.includes('\n')) return L;
    let a = ancho * 0.45,
      b = ancho,
      m = L;
    for (let i = 0; i < 9; i++) {
      const c = (a + b) / 2,
        t = dividir(f, s, tam, c, tr);
      if (t.length > L.length || t.some(l => letra(f, l, tam, tr).w > c)) a = c;
      else {
        b = c;
        m = t;
      }
    }
    return m;
  }
  const Letras = {
    LETRAS,
    TITULARES,
    TEXTOS,
    PROPIA,
    cargar,
    cargarPropia,
    lista,
    letra,
    dividir,
    parejo,
    limpia: () => {
      faltan = new Set();
    },
    faltan: () => [...faltan]
  };
  raiz.Letras = Letras;
  if (nodo) module.exports = Letras;
})(typeof self !== 'undefined' ? self : globalThis);
