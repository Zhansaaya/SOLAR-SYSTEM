#!/usr/bin/env python3
"""Build compact Earth atlas data for STELLAR from Natural Earth 5.2 + mledoze/countries.

Output (public/data/earth/):
  countries-meta.json        attributes of every country/territory feature
  countries-l0/l1/l2.json    polygons at three levels of detail (quantised, delta encoded)
  borders-l0/l1/l2.json      land boundary lines with their Natural Earth class
  coast-l0/l1/l2.json        coastlines
  rivers-l1/l2.json, lakes-l1/l2.json, ice-l1.json
  disputed.json              disputed / breakaway areas (polygons + Natural Earth notes)
  labels.json                physical labels: mountain ranges, deserts, plateaus..., peaks, seas, capitals
"""
import json, math, os, re
import numpy as np

NE = '/home/claude/src-data/ne/geojson/'
OUT = '/home/claude/stellar/public/data/earth/'
os.makedirs(OUT, exist_ok=True)

def load(name):
    return json.load(open(NE + name, encoding='utf-8'))['features']

# ------------------------------------------------------------------ geometry helpers

def dp(points, tol):
    """Douglas-Peucker on an (n,2) array (lon, lat degrees) with latitude-aware x scaling."""
    n = len(points)
    if n < 3 or tol <= 0:
        return points
    lat = np.radians(points[:, 1].mean())
    pts = points.copy()
    pts[:, 0] = pts[:, 0] * max(0.2, math.cos(lat))
    keep = np.zeros(n, dtype=bool)
    keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    while stack:
        s, e = stack.pop()
        if e <= s + 1:
            continue
        a = pts[s]
        b = pts[e]
        seg = pts[s + 1:e]
        ab = b - a
        L = math.hypot(ab[0], ab[1])
        if L == 0:
            d = np.hypot(seg[:, 0] - a[0], seg[:, 1] - a[1])
        else:
            d = np.abs(ab[0] * (seg[:, 1] - a[1]) - ab[1] * (seg[:, 0] - a[0])) / L
        i = int(np.argmax(d))
        if d[i] > tol:
            k = s + 1 + i
            keep[k] = True
            stack.append((s, k))
            stack.append((k, e))
    return points[keep]

def ring_area(r):
    x = r[:, 0]
    y = r[:, 1]
    return 0.5 * abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))

def enc(arr, q):
    """quantise to 1/q degree, delta-encode, flatten"""
    qi = np.round(arr * q).astype(np.int64)
    d = np.diff(qi, axis=0, prepend=np.zeros((1, 2), dtype=np.int64))
    return d.reshape(-1).tolist()

def polys_of(geom):
    if geom is None:
        return []
    if geom['type'] == 'Polygon':
        return [geom['coordinates']]
    if geom['type'] == 'MultiPolygon':
        return geom['coordinates']
    return []

def lines_of(geom):
    if geom is None:
        return []
    if geom['type'] == 'LineString':
        return [geom['coordinates']]
    if geom['type'] == 'MultiLineString':
        return geom['coordinates']
    return []

def simplify_polys(polys, tol, min_area, q, keep_largest=True):
    out = []
    areas = [ring_area(np.array(p[0], dtype=float)) for p in polys]
    largest = int(np.argmax(areas)) if areas else -1
    for pi, p in enumerate(polys):
        outer = np.array(p[0], dtype=float)
        if areas[pi] < min_area and not (keep_largest and pi == largest):
            continue
        rings = []
        for ri, r in enumerate(p):
            r = np.array(r, dtype=float)
            if ri > 0 and ring_area(r) < min_area:
                continue
            s = dp(r, tol)
            if len(s) < 4:
                # keep tiny islands / microstates recognisable
                s = r if len(r) <= 12 else r[np.linspace(0, len(r) - 1, 8).astype(int)]
            rings.append(enc(s, q))
        if rings:
            out.append(rings)
    return out

def simplify_lines(lines, tol, q, min_pts=2):
    out = []
    for l in lines:
        a = np.array(l, dtype=float)
        s = dp(a, tol)
        if len(s) >= min_pts:
            out.append(enc(s, q))
    return out

