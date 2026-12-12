import sys,csv
csv.field_size_limit(10**9)
r=csv.reader(sys.stdin,delimiter='\t',quoting=csv.QUOTE_NONE)
h=next(r);ix={k:i for i,k in enumerate(h)}
w=csv.writer(open('data/raw/whisky.tsv','w'),delimiter='\t')
keep=['code','product_name','brands','quantity','categories_tags','countries_tags','origins','manufacturing_places','image_url','image_small_url','alcohol_100g','labels_tags','last_modified_t','unique_scans_n']
keep=[k for k in keep if k in ix];w.writerow(keep);n=0
for row in r:
    if len(row)<len(h):continue
    c=row[ix['categories_tags']]
    if 'whisk' in c:
        w.writerow([row[ix[k]] for k in keep]);n+=1
print('rows',n)
