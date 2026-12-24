"""Compare the release application and resources without executing archive contents."""
import argparse
import hashlib
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', nargs='?', type=Path, help='Original Escobarium 1.5 Windows ZIP')
    args = parser.parse_args()
    manifest = (ROOT / 'source-files.sha256').read_text(encoding='ascii').splitlines()
    expected = {}
    for line in manifest:
        digest, name = line.split('  ', 1)
        if name in expected or not (ROOT / name).resolve().is_relative_to(ROOT):
            raise ValueError(f'Invalid path: {name}')
        expected[name] = digest
    if not expected:
        raise ValueError('Empty manifest')
    errors = []
    for name, digest in expected.items():
        path = ROOT / name
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            errors.append(f'Local difference: {name}')
    if args.archive:
        with ZipFile(args.archive) as z:
            seen = set()
            for item in z.infolist():
                name = item.filename.removeprefix("Escobarium-1.5/")
                if item.is_dir() or name.startswith('runtime/') or name in ('Start.cmd', 'Paketcheck.cmd', 'SHA256SUMS.txt'):
                    continue
                if name in seen or name not in expected:
                    errors.append(f'Duplicate or unexpected archive file: {name}')
                    continue
                seen.add(name)
                with z.open(item) as stream:
                    digest = hashlib.file_digest(stream, 'sha256').hexdigest()
                if digest != expected[name]:
                    errors.append(f'Archive difference: {name}')
            errors.extend(f'Missing in ZIP: {name}' for name in sorted(expected.keys() - seen))
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'{len(expected)} application files matched. Compared with ZIP: {bool(args.archive)}')


if __name__ == '__main__':
    main()
