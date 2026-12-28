/* El cielo contra cálculos ajenos. referencias.json sale de herramientas/referencias.py:
   efeméride DE421 de NASA JPL con Skyfield, estrellas con Astropy y zonas horarias con la base de IANA. */
const { test } = require('node:test'),
  assert = require('node:assert/strict');
const { json, D, Cielo } = require('./motor.js');

const { hip, momentos } = json('pruebas/referencias.json'),
  E = D.estrellas,
  G = Math.PI / 180;
// La base de IANA corrigió los horarios viejos de Baja California, los últimos en la versión 2025c.
// Un Node con datos anteriores no puede acertar ahí, así que esos momentos se saltan.
const zonasAlDia = process.versions.tz >= '2025c',
  sirve = m => zonasAlDia || m.ciudad !== 'Tijuana' || m.fecha >= '1976';
const calculados = momentos.filter(sirve).map(m => {
  const { utc } = Cielo.aUTC(m.fecha, m.hora, m.zona);
  return { m, utc, S: Cielo.calcular(E, utc, m.lat, m.lon) };
});
const direccion = (alt, az) => [Math.cos(alt * G) * Math.cos(az * G), Math.cos(alt * G) * Math.sin(az * G), Math.sin(alt * G)];
function separacion(a, b) {
  const [x, y] = [direccion(...a), direccion(...b)];
  return Math.atan2(Math.hypot(...Cielo.cruz(x, y)), Cielo.punto(x, y)) / G;
}
const quien = ({ m }, que) => `${que}, ${m.ciudad}, ${m.fecha} ${m.hora}`;

test('la hora local se convierte bien a UTC, con los horarios de verano de cada época', () => {
  for (const c of calculados) assert.equal(+c.utc / 1000, c.m.utc, quien(c, 'UTC'));
});

test('el Sol, la Luna y los planetas están a menos de 0.01° de donde dice NASA JPL', () => {
  for (const c of calculados)
    for (const a of [c.S.sol, c.S.luna, ...c.S.planetas, ...c.S.lejanos]) {
      const [alt, az, ilum] = c.m.cuerpos[a.id];
      assert.ok(separacion([a.alt, a.az], [alt, az]) < 0.01, quien(c, a.id));
      // la nuestra es la vista desde el centro de la Tierra, como en los almanaques; la de referencia, desde la ciudad
      if (ilum !== null) assert.ok(Math.abs(a.ilum - ilum) < 0.01, quien(c, 'parte iluminada de ' + a.id));
    }
});

test('las estrellas están a menos de 0.01° de donde dice Astropy', () => {
  const lugar = hip.map(h => E.hip.indexOf(h));
  assert.ok(!lugar.includes(-1));
  for (const c of calculados.filter(c => c.m.estrellas))
    lugar.forEach((i, k) => {
      const [norte, oeste, arriba] = [0, 1, 2].map(j => c.S.H[i * 3 + j]);
      assert.ok(
        separacion([Math.asin(arriba) / G, Math.atan2(-oeste, norte) / G], c.m.estrellas[k]) < 0.01,
        quien(c, 'HIP ' + hip[k])
      );
    });
});

test('las salidas, las puestas y el crepúsculo difieren menos de 20 segundos', () => {
  for (const c of calculados) {
    const d = Cielo.dia(c.m.fecha, c.m.zona, c.m.lat, c.m.lon);
    for (const que of ['sol', 'luna', 'civil'])
      ['sale', 'pone'].forEach((evento, k) => {
        const suyo = c.m[que][k],
          nuestro = d[que][evento];
        assert.equal(nuestro === null, suyo === null, quien(c, `${que} ${evento}`));
        if (suyo !== null) assert.ok(Math.abs(nuestro / 1000 - suyo) < 20, quien(c, `${que} ${evento}`));
      });
  }
});

test('las fases de la Luna difieren menos de un minuto y el signo coincide', () => {
  for (const c of calculados) {
    Cielo.fases(c.utc).forEach((f, k) => {
      assert.equal(f.cuarto, c.m.fases[k][0], quien(c, 'fase'));
      assert.ok(Math.abs(f.utc / 1000 - c.m.fases[k][1]) < 60, quien(c, 'hora de la fase'));
    });
    assert.equal(c.S.signo.id, c.m.signo, quien(c, 'signo'));
  }
});

test('avisa cuando el reloj saltó y esa hora no existió o pasó dos veces', () => {
  assert.equal(Cielo.aUTC('2004-04-04', '02:30', 'America/Mexico_City').nota, 'inexistente');
  assert.equal(Cielo.aUTC('2004-10-31', '01:30', 'America/Mexico_City').nota, 'repetida');
  assert.equal(Cielo.aUTC('2004-04-25', '21:00', 'America/Mexico_City').nota, '');
});

test('las estrellas con letra griega caen dentro de su constelación', () => {
  // las que solo llevan número pueden quedar fuera: esos números son anteriores a las fronteras de 1930
  let n = 0;
  for (let i = 0; i < E.n; i++) {
    const c = /^\d*[A-Z][a-z]{1,2} ?\d? ?([A-Z][A-Za-z]{2})$/.exec(E.desig[i] || '');
    if (!c) continue;
    n++;
    assert.equal(
      Cielo.enConstelacion([E.p[i * 3], E.p[i * 3 + 1], E.p[i * 3 + 2]]).toUpperCase(),
      c[1].toUpperCase(),
      'HIP ' + E.hip[i]
    );
  }
  assert.ok(n > 1400);
});

test('las proyecciones van y vuelven sin perder precisión', () => {
  const { H } = calculados[0].S;
  for (const proy of ['estereo', 'equidistante', 'areas', 'orto'])
    for (const giro of [0, 33])
      for (const espejo of [false, true]) {
        const p = Cielo.proyeccion({ tipo: 'cenit', esc: 190, cx: 250, cy: 240, proy, giro, espejo });
        for (let i = 0; i < 300; i++) {
          const h = [H[i * 3], H[i * 3 + 1], H[i * 3 + 2]];
          if (h[2] < 0.02) continue;
          const [x, y] = p.a(h),
            v = p.de(x, y);
          assert.ok(Math.hypot(v[0] - h[0], v[1] - h[1], v[2] - h[2]) < 1e-6, `${proy} ${giro} ${espejo}`);
        }
      }
});
