"""Convierte los datos abiertos (fuentes/ y ref/) en lo que lee la web (datos/).

    .venv/bin/python herramientas/prepara.py cosas     # edificios, árboles, calles, mobiliario (primero: los demás lo leen)
    seq 0 3 | xargs -P 3 -I{} .venv/bin/python herramientas/prepara.py suelo {} && .venv/bin/python herramientas/prepara.py suelo   # qué es cada metro de suelo y por dónde no se pasa
    .venv/bin/python herramientas/prepara.py luz       # sombras, claridad y farolas

`suelo` y `luz` no dependen entre sí: se pueden lanzar a la vez. Sistema local: metros, x al este, z al sur, origen en el reloj de sol.
"""
import json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pyproj import Transformer
from scipy import ndimage as nd
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, unary_union

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X0, Y0, W, H = 352900, 4610150, 1200, 2000            # recuadro del relieve de 5 m (UTM 30N)
OX, OY = X0 + 604, Y0 + 861                           # reloj de sol
IZQ, NORTE = X0 - OX, OY - (Y0 + H)                   # esquina noroeste en coordenadas locales
_T = Transformer.from_crs(4326, 25830, always_xy=True)
SOL = {'dia': (222, 46), 'tarde': (269, 9)}           # acimut y altura de un día de abril; los mismos que js/horas.js
AZAR = random.Random(82)


def loc(q):
    x, y = _T.transform(q['lon'], q['lat']); return x - OX, OY - y


def carga():
    out = []
    for e in json.load(open(f'{RAIZ}/fuentes/osm.json'))['elements']:
        t = e.get('tags')
        if not t: continue
        if e['type'] == 'node': out.append((e['id'], t, Point(loc(e)))); continue
        if e['type'] == 'relation':
            seg = [LineString([loc(q) for q in m['geometry'] if q]) for m in e.get('members', []) if m.get('role') == 'outer' and len([q for q in m.get('geometry') or [] if q]) > 1]
            hue = [LineString([loc(q) for q in m['geometry'] if q]) for m in e.get('members', []) if m.get('role') == 'inner' and len([q for q in m.get('geometry') or [] if q]) > 1]
            if seg:
                h = unary_union(list(polygonize(unary_union(hue)))) if hue else Polygon()
                for g in polygonize(unary_union(seg)):
                    g = g.difference(h); out += [(e['id'], t, p) for p in (g.geoms if g.geom_type == 'MultiPolygon' else [g])]
            continue
        p = [loc(q) for q in e['geometry'] if q]
        if len(p) < 2: continue
        area = p[0] == p[-1] and len(p) > 3 and (t.get('area') == 'yes' or 'highway' not in t) and t.get('barrier') is None
        g = Polygon(p) if area else LineString(p)
        if area and not g.is_valid: g = max(shapely.get_parts(g.buffer(0)), key=lambda q: q.area, default=None)
        if g is not None and not g.is_empty: out.append((e['id'], t, g))
    return out


def relieve():
    return np.loadtxt(f'{RAIZ}/fuentes/mdt05.asc', skiprows=5).astype(np.float32)

def allana(o):
    """Las pistas y el campo del estadio, planos; el resto, como lo mide el IGN. Se guarda para los demás pasos."""
    z = relieve(); xs, zs = np.meshgrid(np.arange(240) * 5 + 2.5 + IZQ, np.arange(400) * 5 + 2.5 + NORTE)
    for i, t, g in o:
        if g.geom_type == 'Polygon' and ((t.get('leisure') == 'pitch' and g.area > 300) or t.get('leisure') == 'stadium'):
            g = g.buffer(-12 if t['leisure'] == 'stadium' else 4); m = shapely.contains_xy(g, xs, zs)
            if m.any(): z[m] = np.median(z[m])
    np.save(f'{RAIZ}/ref/z.npy', z)


_Z = None
def suelo(x, z):
    """Altura del suelo, con los mismos triángulos que dibuja js/terreno.js."""
    global _Z
    if _Z is None: _Z = np.load(f'{RAIZ}/ref/z.npy') - 700
    fx, fy = (np.asarray(x) - IZQ) / 5 - .5, (np.asarray(z) - NORTE) / 5 - .5
    i, j = np.clip(np.floor(fy).astype(int), 0, 398), np.clip(np.floor(fx).astype(int), 0, 238); a, b = np.clip(fx - j, 0, 1), np.clip(fy - i, 0, 1)
    p, q, r, s = _Z[i, j], _Z[i, j+1], _Z[i+1, j], _Z[i+1, j+1]
    return np.where(a + b < 1, p + (q - p) * a + (r - p) * b, s + (r - s) * (1 - a) + (q - s) * (1 - b))


MARCO = box(IZQ, NORTE, IZQ + W, NORTE + H)
ANCHO = {'motorway': 11, 'trunk': 10.5, 'primary': 10, 'secondary': 9.5, 'tertiary': 10, 'residential': 9.5, 'living_street': 6, 'service': 5, 'unclassified': 8, 'motorway_link': 6, 'trunk_link': 6, 'tertiary_link': 6}
def ancho(t):
    a = ANCHO[t['highway']]; n = int(t.get('lanes', 0) or 0)
    if t['highway'] in ('motorway', 'trunk', 'primary', 'secondary') and n: a = n * 3.4 + 1.2
    elif t['highway'] in ('tertiary', 'residential') and t.get('oneway') == 'yes': a = max(n, 1) * 3.3 + 3.6
    return a

