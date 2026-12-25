"""Package the private catalogue using only its index and curated inputs."""
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[2] / 'research'
TARGET = ROOT / 'portable' / 'Fiction-Atlas-Research.zip'


def pack():
    inventory = json.loads((ROOT / 'inventory.json').read_text())
    payload = (ROOT / 'archive.js').read_text().removeprefix('window.ARCHIVE = ').removesuffix(';\n')
    if json.loads(payload) != inventory:
        raise ValueError('Rebuild the catalogue before packaging it')
    files = {ROOT / f for f in (
        'index.html', 'shelf.css', 'shelf.js', 'archive.js', 'inventory.json', 'revisions.json',
        'README.md', 'REVIEW.md', 'VISUAL-REVIEW.md', 'INDEPENDENT-REVIEW.md',
    )}
    for world in inventory['worlds']:
        files.update((ROOT / world).glob('*.json'))
    for record in inventory['records']:
        if not record.get('image'):
            continue
        image = ROOT / record['image']
        image.resolve().relative_to(ROOT / record['series'])
        if sha256(image.read_bytes()).hexdigest() != record['sha256']:
            raise ValueError('Image changed since indexing ' + record['id'])
        files.add(image)
    TARGET.parent.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=TARGET.parent) as staging:
        tmp = Path(staging) / TARGET.name
        with ZipFile(tmp, 'w', compression=ZIP_DEFLATED, compresslevel=6) as z:
            for path in sorted(files):
                if path.resolve() != path or not path.is_file():
                    raise ValueError('Expected a regular archive file ' + str(path))
                z.write(path, path.relative_to(ROOT))
        with ZipFile(tmp) as z:
            if z.testzip() or len(z.namelist()) != len(files):
                raise ValueError('Package verification failed')
            for path in files:
                if z.read(path.relative_to(ROOT).as_posix()) != path.read_bytes():
                    raise ValueError('Archive mismatch ' + str(path))
        # Preserve the last good package if any step above fails.
        tmp.replace(TARGET)
    print(f'Verified {len(files)} files in {TARGET.relative_to(ROOT)}')


if __name__ == '__main__':
    pack()
