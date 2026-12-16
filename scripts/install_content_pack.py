"""Verify and install a Release ZIP into public/content or public/media only."""
import argparse
import hashlib
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("archive", type=Path)
    parser.add_argument("--sha256", required=True)
    args = parser.parse_args()
    sha = hashlib.sha256()
    with args.archive.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""): sha.update(block)
    if sha.hexdigest().lower() != args.sha256.lower(): raise SystemExit("Checksum mismatch; nothing installed")
    with zipfile.ZipFile(args.archive) as archive:
        # Validate the entire archive before writing any files.
        for entry in archive.infolist():
            relative = PurePosixPath(entry.filename)
            destination = ROOT.joinpath(*relative.parts).resolve()
            allowed = any(destination.is_relative_to((ROOT / folder).resolve()) for folder in ["public/content", "public/media"])
            if relative.is_absolute() or ".." in relative.parts or not allowed or "\\" in entry.filename:
                raise SystemExit("Unsafe archive member; nothing installed")
        for entry in archive.infolist():
            if entry.is_dir(): continue
            destination = ROOT.joinpath(*PurePosixPath(entry.filename).parts)
            destination.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(entry) as source, destination.open("wb") as output:
                for block in iter(lambda: source.read(1024 * 1024), b""): output.write(block)
    print(f"Installed {args.archive.name}")


if __name__ == "__main__": main()