def calles(o): return [(i, t, g) for i, t, g in o if t.get('highway') in ANCHO and g.geom_type == 'LineString' and 'tunnel' not in t and g.intersects(MARCO)]
TIERRA = ('fine_gravel', 'gravel', 'compacted', 'ground', 'unpaved', 'dirt', 'earth')
def sendas(o): return [(i, t, g) for i, t, g in o if t.get('highway') in ('footway', 'path', 'track', 'cycleway', 'pedestrian', 'steps') and g.intersects(MARCO)]
def de_tierra(t): return t.get('surface') in TIERRA or (t['highway'] in ('path', 'track') and 'surface' not in t)


# ------------------------------------------------------------------ cosas
SIN_PLANTAS = {26947304: 10, 60414853: 9, 250742480: 9, 1026872454: 21, 254363326: 7, 330367896: 11, 413120928: 10, 447433278: 13, 86721134: 5, 506125884: 9, 778495818: 7, 778495819: 7,
               845072053: 6, 859571966: 8, 1026872443: 7, 1026872444: 4, 1026872448: 10, 1026872457: 8, 946122226: 5, 1462077071: 7, 60854690: 24}
ZIGZAG = LineString([(-128, 377), (8, 470), (156, 561)])                 # el bloque quebrado de C/ Eusebio González Suárez

def altura(t, i, area):
    """(suelo de la pieza, altura, plantas)"""
    n = lambda k: float(str(t[k]).split()[0].replace(',', '.')) if k in t else None
    pl, mn = n('building:levels'), n('min_height') or (n('building:min_level') or 0) * 3
    if n('height'): h = n('height'); return mn, h, max(1, round((h - 1) / 3))
    if i in SIN_PLANTAS: h = SIN_PLANTAS[i]; return mn, h, max(1, round(h / 3.4))
    if pl: return mn, pl * 3 + .7, int(pl)
    b = t.get('building')
    if b in ('carport', 'roof'): return 0, 3.1, 0
    if b in ('terrace', 'house', 'residential'): return 0, 6.7, 2
    return 0, (3.5 if area < 60 else 6.7), (1 if area < 60 else 2)


def tejado(g, vuelo=.45):
    """Faldones para un contorno cualquiera: triángulos (x, z, altura sobre el alero)."""
    g = g.buffer(vuelo, join_style='mitre', mitre_limit=2); d = 0
    while d < 6 and not g.buffer(-(d + .5)).is_empty: d += .5
    anillos = [g.buffer(-k * d / 3, join_style='mitre') for k in range(1, 3)]; tri, resto = [], g
    for a in anillos + [None]:
        zona = resto if a is None else resto.difference(a)
        for p in shapely.get_parts(zona):
            if p.geom_type != 'Polygon' or p.area < .05: continue
            for t in shapely.get_parts(shapely.constrained_delaunay_triangles(p)):
                c = list(shapely.geometry.polygon.orient(t, -1).exterior.coords)[:3]
                tri += [(x, z, min(d, g.exterior.distance(Point(x, z))) * .42) for x, z in c]
        resto = a
        if a is None or a.is_empty: break
    return tri