def bbox(polys):
    xs, ys = [], []
    for p in polys:
        r = np.array(p[0])
        xs += [r[:, 0].min(), r[:, 0].max()]
        ys += [r[:, 1].min(), r[:, 1].max()]
    return [round(min(xs), 3), round(min(ys), 3), round(max(xs), 3), round(max(ys), 3)]

def label_point(polys):
    """centroid of the largest outer ring"""
    best = max(polys, key=lambda p: ring_area(np.array(p[0], dtype=float)))
    r = np.array(best[0], dtype=float)
    return [round(float(r[:, 0].mean()), 3), round(float(r[:, 1].mean()), 3)]

def dump(name, obj):
    path = OUT + name
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{name:28s} {os.path.getsize(path) / 1024:9.1f} KB')

# ------------------------------------------------------------------ metadata

mle = {c['cca3']: c for c in json.load(open('/home/claude/src-data/mledoze/countries.json', encoding='utf-8'))}
ALIAS = {'KOS': 'UNK', 'SDS': 'SSD', 'PSX': 'PSE', 'SAH': 'ESH', 'ALD': 'ALA'}
UN_OBSERVERS = {'VAT', 'PSE'}

places = load('ne_10m_populated_places_simple.geojson')
capitals = {}
for f in places:
    p = f['properties']
    if p.get('adm0cap') == 1 or p.get('featurecla') == 'Admin-0 capital':
        key = p.get('adm0_a3') or p.get('sov_a3')
        capitals.setdefault(key, []).append({'name': p['name'], 'lat': round(p['latitude'], 3), 'lon': round(p['longitude'], 3)})

CAPITAL_NOTES = {
    'ISR': 'Israel designates Jerusalem as its capital; most countries keep their embassies in Tel Aviv. The status of Jerusalem is internationally disputed.',
    'PSE': 'Palestine proclaims East Jerusalem as its capital; Ramallah is the administrative centre. The status of Jerusalem is internationally disputed.',
    'BOL': 'Sucre is the constitutional capital; La Paz is the seat of government.',
    'NLD': 'Amsterdam is the constitutional capital; the government sits in The Hague.',
    'ZAF': 'Three capitals: Pretoria (executive), Cape Town (legislative), Bloemfontein (judicial).',
    'MYS': 'Kuala Lumpur is the capital; Putrajaya is the administrative centre.',
    'CIV': 'Yamoussoukro is the official capital; Abidjan is the economic centre.',
    'BEN': 'Porto-Novo is the official capital; Cotonou is the seat of government.',
    'LKA': 'Sri Jayawardenepura Kotte is the legislative capital; Colombo is the executive and commercial capital.',
    'TZA': 'Dodoma is the official capital; many government offices remain in Dar es Salaam.',
    'ESH': 'Territory with disputed status; Laayoune (El Aaiún) is the largest city.',
}

SPECIAL_STATUS = {
    'UNK': 'Partially recognised state (declared independence from Serbia in 2008)',
    'TWN': "Self-governing; sovereignty disputed (claimed by the People's Republic of China)",
    'ESH': 'Non-self-governing territory on the UN list; disputed between Morocco and the Sahrawi Arab Democratic Republic',
    'CYN': 'Recognised only by Turkey; internationally considered part of Cyprus',
    'SOL': 'Self-declared state; internationally considered part of Somalia',
    'ATA': 'Governed by the Antarctic Treaty System; territorial claims are frozen',
}
LANG_FIX = {'UZB': ['Uzbek'], 'ISR': ['Hebrew (Arabic has a special status)']}
CONTINENT_RU = {'Asia': 'Азия', 'Europe': 'Европа', 'Africa': 'Африка', 'North America': 'Северная Америка', 'South America': 'Южная Америка',
                'Oceania': 'Океания', 'Antarctica': 'Антарктида', 'Seven seas (open ocean)': 'Открытый океан'}

