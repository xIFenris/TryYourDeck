"""One cropped card per line. No files, logs or remote inference."""
import base64
import contextlib
import io
import json
import os
import sys

os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
if "--prepare" not in sys.argv:
    os.environ["HF_HUB_OFFLINE"] = "1"

with contextlib.redirect_stdout(sys.stderr):
    import collector_vision as cvg
    from PIL import Image
    catalog = cvg.Catalog.load("mtg", offline="--prepare" not in sys.argv)
    embedder = catalog.embedder
    if "--prepare" in sys.argv:
        embedder.embed(Image.new("RGB", (448, 448)))
        raise SystemExit(0)

def match(line):
    with Image.open(io.BytesIO(base64.b64decode(line.strip(), validate=True))) as image:
        if image.format != "JPEG" or image.size != (224, 312):
            return []
        crop = image.convert("RGB").resize((448, 448))
    scores = {}
    for view in (crop, crop.rotate(180)):
        for hit in catalog.search_records(embedder.embed(view), top_k=16):
            name = hit["name"]
            scores[name] = max(scores.get(name, -1), float(hit["score"]))
    return sorted(scores.items(), key=lambda item: -item[1])

for line in sys.stdin:
    try:
        with contextlib.redirect_stdout(sys.stderr):
            result = match(line)
        print(json.dumps(result, allow_nan=False), flush=True)
    except Exception:
        print("null", flush=True)
