"""Productlijst opschonen (stap na prod.py). Leest en schrijft products.json.

- haalt producten weg die geen whisky zijn (frisdrankmixen, sauzen, koekjes, gearomatiseerde likeuren)
- zet merknamen recht en vult ontbrekende merken aan uit de productnaam
- haalt leeftijd ("12 yr old", "10 ans", "12-ročná") uit de naam
- maakt nette namen: zonder inhoud, alcoholpercentage of Franse/Slowaakse etiketresten
- voegt dezelfde fles in verschillende inhouden samen tot één product (sizes + alt-barcodes)

Opnieuw draaien is veilig: al samengevoegde producten blijven samengevoegd.
Gebruik: python3 scripts/clean.py  (schrijft een verslag naar stdout)
"""
import json, re, sys, html, unicodedata, collections

SRC = sys.argv[1] if len(sys.argv) > 1 else 'products.json'

def norm(s):
    s = unicodedata.normalize('NFD', str(s or '').lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', ' ', s.replace("'", '').replace('‘', '').replace('’', '')).strip()

# Canonieke merknaam -> extra schrijfwijzen (genormaliseerd). De canonieke naam zelf telt ook.
BRANDS = {
    "Jack Daniel's": ['jack daniels', 'jack daniel', 'jack daniel distillery', 'brown forman netherlands b v', 'jd'],
    "Johnnie Walker": ['johnnie walker', 'johnny walker', 'jhonnie walker', 'johnnie'],
    "Jameson": ['jameson', 'jamesons'], "Jim Beam": ['jim beam', 'jim beam bourbon'], "Ballantine's": ['ballantines', 'ballentines', 'ballantine'],
    "Grant's": ['grants'], "Glenfiddich": [], "Label 5": [], "Aberlour": [], "Cardhu": [], "Nikka": [],
    "Clan Campbell": [], "Chivas Regal": ['chivas'], "Bushmills": [], "Crown Royal": [], "Monkey Shoulder": [],
    "Sir Edward's": ['sir edwards'], "William Peel": [], "Bowmore": [], "Long John": [], "Glenmorangie": [],
    "Suntory": [], "Tullamore Dew": ['tullamore', 'tullamore d e w'], "J&B": ['j b', 'jb'], "Wild Turkey": [],
    "Ardbeg": [], "Glen Crinan": [], "Laphroaig": ['d johnston co laphroaig distillery'], "Paddy": [],
    "William Lawson's": ['william lawsons'], "Western Gold": [], "The Glenlivet": ['glenlivet', 'glenllivet'],
    "Bunnahabhain": [], "Jura": ['isle of jura'], "Glen Moray": [], "Caol Ila": [], "Cutty Sark": [],
    "Dalwhinnie": [], "Glenfarclas": [], "The Dalmore": ['dalmore'], "Buffalo Trace": [], "Canadian Club": [],
    "Knob Creek": [], "Lagavulin": [], "Talisker": ['talisker skye', 'talisker storm'], "The Famous Grouse": ['famous grouse'],
    "Glen Turner": [], "Seagram's": ['seagrams'], "Dewar's": ['dewars', 'john dewar sons'], "Dufftown": ['dufftown distillery'],
    "Teacher's": ['teachers'], "Highland Park": [], "Oban": [], "The Macallan": ['macallan'], "Glen Grant": [],
    "Glengoyne": [], "Auchentoshan": [], "Springbank": [], "Kilchoman": [], "Bruichladdich": [], "Port Charlotte": [],
    "Maker's Mark": ['makers mark'], "Four Roses": [], "Woodford Reserve": [], "Bulleit": [], "Evan Williams": [],
    "Hibiki": [], "Yamazaki": [], "Hakushu": [], "Togouchi": [], "Kavalan": [], "Penderyn": [], "Writers' Tears": ['writers tears'],
    "Redbreast": [], "Teeling": [], "Powers": [], "Kilbeggan": [], "Connemara": [], "Tyrconnell": [],
    "Old Pulteney": [], "Scapa": [], "Tomatin": [], "Glendronach": [], "Benriach": [], "Balvenie": ['the balvenie'],
    "Singleton": ['the singleton'], "Glen Scotia": [], "Loch Lomond": [], "Deanston": [], "Tobermory": [], "Ledaig": [],
    "Arran": ['isle of arran'], "Mortlach": [], "Craigellachie": [], "Aberfeldy": [], "Clynelish": [], "Glenkinchie": [],
    "Cragganmore": [], "Royal Lochnagar": [], "Benromach": [], "Speyburn": [], "Tamdhu": [], "Knockando": [],
    "Old Parr": [], "Black & White": ['black white'], "Bell's": ['bells'], "White Horse": [], "Vat 69": [],
    "Whyte & Mackay": ['whyte mackay'], "Passport": [], "100 Pipers": [], "Hankey Bannister": [], "Haig": [],
    "Mackmyra": [], "Slyrs": [], "St. Kilian": [], "Nestville": [], "Sheep Dog": [], "Bearface": [], "Bird Dog": [],
    "Douglas Laing": ['douglas laings', 'douglas laing s'], "Gordon & MacPhail": ['gordon macphail'],
    "Queen Margot": [], "Dilmoor": [], "Polini": [], "Glen Talloch": [], "Lismore": [], "Old Smuggler": [],
    "Mackinlay's": ['mackinlays'], "Highland Queen": [], "Scottish Leader": [], "Grand Macnish": [], "Isle of Skye": [],
    "Woodford Reserve": [], "Tomintoul": [], "Glen Grant": ['glengrant'], "Sam Barton": [], "Old Glenmore": [],
    "Proper No. Twelve": ['proper twelve', 'proper no twelve'], "Fireball": [], "Hong Thong": [], "Campsey": [],
}
# Huismerken en bedrijven zijn geen merk van de fles; daar kijken we naar de naam.
OWNERS = {'diageo scotland limited', 'brown forman netherlands b v', 'coca cola', 'pernod ricard', 'carrefour', 'u',
          'marque repere', 'davide campari milano n v', 'halewood international ltd', 'hood river distillers', 'white oak distillery', 'the tomintoul distillery company ltd', 'william grant sons', 'william grant aud sons', 'aldi', 'lidl', 'delhaize', 'colruyt', 'albert heijn', 'jumbo', 'auchan', 'leclerc', 'bbq', 'heinz', ''}
HOUSE = {'carrefour': 'Carrefour', 'u': 'U', 'marque repere': 'Marque Repère'}

ALIAS = {}
for canon, al in BRANDS.items():
    for a in [norm(canon)] + al:
        ALIAS[a] = canon
# langste eerst, zodat 'jim beam bourbon' vóór 'jim beam' komt
ALIAS_ORDER = sorted(ALIAS, key=len, reverse=True)

def tokpat(tok):
    return re.escape(tok[:-1]) + "['‘’]?s" if tok.endswith('s') and len(tok) > 3 else re.escape(tok)

def brand_in(text):
    t = ' ' + norm(text) + ' '
    for a in ALIAS_ORDER:
        if len(a) > 2 and ' ' + a + ' ' in t:
            return ALIAS[a]
    return None

# Flessen die op het etiket alleen hun bijnaam dragen ("Black Label").
NAME_BRAND = [(re.compile(r'\b(black|red|blue|gold|green|double black|swing)\s+label\b'), 'Johnnie Walker')]

def find_brand(p):
    b = norm(p.get('brand'))
    hit = brand_in(p['n'])
    if hit: return hit
    if b in ALIAS: return ALIAS[b]
    if b and b not in OWNERS:
        hit = brand_in(p.get('brand'))
        if hit: return hit
        raw = p['brand'].strip()
        return raw.title() if raw.isupper() or raw.islower() else raw
    if b in HOUSE: return HOUSE[b]
    for pat, canon in NAME_BRAND:
        if pat.search(norm(p['n'])): return canon
    return None

# ---------- uitsluiten ----------
MIXER = re.compile(r'\b(cola|coke|lemonade|ginger|blik|mix drink|zero sugar|no sugar|& cola|and cola|soda|tonic)\b', re.I)
FOOD = re.compile(r'\b(protein|powder|double jack|m[üu]sli|crunchy|diet|energy|sardine|babas?|vanille\w*|rum|highball|anthon berg|cr[èe]me de)\b|\b(biscuits?|bourbon creams|salsa|sauce|barbecue|bbq|marinade|chocolat\w*|cake|fudge|sweets?|tea)\b', re.I)
FLAVOUR = re.compile(r'\b(irish mist|drambuie|fireball|cinnamome|berry|honey|apple|fire|cinnamon|blackberry|orange|peanut|vanilla|cherry|peach|liqueur|likeur|liquor|cream liqueur)\b', re.I)

def exclude(p):
    n = p['n'] + ' ' + (p.get('brand') or '')
    if MIXER.search(n): return 'frisdrankmix'
    if FOOD.search(n): return 'eten'
    if FLAVOUR.search(n) and not re.search(r'cask|finish|barrel', n, re.I): return 'gearomatiseerd/likeur'
    if p.get('abv') and p['abv'] < 30: return 'te laag alcohol'
    if norm(n) in ('hong thong',): return 'geen whisky'
    return None

# ---------- leeftijd ----------
AGE = [
    r'\b(\d{1,2})\s*(?:-\s*)?(?:years?|yrs?|yo|y\.?\s*o\.?|year old|years old|yr old|ans|an|jahre|jaar|anos|años|anni|ročn[áa]|let)\b',
    r'\baged\s*(\d{1,2})\b', r'\b(\d{1,2})\s*(?:y\.?)\s*$',
]
WORDAGE = {'eight': 8, 'ten': 10, 'twelve': 12, 'fifteen': 15, 'sixteen': 16, 'eighteen': 18, 'twenty one': 21, 'twenty five': 25}
def find_age(n):
    m = re.search(r'\b(' + '|'.join(WORDAGE) + r')\s+(years?|yo|ans|jaar)\b', norm(n))
    if m: return WORDAGE[m.group(1)]
    m = re.search(r'(?<!no\.)(?<!no)(?<!n°)(?<!vat)(?<!label)\s(\d{1,2})\s*$', ' ' + norm(n))
    if m and 8 <= int(m.group(1)) <= 30 and not re.search(r'(no|n°|vat|label|green|crown|steve)\W*\d+\s*$', n, re.I):
        return int(m.group(1))
    for r in AGE:
        m = re.search(r, n, re.I)
        if m:
            a = int(m.group(1))
            if 3 <= a <= 60: return a
    return None

# ---------- naam ----------
def clean_name(n, brand, age):
    t = ' ' + html.unescape(html.unescape(str(n))).replace('&quot', ' ').replace('&deg', '°') + ' '
    t = re.sub(r'\([^)]*(eur|€|liter|litre)[^)]*\)', ' ', t, flags=re.I)
    t = re.sub(r'\b0[.,]\d+\b', ' ', t)
    t = re.sub(r'["“”]', ' ', t)
    t = re.sub(r'\(\s*\d+\s*x\s*[\d.,]+\s*(l|cl|ml)\s*\)', ' ', t, flags=re.I)
    t = re.sub(r'\([^)]*$', ' ', t)                                   # losse '(' tot het einde
    t = re.sub(r'\b\d+([.,]\d+)?\s*(cl|ml|l|ltr|litre|liter|litres)\b\.?', ' ', t, flags=re.I)
    t = re.sub(r'\b\d+([.,]\d+)?\s*(%|°)\s*(vol\.?|alc\.?)?', ' ', t, flags=re.I)
    t = re.sub(r'\b(min\.?\s*obj\.?|sans [aâ]ge|no age statement|nas|bouteille de|krabi\w*|kol[ií]ska|tuba|ltr|mini|flask|travel exclusive|d.[aâ]ge)\b', ' ', t, flags=re.I)
    t = re.sub(r'\b\d+\s*(º|°|degr[ée]s?|degre)', ' ', t, flags=re.I)
    t = re.sub(r'(?i)\bw(h)?is?k(h)?(e)?y\b|\bwhiski\b', lambda m: 'Whiskey' if m.group(0).lower().endswith('ey') else 'Whisky', t)
    t = re.sub(r'(?i)\bblende[rt]\b', 'Blended', t)
    t = re.sub(r'\bwhisky [ée]cosse\b', 'Scotch Whisky', t, flags=re.I)
    t = re.sub(r'\bscotch whisky blended\b', 'Blended Scotch Whisky', t, flags=re.I)
    t = re.sub(r'\bwhisky blended\b', 'Blended Whisky', t, flags=re.I)
    t = re.sub(r'\bwhisky irlandais\b', 'Irish Whiskey', t, flags=re.I)
    t = re.sub(r'/\s*\S*[čšřžě]\S*', ' ', t)                          # '/ černica'
    for r in AGE:                                                      # leeftijd herschrijven
        t = re.sub(r, lambda m: (m.group(1) + ' Years ') if m.group(1) else m.group(0), t, flags=re.I)
    t = re.sub(r'\(\s*\)', ' ', t)
    t = re.sub(r'\s\.(\s|$)', ' ', t)
    t = re.sub(r'(?i)\b(\w+)(\s+\1\b)+', r'\1', t)
    t = re.sub(r'\s+', ' ', t).strip(' -–,/;:')
    words = []
    for w in t.split(' '):
        if len(w) > 2 and re.fullmatch(r"[A-ZÀ-Ý'’.&\-]+", w) and re.search('[A-Z]{3}', w) and w not in ('J&B', 'VSOP', 'XO', 'USA', 'II', 'III'):
            w = w[0] + w[1:].lower()
        words.append(w)
    t = ' '.join(words)
    t = re.sub(r'\bwhisky\b', 'Whisky', t); t = re.sub(r'\bwhiskey\b', 'Whiskey', t)
    t = re.sub(r'\bscotch\b', 'Scotch', t); t = re.sub(r'\bsingle malt\b', 'Single Malt', t, flags=re.I)
    t = re.sub(r'\bblended\b', 'Blended', t)
    t = re.sub(r'\b(label|reserve|edition|cask|barrel|batch)\b', lambda m: m.group(0).title(), t)
    if brand:
        nb = norm(brand); nt = norm(t)
        # schrijfwijze van het merk in de naam gelijktrekken
        for a in [x for x in ALIAS_ORDER if ALIAS[x] == brand]:
            m = re.search(r'(?i)(?<![\w])' + r'\W*'.join(tokpat(x) for x in a.split(' ')) + r"(?:['‘’]s)?(?![\w])", t)
            if m and len(a) > 2:
                t = t[:m.start()] + brand + t[m.end():]
                break
        else:
            if nb.split(' ')[0] not in nt and not (brand in HOUSE.values()):
                t = brand + ' ' + t
        if not norm(t).startswith(nb) and brand in t and brand not in HOUSE.values():
            t = brand + ' ' + re.sub(r'\s+', ' ', t.replace(brand, ' ')).strip(' -–,')
        tail = ' ' + nb.split(' ')[0]
        if norm(t).count(nb.split(' ')[0]) > 1 and norm(t).endswith(tail.strip()):
            t = re.sub(r'(?i)\s+' + re.escape(nb.split(' ')[0]) + r'\s*$', '', t)
        if brand in HOUSE.values() and norm(t).startswith(nb):
            t = t[len(brand):].strip()
    t = re.sub(r'\s+', ' ', t).strip()
    if norm(t) in ('whisky', 'whiskey', 'scotch whisky', 'blended scotch whisky', 'irish whisky', 'irish whiskey') and brand:
        t = brand + ' ' + t
    return t or str(n)

# ---------- whiskyregio ----------
# Merk -> whiskyregio (de distilleerderij-regio's uit Wikidata zijn bestuurlijk, zoals 'Moray').
REGION = {
  'Islay': ['Ardbeg', 'Laphroaig', 'Lagavulin', 'Bowmore', 'Bruichladdich', 'Port Charlotte', 'Bunnahabhain', 'Caol Ila',
            'Kilchoman', 'Big Peat', 'Finlaggan', 'Smokehead', "McClelland's", 'Octomore'],
  'Speyside': ['Glenfiddich', 'The Glenlivet', 'Aberlour', 'The Macallan', 'Cardhu', 'Glen Moray', 'Glen Grant', 'Balvenie',
               'Glenfarclas', 'Cragganmore', 'Knockando', 'Speyburn', 'Tamdhu', 'Benromach', 'Mortlach', 'Craigellachie',
               'Strathisla', 'Glendullan', 'Singleton', 'Dufftown', 'Tomintoul'],
  'Highland': ['Glenmorangie', 'The Dalmore', 'Dalwhinnie', 'Old Pulteney', 'Clynelish', 'Aberfeldy', 'Glendronach',
               'Royal Lochnagar', 'Tomatin', 'Ancnoc', 'Fettercairn', 'Deanston', 'Glengoyne', 'Loch Lomond', 'Oban',
               'Jura', 'Arran', 'Tobermory', 'Ledaig', 'Ben Nevis', 'Edradour'],
  'Campbeltown': ['Springbank', 'Glen Scotia', 'Longrow', 'Kilkerran', 'Hazelburn'],
  'Skye': ['Talisker'], 'Orkney': ['Highland Park', 'Scapa'], 'Lowland': ['Glenkinchie', 'Auchentoshan', 'Ailsa Bay'],
  'Ierland': ['Jameson', 'Bushmills', 'Paddy', 'Tullamore Dew', 'Redbreast', 'Teeling', 'Connemara', 'Kilbeggan', 'Lambay',
              "Writers' Tears", 'Powers', 'Tyrconnell', 'Dundalgan', 'The Sexton'],
  'Japan': ['Nikka', 'Suntory', 'Yamazaki', 'Hakushu', 'Hibiki', 'Togouchi', 'Akashi', 'Fuji', 'Kirin', 'Kikori', 'Kaiji'],
  'Blend': ['Johnnie Walker', 'Chivas Regal', "Ballantine's", "Dewar's", 'Label 5', 'Monkey Shoulder', 'Cutty Sark', 'J&B',
            'Vat 69', 'Whyte & Mackay', 'William Peel', "Sir Edward's", "Grant's", 'The Famous Grouse', "Teacher's", "Bell's",
            'Clan Campbell', 'Passport', '100 Pipers', 'Black & White', 'White Horse', 'Haig', 'Highland Queen', 'Scottish Leader',
            'Grand Macnish', "Mackinlay's", 'Old Parr', 'Long John', 'Hankey Bannister', 'Compass Box', "William Lawson's"],
  'Amerika': ["Jack Daniel's", 'Jim Beam', 'Woodford Reserve', 'Sazerac Rye', "Maker's Mark", 'Makers', 'Four Roses', 'Bulleit',
              'Wild Turkey', 'Buffalo Trace', 'Knob Creek', 'Evan Williams'],
  'Canada': ['Canadian Club', 'Crown Royal', 'Canadian Special Old', 'Coureur des bois'],
  'India': ['Paul John', 'Royal Challenge', "McDOWELL'S", 'Amrut'],
  'Taiwan': ['Kavalan'],
  'Frankrijk': ['Armorik', 'Le Breuil', 'Warenghem', 'Ninkasi', 'Rozelieures'],
}
REGION['Highland'] += ['Adnamurchan', 'Ardnamurchan']; REGION['Ierland'] += ['West cork', 'West Cork']
BRAND_REGION = {b: r for r, bs in REGION.items() for b in bs}
TYPE_REGION = {'Ierse whiskey': 'Ierland', 'Japans': 'Japan', 'Bourbon': 'Amerika', 'Tennessee': 'Amerika', 'Rye': 'Amerika'}
NAME_REGION = [(r'\bislay\b', 'Islay'), (r'\bspeyside\b', 'Speyside'), (r'\birish\b', 'Ierland'), (r'\bjapan', 'Japan'),
               (r'\b(bourbon|tennessee|kentucky)\b', 'Amerika'), (r'\bcampbeltown\b', 'Campbeltown')]
def find_region(p):
    if p.get('brand') in BRAND_REGION: return BRAND_REGION[p['brand']]
    for r, reg in NAME_REGION:
        if re.search(r, p['n'], re.I) and not re.search(r'blend', p['n'], re.I) or (reg == 'Ierland' and re.search(r, p['n'], re.I)):
            return reg
    if p.get('type') in TYPE_REGION: return TYPE_REGION[p['type']]
    if re.search(r'blend', p['n'] + ' ' + (p.get('type') or ''), re.I): return 'Blend'
    return None

# ---------- samenvoegen ----------
STD_ML = {50, 100, 200, 250, 330, 350, 375, 500, 700, 750, 1000, 1500, 1750, 2000, 3000, 4500}
# Naam van de standaardfles van een merk (als de groep verder geen kenmerkende woorden heeft).
DISPLAY = {"Jack Daniel's": "Jack Daniel's Old No. 7 Tennessee Whiskey", "Ballantine's": "Ballantine's Finest Blended Scotch Whisky",
           "Johnnie Walker": "Johnnie Walker Red Label Blended Scotch Whisky", "Bushmills": "Bushmills Original Irish Whiskey",
           "Sir Edward's": "Sir Edward's Finest Blended Scotch Whisky"}

GENERIC = {'whisky', 'whiskey', 'scotch', 'irish', 'tennessee', 'kentucky', 'straight', 'blended', 'blend', 'single', 'malt',
           'the', 'de', 'original', 'years', 'old', 'yo', 'de', 'origin', 'distillery', 'japanese', 'canadian', 'american',
           'no', '7', 'n', 'brand', 'finest', 'sour', 'mash', 'and', 'of', 'bourbon', 'rye', 'pure', 'grain', 'scottish', 'french', 'francais', 'premium', 'deluxe',
           'speyside', 'highland', 'highlands', 'islay', 'lowland', 'campbeltown', 'orkney', 'skye', 'ten', 'twelve', 'fifteen', 'sixteen', 'eighteen'}
def key(p):
    if not p.get('brand'): return ('?', p['ean'])
    toks = [w for w in norm(p['n']).split(' ') if w not in GENERIC and w not in norm(p.get('brand') or '').split(' ') and w != str(p.get('age'))]
    return (norm(p.get('brand') or p['n'].split(' ')[0]), p.get('age') or 0, ' '.join(sorted(set(toks))))

def main():
    P = json.load(open(SRC))
    report = collections.Counter(); gone = []
    out = []
    for p in P:
        r = exclude(p)
        if r:
            report['weg: ' + r] += 1; gone.append(f'{r}: {p["n"]}'); continue
        brand = find_brand(p)
        age = p.get('age') or find_age(p['n'])
        if brand and not p.get('brand'): report['merk aangevuld'] += 1
        if age and not p.get('age'): report['leeftijd aangevuld'] += 1
        q = dict(p, brand=brand, age=age)
        q['n'] = clean_name(clean_name(p['n'], brand, age), brand, age)  # tweemaal: stabiel bij opnieuw draaien
        if q['n'] != p['n']: report['naam opgeschoond'] += 1
        out.append(q)
    groups = collections.OrderedDict()
    for q in out:
        groups.setdefault(key(q), []).append(q)
    merged = []
    for k, g in groups.items():
        g.sort(key=lambda x: (-(x.get('scans') or 0), x['ean']))
        head = dict(g[0])
        if len(g) > 1 and head.get('brand'):
            nb = norm(head['brand']); cnt = collections.Counter(x['n'] for x in g)
            cands = [x['n'] for x in g if norm(x['n']).startswith(nb) and len(x['n']) <= 48] or [head['n']]
            if not k[2] and head['brand'] in DISPLAY and not k[1]:
                head['n'] = DISPLAY[head['brand']]; continue_name = False
            else:
                continue_name = True
            if continue_name: head['n'] = max(cands, key=lambda c: (len(set(norm(c).split()) - GENERIC - set(nb.split())), bool(re.search(r'(?i)whisk|bourbon', c)), len(c), cnt[c]))
        alt = set(head.get('alt') or [])
        sizes = set(head.get('sizes') or ([head['ml']] if head.get('ml') else []))
        for o in g[1:]:
            alt.add(o['ean']); alt.update(o.get('alt') or [])
            sizes.update(o.get('sizes') or ([o['ml']] if o.get('ml') else []))
            head['scans'] = (head.get('scans') or 0) + (o.get('scans') or 0)
            head['sold'] = sorted(set(head.get('sold') or []) | set(o.get('sold') or []))
            for f in ('abv', 'ml', 'age', 'brand'):
                if not head.get(f) and o.get(f): head[f] = o[f]
        alt.discard(head['ean'])
        if alt: head['alt'] = sorted(alt)
        sizes = {x for x in sizes if x in STD_ML} or sizes
        if len(sizes) > 1: head['sizes'] = sorted(sizes)
        else: head.pop('sizes', None)
        if len(g) > 1: report['samengevoegd (weg)'] += len(g) - 1
        merged.append(head)
    for m in merged:
        m.pop('region', None)
        reg = find_region(m)
        if reg: m['region'] = reg; report['regio bekend'] += 1
        m.pop('generic', None)
        if not m.get('brand') and not (set(norm(m['n']).split()) - GENERIC - {'whisky', 'whiskey', 'years', 'old'} - set(re.findall(r'\d+', norm(m['n'])))):
            m['generic'] = True; report['zonder merk/naam (verborgen in lijsten)'] += 1
    merged.sort(key=lambda x: -(x.get('scans') or 0))
    json.dump(merged, open(SRC, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(P)} -> {len(merged)} producten')
    for k, v in report.most_common(): print(f'  {k}: {v}')
    print('weggelaten:'); [print('  ' + x) for x in gone]

if __name__ == '__main__':
    main()
