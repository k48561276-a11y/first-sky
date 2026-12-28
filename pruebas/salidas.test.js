/* Los archivos para imprimir y grabar: que estén completos, midan lo que dicen y no lleven números rotos. */
const { test, before } = require('node:test'),
  assert = require('node:assert/strict'),
  zlib = require('node:zlib');
const { letras, componer, momento, D, Letras, Salida, Disenos, Carta } = require('./motor.js');

before(letras);
const PT = 72 / 25.4,
  roto = /NaN|undefined|Infinity/,
  bytes = async b => Buffer.from(await b.arrayBuffer());

// lee un PDF de los que hace salida.js y comprueba su índice
function abrePDF(b) {
  const t = b.toString('latin1');
  assert.match(t, /^%PDF-1\.4\n/);
  assert.match(t, /%%EOF\n$/);
  const inicio = +/startxref\n(\d+)\n/.exec(t)[1],
    [, total] = /^xref\n0 (\d+)\n/.exec(t.slice(inicio)),
    indice = t.slice(inicio).match(/\d{10} \d{5} [nf] \n/g);
  assert.equal(indice.length, +total);
  indice.slice(1).forEach((r, i) => assert.ok(t.startsWith(`${i + 1} 0 obj\n`, +r.slice(0, 10)), `objeto ${i + 1}`));
  const contenido = [...t.matchAll(/\/FlateDecode \/Length (\d+) >>\nstream\n/g)].map(m =>
    zlib.inflateSync(b.subarray(m.index + m[0].length, m.index + m[0].length + +m[1])).toString('latin1')
  );
  assert.ok(contenido.length && !contenido.some(x => roto.test(x)));
  const caja = n => [...t.matchAll(new RegExp(`/${n} \\[([^\\]]+)\\]`, 'g'))].map(m => m[1].split(' ').map(Number));
  return { hojas: caja('MediaBox'), sangrado: caja('BleedBox'), corte: caja('TrimBox') };
}
const mide = ([x0, y0, x1, y1], w, h) => {
  assert.ok(Math.abs((x1 - x0) / PT - w) < 0.01, `ancho ${(x1 - x0) / PT}, debía ser ${w}`);
  assert.ok(Math.abs((y1 - y0) / PT - h) < 0.01, `alto ${(y1 - y0) / PT}, debía ser ${h}`);
};

test('el PDF de imprenta trae corte, sangrado y marcas a la medida exacta', async () => {
  const c = componer(Disenos.nuevo()),
    solo = abrePDF(await bytes(await Salida.aPDF(c))),
    sangrado = abrePDF(await bytes(await Salida.aPDF(c, { sangrado: true }))),
    marcas = abrePDF(await bytes(await Salida.aPDF(c, { sangrado: true, marcas: true })));
  mide(solo.hojas[0], 500, 700);
  mide(sangrado.hojas[0], 506, 706);
  mide(sangrado.corte[0], 500, 700);
  mide(marcas.hojas[0], 528, 728);
  mide(marcas.sangrado[0], 506, 706);
  mide(marcas.corte[0], 500, 700);
});

test('el cartel repartido en hojas carta cubre todo el tamaño', async () => {
  const c = componer(Disenos.nuevo()),
    o = { hoja: [215.9, 279.4], rotulo: (t, tam) => Letras.letra('n:Familjen Grotesk', t, tam) },
    p = Salida.mosaico(c, o);
  assert.ok(p.columnas * (p.util[0] - p.traslape) + p.traslape >= 500 && p.filas * (p.util[1] - p.traslape) + p.traslape >= 700);
  assert.equal(abrePDF(await bytes(await Salida.aMosaico(c, o))).hojas.length, p.hojas);
});

test('los 30 diseños salen en SVG completo', () => {
  for (const { id } of Disenos.DISENOS) {
    const svg = Salida.aSVG(componer(Disenos.aplicar(Disenos.nuevo(), id)));
    assert.ok(!roto.test(svg), id);
    const abiertas = [];
    for (const [, cierra, nombre, sola] of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g))
      if (cierra) assert.equal(abiertas.pop(), nombre, id);
      else if (!sola) abiertas.push(nombre);
    assert.deepEqual(abiertas, [], id);
  }
});

test('el planisferio, la carta para observar y la hoja que explica salen en PDF', async () => {
  const d = Disenos.nuevo(),
    m = momento(d);
  for (const [nombre, hojas] of [
    ['planisferio', Carta.planisferio(d, D, d.lugar, { fecha: new Date('2026-06-21') })],
    ['carta', Carta.cartaObservar(d, D, m)],
    ['explica', Carta.explica(d, D, m)]
  ])
    for (const h of abrePDF(await bytes(await Salida.aPDF(hojas))).hojas) mide(h, 215.9, 279.4, nombre);
});

test('el grabado sale en DXF con sus capas y dentro de la pieza', () => {
  const d = Disenos.nuevo();
  for (const pieza of Carta.PIEZAS.map(p => p[0])) {
    const g = Carta.grabado(d, D, momento(d), { pieza, medida: 30, reverso: true }),
      renglones = Salida.aDXF(g.capas, g.H).split('\r\n').slice(0, -1);
    assert.equal(renglones.length % 2, 0, pieza);
    assert.deepEqual(renglones.slice(-2), ['0', 'EOF'], pieza);
    assert.ok(!renglones.some(r => roto.test(r)), pieza);
    const capas = new Set();
    for (let i = 0; i < renglones.length; i += 2) {
      const [codigo, valor] = [renglones[i], renglones[i + 1]];
      if (codigo === '8') capas.add(valor);
      if (codigo === '10') assert.ok(+valor >= 0 && +valor <= g.W, `${pieza}: x ${valor}`);
      if (codigo === '20') assert.ok(+valor >= 0 && +valor <= g.H, `${pieza}: y ${valor}`);
    }
    assert.deepEqual(
      [...capas].sort(),
      g.capas
        .filter(c => c.items.length)
        .map(c => c.nombre)
        .sort(),
      pieza
    );
  }
});