def cosas():
    o = carga(); allana(o); dentro = lambda g: MARCO.buffer(-8).contains(g.representative_point())
    orto = Image.open(f'{RAIZ}/ref/orto.jpg'); chica = np.asarray(orto.resize((W, H), Image.BOX)).astype(np.float32)
    def color(g):
        m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon([(x - IZQ, z - NORTE) for x, z in g.buffer(-.8).exterior.coords] if g.buffer(-.8).geom_type == 'Polygon' and not g.buffer(-.8).is_empty else [(x - IZQ, z - NORTE) for x, z in g.exterior.coords], fill=1)
        b = [int(v) for v in g.bounds]; s = np.s_[max(0, b[1] - int(NORTE)):b[3] - int(NORTE) + 1, max(0, b[0] - int(IZQ)):b[2] - int(IZQ) + 1]; q = chica[s][np.asarray(m)[s] > 0]
        return np.median(q[q.sum(1) >= np.percentile(q.sum(1), 40)], 0) if len(q) else np.array([150, 145, 140])

    # --- edificios
    base = [(i, t, g) for i, t, g in o if 'building' in t and g.geom_type == 'Polygon' and dentro(g) and g.area > 6 and 'stadium' not in (t.get('leisure'), t['building'])]
    partes = [(i, t, g) for i, t, g in o if 'building:part' in t and 'building' not in t and g.geom_type == 'Polygon' and dentro(g) and g.area > 4]
    tiendas = [g for i, t, g in o if g.geom_type == 'Point' and ('shop' in t or t.get('amenity') in ('restaurant', 'cafe', 'bar', 'pub', 'bank', 'pharmacy', 'fast_food', 'post_office', 'dentist', 'clinic', 'doctors'))]
    arbol_t = STRtree(tiendas); arbol_p = STRtree([g for *_, g in partes]); edificios, solidos = [], []
    for i, t, g in base:
        mias = [partes[k] for k in arbol_p.query(g) if partes[k][2].representative_point().within(g)]
        piezas = [(pi, {**pt, '_p': 1}, pg) for pi, pt, pg in mias]
        resto = g.difference(unary_union([p[2].buffer(.05) for p in mias])) if mias else g
        piezas += [(i, t, p) for p in shapely.get_parts(resto) if p.geom_type == 'Polygon' and p.area > (12 if mias else 0) and not p.buffer(-.6).is_empty]
        cg, area = color(g), g.area; tipo = t.get('building'); vivienda = tipo in ('yes', 'apartments', 'residential') and 'amenity' not in t and 'leisure' not in t and 'shop' not in t and 'office' not in t and 'name' not in t
        naranja = cg[0] - cg[2] > 34 and cg[0] > cg[1] * 1.1
        plantas_max = max(altura(pt, pi, pg.area)[2] for pi, pt, pg in piezas); r = random.Random(i)
        if g.intersection(ZIGZAG.buffer(30)).area > .5 * area and area > 1500: estilo = 'zigzag'
        elif tipo in ('terrace', 'house') or (tipo in ('residential', 'yes') and vivienda and plantas_max <= 3 and naranja): estilo = 'adosado'
        elif vivienda and plantas_max >= 4: estilo = r.choice(['ladrillo', 'ladrillo', 'ladrillo', 'ocre', 'ocre', 'claro'])
        elif i in (26947304, 859571966, 1462077071) or tipo in ('commercial', 'retail', 'industrial', 'construction'): estilo = 'nave'
        elif area < 60: estilo = 'liso'
        elif i in (60854690, 330367896, 254363326): estilo = 'moderno'
        else: estilo = 'publico'
        for pi, pt, pg in piezas:
            mn, h, n = altura(pt, pi, pg.area)
            if h - mn < .4: continue
            pg = shapely.geometry.polygon.orient(pg.simplify(.12), 1); c = list(pg.exterior.coords)[:-1]
            if len(c) < 3: continue
            b = np.array(c if mn == 0 else list(g.exterior.coords)); alt = suelo(b[:, 0], b[:, 1]); cubierta = tipo in ('carport', 'roof'); cp = color(pg) if pg.area > 25 else cg
            locales = [k for k in range(len(c)) if (s := LineString([c[k], c[(k+1) % len(c)]])).length > 2.4 and len(arbol_t.query(s, 'dwithin', 11))] if n >= 1 and mn == 0 and estilo not in ('adosado', 'nave', 'publico', 'moderno') else []
            e = {'p': [round(v * 100) for q in c for v in q], 's': round(float(alt.min()) * 100), 'a': round(float(alt.max()) * 100), 'm': round(mn * 100), 'h': round(h * 100), 'n': n, 'e': 'cubierta' if cubierta else estilo, 'c': [int(v) for v in cp], 'id': i % 9973}
            hue = [[round(v * 100) for q in list(r_.simplify(.12).coords)[:-1] for v in q] for r_ in pg.interiors if Polygon(r_).area > 4]
            if hue: e['i'] = hue
            if locales: e['t'] = locales
            teja = cp[0] - cp[2] > 34 and cp[0] > cp[1] * 1.1 and not cubierta and estilo != 'nave' and pg.area < 4000
            if teja: e['j'] = [round(v * 100) for q in tejado(pg) for v in q]
            edificios.append(e)
            if not cubierta: solidos.append((pg, float(alt.max()) + h, float(alt.max()) + mn))
    macizo = STRtree([s[0] for s in solidos]); print(len(edificios), 'piezas de edificio')

    # --- calles: pasos de cebra, líneas, coches, farolas, placas
    cal = calles(o); lin = STRtree([g for *_, g in cal]); asf = [g.buffer(ancho(t) / 2) for _, t, g in cal]; arb_asf = STRtree(asf)
    libre = lambda x, z, d=.5: not len(macizo.query(Point(x, z), 'dwithin', d))
    en_asfalto = lambda x, z: len(arb_asf.query(Point(x, z), 'intersects')) > 0
    def tangente(g, s): a, b = g.interpolate(max(0, s - .7)), g.interpolate(min(g.length, s + .7)); return math.atan2(b.y - a.y, b.x - a.x)
    pasos = []
    for i, t, g in o:
        if t.get('highway') != 'crossing' or g.geom_type != 'Point' or not dentro(g) or t.get('crossing') == 'unmarked': continue
        k = lin.nearest(g); _, tc, gc = cal[k]
        if gc.distance(g) > 2 or any(math.hypot(g.x - p[0], g.y - p[1]) < 5 for p in pasos): continue
        pasos.append([g.x, g.y, tangente(gc, gc.project(g)), ancho(tc)])
    lejos_paso = lambda x, z, d: all(math.hypot(x - p[0], z - p[1]) > d for p in pasos)
    marcas, coches, farolas = [], [], []
    for k, (i, t, g) in enumerate(cal):
        a, cl = ancho(t), t['highway']
        cruza = [j for j in lin.query(g.buffer(9)) if j != k and cal[j][1]['highway'] != 'service' and cal[j][1].get('name') != t.get('name')]
        def solo(p, d): return all(cal[j][2].distance(p) > ancho(cal[j][1]) / 2 + d for j in cruza)
        for s in np.arange(4, g.length - 3, 8.5):
            p = g.interpolate(s)
            if cl != 'service' and dentro(p) and solo(p, 2) and lejos_paso(p.x, p.y, 5) and (t.get('oneway') != 'yes' or int(t.get('lanes', 1)) > 1): marcas.append([p.x, p.y, tangente(g, s)])
        if cl in ('residential', 'tertiary', 'living_street') and a > 6:
            for lado in (-1, 1):
                s = 6 + AZAR.random() * 4
                while s < g.length - 6:
                    p, an = g.interpolate(s), tangente(g, s); d = a / 2 - 1.15; x, z = p.x - math.sin(an) * d * lado, p.y + math.cos(an) * d * lado; s += 5.5 + AZAR.random() * 1.2
                    if AZAR.random() < .4 or not dentro(p) or not solo(Point(x, z), 4) or not lejos_paso(x, z, 6) or not libre(x, z, 1.4): continue
                    if any(cal[j][2].distance(Point(x, z)) < ancho(cal[j][1]) / 2 + 2 for j in lin.query(Point(x, z).buffer(12)) if j != k and abs(math.sin(tangente(cal[j][2], cal[j][2].project(Point(x, z))) - an)) > .35): continue
                    coches.append([x, z, an + (math.pi if lado < 0 else 0)])
        if cl != 'service':
            for n, s in enumerate(np.arange(9, g.length - 4, 27)):
                p, an, lado = g.interpolate(s), tangente(g, s), 1 if n % 2 else -1
                if t.get('oneway') == 'yes': lado = 1
                x, z = p.x - math.sin(an) * (a / 2 + .8) * lado, p.y + math.cos(an) * (a / 2 + .8) * lado
                if dentro(p) and libre(x, z, .8) and not en_asfalto(x, z): farolas.append([x, z, math.atan2(p.y - z, p.x - x), 0])
    for i, t, g in o:                                                          # aparcamientos en superficie
        if t.get('amenity') == 'parking' and g.geom_type == 'Polygon' and dentro(g):
            r = g.minimum_rotated_rectangle.exterior.coords; l1, l2 = math.dist(r[0], r[1]), math.dist(r[1], r[2]); an = math.atan2(r[1][1] - r[0][1], r[1][0] - r[0][0]) + (math.pi / 2 if l2 > l1 else 0); c = g.centroid; m = max(l1, l2) / 2 + 8
            for u in np.arange(-m, m, 2.7):
                for f, v in enumerate(np.arange(-m, m, 8)):
                    x, z = c.x + math.cos(an) * u - math.sin(an) * v, c.y + math.sin(an) * u + math.cos(an) * v
                    if AZAR.random() < .33 and g.contains(Point(x, z).buffer(2.4)) and libre(x, z, 2.2): coches.append([x, z, an + math.pi / 2 * (1 if f % 2 else -1)])
    nombres, placas = [], []
    con_nombre = [(t['name'], g, ancho(t)) for _, t, g in cal if 'name' in t and t['highway'] in ('residential', 'tertiary', 'secondary', 'unclassified', 'living_street')]; an_t = STRtree([g for _, g, _ in con_nombre])
    for n, g, a in con_nombre:
        for j in an_t.query(g, 'dwithin', .5):
            m, g2, a2 = con_nombre[j]
            if m == n: continue
            c = g.intersection(g2.buffer(.6)); c = c.centroid if not c.is_empty else None
            if c is None or not dentro(c): continue
            s = g.project(c); an = tangente(g, s); s2 = g2.project(c); an2 = tangente(g2, s2)
            if abs(math.sin(an - an2)) < .4: continue
            u = 1 if s < g.length / 2 else -1; v = 1 if s2 < g2.length / 2 else -1; f = 1 / abs(math.sin(an - an2))
            x = c.x + math.cos(an) * u * (a2 / 2 + 1.3) * f + math.cos(an2) * v * (a / 2 + 1.3) * f; z = c.y + math.sin(an) * u * (a2 / 2 + 1.3) * f + math.sin(an2) * v * (a / 2 + 1.3) * f
            if en_asfalto(x, z) or not libre(x, z, .3) or any(p[3] == n and math.hypot(x - p[0], z - p[1]) < 45 for p in placas): continue
            placas.append([x, z, an, n])
    nombres = sorted({p[3] for p in placas})

    # --- zonas verdes
    parques = [g for i, t, g in o if (t.get('leisure') in ('park', 'garden') or t.get('landuse') == 'grass') and g.geom_type == 'Polygon' and dentro(g)]; verde = unary_union(parques)
    bancos, setos = [], []
    for i, t, g in sendas(o):
        if g.geom_type != 'LineString' or t['highway'] == 'steps': continue
        a = 2 if t['highway'] == 'pedestrian' else 1.3
        for n, s in enumerate(np.arange(5, g.length - 4, 4.4)):
            p, an, lado = g.interpolate(s), tangente(g, s), 1 if n % 2 else -1
            if not dentro(p) or not verde.contains(p): continue
            q = lambda d: (p.x - math.sin(an) * d * lado, p.y + math.cos(an) * d * lado)
            x, z = q(a + 1)
            if n % 5 == 2 and libre(x, z) and not en_asfalto(x, z): farolas.append([x, z, 0, 1])
            elif n % 6 == 4 and libre(x, z) and not en_asfalto(x, z): bancos.append([x, z, an + (math.pi if lado > 0 else 0)])
            elif AZAR.random() < .5:
                x, z = q(a + 1.1)
                if libre(x, z, 2.5) and not en_asfalto(x, z): setos.append([x, z, an])
    reloj = next(g for i, t, g in o if i == 957370629)
    R = 12.6                                                                   # alrededor de la plaza: seto con huecos, cipreses y bancos
    for k in range(20):
        an = k / 20 * 2 * math.pi
        if k % 5: setos.append([math.cos(an) * (R + 2), math.sin(an) * (R + 2), an + math.pi / 2])
    for k in range(8): an = (k + .5) / 8 * 2 * math.pi; bancos.append([math.cos(an) * (R - 1), math.sin(an) * (R - 1), an + math.pi / 2])
    fuera_plaza = lambda x, z, d=R + 3.2: math.hypot(x, z) > d

    # --- árboles: los de OSM y los que se ven en la ortofoto
    v = nd.gaussian_filter(chica[..., 1] - (chica[..., 0] * .55 + chica[..., 2] * .45), 1.2); lum = nd.gaussian_filter(chica.mean(2), 1.2)
    masa = (v > 7) & (lum < 118); radio = nd.distance_transform_edt(masa); val = nd.gaussian_filter(v * masa + radio * 4, 1.3)
    pico = (nd.maximum_filter(val, 5) == val) & masa; ys, xs = np.nonzero(pico); orden = np.argsort(-radio[ys, xs])
    quitar = STRtree([g for i, t, g in o if t.get('leisure') in ('pitch', 'swimming_pool', 'stadium') and g.geom_type == 'Polygon'])
    arboles = [[g.x, g.y, 1.7 + AZAR.random() * 1.1, 0] for i, t, g in o if t.get('natural') == 'tree' and dentro(g)]; malla = {}
    def cabe(x, z, d):
        cx, cz = int(x // 5), int(z // 5)
        return all(math.hypot(x - a, z - b) > d for u in range(-1, 2) for w in range(-1, 2) for a, b in malla.get((cx + u, cz + w), ()))
    def apunta(x, z): malla.setdefault((int(x // 5), int(z // 5)), []).append((x, z))
    for a in arboles: apunta(a[0], a[1])
    for k in orden:
        x, z, r = xs[k] + IZQ + .5, ys[k] + NORTE + .5, float(radio[ys[k], xs[k]]); r = min(3.6, max(1.3, r * .8 + .8)); p = Point(x, z)
        if not dentro(p) or not cabe(x, z, 3.1) or not libre(x, z, 1.2) or not fuera_plaza(x, z) or len(quitar.query(p, 'intersects')): continue
        if en_asfalto(x, z):                                                   # la copa tapa la calzada: el tronco va a la acera
            j = lin.nearest(p); g = cal[j][2]; q = g.interpolate(g.project(p)); d = math.hypot(x - q.x, z - q.y) or 1; f = (ancho(cal[j][1]) / 2 + 1) / d; x, z = q.x + (x - q.x) * f, q.y + (z - q.y) * f
            if en_asfalto(x, z) or not libre(x, z, 1) or not cabe(x, z, 3.1): continue
        oscuro = lum[ys[k], xs[k]] < 62; arboles.append([x, z, r, 1 if oscuro and AZAR.random() < .75 else 0]); apunta(x, z)
    for k in range(16):
        an = (k + .5) / 16 * 2 * math.pi
        if k % 4 != 1: arboles.append([math.cos(an) * (R + 3.4), math.sin(an) * (R + 3.4), .55, 2])   # cipreses recortados
    alm = unary_union([g for i, t, g in o if t.get('name') == 'Parque de Los Almendros' and g.geom_type == 'Polygon']); print('almendros en', round(alm.area), 'm2')
    for a in arboles:
        if a[3] == 0 and alm.contains(Point(a[0], a[1])) and AZAR.random() < .45: a[3] = 3; a[2] = min(a[2], 2.6)     # en flor, como en abril
    arboles = [a for a in arboles if fuera_plaza(a[0], a[1], R + 3)]
    lejos_arbol = lambda x, z: cabe(x, z, 1.1)
    farolas = [f for f in farolas if lejos_arbol(f[0], f[1]) and fuera_plaza(f[0], f[1], R + 1)] + [[math.cos(a) * (R - .8), math.sin(a) * (R - .8), 0, 1] for a in (.79, 2.36, 3.93, 5.5)]
    setos = [s for s in setos if fuera_plaza(s[0], s[1], R + 1)]; bancos = [b for b in bancos if fuera_plaza(b[0], b[1], R - 2)]
    print({'árboles': len(arboles), 'coches': len(coches), 'farolas': len(farolas), 'pasos': len(pasos), 'marcas': len(marcas), 'placas': len(placas), 'bancos': len(bancos), 'setos': len(setos)})

    # --- lo demás
    pistas = [{'p': [round(v * 100) for q in list(g.simplify(.2).exterior.coords)[:-1] for v in q], 'd': t.get('sport', ''), 'c': [int(v) for v in color(g)]} for i, t, g in o if t.get('leisure') == 'pitch' and g.geom_type == 'Polygon' and dentro(g) and g.area > 40]
    piscinas = [[round(v * 100) for q in list(g.simplify(.1).exterior.coords)[:-1] for v in q] for i, t, g in o if t.get('leisure') == 'swimming_pool' and g.geom_type == 'Polygon' and dentro(g) and libre(g.centroid.x, g.centroid.y, 0)]
    verjas = [[round(v * 100) for q in g.simplify(.2).coords for v in q] for i, t, g in o if t.get('barrier') == 'fence' and g.geom_type == 'LineString' and MARCO.buffer(-8).contains(g)]
    paradas = []
    for i, t, g in o:
        if t.get('highway') == 'bus_stop' and dentro(g):
            j = lin.nearest(g); gc = cal[j][2]; s = gc.project(g); q = gc.interpolate(s); an = tangente(gc, s); lado = 1 if (g.x - q.x) * -math.sin(an) + (g.y - q.y) * math.cos(an) > 0 else -1; d = ancho(cal[j][1]) / 2 + 1.5
            x, z = q.x - math.sin(an) * d * lado, q.y + math.cos(an) * d * lado
            if q.distance(g) < 15 and libre(x, z, 1.5) and all(math.hypot(x - p[0], z - p[1]) > 12 for p in paradas): paradas.append([x, z, an + (math.pi if lado > 0 else 0)])
    est = next(g for i, t, g in o if t.get('leisure') == 'stadium'); c = est.centroid
    rayo = [est.exterior.intersection(LineString([(c.x, c.y), (c.x + math.cos(a) * 300, c.y + math.sin(a) * 300)])) for a in np.linspace(0, 2 * math.pi, 96, endpoint=False)]
    estadio = {'x': c.x, 'z': c.y, 'y': float(np.median([suelo(c.x + 40 * math.cos(a), c.y + 40 * math.sin(a)) for a in range(6)])), 'r': [round(max(math.dist((c.x, c.y), q) for q in shapely.get_coordinates(r)), 2) for r in rayo]}

    por_nombre = lambda n: next(g for i, t, g in o if t.get('name') == n and dentro(g))
    def sitio(nombre, x, z, hacia, texto):
        """El punto libre más cercano, mirando a lo que hay que ver."""
        for hueco, r in [(h, r) for h in (9, 6, 3) for r in np.arange(0, 36, 1.5)]:
            for k in range(max(1, int(r * 2))):
                a = k / max(1, int(r * 2)) * 2 * math.pi; u, w = x + math.cos(a) * r, z + math.sin(a) * r
                if libre(u, w, hueco) and not en_asfalto(u, w) and lejos_arbol(u, w): return {'n': nombre, 'x': round(u, 1), 'z': round(w, 1), 'g': round(math.atan2(-(hacia[0] - u), -(hacia[1] - w)), 3), 't': texto}
    cen = lambda n: (por_nombre(n).centroid.x, por_nombre(n).centroid.y)
    mb = cen('Colegio de Educación Infantil y Primaria Ignacio Martín Baró'); pr = cen('Iglesia de Nuestra Señora de Prado'); de = cen('Centro Cultural Miguel Delibes'); ju = cen('Instituto de Educación Secundaria Julián Marías'); po = cen('Polideportivo Parquesol'); ca = cen('Carrefour')
    lugares = [{'n': 'Parque del Reloj', 'x': 1.5, 'z': 9.5, 'g': .1, 't': 'El reloj de sol'}, sitio('Plaza de Marcos Fernández', 506 - 604, 861 - 711, (-98, 100), 'La plaza'), sitio('El zigzag', -12, 522, (8, 470), 'C/ Eusebio González Suárez'),
               sitio('IES Julián Marías', ju[0] - 25, ju[1] - 45, ju, 'La ladera sur'), sitio('CEIP Martín Baró', mb[0] + 20, mb[1] + 32, mb, 'C/ Juan de Valladolid'), sitio('Iglesia de Prado', pr[0] - 30, pr[1] + 25, pr, 'Nuestra Señora de Prado'),
               sitio('Polideportivo', po[0] - 20, po[1] + 38, po, 'La piscina y su cúpula'), sitio('Carrefour', ca[0] + 100, ca[1] + 48, ca, 'Avenida del Real Valladolid'), {'n': 'Estadio José Zorrilla', 'x': round(c.x, 1), 'z': round(c.y + 6, 1), 'g': 0, 't': 'El círculo central'},
               sitio('Centro Miguel Delibes', de[0] - 60, de[1] + 60, de, 'La explanada')]
    plano = {'calles': [[round(v * 10) for q in g.simplify(.5).coords for v in q] + [round(ancho(t) * 10)] for _, t, g in cal], 'sendas': [[round(v * 10) for q in g.simplify(.5).coords for v in q] for _, t, g in sendas(o) if g.geom_type == 'LineString'], 'verde': [[round(v * 10) for q in g.simplify(.5).exterior.coords for v in q] for g in parques]}
    rot = {}
    for n, g, a in con_nombre:
        if n not in rot or g.length > rot[n][3]: p = g.interpolate(.5, normalized=True); rot[n] = [p.x, p.y, tangente(g, g.length / 2), g.length]
    plano['rotulos'] = [[n, round(v[0]), round(v[1]), round(v[2], 2)] for n, v in rot.items() if MARCO.contains(Point(v[0], v[1]))]

    cm = lambda L, k=2: [round(v * 100) for q in L for v in q[:k]]
    con_y = lambda L: [[round(q[0] * 100), round(q[1] * 100), round(float(suelo(q[0], q[1])) * 100)] + [round(v * 100) for v in q[2:]] for q in L]
    d = {'marco': [IZQ, NORTE, W, H], 'edificios': edificios, 'arboles': con_y(arboles), 'coches': con_y(coches), 'farolas': con_y(farolas), 'bancos': con_y(bancos), 'setos': con_y(setos), 'paradas': con_y(paradas), 'pasos': con_y(pasos), 'marcas': con_y(marcas),
         'placas': [con_y([p[:3]])[0] + [nombres.index(p[3])] for p in placas], 'nombres': nombres, 'pistas': pistas, 'piscinas': piscinas, 'verjas': verjas, 'estadio': estadio, 'lugares': lugares, 'plano': plano}
    with open(f'{RAIZ}/datos/barrio.json', 'w') as f: json.dump(d, f, ensure_ascii=False, separators=(',', ':'))
    np.round((np.load(f'{RAIZ}/ref/z.npy') - 680) * 100).astype('<u2').tofile(f'{RAIZ}/datos/relieve.bin')
    z = np.loadtxt(f'{RAIZ}/fuentes/mdt200.asc', skiprows=5); np.round(np.clip(z - 600, 0, 655) * 100).astype('<u2').tofile(f'{RAIZ}/datos/lejos.bin')
    Image.open(f'{RAIZ}/ref/lejos.jpg').resize((1024, 1024), Image.LANCZOS).save(f'{RAIZ}/datos/lejos.jpg', quality=80)
    t = orto.resize((600, 1000), Image.BOX).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1)); a = np.asarray(t).astype(np.float32); l = a.mean(2, keepdims=True); a *= np.maximum(l, 88) / np.maximum(l, 1); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{RAIZ}/datos/tinte.jpg', quality=82)


# ------------------------------------------------------------------ suelo
def distancia(g, tope=7.9):
    """Distancia con signo (positiva dentro) al borde de g, en cada metro del recuadro; exacta, por bloques."""
    seg = []
    for a in shapely.get_parts(g.boundary):
        c = shapely.get_coordinates(a); seg.append(np.stack([c[:-1], c[1:]], 1))
    lin = shapely.linestrings(np.concatenate(seg)); ar = STRtree(lin); shapely.prepare(g); D = np.full((H, W), -tope, np.float32); xs = np.arange(W) + .5 + IZQ
    for f in range(0, H, 100):
        X, Z = np.meshgrid(xs, np.arange(f, min(H, f + 100)) + .5 + NORTE); p = shapely.points(X.ravel(), Z.ravel()); (ip, _), d = ar.query_nearest(p, max_distance=tope, return_distance=True, all_matches=False)
        q = np.full(X.size, tope, np.float32); q[ip] = d; D[f:f + 100] = (q * np.where(shapely.contains_xy(g, X.ravel(), Z.ravel()), 1, -1)).reshape(X.shape)
    return np.clip(np.round(128 + D * 16), 0, 255).astype(np.uint8)


def une(L): return unary_union([g for g in L if not g.is_empty]).intersection(MARCO.buffer(20)).simplify(.03)

def capa(cual):
    o = carga(); cal = calles(o); sen = sendas(o); ed = [(t, g) for i, t, g in o if 'building' in t and g.geom_type == 'Polygon' and g.intersects(MARCO)]
    linea = lambda t, g, a: g.buffer(a) if g.geom_type == 'LineString' else g
    asfalto = une([g.buffer(ancho(t) / 2) for _, t, g in cal] + [g for i, t, g in o if t.get('amenity') == 'parking' and g.geom_type == 'Polygon']).buffer(1.6).buffer(-1.6)  # esquinas redondeadas
    if cual == 0: return distancia(asfalto)
    plaza = Point(0, 0).buffer(12.6, 48)
    if cual == 1:
        ac = [g.buffer(ancho(t) / 2 + (3.6 if t['highway'] in ('residential', 'tertiary', 'living_street', 'secondary') else 1 if t['highway'] == 'service' else 1.4)) for _, t, g in cal]
        ac += [linea(t, g, 2 if t['highway'] == 'pedestrian' else 1.3) for _, t, g in sen if not de_tierra(t)] + [g.buffer(3 if g.area > 60 else .6) for t, g in ed if t['building'] not in ('carport', 'roof')] + [plaza]
        ac += [g.buffer(2) for i, t, g in o if t.get('leisure') in ('swimming_pool', 'pitch') and g.geom_type == 'Polygon'] + [Polygon(g.coords) for i, t, g in o if t.get('barrier') == 'fence' and t.get('amenity') == 'school' and g.geom_type == 'LineString' and len(g.coords) > 3 and Polygon(g.coords).is_valid and Polygon(g.coords).area < 9000]
        ac = une(ac); patios = unary_union([Polygon(r) for g in shapely.get_parts(ac) if g.geom_type == 'Polygon' for r in g.interiors if Polygon(r).area < 500])
        parque = une([g for i, t, g in o if (t.get('leisure') in ('park', 'garden') or t.get('landuse') == 'grass') and g.geom_type == 'Polygon']); firme = une([linea(t, g, 1.3) for _, t, g in sen if not de_tierra(t)] + [plaza])
        return distancia(une([ac, patios]).difference(parque.buffer(-.4)).union(firme).union(asfalto).buffer(.01))
    if cual == 2: return distancia(une([linea(t, g, 1.4) for _, t, g in sen if de_tierra(t)] + [g for i, t, g in o if t.get('leisure') == 'playground' and g.geom_type == 'Polygon'] + [Point(-2000, 0).buffer(1)]))
    solido = [g for t, g in ed if t['building'] not in ('carport', 'roof', 'stadium') and t.get('leisure') != 'stadium']; est = next(g for i, t, g in o if t.get('leisure') == 'stadium')
    return distancia(une(solido + [est.difference(est.buffer(-44)), Point(0, 0).buffer(.9)]))


CAPAS = ('calzada', 'acera', 'tierra', 'choque')
def suelos(cual=None):
    """Una capa (0 a 3), o sin número, juntar las cuatro. Cada capa pide unos 400 MB: no más de tres a la vez."""
    if cual is not None: r = capa(int(cual)); assert r.shape == (H, W), r.shape; np.save(f'{RAIZ}/ref/{CAPAS[int(cual)]}.npy', r); print(CAPAS[int(cual)], r.min(), r.max(), f'{(r > 128).mean():.1%}'); return
    r, a, t, c = [np.load(f'{RAIZ}/ref/{n}.npy') for n in CAPAS]
    Image.fromarray(np.stack([r, a, t], 2)).save(f'{RAIZ}/datos/suelo.png', optimize=True); Image.fromarray(c).save(f'{RAIZ}/datos/choque.png', optimize=True)


# ------------------------------------------------------------------ luz
def luces():
    d = json.load(open(f'{RAIZ}/datos/barrio.json')); X, Z = np.meshgrid(np.arange(W) + .5 + IZQ, np.arange(H) + .5 + NORTE); T = suelo(X, Z).astype(np.float32); S = T.copy()
    def pinta(p, y): m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon([(p[k] / 100 - IZQ, p[k+1] / 100 - NORTE) for k in range(0, len(p), 2)], fill=1); m = np.asarray(m) > 0; S[m] = np.maximum(S[m], y)
    for e in d['edificios']:
        pinta(e['p'], (e['a'] + e['h']) / 100)
    e = d['estadio']; m = Image.new('L', (W, H)); r = e['r']; anillo = lambda k: [(e['x'] - IZQ + math.cos(i / 96 * 2 * math.pi) * (q - k), e['z'] - NORTE + math.sin(i / 96 * 2 * math.pi) * (q - k)) for i, q in enumerate(r)]; g = ImageDraw.Draw(m); g.polygon(anillo(0), fill=1); g.polygon(anillo(26), fill=0); S[np.asarray(m) > 0] = e['y'] + 19
    casa = S.copy()
    for x, z, y, r, k in d['arboles']:                                         # copas, con huecos
        r /= 100; k //= 100; k %= 3; alto = r * (3 if k == 1 else 3.6 if k == 2 else 2) + (0 if k else 2.2); c, f, n = x / 100 - IZQ, z / 100 - NORTE, int(r) + 1
        for v in range(max(0, int(f) - n), min(H, int(f) + n + 1)):
            for u in range(max(0, int(c) - n), min(W, int(c) + n + 1)):
                q = math.hypot(u + .5 - c, v + .5 - f)
                if q < r: S[v, u] = max(S[v, u], y / 100 + alto - (alto * .8 * q / r if k == 1 else r * .8 * (q / r) ** 2))
    canales = []
    for az, al in SOL.values():
        ux, uz, tg = math.sin(math.radians(az)), -math.cos(math.radians(az)), math.tan(math.radians(al)); M = np.full_like(S, -99)
        for s in range(1, int(64 / tg) + 1):
            c, f = round(ux * s), round(uz * s)
            if abs(c) >= W or abs(f) >= H: break
            a = np.s_[max(0, -f):H - max(0, f), max(0, -c):W - max(0, c)]; b = np.s_[max(0, f):H - max(0, -f), max(0, c):W - max(0, -c)]; np.maximum(M[a], S[b] - s * tg, out=M[a])
        canales.append(np.clip(np.round((nd.gaussian_filter(M, .5) - T + 4) * 4), 0, 255))                                 # altura bajo la que hay sombra, sobre el suelo; +4 m de margen
    cielo = np.zeros_like(S)
    for k in range(12):
        ux, uz = math.cos(k / 6 * math.pi), math.sin(k / 6 * math.pi); hz = np.zeros_like(S)
        for s in (1, 2, 3, 5, 8, 12, 18, 27, 40):
            hz = np.maximum(hz, (nd.shift(casa, (-round(uz * s), -round(ux * s)), order=0, mode='nearest') - T) / s)
        cielo += 1 - hz / np.sqrt(1 + hz * hz)
    m = Image.new('L', (W * 3, H * 3)); g = ImageDraw.Draw(m)                   # la sombra de contacto de coches, bancos y setos
    for lista, a, b, v in ((d['coches'], 2.2, .98, 200), (d['bancos'], .95, .35, 90), (d['setos'], 2.2, .55, 130)):
        for q in lista:
            x, z, an = q[0] / 100 - IZQ, q[1] / 100 - NORTE, q[3] / 100; c, s = math.cos(an), math.sin(an); g.polygon([((x + c * u * a - s * w * b) * 3, (z + s * u * a + c * w * b) * 3) for u, w in ((-1, -1), (1, -1), (1, 1), (-1, 1))], fill=v)
    cielo *= 1 - .8 * np.asarray(m.resize((W, H), Image.BOX)).astype(np.float32) / 255
    canales.append(np.clip(nd.gaussian_filter(cielo / 12, .6) * 255, 0, 255)); Image.fromarray(np.stack(canales, 2).astype(np.uint8)).save(f'{RAIZ}/datos/luz.png', optimize=True)
    F = np.zeros((1000, 600), np.float32); yy, xx = np.mgrid[-10:11, -10:11] * 2.
    for x, z, y, a, k in d['farolas']:
        c, f = int((x / 100 - IZQ) / 2), int((z / 100 - NORTE) / 2)
        if 10 < c < 589 and 10 < f < 989: F[f - 10:f + 11, c - 10:c + 11] += np.clip(1 / (1 + (xx ** 2 + yy ** 2) / 48) ** 1.5 - .035, 0, 1)
    Image.fromarray(np.clip(F * 190, 0, 255).astype(np.uint8)).save(f'{RAIZ}/datos/noche.png', optimize=True)


if __name__ == '__main__':
    os.makedirs(f'{RAIZ}/datos', exist_ok=True); {'cosas': cosas, 'suelo': suelos, 'luz': luces}[sys.argv[1]](*sys.argv[2:])
