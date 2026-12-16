"""Build bounded ZIP assets suitable for attaching to a GitHub Release."""
import argparse
import hashlib
import json
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-mb", type=int, default=500)
    args = parser.parse_args()
    if not 10 <= args.max_mb <= 1500: raise SystemExit("Choose a pack size between 10 and 1500 MB")
    output = ROOT / "data/packages"; output.mkdir(parents=True, exist_ok=True)
    files = sorted(file for folder in [ROOT / "public/content", ROOT / "public/media"] for file in folder.rglob("*") if file.is_file())
    if not files: raise SystemExit("Run npm run data:import first")
    groups = []; group = []; count = 0
    for file in files:
        size = file.stat().st_size
        if size >= 2 * 1024**3: raise SystemExit(f"Individual file exceeds Release asset limit: {file}")
        if group and count + size > args.max_mb * 1000000: groups.append(group); group = []; count = 0
        group.append(file); count += size
    if group: groups.append(group)
    packs = []
    for index, group in enumerate(groups, 1):
        name = f"learning-data-{index:03}.zip"; target = output / name
        with zipfile.ZipFile(target, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            for file in group:
                archive.write(file, file.relative_to(ROOT).as_posix(), compress_type=zipfile.ZIP_STORED if file.suffix.lower() in [".mp3", ".mp4", ".webp", ".jpg", ".png"] else zipfile.ZIP_DEFLATED)
        sha = hashlib.sha256()
        with target.open("rb") as stream:
            for block in iter(lambda: stream.read(1024 * 1024), b""): sha.update(block)
        packs.append({"file": name, "bytes": target.stat().st_size, "sha256": sha.hexdigest(), "files": len(group)})
        print(f"{name}: {target.stat().st_size / 1e6:.1f} MB, {len(group)} files", flush=True)
    manifest = {"version": 1, "createdAt": datetime.now(timezone.utc).isoformat(), "packs": packs,
                "install": "python scripts/install_content_pack.py <downloaded-zip> --sha256 <checksum>"}
    (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__": main()
