"""Fetch one main VOA video per lesson from the archived public video sources."""
import concurrent.futures
import html
import json
import re
from pathlib import Path
from datetime import datetime, timezone
from fetch_learning_data import RAW, REPORT, download, digest, log


def main():
    path = RAW / "voa/lessons.json"
    lessons = json.loads(path.read_text(encoding="utf-8"))
    def one(lesson):
        page = (RAW / "voa" / lesson["path"]).read_text(encoding="utf-8")
        block = re.search(r"<video\b[^>]*>(.*?)</video>", page, re.S | re.I)
        urls = re.findall(r'''(?:src|href)=["']([^"']+\.mp4[^"']*)["']''', block[1] if block else page, re.I)
        urls = list(dict.fromkeys(html.unescape(url) for url in urls))
        urls = [url for url in urls if "voa-video" in url or "voanews" in url]
        if not urls:
            lesson["videoError"] = "No public MP4 source found on archived page"
            return lesson
        url = next((url for url in urls if "240p" in url), next((url for url in urls if "360p" in url), urls[0]))
        filename = f"lesson-{lesson['number']:02}.mp4"
        try:
            target = download(url, RAW / "voa/video" / filename)
            lesson["video"] = {"url": url, "path": "video/" + filename, "bytes": target.stat().st_size, "sha256": digest(target)}
            lesson.pop("videoError", None)
            log(f"VOA {lesson['number']:02}: video {target.stat().st_size / 1e6:.1f} MB")
        except Exception as exc:
            lesson["videoError"] = str(exc)
        return lesson
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        lessons = list(pool.map(one, lessons))
    path.write_text(json.dumps(lessons, ensure_ascii=False, indent=2), encoding="utf-8")
    report = json.loads(REPORT.read_text(encoding="utf-8"))
    item = report["sources"]["voa"]
    item["videoRequested"] = True
    item["videoFiles"] = sum(bool(lesson.get("video")) for lesson in lessons)
    item["videoErrors"] = [{"lesson": lesson["number"], "error": lesson["videoError"]} for lesson in lessons if lesson.get("videoError")]
    item["status"] = "downloaded" if len(lessons) == 52 and not item["videoErrors"] else "partial"
    files = [file for file in (RAW / "voa").rglob("*") if file.is_file()]
    item["diskBytes"] = sum(file.stat().st_size for file in files); item["files"] = len(files)
    report["updatedAt"] = datetime.now(timezone.utc).isoformat()
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    log(f"VOA media: {item['videoFiles']}/{len(lessons)} main videos. Errors: {len(item['videoErrors'])}")


if __name__ == "__main__": main()
