# geglättete Bilder als WebP ablegen, so groß wie vorher: python3 -I nahtweb.py <Ordner> …
import sys, os, glob
from PIL import Image; import io
for z in sys.argv[1:]:
    for f in glob.glob(z + '/bild*_neu.png'):
        alt = os.path.getsize(f.replace('_neu.png', '.webp')); im = Image.open(f); lo, hi = 60, 95
        while lo < hi:
            q = (lo + hi + 1) // 2; b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=4)
            if b.tell() <= alt * 1.03: lo = q
            else: hi = q - 1
        im.save(f.replace('.png', '.webp'), 'WEBP', quality=lo, method=6); print(f, 'q', lo, alt, os.path.getsize(f.replace('.png', '.webp')))
