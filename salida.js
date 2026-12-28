/* First Sky · salidas. Un cartel es una lista de grupos con trazos en milímetros, y aquí se convierte en SVG, imagen, PDF o DXF.
   Cada trazo puede llevar: d (figura) o pt (puntos x, y, radio) o pu (puntos iguales de grosor w), f relleno, s línea, w grosor, g guiones, a opacidad, eo regla par-impar, o y e desplazamiento y escala. */
(function (raiz) {
  'use strict';
  const nodo = typeof module === 'object' && module.exports,
    T = nodo ? require('./trazos.js') : raiz.Trazos,
    { n2, n3, rgb, circulo } = T;

  /* ---------- SVG ---------- */
  const puntosSVG = p => {
    let d = '';
    for (let i = 0; i < p.length; i += 3) {
      const r = n2(p[i + 2]),
        k = n2(2 * p[i + 2]);
      d += `M${n2(p[i] - p[i + 2])} ${n2(p[i + 1])}a${r} ${r} 0 1 0 ${k} 0a${r} ${r} 0 1 0 ${-k} 0`;
    }
    return d;
  };
  const igualesSVG = p => {
    let d = '';
    for (let i = 0; i < p.length; i += 2) d += `M${n2(p[i])} ${n2(p[i + 1])}h.01`;
    return d;
  };
  const gradoSVG = (f, id) =>
    `<${f.g === 'r' ? `radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n2(f.cx)}" cy="${n2(f.cy)}" r="${n2(f.r)}"` : `linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n2(f.x0)}" y1="${n2(f.y0)}" x2="${n2(f.x1)}" y2="${n2(f.y1)}"`}>${f.c.map(([t, c]) => `<stop offset="${n3(t)}" stop-color="${c}"/>`).join('')}</${f.g === 'r' ? 'radial' : 'linear'}Gradient>`;
  function itemSVG(i, id) {
    if (i.img)
      return `<clipPath id="${id}"><path d="${i.clip}"/></clipPath><image href="${i.img.url}" x="${n3(i.x)}" y="${n3(i.y)}" width="${n3(i.w)}" height="${n3(i.h)}" preserveAspectRatio="none" clip-path="url(#${id})"/>`;
    const t = i.o ? ` transform="translate(${n3(i.o[0])} ${n3(i.o[1])})${i.e && i.e !== 1 ? ` scale(${n3(i.e)})` : ''}"` : '',
      al = i.a && i.a < 1 ? ` opacity="${n3(i.a)}"` : '';
    if (i.pu)
      return `<path d="${igualesSVG(i.pu)}" fill="none" stroke="${i.f}" stroke-width="${n3(i.w)}" stroke-linecap="round"${al}/>`;
    const g = i.f && i.f.c ? gradoSVG(i.f, id) : '';
    return `${g}<path d="${i.pt ? puntosSVG(i.pt) : i.d}" fill="${g ? `url(#${id})` : i.f || 'none'}"${i.s ? ` stroke="${i.s}" stroke-width="${n3(i.w)}" stroke-linecap="round" stroke-linejoin="round"${i.g ? ` stroke-dasharray="${i.g.map(n3).join(' ')}"` : ''}` : ''}${i.eo ? ' fill-rule="evenodd"' : ''}${al}${t}/>`;
  }
  const grupoSVG = (g, pre = 'k', toque = true) => {
    const c = pre + g.id;
    return (
      `<g data-g="${g.id}"${g.bloque ? ` data-b="${g.id}"` : ''}${g.m ? ` transform="translate(${n3(g.m[1])} ${n3(g.m[2])}) scale(${n3(g.m[0])})"` : ''}>` +
      (g.clip ? `<clipPath id="${c}"><path d="${g.clip}"/></clipPath><g clip-path="url(#${c})">` : '') +
      g.items.map((i, j) => itemSVG(i, c + 'i' + j)).join('') +
      (g.clip ? '</g>' : '') +
      (g.bloque && toque
        ? `<rect x="${n2(g.caja[0])}" y="${n2(g.caja[1])}" width="${n2(g.caja[2])}" height="${n2(g.caja[3])}" fill="transparent" stroke="none" class="toque"/>`
        : '') +
      '</g>'
    );
  };
  function aSVG(c, o = {}) {
    // archivo suelto, a tamaño real
    const s = o.sangrado ? 3 : 0,
      W = c.W + 2 * s,
      H = c.H + 2 * s;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${n3(W)}mm" height="${n3(H)}mm" viewBox="${-s} ${-s} ${n3(W)} ${n3(H)}">${o.titulo ? `<title>${String(o.titulo).replace(/[&<>]/g, x => '&#' + x.charCodeAt(0) + ';')}</title>` : ''}${c.grupos.map(g => grupoSVG(g, o.pre || 'k', false)).join('')}</svg>\n`;
  }

  /* ---------- lienzo ---------- */
  function pintaEn(x, c, franja) {
    // franja: [y0, y1] en mm para saltar lo que no se ve
    x.lineCap = x.lineJoin = 'round';
    for (const g of c.grupos) {
      x.save();
      let k = 1,
        dy = 0;
      if (g.m) {
        x.translate(g.m[1], g.m[2]);
        x.scale(g.m[0], g.m[0]);
        k = g.m[0];
        dy = g.m[2];
      }
      if (g.clip) x.clip(new Path2D(g.clip));
      const ve = (y, r) => !franja || ((y + r) * k + dy >= franja[0] && (y - r) * k + dy <= franja[1]);
      if (!g.bloque || ve(g.caja[1] + g.caja[3] / 2, g.caja[3] + 40))
        for (const i of g.items) {
          x.save();
          if (i.a) x.globalAlpha = i.a;
          if (i.img) {
            x.clip(new Path2D(i.clip));
            x.imageSmoothingQuality = 'high';
            x.drawImage(i.img.lienzo, i.x, i.y, i.w, i.h);
          } else if (i.pt || i.pu) {
            const n = i.pt ? 3 : 2,
              p = i.pt || i.pu;
            x.beginPath();
            for (let j = 0; j < p.length; j += n) {
              const r = i.pt ? p[j + 2] : i.w / 2;
              if (!ve(p[j + 1], r)) continue;
              x.moveTo(p[j] + r, p[j + 1]);
              x.arc(p[j], p[j + 1], r, 0, 6.2832);
            }
            x.fillStyle = i.f;
            x.fill();
          } else {
            if (i.o) {
              x.translate(...i.o);
              if (i.e) x.scale(i.e, i.e);
            }
            const p = new Path2D(i.d);
            if (i.f) {
              if (i.f.c) {
                const f = i.f,
                  q =
                    f.g === 'r'
                      ? x.createRadialGradient(f.cx, f.cy, 0, f.cx, f.cy, f.r)
                      : x.createLinearGradient(f.x0, f.y0, f.x1, f.y1);
                for (const [t, col] of f.c) q.addColorStop(t, col);
                x.fillStyle = q;
              } else x.fillStyle = i.f;
              x.fill(p, i.eo ? 'evenodd' : 'nonzero');
            }
            if (i.s) {
              x.strokeStyle = i.s;
              x.lineWidth = i.w;
              if (i.g) x.setLineDash(i.g);
              x.stroke(p);
            }
          }
          x.restore();
        }
      x.restore();
    }
  }
  const nuevoLienzo = (w, h) => {
    const l = document.createElement('canvas');
    l.width = w;
    l.height = h;
    return l;
  };
  function aLienzo(c, ancho, o = {}) {
    const s = o.sangrado ? 3 : 0,
      e = ancho / (c.W + 2 * s),
      l = nuevoLienzo(Math.round(ancho), Math.round((c.H + 2 * s) * e)),
      x = l.getContext('2d');
    x.setTransform(e, 0, 0, e, s * e, s * e);
    pintaEn(x, c);
    return l;
  }

  /* ---------- PNG por franjas: no choca con el límite de tamaño de lienzo de los celulares ---------- */
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  const crc = (...b) => {
    let c = 0xffffffff;
    for (const a of b) for (let i = 0; i < a.length; i++) c = CRC[(c ^ a[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const u32 = (...v) => {
    const b = new Uint8Array(v.length * 4),
      d = new DataView(b.buffer);
    v.forEach((n, i) => d.setUint32(i * 4, n));
    return b;
  };
  const bytes = s => {
    const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255;
    return b;
  };
  async function porFranjas(c, o, multiplo, abre) {
    // dibuja la imagen por partes. abre(W, H, ppp) devuelve quien recibe cada franja de puntos
    const s = o.sangrado ? 3 : 0,
      W = Math.round(o.ancho || ((c.W + 2 * s) / 25.4) * o.ppp),
      e = W / (c.W + 2 * s),
      H = Math.round((c.H + 2 * s) * e),
      alto = Math.max(16, Math.min(512, Math.floor(6e6 / W / multiplo) * multiplo)),
      l = nuevoLienzo(W, Math.min(alto, H)),
      x = l.getContext('2d', { willReadFrequently: true }),
      recibe = await abre(W, H, o.ppp || W / ((c.W + 2 * s) / 25.4));
    for (let y = 0; y < H; y += alto) {
      const n = Math.min(alto, H - y);
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, W, alto);
      x.setTransform(e, 0, 0, e, s * e, s * e - y);
      pintaEn(x, c, [y / e - s - 1, (y + n) / e - s + 1]);
      await recibe(x.getImageData(0, 0, W, n).data, n);
      if (o.avance) o.avance(Math.min(1, (y + n) / H));
      await new Promise(r => setTimeout(r));
    }
  }
  async function aPNG(c, o) {
    // o: {ppp, ancho?, sangrado, avance}
    const P = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])],
      trozo = (n, d) => {
        const t = bytes(n);
        P.push(u32(d.length), t, d, u32(crc(t, d)));
      };
    let w, lee;
    await porFranjas(c, o, 1, (W, H, ppp) => {
      trozo('IHDR', new Uint8Array([...u32(W, H), 8, 2, 0, 0, 0]));
      const m = Math.round(ppp / 0.0254);
      trozo('pHYs', new Uint8Array([...u32(m, m), 1]));
      let ant = new Uint8Array(W * 3);
      const z = new CompressionStream('deflate');
      w = z.writable.getWriter();
      lee = (async () => {
        const r = z.readable.getReader();
        for (;;) {
          const { done, value } = await r.read();
          if (done) return;
          trozo('IDAT', value);
        }
      })();
      return (p, n) => {
        const f = new Uint8Array(n * (W * 3 + 1));
        let q = 0,
          k = 0;
        for (let j = 0; j < n; j++) {
          f[q++] = 2;
          const fila = new Uint8Array(W * 3);
          for (let i = 0, b = 0; i < W; i++, k += 4, b += 3) {
            fila[b] = p[k];
            fila[b + 1] = p[k + 1];
            fila[b + 2] = p[k + 2];
          }
          for (let b = 0; b < fila.length; b++) f[q++] = fila[b] - ant[b];
          ant = fila;
        }
        return w.write(f);
      };
    });
    await w.close();
    await lee;
    trozo('IEND', new Uint8Array(0));
    return new Blob(P, { type: 'image/png' });
  }

  /* ---------- JPG: el que piden los laboratorios de fotos ----------
     Codificador propio, también por franjas. Línea base de ITU-T T.81, sin submuestreo de color para que las líneas de color salgan nítidas. */
  const hexa = s => s.match(/../g).map(x => parseInt(x, 16)),
    JQ = [
      '100b0c0e0c0a100e0d0e1211101318281a181616183123251d283a333d3c3933383740485c4e404457453738506d51575f626768673e4d71797064785c656763',
      '1112121815182f1a1a2f6342384263' + '63'.repeat(49)
    ].map(hexa),
    RESTO = '262728292a',
    DC = '000102030405060708090a0b';
  const JH = [
    ['00010501010101010100000000000000', DC],
    [
      '0002010303020403050504040000017d',
      '01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25' +
        RESTO +
        '3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa'
    ],
    ['00030101010101010101010000000000', DC],
    [
      '00020102040403040705040400010277',
      '000102031104052131061241510761711322328108144291a1b1c109233352f0156272d10a162434e125f11718191a' +
        RESTO +
        '35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'
    ]
  ].map(p => p.map(hexa));
  const ZIG = (() => {
    const z = [];
    for (let s = 0; s < 15; s++)
      for (let i = 0; i <= s; i++) {
        const f = s % 2 ? i : s - i,
          c = s - f;
        if (f < 8 && c < 8) z.push(f * 8 + c);
      }
    return z;
  })();
  function codigosJ([n, v]) {
    const L = new Uint8Array(256),
      K = new Uint16Array(256);
    let c = 0,
      k = 0;
    for (let b = 0; b < 16; b++) {
      for (let i = 0; i < n[b]; i++, k++) {
        L[v[k]] = b + 1;
        K[v[k]] = c++;
      }
      c <<= 1;
    }
    return { L, K };
  }
  function codificaJPG(W, H, calidad, ppp) {
    const P = [],
      esc = calidad < 50 ? 5000 / calidad : 200 - 2 * calidad,
      q = JQ.map(t => t.map(v => Math.max(1, Math.min(255, Math.floor((v * esc + 50) / 100))))),
      aan = [1, 1.387039845, 1.306562965, 1.175875602, 1, 0.785694958, 0.5411961, 0.275899379],
      div = q.map(t => {
        const d = new Float32Array(64);
        ZIG.forEach((n, i) => {
          d[n] = 1 / (t[i] * aan[n >> 3] * aan[n & 7] * 8);
        });
        return d;
      }),
      h = JH.map(codigosJ),
      seg = (m, ...b) => {
        const d = b.flat();
        P.push(new Uint8Array([255, m, (d.length + 2) >> 8, (d.length + 2) & 255, ...d]));
      };
    P.push(new Uint8Array([255, 0xd8]));
    const de = Math.round(ppp);
    seg(0xe0, [74, 70, 73, 70, 0, 1, 1, 1, de >> 8, de & 255, de >> 8, de & 255, 0, 0]);
    seg(0xdb, 0, q[0], 1, q[1]);
    seg(0xc0, [8, H >> 8, H & 255, W >> 8, W & 255, 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1]);
    seg(0xc4, ...[0x00, 0x10, 0x01, 0x11].map((id, i) => [id, ...JH[i][0], ...JH[i][1]]));
    seg(0xda, [3, 1, 0x00, 2, 0x11, 3, 0x11, 0, 63, 0]);
    let S = new Uint8Array(1 << 16),
      n = 0,
      acu = 0,
      nb = 0;
    const byte = b => {
        if (n + 2 > S.length) {
          P.push(S.subarray(0, n));
          S = new Uint8Array(1 << 16);
          n = 0;
        }
        S[n++] = b;
        if (b === 255) S[n++] = 0;
      },
      bits = (v, l) => {
        acu = (acu << l) | v;
        nb += l;
        while (nb >= 8) {
          nb -= 8;
          byte((acu >> nb) & 255);
        }
        acu &= (1 << nb) - 1;
      };
    const C = [new Float32Array(64), new Float32Array(64), new Float32Array(64)],
      Z = new Int32Array(64),
      previo = [0, 0, 0],
      vale = v => {
        const a = v < 0 ? -v : v,
          l = 32 - Math.clz32(a);
        return [l, v < 0 ? v + (1 << l) - 1 : v];
      };
    const pasada = (b, o, k) => {
      // DCT de 8 puntos de Arai, Agui y Nakajima
      const a0 = b[o] + b[o + 7 * k],
        a7 = b[o] - b[o + 7 * k],
        a1 = b[o + k] + b[o + 6 * k],
        a6 = b[o + k] - b[o + 6 * k],
        a2 = b[o + 2 * k] + b[o + 5 * k],
        a5 = b[o + 2 * k] - b[o + 5 * k],
        a3 = b[o + 3 * k] + b[o + 4 * k],
        a4 = b[o + 3 * k] - b[o + 4 * k],
        e0 = a0 + a3,
        e3 = a0 - a3,
        e1 = a1 + a2,
        e2 = a1 - a2,
        z1 = (e2 + e3) * 0.707106781,
        p = a4 + a5,
        r = a6 + a7,
        z5 = (p - r) * 0.382683433,
        z2 = 0.5411961 * p + z5,
        z4 = 1.306562965 * r + z5,
        z3 = (a5 + a6) * 0.707106781,
        u = a7 + z3,
        w = a7 - z3;
      b[o] = e0 + e1;
      b[o + 4 * k] = e0 - e1;
      b[o + 2 * k] = e3 + z1;
      b[o + 6 * k] = e3 - z1;
      b[o + 5 * k] = w + z2;
      b[o + 3 * k] = w - z2;
      b[o + k] = u + z4;
      b[o + 7 * k] = u - z4;
    };
    const escribe = (c, dc, hay) => {
      const t = c ? 2 : 0,
        hd = h[t],
        ha = h[t + 1],
        [l, v] = vale(dc - previo[c]);
      previo[c] = dc;
      bits(hd.K[l], hd.L[l]);
      if (l) bits(v, l);
      let ceros = 0,
        fin = 63;
      if (!hay) fin = 0;
      else while (fin && !Z[fin]) fin--;
      for (let i = 1; i <= fin; i++) {
        if (!Z[i]) {
          ceros++;
          continue;
        }
        while (ceros > 15) {
          bits(ha.K[0xf0], ha.L[0xf0]);
          ceros -= 16;
        }
        const [m, w] = vale(Z[i]),
          s = ceros * 16 + m;
        bits(ha.K[s], ha.L[s]);
        bits(w, m);
        ceros = 0;
      }
      if (fin < 63) bits(ha.K[0], ha.L[0]);
    };
    return {
      franja(datos, alto) {
        const px = new Uint32Array(datos.buffer, datos.byteOffset, W * alto);
        for (let y = 0; y < alto; y += 8)
          for (let x = 0; x < W; x += 8) {
            const uno = px[y * W + x];
            let liso = true;
            for (let j = 0; j < 8 && liso; j++) {
              const f = Math.min(y + j, alto - 1) * W;
              for (let i = 0; i < 8; i++)
                if (px[f + Math.min(x + i, W - 1)] !== uno) {
                  liso = false;
                  break;
                }
            }
            if (liso) {
              const r = uno & 255,
                g = (uno >> 8) & 255,
                b = (uno >> 16) & 255;
              escribe(0, Math.round(((0.299 * r + 0.587 * g + 0.114 * b - 128) * 8) / q[0][0]), false);
              escribe(1, Math.round(((-0.168736 * r - 0.331264 * g + 0.5 * b) * 8) / q[1][0]), false);
              escribe(2, Math.round(((0.5 * r - 0.418688 * g - 0.081312 * b) * 8) / q[1][0]), false);
              continue;
            }
            for (let j = 0, k = 0; j < 8; j++) {
              const f = Math.min(y + j, alto - 1) * W;
              for (let i = 0; i < 8; i++, k++) {
                const v = px[f + Math.min(x + i, W - 1)],
                  r = v & 255,
                  g = (v >> 8) & 255,
                  b = (v >> 16) & 255;
                C[0][k] = 0.299 * r + 0.587 * g + 0.114 * b - 128;
                C[1][k] = -0.168736 * r - 0.331264 * g + 0.5 * b;
                C[2][k] = 0.5 * r - 0.418688 * g - 0.081312 * b;
              }
            }
            for (let c = 0; c < 3; c++) {
              const b = C[c],
                d = div[c ? 1 : 0];
              for (let i = 0; i < 8; i++) pasada(b, i * 8, 1);
              for (let i = 0; i < 8; i++) pasada(b, i, 8);
              for (let i = 0; i < 64; i++) {
                const m = ZIG[i];
                Z[i] = Math.round(b[m] * d[m]);
              }
              escribe(c, Z[0], true);
            }
          }
      },
      fin() {
        if (nb) bits((1 << (8 - nb)) - 1, 8 - nb);
        P.push(S.subarray(0, n), new Uint8Array([255, 0xd9]));
        return new Blob(P, { type: 'image/jpeg' });
      }
    };
  }
  async function aJPG(c, o) {
    let q;
    await porFranjas(c, o, 8, (W, H, ppp) => {
      q = codificaJPG(W, H, Math.round((o.calidad || 0.93) * 100), ppp);
      return (p, n) => q.franja(p, n);
    });
    return q.fin();
  } // o: {ppp o ancho, calidad, sangrado, avance}

  /* ---------- PDF ---------- */
  const PT = 72 / 25.4,
    op = d =>
      d.replace(/([MLCZ])([^MLCZ]*)/g, (_, c, a) =>
        c === 'Z' ? 'h\n' : a.trim() + (c === 'M' ? ' m\n' : c === 'L' ? ' l\n' : ' c\n')
      ),
    tinta = (h, o) =>
      rgb(h)
        .map(v => n3(v / 255))
        .join(' ') +
      ' ' +
      o +
      '\n';
  async function comprimir(b) {
    try {
      const s = new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'));
      return [new Uint8Array(await new Response(s).arrayBuffer()), '/Filter /FlateDecode '];
    } catch (e) {
      return [b, ''];
    }
  }
  function trazosPDF(c, R) {
    // R junta los recursos: fotos, degradados y opacidades
    const t = [];
    for (const g of c.grupos) {
      t.push('q\n');
      if (g.m) t.push(`${n3(g.m[0])} 0 0 ${n3(g.m[0])} ${n3(g.m[1])} ${n3(g.m[2])} cm\n`);
      if (g.clip) t.push(op(g.clip), 'W n\n');
      for (const i of g.items) {
        if (i.img) {
          let k = R.fotos.indexOf(i.img);
          if (k < 0) k = R.fotos.push(i.img) - 1;
          t.push('q\n', op(i.clip), 'W n\n', `${n3(i.w)} 0 0 ${n3(-i.h)} ${n3(i.x)} ${n3(i.y + i.h)} cm\n/F${k + 1} Do\nQ\n`);
          continue;
        }
        const aparte = i.o || i.a || i.g;
        if (aparte) t.push('q\n');
        if (i.a) {
          const k = Math.round(i.a * 1000);
          R.alfas.add(k);
          t.push(`/A${k} gs\n`);
        }
        if (i.o) t.push(`${n3(i.e || 1)} 0 0 ${n3(i.e || 1)} ${n3(i.o[0])} ${n3(i.o[1])} cm\n`);
        if (i.pu) {
          t.push(tinta(i.f, 'RG'), n3(i.w) + ' w\n');
          for (let k = 0; k < i.pu.length; k += 2)
            t.push(
              `${n2(i.pu[k])} ${n2(i.pu[k + 1])} m ${n2(i.pu[k])} ${n2(i.pu[k + 1])} l\n${k % 900 === 898 || k + 2 >= i.pu.length ? 'S\n' : ''}`
            );
        } else if (i.f && i.f.c) {
          const k = R.sombras.push(i.f);
          t.push('q\n', op(i.d), `W n\n/S${k} sh\nQ\n`);
          if (i.s) t.push(tinta(i.s, 'RG'), n3(i.w) + ' w\n', op(i.d), 'S\n');
        } else {
          if (i.f) t.push(tinta(i.f, 'rg'));
          if (i.s) t.push(tinta(i.s, 'RG'), n3(i.w) + ' w\n');
          if (i.g) t.push(`[${i.g.map(n3).join(' ')}] 0 d\n`);
          if (i.pt)
            for (let k = 0; k < i.pt.length; k += 3) {
              t.push(op(circulo(i.pt[k], i.pt[k + 1], i.pt[k + 2])));
              if (!i.a && k % 600 === 597 && k + 3 < i.pt.length) t.push('f\n');
            }
          else t.push(op(i.d));
          t.push(i.f && i.s ? (i.eo ? 'B*' : 'B') : i.f ? (i.eo ? 'f*' : 'f') : 'S', '\n');
        }
        if (aparte) t.push('Q\n');
      }
      t.push('Q\n');
    }
    return t.join('');
  }
  const textoPDF = t =>
    '<FEFF' +
    [...t]
      .flatMap(x => (x.length > 1 ? [x.charCodeAt(0), x.charCodeAt(1)] : [x.charCodeAt(0)]))
      .map(n => n.toString(16).padStart(4, '0'))
      .join('')
      .toUpperCase() +
    '>';
  const formula = c => {
    const f = [];
    for (let i = 0; i < c.length - 1; i++)
      f.push(
        `<< /FunctionType 2 /Domain [0 1] /C0 [${rgb(c[i][1])
          .map(v => n3(v / 255))
          .join(' ')}] /C1 [${rgb(c[i + 1][1])
          .map(v => n3(v / 255))
          .join(' ')}] /N 1 >>`
      );
    return f.length === 1
      ? f[0]
      : `<< /FunctionType 3 /Domain [0 1] /Functions [${f.join(' ')}] /Bounds [${c
          .slice(1, -1)
          .map(q => n3(q[0]))
          .join(' ')}] /Encode [${f.map(() => '0 1').join(' ')}] >>`;
  };
  // hojas: [{w, h en pt, ops, corte:[x0,y0,x1,y1], sangre:[...]}]; formas: contenidos que se repiten
  async function armaPDF(hojas, R, formas, titulo) {
    const O = [],
      nuevo = (...p) => O.push(p),
      now = new Date(),
      p2 = x => String(x).padStart(2, '0'),
      caja = a => '[' + a.map(n3).join(' ') + ']';
    const rec = 3,
      f0 = 5,
      s0 = f0 + R.fotos.length,
      x0 = s0 + R.sombras.length,
      h0 = x0 + formas.length;
    nuevo('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>');
    nuevo(`<< /Type /Pages /Kids [${hojas.map((_, i) => `${h0 + 2 * i} 0 R`).join(' ')}] /Count ${hojas.length} >>`);
    nuevo(
      `<< /ProcSet [/PDF /ImageC] /XObject << ${R.fotos.map((_, i) => `/F${i + 1} ${f0 + i} 0 R`).join(' ')} ${formas.map((_, i) => `/X${i + 1} ${x0 + i} 0 R`).join(' ')} >> /Shading << ${R.sombras.map((_, i) => `/S${i + 1} ${s0 + i} 0 R`).join(' ')} >> /ExtGState << ${[...R.alfas].map(a => `/A${a} << /ca ${a / 1000} /CA ${a / 1000} >>`).join(' ')} >> >>`
    );
    nuevo(
      `<< /Title ${textoPDF(titulo || 'First Sky')} /Creator (First Sky) /CreationDate (D:${now.getUTCFullYear()}${p2(now.getUTCMonth() + 1)}${p2(now.getUTCDate())}${p2(now.getUTCHours())}${p2(now.getUTCMinutes())}${p2(now.getUTCSeconds())}Z) >>`
    );
    for (const f of R.fotos)
      nuevo(
        `<< /Type /XObject /Subtype /Image /Width ${f.pw} /Height ${f.ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${f.jpg.length} >>\nstream\n`,
        f.jpg,
        '\nendstream'
      );
    for (const s of R.sombras)
      nuevo(
        `<< /ShadingType ${s.g === 'r' ? 3 : 2} /ColorSpace /DeviceRGB /Coords ${s.g === 'r' ? caja([s.cx, s.cy, 0, s.cx, s.cy, s.r]) : caja([s.x0, s.y0, s.x1, s.y1])} /Function ${formula(s.c)} /Extend [true true] >>`
      );
    for (const x of formas) {
      const [b, fil] = await comprimir(bytes(x.ops));
      nuevo(
        `<< /Type /XObject /Subtype /Form /BBox ${caja(x.caja)} /Resources ${rec} 0 R ${fil}/Length ${b.length} >>\nstream\n`,
        b,
        '\nendstream'
      );
    }
    for (const [i, h] of hojas.entries()) {
      const [b, fil] = await comprimir(bytes(h.ops)),
        todo = [0, 0, h.w, h.h];
      nuevo(
        `<< /Type /Page /Parent 2 0 R /MediaBox ${caja(todo)} /BleedBox ${caja(h.sangre || todo)} /TrimBox ${caja(h.corte || todo)} /Contents ${h0 + 2 * i + 1} 0 R /Resources ${rec} 0 R >>`
      );
      nuevo(`<< ${fil}/Length ${b.length} >>\nstream\n`, b, '\nendstream');
    }
    const partes = [bytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')],
      pos = [];
    let n = partes[0].length;
    const echa = z => {
      const q = typeof z === 'string' ? bytes(z) : z;
      partes.push(q);
      n += q.length;
    };
    O.forEach((x, i) => {
      pos.push(n);
      echa(`${i + 1} 0 obj\n`);
      x.forEach(echa);
      echa('\nendobj\n');
    });
    const xr = n;
    echa(
      `xref\n0 ${O.length + 1}\n0000000000 65535 f \n` +
        pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') +
        `trailer\n<< /Size ${O.length + 1} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${xr}\n%%EOF\n`
    );
    return new Blob(partes, { type: 'application/pdf' });
  }
  const recursos = () => ({ fotos: [], sombras: [], alfas: new Set() });
  const lineaPDF = (x0, y0, x1, y1) => `${n3(x0)} ${n3(y0)} m ${n3(x1)} ${n3(y1)} l S\n`;
  async function aPDF(cs, o = {}) {
    // uno o varios carteles, uno por hoja. o: {sangrado, marcas, titulo, letrero(texto, tam) -> trazo}
    const R = recursos(),
      hojas = [];
    for (const c of [].concat(cs)) {
      const s = o.sangrado ? 3 : 0,
        m = o.marcas ? 11 : 0,
        t = s + m,
        W = (c.W + 2 * t) * PT,
        H = (c.H + 2 * t) * PT;
      let ops = `q\n${n3(PT)} 0 0 ${n3(-PT)} ${n3(t * PT)} ${n3(H - t * PT)} cm\n1 J 1 j\n`;
      ops += (m ? `q\n${-s} ${-s} ${n3(c.W + 2 * s)} ${n3(c.H + 2 * s)} re W n\n` : '') + trazosPDF(c, R) + (m ? 'Q\n' : '');
      if (m) {
        ops += '0 J 0 0 0 RG .1 w\n';
        const a = s + 1,
          b = s + 7;
        for (const x of [0, c.W]) ops += lineaPDF(x, -b, x, -a) + lineaPDF(x, c.H + a, x, c.H + b);
        for (const y of [0, c.H]) ops += lineaPDF(-b, y, -a, y) + lineaPDF(c.W + a, y, c.W + b, y);
        if (o.letrero) {
          const l = o.letrero(2.6);
          ops += `q 1 0 0 1 ${n3(c.W / 2 - l.w / 2)} ${n3(c.H + s + 5.4)} cm 0 0 0 rg\n${op(l.d)}f\nQ\n`;
        }
      }
      const k = t * PT,
        q = m * PT;
      hojas.push({ w: W, h: H, ops: ops + 'Q\n', corte: [k, k, W - k, H - k], sangre: [q, q, W - q, H - q] });
    }
    return armaPDF(hojas, R, [], o.titulo);
  }
  async function aMosaico(c, o) {
    // el cartel repartido en hojas chicas para armarlo en casa. o: {hoja:[w,h], margen, traslape, titulo, rotulo(texto, tam)}
    const plan = mosaico(c, o),
      { w, h, columnas, filas, util, margen: m, traslape: t } = plan,
      R = recursos(),
      forma = { ops: '1 J 1 j\n' + trazosPDF(c, R), caja: [0, 0, c.W, c.H] },
      hojas = [];
    for (let f = 0; f < filas; f++)
      for (let k = 0; k < columnas; k++) {
        const x = k * (util[0] - t),
          y = f * (util[1] - t),
          an = Math.min(util[0], c.W - x),
          al = Math.min(util[1], c.H - y);
        let ops = `q\n${n3(PT)} 0 0 ${n3(-PT)} 0 ${n3(h * PT)} cm\nq\n${n3(m)} ${n3(m)} ${n3(an)} ${n3(al)} re W n\n1 0 0 1 ${n3(m - x)} ${n3(m - y)} cm\n/X1 Do\nQ\n0 J .45 .45 .45 RG .1 w\n`;
        for (const a of [m, m + an]) ops += lineaPDF(a, m - 5, a, m - 1) + lineaPDF(a, m + al + 1, a, m + al + 5);
        for (const a of [m, m + al]) ops += lineaPDF(m - 5, a, m - 1, a) + lineaPDF(m + an + 1, a, m + an + 5, a);
        if (o.rotulo) {
          const l = o.rotulo(plan.nombre(f, k), 2.7);
          ops += `q 1 0 0 1 ${n3(w / 2 - l.w / 2)} ${n3(Math.min(h - 2.4, m + al + 5.2))} cm .3 .3 .3 rg\n${op(l.d)}f\nQ\n`;
        }
        hojas.push({ w: w * PT, h: h * PT, ops: ops + 'Q\n' });
      }
    return armaPDF(hojas, R, [forma], o.titulo);
  }
  function mosaico(c, o) {
    // elige la orientación que gasta menos hojas
    const margen = o.margen ?? 9,
      t = o.traslape ?? 8,
      prueba = ([w, h]) => {
        const u = [w - 2 * margen, h - 2 * margen],
          n = (L, a) => Math.max(1, Math.ceil((L - t) / (a - t) - 1e-6));
        return { w, h, util: u, columnas: n(c.W, u[0]), filas: n(c.H, u[1]), margen, traslape: t };
      };
    const [a, b] = o.hoja,
      p = [prueba([a, b]), prueba([b, a])].sort((x, y) => x.columnas * x.filas - y.columnas * y.filas)[0];
    p.hojas = p.columnas * p.filas;
    p.nombre = (f, k) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[f] + (k + 1);
    return p;
  }

  /* ---------- DXF (R12) para grabado: capas con contornos en milímetros ---------- */
  function aDXF(capas, alto) {
    // capas: [{nombre, color, items}]
    const L = [
      '0',
      'SECTION',
      '2',
      'HEADER',
      '9',
      '$ACADVER',
      '1',
      'AC1009',
      '9',
      '$INSUNITS',
      '70',
      '4',
      '0',
      'ENDSEC',
      '0',
      'SECTION',
      '2',
      'TABLES',
      '0',
      'TABLE',
      '2',
      'LTYPE',
      '70',
      '1',
      '0',
      'LTYPE',
      '2',
      'CONTINUOUS',
      '70',
      '0',
      '3',
      'Solid line',
      '72',
      '65',
      '73',
      '0',
      '40',
      '0.0',
      '0',
      'ENDTAB',
      '0',
      'TABLE',
      '2',
      'LAYER',
      '70',
      String(capas.length)
    ];
    for (const c of capas) L.push('0', 'LAYER', '2', c.nombre, '70', '0', '62', String(c.color), '6', 'CONTINUOUS');
    L.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');
    const N = x => x.toFixed(4);
    for (const c of capas)
      for (const i of c.items) {
        const [ox, oy] = i.o || [0, 0],
          e = i.e || 1;
        if (i.pt) {
          for (let k = 0; k < i.pt.length; k += 3)
            L.push(
              '0',
              'CIRCLE',
              '8',
              c.nombre,
              '10',
              N(i.pt[k]),
              '20',
              N(alto - i.pt[k + 1]),
              '30',
              '0.0',
              '40',
              N(i.pt[k + 2])
            );
          continue;
        }
        for (const s of T.aplanar(i.d, 0.004)) {
          let p = s.p;
          if (s.cierra && p.length > 2 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1e-4)
            p = p.slice(0, -1);
          if (p.length < 2) continue;
          L.push('0', 'POLYLINE', '8', c.nombre, '66', '1', '10', '0.0', '20', '0.0', '30', '0.0', '70', s.cierra ? '1' : '0');
          for (const [x, y] of p)
            L.push('0', 'VERTEX', '8', c.nombre, '10', N(ox + x * e), '20', N(alto - oy - y * e), '30', '0.0');
          L.push('0', 'SEQEND', '8', c.nombre);
        }
      }
    L.push('0', 'ENDSEC', '0', 'EOF');
    return L.join('\r\n') + '\r\n';
  }

  const Salida = { aSVG, grupoSVG, itemSVG, pintaEn, aLienzo, aPNG, aJPG, aPDF, aMosaico, mosaico, aDXF };
  raiz.Salida = Salida;
  if (nodo) module.exports = Salida;
})(typeof self !== 'undefined' ? self : globalThis);
