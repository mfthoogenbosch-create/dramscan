"""Maakt per product een kleine fototegel t/<ean>.webp (200x260) met een vaste
presentatie: hele fles in beeld op een lichte tegel. Witte achtergronden worden
weggeknipt; andere foto's komen als afgeronde foto met schaduw op de tegel.
De app laadt elke tegel pas als hij in beeld komt (loading="lazy").
Gebruik: python3 scripts/tiles.py  (leest products.json en img/p/<ean>.jpg,
zet img:"t/<ean>.webp" in products.json)."""
import json,os,glob
from PIL import Image,ImageOps,ImageDraw,ImageFilter,ImageChops
W,H=200,260
BG=(246,241,236)
def border_mean(im):
    w,h=im.size;s=[]
    for x in range(0,w,max(1,w//25)):s+=[im.getpixel((x,0)),im.getpixel((x,h-1))]
    for y in range(0,h,max(1,h//25)):s+=[im.getpixel((0,y)),im.getpixel((w-1,y))]
    return sum(sum(c)/3 for c in s)/len(s)
def fit(im,mw,mh):
    k=min(mw/im.width,mh/im.height);return im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
def tile(path):
    im=Image.open(path).convert('RGB')
    cell=Image.new('RGB',(W,H),BG)
    if border_mean(im)>228:
        g=ImageOps.invert(im.convert('L')).point(lambda v:255 if v>18 else 0)
        box=g.getbbox() or (0,0,im.width,im.height)
        im=im.crop(box);im=fit(im,W*.80,H*.86)
        im=ImageChops.multiply(im,Image.new('RGB',im.size,BG))
        x=(W-im.width)//2;y=H-im.height-int(H*.06)
        sh=Image.new('L',(W,H),0);ImageDraw.Draw(sh).ellipse((x+im.width*.1,y+im.height-6,x+im.width*.9,y+im.height+8),fill=70)
        cell.paste((205,196,188),(0,0),sh.filter(ImageFilter.GaussianBlur(5)))
        cell.paste(im,(x,y))
    else:
        im=ImageOps.autocontrast(im,cutoff=1)
        im=fit(im,W-16,H-16);x=(W-im.width)//2;y=(H-im.height)//2
        sh=Image.new('L',(W,H),0);ImageDraw.Draw(sh).rounded_rectangle((x+2,y+5,x+im.width+2,y+im.height+5),12,fill=90)
        cell.paste((190,180,172),(0,0),sh.filter(ImageFilter.GaussianBlur(6)))
        m=Image.new('L',im.size,0);ImageDraw.Draw(m).rounded_rectangle((0,0,im.width-1,im.height-1),12,fill=255)
        cell.paste(im,(x,y),m)
    return cell
def source(p):
    """Foto van het product zelf, anders van een van zijn andere barcodes."""
    for e in [p['ean'],*p.get('alt',[])]:
        if os.path.exists(f'img/p/{e}.jpg'):return e
def main():
    P=json.load(open('products.json'));os.makedirs('t',exist_ok=True);keep=set()
    for p in P:
        p.pop('img',None)
        e=source(p)
        if not e:continue
        out=f't/{e}.webp';keep.add(out)
        if not os.path.exists(out):tile(f'img/p/{e}.jpg').save(out,quality=78,method=6)
        p['img']=out
    for f in glob.glob('t/*.webp'):
        if f not in keep:os.remove(f)
    json.dump(P,open('products.json','w'),ensure_ascii=False,separators=(',',':'))
    print(len(keep),'tegels')
main()
