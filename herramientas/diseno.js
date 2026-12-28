/* First Sky · convierte un diseño hecho en el editor en una entrada para la lista DISENOS de disenos.js.
   Acepta el código de Guardar > Copiar código o el archivo de Guardar > Guardar en archivo:
     npm run design -- PC2.xxxx
     npm run design -- mi-cartel.json */
const fs = require('fs'),
  zlib = require('zlib'),
  { PALETAS, BASE, ESTILO, completar } = require('../disenos.js'),
  { LETRAS } = require('../letras.js');

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function abrir(entrada) {
  const m = /PC2\.([\w-]+)/.exec(entrada);
  if (m) return completar(JSON.parse(zlib.inflateRawSync(Buffer.from(m[1], 'base64url'))));
  const j = JSON.parse(fs.readFileSync(entrada, 'utf8'));
  return completar(j.d || j);
}

// un diseño solo guarda lo que cambia el aspecto y es distinto del punto de partida
function convertir(d) {
  const v = {},
    avisos = [],
    propia = !PALETAS[d.paleta] || !igual(PALETAS[d.paleta][1], d.colores);
  if (d.dos.on) v.dos = d.dos.acomodo;
  if (propia) v.colores = d.colores;
  for (const k of ESTILO) if (!igual(d[k], BASE[k])) v[k] = d[k];
  for (const k of ['letraTitulo', 'letraNombres', 'letraTexto'])
    if (v[k] && !LETRAS[v[k]]) avisos.push(`${k} uses a typeface that is not in First Sky: ${v[k]}`);
  if (Object.keys(d.pos).length) avisos.push('Things moved by hand are left out, because each design places its own blocks.');
  return { paleta: PALETAS[d.paleta] ? d.paleta : 'ciruela', v, avisos };
}

/* ---------- escribir la entrada como en disenos.js ---------- */
const AYUDAS = { capas: 'C', tipo: 't' }, // disenos.js las usa para escribir solo lo que cambia
  soloCambios = (a, b) => Object.fromEntries(Object.entries(a).filter(([k, x]) => !igual(x, b[k])));
function js(v) {
  if (Array.isArray(v)) return `[${v.map(js).join(', ')}]`;
  if (v && typeof v === 'object') return `{ ${Object.entries(v).map(par).join(', ')} }`;
  return typeof v === 'string' ? `'${v.replace(/[\\']/g, '\\$&')}'` : String(v);
}
const par = ([k, x]) => `${/^[a-z_$][\w$]*$/i.test(k) ? k : js(k)}: ${js(x)}`;
function escribir({ paleta, v }, id = 'my-design', nombre = 'Mi diseño', grupo = 'Clásicos') {
  const renglones = Object.entries(v).map(([k, x]) =>
    AYUDAS[k] ? `...${AYUDAS[k]}(${js(soloCambios(x, BASE[k]))})` : par([k, x])
  );
  return `[\n  ${[id, nombre, grupo, paleta].map(js).join(',\n  ')},\n  {\n    ${renglones.join(',\n    ')}\n  }\n]`;
}

module.exports = { abrir, convertir, escribir };

if (require.main === module) {
  const entrada = process.argv.slice(2).join(' ').trim();
  if (!entrada) {
    console.error('Usage: npm run design -- <code from Save > Copy code, or a file from Save > Save to file>');
    process.exit(1);
  }
  let q;
  try {
    q = convertir(abrir(entrada));
  } catch (e) {
    console.error('That is not a First Sky code or file: ' + e.message);
    process.exit(1);
  }
  console.log(escribir(q));
  console.error(
    '\nPaste it into DISENOS, in disenos.js. Change its id and its name, and add the name in English to textos-en.json.'
  );
  for (const t of q.avisos) console.error('Note: ' + t);
}
