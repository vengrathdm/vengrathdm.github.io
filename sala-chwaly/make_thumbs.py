# Usage: pip install pillow && python make_thumbs.py path/to/core
import sys, pathlib
from PIL import Image
core = pathlib.Path(sys.argv[1])
for folder, width in (("chibi", 340), ("portraits", 400)):
    out = core / "thumbs" / folder
    out.mkdir(parents=True, exist_ok=True)
    for f in (core / folder).glob("*.webp"):
        im = Image.open(f)
        im.thumbnail((width, width * 2))
        im.save(out / f.name, quality=82)
