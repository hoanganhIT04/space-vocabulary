"""Download pinned source snapshots and English/Vietnamese course resources.

Only the standard library is required. Downloaded third-party code is never run.
Re-run to resume: complete files are reused and unsuccessful sources are retried.
"""
import argparse
import bz2
import concurrent.futures
import gzip
import hashlib
import html
import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
RAW = DATA / "raw"
CACHE = DATA / "cache"
REPORT = DATA / "download-report.json"
LOCK = threading.Lock()
HEADERS = {"User-Agent": "GameLearnEnglish/1.0 (personal educational resource archiver)", "Accept": "*/*"}
records = {}


def log(message):
    with LOCK:
        print(message, flush=True)


def request(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=90)


def get_json(url):
    with request(url) as response:
        return json.load(response)


def digest(path):
    hasher = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            hasher.update(block)
    return hasher.hexdigest()


def download(url, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists() and path.stat().st_size:
        return path
    part = path.with_name(path.name + ".part")
    for attempt in range(3):
        try:
            with request(url) as response, part.open("wb") as output:
                count = 0
                last = time.monotonic()
                while block := response.read(1024 * 1024):
                    output.write(block)
                    count += len(block)
                    if time.monotonic() - last > 15:
                        log(f"  {path.name}: {count / 1e6:.1f} MB")
                        last = time.monotonic()
                length = response.headers.get("Content-Length")
                if length and count != int(length):
                    raise IOError(f"Incomplete download: {count}/{length}")
            part.replace(path)
            return path
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2 * (attempt + 1))


def unpack(archive, target, strip_root=False):
    target.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive) as bundle:
        for entry in bundle.infolist():
            parts = Path(entry.filename).parts
            if strip_root:
                parts = parts[1:]
            if not parts or entry.is_dir():
                continue
            destination = target.joinpath(*parts).resolve()
            if not destination.is_relative_to(target.resolve()):
                raise ValueError("Archive path escapes target")
            destination.parent.mkdir(parents=True, exist_ok=True)
            with bundle.open(entry) as source, destination.open("wb") as output:
                while block := source.read(1024 * 1024):
                    output.write(block)


def write_report():
    with LOCK:
        payload = {"updatedAt": datetime.now(timezone.utc).isoformat(), "sources": records}
        temp = REPORT.with_suffix(".tmp")
        temp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        temp.replace(REPORT)


def snapshot(source):
    target = RAW / source["id"]
    marker = target / ".snapshot.json"
    if marker.exists():
        return json.loads(marker.read_text(encoding="utf-8"))
    commit = get_json(f"https://api.github.com/repos/{source['repo']}/commits/HEAD")["sha"]
    archive_url = f"https://codeload.github.com/{source['repo']}/zip/{commit}"
    archive = download(archive_url, CACHE / f"{source['id']}-{commit}.zip")
    log(f"Extracting {source['id']} ({archive.stat().st_size / 1e6:.1f} MB compressed)")
    unpack(archive, target, strip_root=True)
    result = {"commit": commit, "downloadUrl": archive_url, "archiveBytes": archive.stat().st_size,
              "sha256": digest(archive)}
    marker.write_text(json.dumps(result, indent=2), encoding="utf-8")
    return result


def links(text, base):
    return list(dict.fromkeys(urllib.parse.urljoin(base, html.unescape(url))
                for url in re.findall(r'''href=["']([^"']+)["']''', text, re.I)))


def save_page(url, target):
    download(url, target)
    return target.read_text(encoding="utf-8", errors="replace")


