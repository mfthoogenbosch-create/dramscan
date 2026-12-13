import csv,re,json,urllib.request,urllib.error,time,os
from concurrent.futures import ThreadPoolExecutor
csv.field_size_limit(10**9)
UA={'User-Agent':'StillwoodPrototype/0.1 (research prototype)'}
R=list(csv.DictReader(open('data/raw/whisky.tsv'),delimiter='\t'))
def abv(r):
    try:
        v=float(r['alcohol_100g'])
        if 35<=v<=75:return round(v,1)
        if 70<=v<=150 and 35<=v/2<=75:return round(v/2,1)
    except:pass
    m=re.search(r'(\d{2}(?:[.,]\d)?)\s*%',r['product_name']+' '+r['quantity'])
    if m:
        v=float(m[1].replace(',','.'))
        if 35<=v<=75:return v
    return None
def ml(q):
    q=q.lower().replace(',','.')
    m=re.search(r'(\d+(?:\.\d+)?)\s*(ml|cl|l|litre|liter|g)\b',q)
    if not m:return None
    v=float(m[1]);u=m[2]
    v=v*10 if u=='cl' else v*1000 if u in('l','litre','liter') else v
    return int(v) if 30<=v<=5000 else None
def age(n):
    m=re.search(r'\b(\d{1,2})\s*(?:y\.?\s*o|yo|years?|yrs?|year old|ans|jahre|jaar|años|anni)\b',n,re.I)
    return int(m[1]) if m and 3<=int(m[1])<=60 else None
def typ(c):
    for k,v in [('bourbon','Bourbon'),('tennessee','Tennessee'),('single-malt','Single malt'),('blended','Blend'),('irish','Ierse whiskey'),('japanese','Japans'),('scotch','Scotch'),('rye','Rye')]:
        if k in c:return v
    return 'Whisky'
def country(t):
    m={'en:france':'FR','en:germany':'DE','en:belgium':'BE','en:netherlands':'NL','en:united-kingdom':'GB','en:spain':'ES','en:switzerland':'CH','en:australia':'AU','en:united-states':'US'}
    return [m[x] for x in t.split(',') if x in m]
out=[];jobs=[]
for r in R:
    n=re.sub(r'\s+',' ',r['product_name']).strip()
    if not n or not r['image_url']:continue
    b=r['brands'].split(',')[0].strip()
    code=r['code']
    if not re.fullmatch(r'\d{8,14}',code):continue
    p={'ean':code,'n':n,'brand':b,'type':typ(r['categories_tags']),'abv':abv(r),'ml':ml(r['quantity']),'age':age(n),'sold':country(r['countries_tags']),'scans':int(r['unique_scans_n'] or 0),
       'src':'https://world.openfoodfacts.org/product/'+code}
    url=r['image_url']
    if '.400.jpg' not in url:url=re.sub(r'\.(\d+|full)\.jpg$','.400.jpg',url)
    jobs.append((p,url));out.append(p)
def dl(j):
    p,url=j;f=f"img/p/{p['ean']}.jpg";path=''+f
    if os.path.exists(path):p['img']=f;return
    for k in range(4):
        try:
            d=urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=60).read()
            if d[:3]==b'\xff\xd8\xff':open(path,'wb').write(d);p['img']=f
            return
        except urllib.error.HTTPError as e:
            if e.code==429:time.sleep(5*(k+1));continue
            return
        except Exception:time.sleep(2)
with ThreadPoolExecutor(4) as ex:list(ex.map(dl,jobs))
out=[p for p in out if p.get('img')]
out.sort(key=lambda p:(-p['scans'],p['n']))
json.dump(out,open('products.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),'products with photo')
