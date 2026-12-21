"""Assemble Pages outside Git from an integrity-pinned version of the web game."""
import argparse
import hashlib
import json
import re
import tempfile
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from build import DATA, audit, build

# The digest covers all 22 resource names and complete file checksums.
PACK = 'e9c4e7ca91baee0b4276c5586db02a8b3251aae1695b8b5936adb5e0f6c07e53'


def fetch(base, name, limit):
    for attempt in range(3):
        try:
            request = urllib.request.Request(base + name, headers={'User-Agent': 'Shipai-Pages-Builder/1.0'})
            with urllib.request.urlopen(request, timeout=55) as response:
                if response.status != 200 or response.url != base + name:
                    raise ValueError('Unexpected response')
                data = response.read(limit + 1)
            if not 0 < len(data) <= limit:
                raise ValueError('Wrong size')
            return data
        except (ValueError, OSError) as error:
            if attempt == 2:
                raise RuntimeError('Cannot read verified input: ' + (name or 'index')) from error
            time.sleep(attempt + 1)


def get_resources(base):
    # Only parse data from the previous site. Never execute its JavaScript.
    html = fetch(base, '', 512_000).decode('utf8')
    scripts = sorted(set(re.findall(r'\bplay(?:02|04|05|26|52|53)-[a-f0-9]{12}\.js\b', html)))
    if len(scripts) != 6:
        raise ValueError('Missing game scripts')
    resources = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for blob in pool.map(lambda n: fetch(base, n, 5_000_000), scripts):
            js = blob.decode('utf8')
            for k, value in re.findall(r'(?m)^const (\w+)=(.+);$', js):
                if k in DATA:
                    resources[k + '.json'] = value.encode('utf8')
            extra = re.findall(r'(?m)^Object\.assign\(extraFrames5,(\{.*\})\);$', js)
            if extra:
                for k, value in zip(('extraViews', 'extraRoutes'), extra, strict=True):
                    resources[k + '.json'] = value.encode('utf8')
        if set(resources) != {k + '.json' for k in DATA}:
            raise ValueError('Incomplete scene data')
        images = sorted(json.loads(resources['offlineAssets.json']).values())
        chunks = sorted(n for n, _ in json.loads(resources['publicChunks.json']))
        if len(images) != 6 or len(chunks) != 6:
            raise ValueError('Unexpected asset count')
        names = images + chunks
        if not all(re.fullmatch(r'(?:texture-[a-f0-9]{12}\.jpg|campus-\d{2}-[a-f0-9]{12}\.bin)', n) for n in names):
            raise ValueError('Unrecognized file name')
        resources.update(zip(names, pool.map(lambda n: fetch(base, n, 5_000_000), names)))
    verify(resources)
    return resources


def verify(resources):
    checksums = {k: hashlib.sha256(v).hexdigest() for k, v in resources.items()}
    if hashlib.sha256(json.dumps(checksums, sort_keys=True).encode('ascii')).hexdigest() != PACK:
        raise ValueError('Resource set changed, deployment canceled')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--seed', default='', help='Optional public preview ID for first publication')
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    audit()
    base = 'https://gaoshpu123.github.io/shipai-campus/'
    if args.seed:
        if not re.fullmatch('[a-z0-9]{4,16}', args.seed):
            parser.error('Expected a public preview ID')
        base = 'https://dropfly.cn/' + args.seed + '/'
    assets = get_resources(base)
    with tempfile.TemporaryDirectory(prefix='shipai-resources-') as staging:
        for name, data in assets.items():
            (Path(staging) / name).write_bytes(data)
        build(assets=Path(staging).resolve(), out=args.out.resolve())


if __name__ == '__main__':
    main()
