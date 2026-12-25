import sys, pypdfium2 as p
src, out, scale = sys.argv[1], sys.argv[2], float(sys.argv[3])
d = p.PdfDocument(src); im = d[0].render(scale=scale).to_pil(); im.save(out); print(out.split('/')[-1], im.size)