feats = load('ne_10m_admin_0_countries.geojson')
meta = []
geo = {0: [], 1: [], 2: []}
seen_ids = set()
for f in feats:
    p = f['properties']
    polys = polys_of(f['geometry'])
    if not polys:
        continue
    iso = p['ISO_A3_EH'] if p['ISO_A3_EH'] not in ('-99', None) else p['ADM0_A3']
    iso = ALIAS.get(iso, iso)
    fid = iso if iso not in seen_ids else p['ADM0_A3']
    if fid in seen_ids:
        fid = p['ADM0_A3'] + '_' + str(len(seen_ids))
    seen_ids.add(fid)
    m = mle.get(iso)
    main = fid == iso and ALIAS.get(p['ADM0_A3'], p['ADM0_A3']) in (iso, p['SOV_A3'], ALIAS.get(p['SOV_A3']))
    if not main:
        m = None
    un_member = bool(m and m.get('unMember')) and iso not in UN_OBSERVERS
    if not main and fid != iso:
        status = f"Area administered by {p['SOVEREIGNT']}"
    elif un_member:
        status = 'UN member state'
    elif iso in UN_OBSERVERS:
        status = 'UN observer state'
    elif p['TYPE'] == 'Dependency' or (m and m.get('independent') is False and p['TYPE'] in ('Dependency', 'Country', 'Lease')):
        status = f"Territory associated with {p['SOVEREIGNT']}"
    elif p['TYPE'] in ('Disputed', 'Indeterminate'):
        status = 'Territory with disputed or indeterminate status'
    else:
        status = 'State with limited international recognition' if p['TYPE'] in ('Sovereign country', 'Country') else p['TYPE']
    caps = []
    if m and m.get('capital'):
        caps = m['capital']
    capc = (capitals.get(p['ADM0_A3']) or capitals.get(iso) or capitals.get(p['SOV_A3']) or []) if main or m else []
    capital_coord = None
    for c in capc:
        if not caps or c['name'] in caps or any(c['name'] in x or x in c['name'] for x in caps):
            capital_coord = c
            break
    if capital_coord is None and capc:
        capital_coord = capc[0]
    langs = list((m or {}).get('languages', {}).values())
    borders = [ALIAS.get(b, b) for b in (m or {}).get('borders', [])]
    if iso in SPECIAL_STATUS and main:
        status = SPECIAL_STATUS[iso]
    if not main:
        iso = None
    if m and m['cca3'] in LANG_FIX:
        langs = LANG_FIX[m['cca3']]
    note = None
    if p['TYPE'] == 'Disputed':
        note = 'Natural Earth classifies parts of this territory or its boundaries as disputed.'
    if p.get('NOTE_ADM0'):
        note = (note + ' ' if note else '') + f"Natural Earth note: {p['NOTE_ADM0']}."
    meta.append({
        'id': fid,
        'iso3': iso if iso and len(iso) == 3 else None,
        'iso2': (p['ISO_A2_EH'] if p['ISO_A2_EH'] not in ('-99', None) else (m or {}).get('cca2')),
        'name': p['NAME'],
        'nameLong': p['NAME_LONG'],
        'formal': p.get('FORMAL_EN') or None,
        'ru': p.get('NAME_RU') or (m or {}).get('translations', {}).get('rus', {}).get('common') or p['NAME'],
        'sovereign': p['SOVEREIGNT'],
        'type': p['TYPE'],
        'status': status,
        'unMember': un_member,
        'continent': p['CONTINENT'],
        'continentRu': CONTINENT_RU.get(p['CONTINENT'], p['CONTINENT']),
        'region': p['REGION_UN'],
        'subregion': p['SUBREGION'],
        'capital': caps,
        'capitalCoord': [capital_coord['lat'], capital_coord['lon']] if capital_coord else None,
        'capitalNote': CAPITAL_NOTES.get(iso),
        'areaKm2': (m or {}).get('area'),
        'population': int(p['POP_EST']) if p.get('POP_EST') not in (None, -99) else None,
        'populationYear': int(p['POP_YEAR']) if p.get('POP_YEAR') not in (None, -99, 0) else None,
        'latlng': (m or {}).get('latlng'),
        'languages': langs,
        'borders': borders,
        'label': [round(p['LABEL_X'], 3), round(p['LABEL_Y'], 3)],
        'bbox': bbox(polys),
        'mapcolor': p['MAPCOLOR7'],
        'note': note,
        'wikidata': p.get('WIKIDATAID'),
        'flag': (p['ISO_A2_EH'].lower() if p['ISO_A2_EH'] not in ('-99', None) else ((m or {}).get('cca2') or '').lower()) or None,
    })
    geo[0].append([fid, simplify_polys(polys, 0.05, 0.03, 100)])
    geo[1].append([fid, simplify_polys(polys, 0.01, 0.0008, 1000)])
    geo[2].append([fid, simplify_polys(polys, 0.002, 0.00002, 10000)])

