"""Create local, bounded-size product thumbnails from the public Safia catalog."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'public/product-images'
OUTPUT.mkdir(parents=True, exist_ok=True)
catalog = json.loads((ROOT / 'src/safia-catalog.json').read_text())
urls = sorted({product['image'] for product in catalog['products'] if product.get('image')})

def cache(url):
    name = hashlib.sha256(url.encode()).hexdigest()[:24] + '.jpg'
    target = OUTPUT / name
    if target.exists():
        return url, '/product-images/' + name, None
    optimized = 'https://safiabakery.uz/_next/image?' + urlencode({'url': url, 'w': 256, 'q': 90})
    with tempfile.TemporaryDirectory(prefix='safia-image-') as directory:
        incoming = Path(directory) / 'source'
        for source in [optimized, url]:
            result = subprocess.run(['curl', '--fail', '--silent', '--show-error', '--location', '--retry', '1', '--max-time', '35', '-o', str(incoming), source], capture_output=True)
            if result.returncode != 0:
                continue
            converted = subprocess.run(['sips', '-Z', '192', '-s', 'format', 'jpeg', '-s', 'formatOptions', '78', str(incoming), '--out', str(target)], capture_output=True)
            if converted.returncode == 0 and target.exists() and target.stat().st_size > 0:
                return url, '/product-images/' + name, None
        return url, None, 'Download or conversion failed'

manifest = {}
failures = []
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    for index, (url, path, error) in enumerate(pool.map(cache, urls), 1):
        if path:
            manifest[url] = path
        else:
            failures.append(url)
        if index % 50 == 0:
            print(f'{index}/{len(urls)} processed', flush=True)
(ROOT / 'src/product-images.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'cached': len(manifest), 'failed': failures, 'bytes': sum(p.stat().st_size for p in OUTPUT.glob('*.jpg'))}), flush=True)
if failures:
    raise SystemExit(1)
