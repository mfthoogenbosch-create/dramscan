"""Foto's bij distilleerderijen: Wikidata-afbeelding (P18) -> Commons-licentie en maker -> tegel van 400x250 in een vel t/d/s<n>.webp.

Tegels van 400x250 komen samen in vellen van 4x4 (t/d/s<n>.webp). Alleen vrije licenties (CC, publiek domein, GFDL). Naamsvermelding staat in distilleries.json (photo.by/license/page)
en wordt in de app bij de foto getoond. Originelen in img/d (niet in git); opnieuw draaien haalt alleen wat ontbreekt.
Gebruik: python3 scripts/dist_photos.py
"""
import json, os, re, time, html, urllib.request, urllib.parse, urllib.error
from PIL import Image, ImageOps
UA = {'User-Agent': 'Stillwood-data-script/0.1 (open source whisky app)'}
W, H = 400, 250
def get(u, tries=30):
    """Haalt een URL op; bij 429 (te veel verzoeken) wachten zoals de server vraagt (Retry-After)."""
    for t in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code == 429 and t < tries - 1: time.sleep(int(e.headers.get('Retry-After') or 30) + 5); continue
            raise
    raise Exception('429: te veel verzoeken, probeer later opnieuw')
D = json.load(open('distilleries.json'))
ids = [d['id'] for d in D]
img = {}
q = 'SELECT ?d ?img WHERE { VALUES ?d { ' + ' '.join('wd:' + i for i in ids) + ' } ?d wdt:P18 ?img }'
req = urllib.request.Request('https://query.wikidata.org/sparql', data=urllib.parse.urlencode({'query': q}).encode(),
                             headers={**UA, 'Accept': 'application/sparql-results+json'})
for b in json.load(urllib.request.urlopen(req, timeout=120))['results']['bindings']:
    qid = b['d']['value'].rsplit('/', 1)[1]
    img.setdefault(qid, urllib.parse.unquote(b['img']['value'].rsplit('/', 1)[1]).replace('_', ' '))
print(len(img), 'distilleerderijen met een afbeelding op Wikidata', flush=True)
files = sorted(set(img.values()))
CACHE = 'data/raw/commons.json'
meta = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
files_todo = [f for f in files if f not in meta]
strip = lambda s: html.unescape(re.sub('<[^>]+>', '', s or '')).strip()
for i in range(0, len(files_todo), 40):
    print('licenties', i, '/', len(files_todo), flush=True)
    j = json.loads(get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'titles': '|'.join('File:' + f for f in files_todo[i:i+40]), 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiurlwidth': 500, 'format': 'json'})))
    nm = {n['to']: n['from'] for n in j['query'].get('normalized', [])}
    for p in j['query']['pages'].values():
        if 'imageinfo' not in p: continue
        ii = p['imageinfo'][0]; m = ii.get('extmetadata', {})
        meta[nm.get(p['title'], p['title'])[5:]] = {'thumb': ii.get('thumburl'), 'page': ii.get('descriptionurl'),
            'by': strip(m.get('Artist', {}).get('value'))[:80] or 'Onbekend', 'license': m.get('LicenseShortName', {}).get('value', '')}
    time.sleep(1)
    json.dump(meta, open(CACHE, 'w'), ensure_ascii=False, indent=0)
os.makedirs('img/d', exist_ok=True); os.makedirs('t/d', exist_ok=True)
ok = 0; tiles = []; COLS = ROWS = 4
for d in D:
    d.pop('photo', None)
    f = img.get(d['id']); m = meta.get(f) if f else None
    if not m or not m['thumb'] or not re.search(r'CC|Public domain|PD|GFDL', m['license'], re.I): continue
    raw = f"img/d/{d['id']}.jpg"
    if not os.path.exists(raw):
        try:
            data = get(m['thumb'].replace('/800px-', '/500px-'), 1)
            if data[:3] != b'\xff\xd8\xff' and data[:4] != b'\x89PNG': continue
            open(raw, 'wb').write(data); time.sleep(2)
        except Exception as e: print('mislukt', d['name'], e); continue
    try:
        tiles.append((d, ImageOps.fit(ImageOps.exif_transpose(Image.open(raw)).convert('RGB'), (W, H), Image.LANCZOS, centering=(.5, .45))))
    except Exception as e: print('kapot', d['name'], e); continue
    d['photo'] = {'by': m['by'], 'license': m['license'], 'page': m['page']}; ok += 1
# Tegels samen in vellen van 4x4: het artifact mag maximaal 512 bestanden hebben.
for f in os.listdir('t/d'): os.remove('t/d/' + f)
for n in range(0, len(tiles), COLS * ROWS):
    part = tiles[n:n + COLS * ROWS]; rows = -(-len(part) // COLS); cols = COLS if rows > 1 else len(part)
    sheet = Image.new('RGB', (cols * W, rows * H), (246, 241, 236)); f = f"t/d/s{n // (COLS * ROWS)}.webp"
    for k, (d, im) in enumerate(part):
        sheet.paste(im, ((k % cols) * W, (k // cols) * H))
        d['photo'] = {'f': f, 'cols': cols, 'rows': rows, 'c': k % cols, 'r': k // cols, **d['photo']}
    sheet.save(f, quality=72, method=6)
json.dump(D, open('distilleries.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(ok, "foto's")
