/* Un diseño hecho en el editor se convierte en una entrada de disenos.js sin perder nada de su aspecto. */
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  zlib = require('node:zlib');
const { Disenos } = require('./motor.js'),
  { abrir, convertir, escribir } = require('../herramientas/diseno.js');

const { BASE, ESTILO, PALETAS, DISENOS, aplicar, nuevo } = Disenos,
  codigo = d => 'PC2.' + zlib.deflateRawSync(JSON.stringify(d)).toString('base64url'),
  // las mismas ayudas que usa disenos.js para escribir sus entradas
  C = o => ({ capas: { ...BASE.capas, ...o } }),
  t = o => ({ tipo: { ...BASE.tipo, ...o } });

test('npm run design devuelve la entrada de cualquier diseño del editor', () => {
  for (const { id } of DISENOS) {
    const d = aplicar(nuevo(), id),
      [, , grupo, paleta, v] = new Function('C', 't', 'return ' + escribir(convertir(abrir(codigo(d)))))(C, t),
      { dos, colores = PALETAS[paleta][1], ...estilo } = v;
    assert.ok(DISENOS.some(q => q.grupo === grupo));
    assert.deepEqual(colores, d.colores, id);
    assert.equal(dos, d.dos.on ? d.dos.acomodo : undefined, id);
    for (const k of ESTILO) assert.deepEqual({ ...BASE, ...estilo }[k], d[k], `${id}, ${k}`);
  }
});
