import urllib.error,json,urllib.request,urllib.parse,re,os,time,html
UA={'User-Agent':'StillwoodPrototype/0.1 (research prototype)'}
def get(u):
    for k in range(12):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code==429:time.sleep(60);continue
            raise
    raise Exception('429')
d=json.load(open('data/raw/r2.json'))['results']['bindings']
by={}
for x in d:
    q=x['d']['value'].rsplit('/',1)[1]
    e=by.setdefault(q,{'id':q,'name':x['dLabel']['value']})
    for k,f in [('img','img'),('countryLabel','country'),('regionLabel','region'),('areaLabel','area'),('inception','founded'),('ownerLabel','owner'),('site','site'),('coord','coord'),('article','wiki')]:
        if k in x and f not in e:
            v=x[k]['value']
            if f=='founded':v=v[:4]
            if f=='coord':
                m=re.match(r'Point\(([-\d.]+) ([-\d.]+)\)',v);v=[round(float(m[2]),4),round(float(m[1]),4)] if m else None
            e[f]=v
L=[e for e in by.values() if not re.match(r'^Q\d+$',e['name'])]
PHOTOS=os.environ.get('STILLWOOD_PHOTOS',os.environ.get('DRAMSCAN_PHOTOS','1'))!='0'  # STILLWOOD_PHOTOS=0: alleen Wikidata-gegevens, geen Commons-foto's
files=[urllib.parse.unquote(e['img'].rsplit('/',1)[1]) for e in L if 'img' in e] if PHOTOS else []
meta={}
for i in range(0,len(files),20):
    t='|'.join('File:'+f for f in files[i:i+20])
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','titles':t,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':500,'format':'json'})
    try:j=json.loads(get(u))
    except Exception as ex:print('meta fail',i,ex,flush=True);continue
    norm={n['to']:n['from'] for n in j['query'].get('normalized',[])}
    for p in j['query']['pages'].values():
        if 'imageinfo' not in p:continue
        ii=p['imageinfo'][0];m=ii.get('extmetadata',{})
        strip=lambda s:html.unescape(re.sub('<[^>]+>','',s or '')).strip()
        meta[p['title'][5:]]={'thumb':ii.get('thumburl'),'page':ii.get('descriptionurl'),'artist':strip(m.get('Artist',{}).get('value'))[:80],'license':m.get('LicenseShortName',{}).get('value','')}
    time.sleep(2)
ok=0
for e in L:
    if 'img' not in e:continue
    if not PHOTOS:del e['img'];continue
    f=urllib.parse.unquote(e['img'].rsplit('/',1)[1]).replace('_',' ')
    m=meta.get(f)
    del e['img']
    if not m or not m['thumb']:continue
    lic=m['license']
    if not re.search(r'CC|Public domain|PD|GFDL',lic,re.I):continue
    out=f"img/d/{e['id']}.jpg"
    if os.path.exists(''+out):
        e['photo']={'src':out,'by':m['artist'] or 'Onbekend','license':lic,'page':m['page']};ok+=1;continue
    try:
        data=get(m['thumb'])
        if data[:3]!=b'\xff\xd8\xff':continue
        open(''+out,'wb').write(data)
        e['photo']={'src':out,'by':m['artist'] or 'Onbekend','license':lic,'page':m['page']}
        ok+=1
        json.dump(sorted(L,key=lambda e:e['name']),open('distilleries.json','w'),ensure_ascii=False,indent=0)
    except Exception as ex:print('fail',e['name'],ex)
    time.sleep(2)
L.sort(key=lambda e:e['name'])
json.dump(L,open('distilleries.json','w'),ensure_ascii=False,indent=0)
print(len(L),'distilleries',ok,'photos')
