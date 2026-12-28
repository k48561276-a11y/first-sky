/* First Sky · cómo se vería el cartel colgado. Todo está a escala: el mueble, el marco y la hoja miden lo que medirían de verdad. */
(function (raiz) {
  'use strict';
  const nodo = typeof module === 'object' && module.exports,
    usa = (n, g) => (nodo ? require(n) : raiz[g]),
    T = usa('./trazos.js', 'Trazos'),
    S = usa('./salida.js', 'Salida'),
    { mez, lum } = T;
  const MUROS = {
    hueso: ['Hueso', '#E9E1D3'],
    blanco: ['Blanco', '#F2F1EE'],
    salvia: ['Salvia', '#A9B8A2'],
    terracota: ['Terracota', '#C27C5C'],
    azul: ['Azul', '#5F7F95'],
    carbon: ['Carbón', '#34363B']
  };
  const MARCOS = {
    negro: ['Negro', '#1A1A1C'],
    blanco: ['Blanco', '#FAF9F6'],
    roble: ['Roble', '#C39A6C'],
    nogal: ['Nogal', '#5B3B27'],
    dorado: ['Dorado', '#C6A35A'],
    varillas: ['Varillas', '#C39A6C'],
    sin: ['Sin marco', '']
  };
  const MUEBLES = { sillon: 'Sillón', comoda: 'Cómoda', cama: 'Cama' };
  const R = (x, y, w, h, f, r = 0, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`,
    D = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
  function planta(x, y, k, f) {
    let s = '';
    for (const [a, l] of [
      [-58, 300],
      [-34, 420],
      [-12, 520],
      [10, 500],
      [32, 440],
      [55, 320]
    ])
      s += `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${D(`M0 0C-${l * 0.2} -${l * 0.35} -${l * 0.16} -${l * 0.8} 0 -${l}C${l * 0.16} -${l * 0.8} ${l * 0.2} -${l * 0.35} 0 0Z`, a % 4 ? f : mez(f, '#FFFFFF', 0.1))}<path d="M0 0V-${l * 0.86}" stroke="${mez(f, '#000000', 0.22)}" stroke-width="5" fill="none"/></g>`;
    return s;
  }
  function escena(m, piso, cx, muro) {
    // muebles de tamaño normal: sillón de 2.1 m, cómoda de 1.6 m, cama de 1.5 m
    const osc = lum(muro) < 0.25,
      tela = osc ? '#C9BFAE' : mez(muro, '#2B3A42', 0.72),
      t2 = mez(tela, '#FFFFFF', 0.1),
      t3 = mez(tela, '#000000', 0.16),
      mad = '#8A5F3E',
      verde = '#3F6B4D';
    if (m === 'sillon') {
      const x = cx - 1050,
        y = piso - 820;
      return (
        R(x + 90, y, 1920, 560, tela, 70) +
        R(x + 130, y + 40, 915, 420, t2, 60) +
        R(x + 1055, y + 40, 915 - 40, 420, t2, 60) +
        R(x + 90, y + 430, 1920, 250, t3, 30) +
        R(x + 130, y + 400, 915, 170, t2, 50) +
        R(x + 1055, y + 400, 875, 170, t2, 50) +
        R(x, y + 210, 190, 480, tela, 70) +
        R(x + 1910, y + 210, 190, 480, tela, 70) +
        [160, 1880].map(a => D(`M${x + a} ${y + 680}h60l-14 140h-30Z`, mad)).join('') +
        R(x + 230, y + 190, 330, 300, '#D98C5F', 44, `transform="rotate(-9 ${x + 395} ${y + 340})"`) +
        planta(x + 2420, piso - 300, 1.15, verde) +
        D(`M${x + 2300} ${piso - 330}h240l-34 330h-172Z`, '#C9B79C')
      );
    }
    if (m === 'comoda') {
      const x = cx - 800,
        y = piso - 820;
      let s = R(x, y, 1600, 40, mad, 6) + R(x + 20, y + 40, 1560, 640, mez(mad, '#FFFFFF', 0.12), 4);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) {
          const a = x + 48 + i * 506,
            b = y + 66 + j * 300;
          s += R(a, b, 492, 286, mez(mad, '#FFFFFF', 0.2), 4) + R(a + 206, b + 128, 80, 20, '#D9C08A', 10);
        }
      s += [60, 1480].map(a => R(x + a, y + 680, 60, 140, mez(mad, '#000000', 0.2), 4)).join('');
      s +=
        D(`M${x + 1260} ${y}c-60 -30 -90 -110 -60 -190h200c30 80 0 160 -60 190Z`, '#E7E1D6') +
        planta(x + 1300, y - 180, 0.62, verde);
      s +=
        R(x + 150, y - 52, 330, 26, '#B7523B', 3) +
        R(x + 170, y - 78, 290, 26, '#E3B84C', 3) +
        R(x + 160, y - 26, 350, 26, '#33566B', 3);
      return s;
    }
    const x = cx - 780,
      y = piso - 1060;
    return (
      R(x, y, 1560, 760, mez(mad, '#FFFFFF', 0.08), 46) +
      R(x + 40, y + 420, 1480, 420, '#F1ECE3', 60) +
      R(x + 120, y + 300, 600, 300, '#FFFFFF', 90) +
      R(x + 840, y + 300, 600, 300, '#FFFFFF', 90) +
      R(x + 20, y + 620, 1520, 380, tela, 50) +
      R(x + 20, y + 620, 1520, 90, t2, 40) +
      [60, 1440].map(a => R(x + a, y + 980, 60, 80, mad, 4)).join('') +
      R(x + 1700, piso - 520, 420, 520, mez(mad, '#FFFFFF', 0.12), 10) +
      R(x + 1740, piso - 460, 340, 170, mez(mad, '#FFFFFF', 0.2), 6) +
      D(`M${x + 1830} ${piso - 720}h160l50 150h-260Z`, '#F3E3BF') +
      R(x + 1896, piso - 572, 28, 52, '#D9C08A')
    );
  }
  function pared(c, o = {}) {
    // c: cartel compuesto. o: {muro, marco, paspartu en mm, mueble}
    const muro = (MUROS[o.muro] || MUROS.hueso)[1],
      chico = c.H < 330 && c.W < 330,
      mk = o.marco || 'negro',
      col = (MARCOS[mk] || MARCOS.negro)[1],
      var_ = mk === 'varillas',
      sin = mk === 'sin' || var_,
      pp = sin ? 0 : o.paspartu || 0,
      gr = sin ? 0 : Math.max(10, Math.min(28, c.W * 0.035)),
      W = c.W + 2 * (pp + gr),
      H = c.H + 2 * (pp + gr),
      osc = lum(muro) < 0.25;
    const V = chico ? [980, 790] : [3000, 2450],
      piso = chico ? 668 : V[1] - 250,
      cx = V[0] / 2,
      y = chico ? piso - H : Math.max(110, piso - 1530 - H / 2),
      x = cx - W / 2,
      id = 'pared';
    let s =
      `<defs><radialGradient id="${id}L" cx=".42" cy=".2" r=".95"><stop offset="0" stop-color="#FFFFFF" stop-opacity="${osc ? 0.1 : 0.34}"/><stop offset=".6" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="${osc ? 0.3 : 0.16}"/></radialGradient><filter id="${id}S" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="${chico ? 9 : 18}"/></filter></defs>` +
      R(0, 0, V[0], V[1], muro);
    if (chico) {
      s +=
        R(0, piso, V[0], 46, '#A9764C') +
        R(0, piso + 46, V[0], V[1] - piso, mez(muro, '#000000', 0.12)) +
        R(cx + W / 2 + 130, piso - 250, 46, 250, '#33566B', 4) +
        R(cx + W / 2 + 180, piso - 220, 38, 220, '#E3B84C', 4) +
        R(cx + W / 2 + 222, piso - 268, 52, 268, '#B7523B', 4) +
        D(`M${cx - W / 2 - 250} ${piso}c-34 -26 -52 -80 -30 -130h130c22 50 4 104 -30 130Z`, '#E7E1D6') +
        planta(cx - W / 2 - 215, piso - 122, 0.46, '#3F6B4D');
    } else
      s +=
        R(0, piso, V[0], V[1] - piso, osc ? '#5B4636' : '#B98B63') +
        R(0, piso - 90, V[0], 90, mez(muro, '#FFFFFF', osc ? 0.08 : 0.45)) +
        escena(o.mueble || 'sillon', piso + 70, cx, muro);
    s += R(0, 0, V[0], V[1], `url(#${id}L)`);
    const som = `<rect x="${x + (chico ? 6 : 14)}" y="${y + (chico ? 6 : 26)}" width="${W}" height="${H}" fill="#000000" opacity="${osc ? 0.5 : 0.3}" filter="url(#${id}S)"/>`;
    let p = som;
    if (!sin) {
      p +=
        R(x, y, W, H, col, 2) +
        R(x + gr * 0.82, y + gr * 0.82, W - gr * 1.64, H - gr * 1.64, mez(col, '#000000', 0.3)) +
        R(x + gr, y + gr, W - 2 * gr, H - 2 * gr, '#FBFAF6');
      if (pp) p += R(x + gr + pp - 2, y + gr + pp - 2, c.W + 4, c.H + 4, '#DDD9CF');
    }
    p += `<svg x="${x + gr + pp}" y="${y + gr + pp}" width="${c.W}" height="${c.H}" viewBox="0 0 ${c.W} ${c.H}">${c.grupos.map(g => S.grupoSVG(g, 'w', false)).join('')}</svg>`;
    if (var_) {
      const a = Math.max(12, c.W * 0.034);
      p +=
        `<path d="M${cx - c.W * 0.36} ${y - a}L${cx} ${y - a - c.W * 0.2}L${cx + c.W * 0.36} ${y - a}" fill="none" stroke="${osc ? '#E9E1D3' : '#3A3A3A'}" stroke-width="3"/>` +
        R(x - a * 0.6, y - a * 0.6, c.W + a * 1.2, a, col, 3) +
        R(x - a * 0.6, y + c.H - a * 0.4, c.W + a * 1.2, a, col, 3);
    }
    if (!sin)
      p += `<path d="M${x + gr} ${y + H * 0.62}L${x + W * 0.5} ${y + gr}H${x + W * 0.72}L${x + gr} ${y + H * 0.9}Z" fill="#FFFFFF" opacity=".05"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${V[0]} ${V[1]}" role="img">${s}${p}</svg>`;
  }
  const Pared = { MUROS, MARCOS, MUEBLES, pared };
  raiz.Pared = Pared;
  if (nodo) module.exports = Pared;
})(typeof self !== 'undefined' ? self : globalThis);
