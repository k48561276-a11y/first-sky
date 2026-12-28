"""First Sky: valores de referencia para las pruebas, calculados con programas ajenos a este.

    pip install -r herramientas/requisitos.txt
    python3 herramientas/referencias.py

Escribe pruebas/referencias.json con 160 momentos al azar entre 1935 y 2045 en ocho ciudades:
- la hora local se convierte a UTC con la base de zonas horarias de IANA (zoneinfo);
- el Sol, la Luna, los planetas, las salidas, las puestas, las fases y el signo salen de la efeméride DE421 de NASA JPL, con Skyfield;
- las estrellas, de Astropy con los modelos de precesión y nutación de la IAU.
Todo va sin refracción, igual que en el editor, salvo las salidas y puestas, que usan los 34' de costumbre.
"""
import csv
import datetime as dt
import json
import pathlib
import random
import warnings
from zoneinfo import ZoneInfo

import astropy.units as u
import numpy as np
from astropy.coordinates import AltAz, EarthLocation, SkyCoord
from astropy.time import Time
from astropy.utils import iers
from skyfield import almanac
from skyfield.api import Loader, wgs84
from skyfield.framelib import ecliptic_frame
from skyfield_data import get_skyfield_data_path

warnings.filterwarnings('ignore')
iers.conf.auto_download = False
iers.conf.iers_degraded_accuracy = 'ignore'
RAIZ = pathlib.Path(__file__).resolve().parent.parent

CIUDADES = [
    ('Ciudad de México', 19.4326, -99.1332, 'America/Mexico_City'), ('Tijuana', 32.5149, -117.0382, 'America/Tijuana'),
    ('Madrid', 40.4168, -3.7038, 'Europe/Madrid'), ('Buenos Aires', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'),
    ('Tokio', 35.6895, 139.6917, 'Asia/Tokyo'), ('Quito', -0.1807, -78.4678, 'America/Guayaquil'),
    ('Múrmansk', 68.9585, 33.0827, 'Europe/Moscow'), ('Sídney', -33.8688, 151.2093, 'Australia/Sydney'),
]
ASTROS = {'Sun': 'sun', 'Moon': 'moon', 'Mercury': 'mercury', 'Venus': 'venus', 'Mars': 'mars', 'Jupiter': 'jupiter barycenter',
          'Saturn': 'saturn barycenter', 'Uranus': 'uranus barycenter', 'Neptune': 'neptune barycenter'}
SIGNOS = 'Ari Tau Gem Cnc Leo Vir Lib Sco Sgr Cap Aqr Psc'.split()
# brillantes de todo el cielo, más 61 Cygni, la que más se mueve de las que se ven a simple vista
ESTRELLAS = [32349, 30438, 69673, 91262, 24608, 24436, 37279, 27989, 7588, 97649, 21421, 65474, 80763, 11767, 113368, 102098, 60718, 104214]

cargador = Loader(get_skyfield_data_path())
escala = cargador.timescale(builtin=True)
jpl = cargador('de421.bsp')
tierra = jpl['earth']


def tiempo(d):
    """Antes de 1972 no había UTC con segundos intercalares: la hora civil seguía al giro de la Tierra (UT1)."""
    return escala.from_datetime(d) if d.year >= 1972 else escala.ut1_jd(2440587.5 + d.timestamp() / 86400)


def segundos(t):
    """Momento de Skyfield a segundos UTC desde 1970."""
    return round(t.utc_datetime().timestamp()) if t.utc.year >= 1972 else round((t.ut1 - 2440587.5) * 86400)


def primera(busca, observador, astro, a, b, **mas):
    t, si = busca(observador, jpl[astro], a, b, **mas)
    return next((segundos(x) for x, ok in zip(t, si) if ok), None)


def estrellas(d, lat, lon, catalogo):
    c = lambda k: np.array([float(catalogo[h][k] or 0) for h in ESTRELLAS])
    t = Time(d.replace(tzinfo=None))
    q = SkyCoord(c('ra') * u.deg, c('dec') * u.deg, pm_ra_cosdec=c('pmra') * u.mas / u.yr, pm_dec=c('pmdec') * u.mas / u.yr,
                 distance=1 * u.kpc, obstime=Time('J1991.25'), frame='icrs').apply_space_motion(t)
    a = SkyCoord(q.ra, q.dec).transform_to(AltAz(obstime=t, location=EarthLocation(lat=lat * u.deg, lon=lon * u.deg), pressure=0 * u.hPa))
    return [[round(float(x), 4), round(float(y), 4)] for x, y in zip(a.alt.deg, a.az.deg)]


def momento(i, azar, catalogo):
    nombre, lat, lon, zona = CIUDADES[i % len(CIUDADES)]
    local = dt.datetime(1935, 1, 1) + dt.timedelta(minutes=azar.randrange(110 * 365 * 1440))
    z, utc = ZoneInfo(zona), dt.timezone.utc
    d = local.replace(tzinfo=z).astimezone(utc)
    t, ob = tiempo(d), tierra + wgs84.latlon(lat, lon)
    cuerpos = {}
    for clave, astro in ASTROS.items():
        p = ob.at(t).observe(jpl[astro]).apparent()
        alt, az, _ = p.altaz()
        cuerpos[clave] = [round(alt.degrees, 4), round(az.degrees, 4), None if clave == 'Sun' else round(float(p.fraction_illuminated(jpl['sun'])), 4)]
    dia = [tiempo(dt.datetime.combine(local.date() + dt.timedelta(days=n), dt.time(), z).astimezone(utc)) for n in (0, 1)]
    sale, pone = almanac.find_risings, almanac.find_settings
    tf, cuartos = almanac.find_discrete(t, escala.tt_jd(t.tt + 32), almanac.moon_phases(jpl))
    lon_sol = tierra.at(t).observe(jpl['sun']).apparent().frame_latlon(ecliptic_frame)[1].degrees
    return dict(
        ciudad=nombre, lat=lat, lon=lon, zona=zona, fecha=local.strftime('%Y-%m-%d'), hora=local.strftime('%H:%M'), utc=round(d.timestamp()), cuerpos=cuerpos,
        sol=[primera(sale, ob, 'sun', *dia), primera(pone, ob, 'sun', *dia)], luna=[primera(sale, ob, 'moon', *dia), primera(pone, ob, 'moon', *dia)],
        civil=[primera(sale, ob, 'sun', *dia, horizon_degrees=-6), primera(pone, ob, 'sun', *dia, horizon_degrees=-6)],
        fases=[[int(c), segundos(x)] for x, c in list(zip(tf, cuartos))[:4]], signo=SIGNOS[int(lon_sol // 30)],
        estrellas=estrellas(d, lat, lon, catalogo) if d.year >= 1973 else None)


def principal():
    with open(RAIZ / 'datos' / 'estrellas.csv', encoding='utf-8') as f:
        catalogo = {int(r['hip']): r for r in csv.DictReader(f)}
    azar = random.Random(2004)
    M = [momento(i, azar, catalogo) for i in range(160)]
    renglones = ',\n'.join(json.dumps(m, ensure_ascii=False, separators=(',', ':')) for m in M)
    (RAIZ / 'pruebas' / 'referencias.json').write_text(f'{{"hip":{json.dumps(ESTRELLAS)},"momentos":[\n{renglones}\n]}}\n', encoding='utf-8')
    print(len(M), 'momentos;', sum(m['estrellas'] is not None for m in M) * len(ESTRELLAS), 'posiciones de estrellas')


if __name__ == '__main__':
    principal()
