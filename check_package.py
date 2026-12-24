"""Offline completeness check. Does not launch Escobarium or open player data."""
from pathlib import Path
import hashlib
import tempfile

def verify(folder):
    problems = []
    entries = (folder / 'SHA256SUMS.txt').read_text('utf-8').splitlines()
    if not entries:
        raise ValueError('Empty manifest')
    for line in entries:
        expected, name = line.split('  ', 1)
        file = (folder / name).resolve()
        if not file.is_relative_to(folder):
            raise ValueError('Invalid entry')
        try:
            with file.open('rb') as f:
                checksum = hashlib.file_digest(f, 'sha256').hexdigest()
        except OSError:
            problems.append('Missing or unreadable: ' + name)
            continue
        if expected != checksum:
            problems.append('Changed: ' + name)
    return len(entries), problems

def main():
    root = Path(__file__).resolve().parent
    count, problems = verify(root)
    if problems:
        print(*problems, sep='\n')
        return 1
    print('OK  |  Escobarium 1.5  |  %d files' % count)
    import sqlite3, ssl, grpc
    import google.protobuf
    from sc.game.telemetry.v1.api_pb2 import TelemetryStreamResponse
    TelemetryStreamResponse.FromString(b'')
    with tempfile.TemporaryFile(dir=root) as tmp:
        tmp.write(b'check')
    print('OK  |  gRPC', grpc.__version__, '|  protobuf', google.protobuf.__version__)
    print('OK  |  Local storage, SQLite, SSL and telemetry schema')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
