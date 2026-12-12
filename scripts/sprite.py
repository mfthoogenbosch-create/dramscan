import json,sys,os
from PIL import Image,ImageOps
root=''
def build(items,key,prefix,W,H,cols=10,per=100):
    os.makedirs(root+'sp',exist_ok=True)
    have=[x for x in items if x.get(key)]
    for s in range(0,len(have),per):
        grp=have[s:s+per];rows=(len(grp)+cols-1)//cols
        sheet=Image.new('RGB',(W*cols,H*rows),(240,236,232))
        for i,x in enumerate(grp):
            src=x[key]['src'] if isinstance(x[key],dict) else x[key]
            try:
                im=Image.open(root+src).convert('RGB')
                im=ImageOps.fit(im,(W,H),Image.LANCZOS,centering=(.5,.45))
                sheet.paste(im,((i%cols)*W,(i//cols)*H))
            except Exception as e:print('skip',src,e);continue
            ref={'f':f'sp/{prefix}{s//per}.jpg','c':i%cols,'r':i//cols,'cols':cols,'rows':rows}
            if isinstance(x[key],dict):x[key].update(ref);x[key].pop('src',None)
            else:x[key]=ref
        sheet.save(root+f'sp/{prefix}{s//per}.jpg',quality=80,optimize=True,progressive=True)
    return items
which=sys.argv[1]
if which=='p':
    P=json.load(open(root+'products.json'))
    build(P,'img','p',200,260)
    json.dump(P,open(root+'products.json','w'),ensure_ascii=False,separators=(',',':'))
else:
    D=json.load(open(root+'distilleries.json'))
    build(D,'photo','d',400,250)
    json.dump(D,open(root+'distilleries.json','w'),ensure_ascii=False,separators=(',',':'))