# resolve neighbour names
name_of = {x['iso3']: x['name'] for x in meta if x['iso3']}
for x in meta:
    x['borderNames'] = [name_of.get(b, b) for b in x['borders']]

meta.sort(key=lambda x: x['name'])
dump('countries-meta.json', {'source': 'Natural Earth 5.2 Admin 0 Countries (1:10m, default de facto view) + mledoze/countries', 'countries': meta})
for k, q in ((0, 100), (1, 1000), (2, 10000)):
    dump(f'countries-l{k}.json', {'q': q, 'countries': geo[k]})

print('UN members:', sum(1 for x in meta if x['unMember']), ' observers:', sum(1 for x in meta if x['status'] == 'UN observer state'), ' features:', len(meta))
missing = [x['name'] for x in meta if x['unMember'] and not x['capitalCoord']]
print('UN members without capital coords:', missing)
ids = {x['iso3'] for x in meta if x['unMember'] or x['status']=='UN observer state'}
want = {c['cca3'] for c in mle.values() if (c.get('unMember') or c['cca3'] in UN_OBSERVERS)}
print('UN members/observers in mledoze but missing on map:', sorted(want - ids), len(ids))

# ------------------------------------------------------------------ boundaries
CLASS = {'International boundary (verify)': 0, 'Disputed (please verify)': 1, 'Line of control (please verify)': 2,
         'Indefinite (please verify)': 3, 'Indeterminant frontier': 3, 'Lease limit': 4, 'Overlay limit': 5, 'Unrecognized': 6}
bl = load('ne_10m_admin_0_boundary_lines_land.geojson')
for k, (tol, q) in enumerate(((0.05, 100), (0.008, 1000), (0.0015, 10000))):
    out = []
    for f in bl:
        p = f['properties']
        c = CLASS.get(p['FEATURECLA'], 0)
        for l in simplify_lines(lines_of(f['geometry']), tol, q):
            out.append([c, l])
    dump(f'borders-l{k}.json', {'q': q, 'classes': list(CLASS.keys()), 'lines': out})

# ------------------------------------------------------------------ coastlines
c50 = load('ne_50m_coastline.geojson')
c10 = load('ne_10m_coastline.geojson')
dump('coast-l0.json', {'q': 100, 'lines': [l for f in c50 for l in simplify_lines(lines_of(f['geometry']), 0.06, 100, 3)]})
dump('coast-l1.json', {'q': 1000, 'lines': [l for f in c10 for l in simplify_lines(lines_of(f['geometry']), 0.01, 1000, 3)]})
dump('coast-l2.json', {'q': 10000, 'lines': [l for f in c10 for l in simplify_lines(lines_of(f['geometry']), 0.002, 10000, 2)]})

# ------------------------------------------------------------------ rivers & lakes
rv = [f for f in load('ne_10m_rivers_lake_centerlines.geojson') if f['properties']['featurecla'] in ('River', 'Lake Centerline')]
def rivers(maxrank, tol, q):
    out = []
    for f in rv:
        p = f['properties']
        if p['scalerank'] > maxrank:
            continue
        for l in simplify_lines(lines_of(f['geometry']), tol, q):
            out.append([p['scalerank'], p.get('name_en') or p.get('name') or '', l])
    return out
dump('rivers-l1.json', {'q': 1000, 'rivers': rivers(6, 0.01, 1000)})
dump('rivers-l2.json', {'q': 10000, 'rivers': rivers(12, 0.002, 10000)})