def web_book(source, pages, prefix, limit=180):
    target = RAW / source["id"]
    saved = []
    failures = []
    attempted = set()
    queue = list(pages)
    while queue and len(saved) < limit:
        url = queue.pop(0).split("#")[0]
        if not url or url in attempted:
            continue
        attempted.add(url)
        name = hashlib.sha1(url.encode()).hexdigest()[:16] + ".html"
        try:
            text = save_page(url, target / "pages" / name)
        except Exception as exc:
            failures.append({"url": url, "error": str(exc)})
            continue
        saved.append({"url": url, "path": "pages/" + name})
        for child in links(text, url):
            child = child.split("#")[0]
            if child.startswith(prefix) and "?" not in child and not re.search(r"\.(pdf|epub|jpg|png|zip)$", child, re.I):
                if child not in queue and child not in [x["url"] for x in saved]:
                    queue.append(child)
        if len(saved) % 10 == 0:
            log(f"  {source['id']}: {len(saved)} pages")
    (target / "pages.json").write_text(json.dumps(saved, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"pages": len(saved), "pendingPages": len(queue), "pageErrors": failures}


def external(source, include_video):
    target = RAW / source["id"]
    target.mkdir(parents=True, exist_ok=True)
    sid = source["id"]
    if sid == "kaikki-vi":
        text = save_page(source["url"], target / "index.html")
        url = next(u for u in links(text, source["url"]) if u.endswith(".jsonl.gz") and "extract" in u and "error" not in u)
        packed = download(url, target / "vi-extract.jsonl.gz")
        output = target / "vi-extract.jsonl"
        if not output.exists():
            with gzip.open(packed, "rb") as src, output.open("wb") as dst:
                while block := src.read(1024 * 1024): dst.write(block)
        return {"downloadUrl": url, "sha256": digest(packed), "unpackedBytes": output.stat().st_size}
    if sid == "tatoeba":
        # Detailed sentences retain contributor usernames for attribution.
        assets = {
            "eng_sentences_detailed.tsv.bz2": "https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences_detailed.tsv.bz2",
            "vie_sentences_detailed.tsv.bz2": "https://downloads.tatoeba.org/exports/per_language/vie/vie_sentences_detailed.tsv.bz2",
            "links.tar.bz2": "https://downloads.tatoeba.org/exports/links.tar.bz2",
        }
        result = []
        for filename, url in assets.items():
            path = download(url, target / filename)
            result.append({"url": url, "file": filename, "bytes": path.stat().st_size, "sha256": digest(path)})
        save_page(source["url"], target / "attribution.html")
        return {"assets": result, "audio": "Not included: contributor-specific licensing; English/Vietnamese text and links only"}
    if sid == "wordnet":
        text = save_page(source["url"], target / "index.html")
        url = next(u for u in links(text, source["url"]) if "json.zip" in u and "plus" not in u)
        packed = download(url, target / "wordnet-json.zip")
        unpack(packed, target / "json")
        return {"downloadUrl": url, "sha256": digest(packed)}
    if sid == "esol":
        result = {}
        export_page = "https://openlibrary-repo.ecampusontario.ca/jspui/handle/123456789/759"
        text = save_page(export_page, target / "exports.html")
        for url in links(text, export_page):
            if ".pdf" in url or ".xml" in url or ".epub" in url:
                name = urllib.parse.unquote(urllib.parse.urlparse(url).path.rsplit("/", 1)[-1])
                download(url, target / "exports" / name)
        result.update(web_book(source, [source["url"]], source["url"]))
        # Original workbook contains the live H5P activities missing from some mirrors.
        try:
            original = "https://openoregon.pressbooks.pub/esol23/"
            web_book({**source, "id": "esol-original"}, [original], original)
        except Exception as exc:
            result["originalWorkbookError"] = str(exc)
        return result
    if sid == "wikibooks":
        return web_book(source, [source["url"]], source["url"], limit=150)
    if sid == "voa":
        text = save_page(source["url"], target / "index.html")
        course_urls = [u for u in links(text, source["url"]) if "/a/" in u and "lesson" in u.lower()]
        # Course landing page and lesson list can have different pagination.
        for match in re.findall(r'''https?://learningenglish\.voanews\.com/[^\s"'<>]+''', text):
            if "/a/" in match and "lesson" in match.lower(): course_urls.append(html.unescape(match))
        if not course_urls:
            raise ValueError("Could not discover VOA lesson pages")
        lesson_pages = []
        seen_numbers = set()
        numbered = {urllib.parse.urljoin(source["url"], html.unescape(url)): int(number)
                    for url, number in re.findall(r'href="([^"]+)"[^>]*title="Lesson (\d+)', text, re.I)}
        pending = list(dict.fromkeys(course_urls + list(numbered)))
        while pending and len(seen_numbers) < 52:
            url = pending.pop(0)
            match = re.search(r"lesson[-_ ](\d+)", url, re.I)
            number = numbered.get(url, int(match[1]) if match else 0)
            if not 1 <= number <= 52 or number in seen_numbers: continue
            page = save_page(url, target / "lessons" / f"{number:02}.html")
            seen_numbers.add(number)
            item = {"number": number, "url": url, "path": f"lessons/{number:02}.html", "media": []}
            all_urls = list(dict.fromkeys(html.unescape(u).replace("\\/", "/") for u in re.findall(r'''https?[^\s"'<>]+''', page)))
            for child in links(page, url):
                if "/a/" in child and "lesson" in child.lower(): pending.append(child)
            for media in all_urls:
                if re.search(r"\.(pdf|mp3)(\?|$)", media) and any(host in media for host in ["voanews.com", "voanews.eu"]):
                    filename = urllib.parse.urlparse(media).path.rsplit("/", 1)[-1]
                    try:
                        download(media, target / "media" / filename)
                        item["media"].append({"url": media, "path": "media/" + filename})
                    except Exception as exc: item.setdefault("mediaErrors", []).append(str(exc))
            if include_video:
                videos = [u for u in all_urls if re.search(r"\.mp4(\?|$)", u) and ("voanews" in u or "voa-video" in u)]
                # Pick one low/medium-sized main recording; retain other links in the page snapshot.
                videos.sort(key=lambda u: (0 if re.search(r"240p|360p|_240|_360|_hq", u) else 1, len(u)))
                if videos:
                    video = videos[0]
                    filename = f"lesson-{number:02}.mp4"
                    try:
                        download(video, target / "video" / filename)
                        item["video"] = {"url": video, "path": "video/" + filename}
                    except Exception as exc: item["videoError"] = str(exc)
            lesson_pages.append(item)
            log(f"  VOA lesson {number}: saved ({len(seen_numbers)}/52)")
        plans = "https://learningenglish.voanews.com/a/6220041.html"
        page = save_page(plans, target / "lesson-plans.html")
        for url in links(page, plans):
            if ".pdf" in url: download(url, target / "lesson-plans.pdf")
        save_page("https://learningenglish.voanews.com/p/6861.html", target / "usage-policy.html")
        (target / "lessons.json").write_text(json.dumps(sorted(lesson_pages, key=lambda x: x["number"]), ensure_ascii=False, indent=2), encoding="utf-8")
        return {"lessons": len(seen_numbers), "missingLessons": sorted(set(range(1, 53)) - seen_numbers), "videoRequested": include_video}
    raise ValueError(f"Unknown external source: {sid}")


def run_source(source, include_video):
    sid = source["id"]
    started = datetime.now(timezone.utc).isoformat()
    log(f"START {sid}")
    try:
        result = snapshot(source) if source.get("repo") else external(source, include_video)
        files = [p for p in (RAW / sid).rglob("*") if p.is_file()]
        result = {**source, **result, "status": "downloaded", "downloadedAt": started,
                  "files": len(files), "diskBytes": sum(p.stat().st_size for p in files)}
        if result.get("missingLessons") or result.get("pendingPages"):
            result["status"] = "partial"
    except Exception as exc:
        result = {**source, "status": "failed", "attemptedAt": started, "error": str(exc)}
    with LOCK:
        records[sid] = result
    write_report()
    log(f"{result['status'].upper()} {sid}: {result.get('diskBytes', 0) / 1e6:.1f} MB {result.get('error', '')}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", nargs="*", help="Only these source IDs")
    parser.add_argument("--video", action="store_true", help="Include a main video for each VOA lesson when discoverable")
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    RAW.mkdir(parents=True, exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    if REPORT.exists(): records.update(json.loads(REPORT.read_text(encoding="utf-8")).get("sources", {}))
    sources = json.loads((DATA / "sources.json").read_text(encoding="utf-8"))["sources"]
    if args.only: sources = [s for s in sources if s["id"] in args.only]
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as pool:
        list(pool.map(lambda source: run_source(source, args.video), sources))
    failed = [s["id"] for s in sources if records[s["id"]]["status"] != "downloaded"]
    log(f"Finished. Sources needing attention: {failed}")
    return int(bool(failed))


if __name__ == "__main__":
    raise SystemExit(main())
