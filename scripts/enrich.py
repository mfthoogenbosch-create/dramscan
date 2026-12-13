"""Vult ontbrekende gegevens aan via de Open Food Facts-API (stap na clean.py).

- alcoholpercentage (abv) als dat ontbreekt, ook via de andere barcodes van dezelfde fles
- landen waar de fles verkocht wordt (sold) aangevuld
- winkels (stores), voor de Benelux-relevantie: Albert Heijn, Jumbo, Gall & Gall, Colruyt, Delhaize, ...

Antwoorden worden bewaard in data/raw/off/<ean>.json; opnieuw draaien haalt alleen wat nog ontbreekt.
Gebruik: python3 scripts/enrich.py   (ca. 1 verzoek per 0,7 s; Open Food Facts vraagt om rustig aan te doen)
"""
import json, os, time, urllib.request, sys
SRC = 'products.json'; CACHE = 'data/raw/off'
FIELDS = 'code,product_name,nutriments,countries_tags,stores'
UA = {'User-Agent': 'Stillwood-data-script/0.1 (open source whisky app)'}
os.makedirs(CACHE, exist_ok=True)
CC = {'netherlands': 'NL', 'belgium': 'BE', 'luxembourg': 'LU', 'france': 'FR', 'germany': 'DE', 'united-kingdom': 'GB', 'spain': 'ES',
      'italy': 'IT', 'switzerland': 'CH', 'united-states': 'US', 'australia': 'AU', 'canada': 'CA', 'india': 'IN', 'japan': 'JP',
      'portugal': 'PT', 'austria': 'AT', 'ireland': 'IE', 'poland': 'PL', 'sweden': 'SE', 'denmark': 'DK', 'czech-republic': 'CZ'}

def fetch(ean):
    f = f'{CACHE}/{ean}.json'
    if os.path.exists(f): return json.load(open(f))
    try:
        r = urllib.request.urlopen(urllib.request.Request(f'https://world.openfoodfacts.org/api/v2/product/{ean}.json?fields={FIELDS}', headers=UA), timeout=20)
        d = json.load(r).get('product') or {}
    except Exception as e:
        print('  fout', ean, e, file=sys.stderr); return None
    json.dump(d, open(f, 'w')); time.sleep(0.7); return d

def main():
    P = json.load(open(SRC)); n_abv = n_sold = n_st = 0
    todo = [p for p in P if not p.get('generic') and (not p.get('abv') or 'stores' not in p)]
    print(len(todo), 'producten om aan te vullen')
    for p in todo:
        stores = set(); sold = set(p.get('sold') or [])
        for e in [p['ean'], *(p.get('alt') or [])[:4]]:
            d = fetch(e)
            if not d: continue
            a = (d.get('nutriments') or {}).get('alcohol_100g') or (d.get('nutriments') or {}).get('alcohol')
            if not p.get('abv') and isinstance(a, (int, float)) and 30 <= a <= 75:
                p['abv'] = round(float(a), 1); n_abv += 1
            for t in d.get('countries_tags') or []:
                c = CC.get(t.split(':')[-1])
                if c and c not in sold: sold.add(c); n_sold += 1
            for s in (d.get('stores') or '').split(','):
                s = s.strip()
                if s: stores.add(s[:1].upper() + s[1:])
        if sold: p['sold'] = sorted(sold)
        p['stores'] = sorted(stores, key=str.lower)[:8]; n_st += bool(stores)
    json.dump(P, open(SRC, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'abv aangevuld: {n_abv}, landen toegevoegd: {n_sold}, met winkels: {n_st}')
main()
