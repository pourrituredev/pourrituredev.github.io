#!/usr/bin/env python3
"""Put content fingerprints on asset links, so visitors never get stale files.
Runs by itself before each commit once enabled: git config core.hooksPath .githooks"""
import hashlib, json, pathlib, re

root = pathlib.Path(__file__).resolve().parent
assets = root / 'assets'
tag = lambda f: hashlib.sha256(f.read_bytes()).hexdigest()[:8]


def write(f, text):
    if f.read_text() != text:
        f.write_text(text)


for css in assets.glob('*.css'):
    write(css, re.sub(r'url\(([\w.-]+\.webp)(?:\?\w+)?\)', lambda m: f'url({m[1]}?{tag(assets / m[1])})', css.read_text()))

modules = json.dumps({'imports': {f'/assets/{f.name}': f'/assets/{f.name}?{tag(f)}' for f in sorted(assets.glob('*.js'))}}, separators=(',', ':'))
pages = [root / 'index.html', *root.glob('*/index.html')]
version = hashlib.sha256()
for f in sorted(assets.iterdir()):
    version.update(f.read_bytes())
for page in pages:  # the version also covers the pages' own text
    version.update(re.sub(r'<meta name="version".*?>|<script type="importmap">.*?</script>|\?\w{8}(?=")', '', page.read_text()).encode())
for page in pages:
    text = re.sub(r'(<meta name="version" content=")\w*', rf'\g<1>{version.hexdigest()[:8]}', page.read_text())
    text = re.sub(r'(<script type="importmap">).*?(</script>)', lambda m: m[1] + modules + m[2], text)
    text = re.sub(r'((?:href|src)="(?:\.\./)?assets/([\w.-]+\.(?:js|css|svg|png)))(?:\?\w+)?"', lambda m: f'{m[1]}?{tag(assets / m[2])}"', text)
    write(page, text)
