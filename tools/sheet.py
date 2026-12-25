import sys
from PIL import Image
d, w, *n = sys.argv[1:]; w = int(w); I = [Image.open(f'{d}/{k}.jpg') for k in n]; c = 2 if len(I) > 1 else 1; h = [round(i.height * w / i.width) for i in I]; H = max(h); W = Image.new('RGB', (w * c, H * -(-len(I) // c)))
for i, im in enumerate(I): W.paste(im.resize((w, h[i]), Image.LANCZOS), ((i % c) * w, i // c * H))
W.save(f'{d}/all.jpg', quality=90)