def lakes(feats, tol, min_area, q):
    out = []
    for f in feats:
        p = f['properties']
        if p.get('featurecla') not in ('Lake', 'Reservoir', 'Alkaline Lake'):
            continue
        polys = simplify_polys(polys_of(f['geometry']), tol, min_area, q)
        if polys:
            out.append([p.get('name_en') or p.get('name') or '', p.get('name_ru') or '', polys])
    return out
dump('lakes-l1.json', {'q': 1000, 'lakes': lakes(load('ne_50m_lakes.geojson'), 0.01, 0.002, 1000)})
dump('lakes-l2.json', {'q': 10000, 'lakes': lakes(load('ne_10m_lakes.geojson'), 0.002, 0.0002, 10000)})

ice = []
for f in load('ne_50m_glaciated_areas.geojson') + load('ne_50m_antarctic_ice_shelves_polys.geojson'):
    ice += simplify_polys(polys_of(f['geometry']), 0.02, 0.002, 1000, keep_largest=False)
dump('ice-l1.json', {'q': 1000, 'polys': ice})

# ------------------------------------------------------------------ disputed areas
dis = []
for f in load('ne_10m_admin_0_disputed_areas.geojson'):
    p = f['properties']
    polys = polys_of(f['geometry'])
    if not polys:
        continue
    dis.append({
        'name': p.get('NAME_EN') or p.get('NAME') or '',
        'ru': p.get('NAME_RU') or '',
        'admin': p.get('ADMIN'),
        'note': p.get('NOTE_BRK') or None,
        'type': p.get('TYPE'),
        'bbox': bbox(polys),
        'polys': simplify_polys(polys, 0.004, 0.00001, 1000),
    })
dump('disputed.json', {'q': 1000, 'source': 'Natural Earth 5.2 Admin 0 Breakaway, Disputed Areas (1:10m)', 'areas': dis})

# ------------------------------------------------------------------ physical labels
TYPE_MAP = {'Range/mtn': 'range', 'Desert': 'desert', 'Plateau': 'plateau', 'Basin': 'basin', 'Plain': 'plain', 'Pen/cape': 'peninsula',
            'Peninsula': 'peninsula', 'Island group': 'islands', 'Island': 'island', 'Delta': 'delta', 'Tundra': 'tundra', 'Isthmus': 'isthmus',
            'Lowland': 'lowland', 'Valley': 'valley', 'Wetlands': 'wetlands', 'Foothills': 'foothills', 'Gorge': 'gorge'}
labels = []
for f in load('ne_50m_geography_regions_polys.geojson'):
    p = f['properties']
    t = TYPE_MAP.get(p['FEATURECLA'])
    polys = polys_of(f['geometry'])
    if not t or not polys:
        continue
    lp = label_point(polys)
    labels.append({'t': t, 'n': p.get('NAME_EN') or p['NAME'], 'ru': p.get('NAME_RU') or '', 'r': p['SCALERANK'], 'lon': lp[0], 'lat': lp[1]})
for f in load('ne_10m_geography_regions_elevation_points.geojson'):
    p = f['properties']
    if p['featurecla'] not in ('mountain', 'Mountain') or not p.get('elevation'):
        continue
    lon, lat = f['geometry']['coordinates'][:2]
    labels.append({'t': 'peak', 'n': p.get('name_en') or p['name'], 'ru': p.get('name_ru') or '', 'r': p['scalerank'], 'lon': round(lon, 3), 'lat': round(lat, 3), 'e': int(p['elevation'])})
for f in load('ne_50m_geography_marine_polys.geojson'):
    p = f['properties']
    polys = polys_of(f['geometry'])
    if not polys:
        continue
    lp = label_point(polys)
    labels.append({'t': 'sea' if p['featurecla'] != 'ocean' else 'ocean', 'n': p.get('name_en') or p['name'], 'ru': p.get('name_ru') or '', 'r': p['scalerank'], 'lon': lp[0], 'lat': lp[1]})
dump('labels.json', {'source': 'Natural Earth 5.2 physical labels (geography regions, elevation points, marine areas)', 'labels': labels})
print('label counts', {t: sum(1 for l in labels if l['t'] == t) for t in set(l['t'] for l in labels)})
