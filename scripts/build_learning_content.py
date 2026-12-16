"""Normalize local snapshots into static, attributed application data packs."""
import argparse
import bz2
import csv
import hashlib
import html
import json
import re
import shutil
import sqlite3
import subprocess
import tarfile
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data/raw"
OUT = ROOT / "public/content"
PROCESSED = ROOT / "data/processed"
rejected = []


def read_json(path, default=None):
    return json.loads(path.read_text(encoding="utf-8-sig")) if path.exists() else default


def jsonl(path):
    if path.exists():
        with path.open(encoding="utf-8-sig") as stream:
            for line in stream:
                if line.strip(): yield json.loads(line)


def write(name, obj):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return path


def key(text):
    return re.sub(r"\s+", " ", str(text).strip().lower())


def word_id(text):
    return "dict-" + hashlib.sha1(key(text).encode()).hexdigest()[:14]


def levels():
    result = {}
    for path in (RAW / "cefr-j").glob("*vocabulary*.csv"):
        with path.open(encoding="utf-8-sig", newline="") as stream:
            for row in csv.DictReader(stream):
                word = row.get("headword") or row.get("word")
                level = row.get("CEFR") or row.get("cefr")
                if word and level and key(word) not in result: result[key(word)] = level
    return result


def vocabulary(cefr):
    atlas_path = RAW / "word-atlas-vi/data/word-atlas.json"
    atlas = read_json(atlas_path, read_json(ROOT / "data/cache/atlas-sample.json", []))
    if not isinstance(atlas, list): atlas = atlas.get("words", [])
    result = []
    for row in atlas:
        senses = row.get("senses", [])
        if not row.get("w") or not senses or not senses[0].get("vi"): continue
        examples = row.get("ex", [])
        word = {"id": "atlas-" + row["id"], "en": row["w"], "vi": senses[0]["vi"],
                "ipa": row.get("uk", ""), "topic": row.get("topic", "General"),
                "difficulty": cefr.get(key(row["w"]), row.get("cefr", "")),
                "difficultySource": "cefr-j" if key(row["w"]) in cefr else "word-atlas-vi",
                "difficultyScore": 1 if row.get("cefr") in ["A1", "A2"] else 2 if row.get("cefr") == "B1" else 3,
                "track": "ielts", "tracks": ["general", "ielts"],
                "example": examples[0].get("en", "") if examples else "",
                "exampleVi": examples[0].get("vi", "") if examples else "",
                "senses": senses, "collocations": row.get("col", []), "tip": row.get("tip", ""),
                "sources": ["word-atlas-vi"], "sourceUrl": "https://github.com/thuongtin/word-atlas", "reviewStatus": "community"}
        # Public media paths are resolved only when that exact file is present.
        media_root = RAW / "word-atlas-vi/public/atlas"
        for extension, kind in [("webp", "image"), ("mp3", "audio")]:
            candidates = list((media_root / ("img" if kind == "image" else "audio/uk")).glob(row["id"] + (".webp" if kind == "image" else ".mp3"))) if media_root.exists() else []
            if candidates:
                relative = candidates[0].relative_to(RAW / "word-atlas-vi/public")
                word[kind] = "media/word-atlas/" + relative.as_posix()
        result.append(word)
    # The TOEIC source currently supplies Japanese/Chinese glosses, so join its headwords to the Vietnamese dictionary later.
    toeic = set()
    for path in (RAW / "open-vocabularies/data/en").glob("toeic*.csv"):
        lines = [line for line in path.read_text(encoding="utf-8-sig").splitlines() if not line.startswith("#")]
        for row in csv.DictReader(lines):
            if row.get("expression"): toeic.add(key(row["expression"]))
    return result, toeic


def dictionary(cefr, atlas, toeic):
    entries = {}
    path = RAW / "en-vi-dictionary/dictionary_en_vi.db"
    if path.exists():
        connection = sqlite3.connect(f"file:{path.as_posix()}?mode=ro", uri=True)
        pronunciations = dict(connection.execute("SELECT word_id, ipa FROM pronunciations GROUP BY word_id"))
        query = "SELECT w.id,w.word,d.definition,d.pos,wd.example FROM words w JOIN word_definitions wd ON wd.word_id=w.id JOIN definitions d ON d.id=wd.definition_id WHERE w.lang_code='en' ORDER BY w.id,wd.id"
        for numeric, en, vi, pos, example in connection.execute(query):
            normalized = key(en)
            if normalized not in entries:
                entries[normalized] = {"id": word_id(en), "en": en, "vi": vi, "ipa": pronunciations.get(numeric, ""),
                    "pos": pos or "", "example": example or "", "topic": "Dictionary", "track": "toeic" if normalized in toeic else "general",
                    "tracks": ["general", "toeic"] if normalized in toeic else ["general"],
                    "difficulty": cefr.get(normalized, ""), "sources": ["en-vi-dictionary"],
                    "sourceUrl": "https://github.com/skypediacode/english-vietnamese-dictionary", "senses": []}
            if len(entries[normalized]["senses"]) < 6:
                entries[normalized]["senses"].append({"vi": vi, "pos": pos or "", "example": example or ""})
        connection.close()
    kaikki_count = 0
    with (PROCESSED / "kaikki-en.jsonl").open("w", encoding="utf-8") as extracted:
        for row in jsonl(RAW / "kaikki-vi/vi-extract.jsonl"):
            if row.get("lang_code") != "en" or not row.get("word"): continue
            kaikki_count += 1
            extracted.write(json.dumps(row, ensure_ascii=False) + "\n")
            glosses = [g for sense in row.get("senses", []) for g in sense.get("glosses", []) if isinstance(g, str)]
            if glosses and key(row["word"]) not in entries:
                en = row["word"]
                entries[key(en)] = {"id": word_id(en), "en": en, "vi": glosses[0], "ipa": "", "pos": row.get("pos", ""),
                    "example": "", "topic": "Dictionary", "track": "general", "tracks": ["general"],
                    "difficulty": cefr.get(key(en), ""), "sources": ["kaikki-vi"],
                    "sourceUrl": "https://vi.wiktionary.org/wiki/" + en.replace(" ", "_"),
                    "senses": [{"vi": g} for g in glosses[:6]]}
    # Keep senses from each source separately rather than presenting mixed definitions as a single original source.
    for word in atlas:
        normalized = key(word["en"])
        if normalized not in entries: entries[normalized] = word.copy()
        else:
            entries[normalized]["relatedSources"] = ["word-atlas-vi"]
            entries[normalized]["tracks"] = list(dict.fromkeys(entries[normalized].get("tracks", []) + ["ielts"]))
        if normalized in toeic:
            word["tracks"].append("toeic")
    toeic_words = []
    for en in sorted(toeic):
        original = entries.get(en)
        if original:
            toeic_words.append({**original, "id": "toeic-source-" + original["id"], "track": "toeic", "tracks": ["toeic"],
                "topic": "Business", "membershipSources": ["open-vocabularies"], "difficultyScore": 2})
    return list(entries.values()), toeic_words, kaikki_count


def sentences():
    root = RAW / "tatoeba"
    vi_path, en_path, link_path = root / "vie_sentences_detailed.tsv.bz2", root / "eng_sentences_detailed.tsv.bz2", root / "links.tar.bz2"
    if not all(p.exists() for p in [vi_path, en_path, link_path]): return []
    def rows(path):
        with bz2.open(path, "rt", encoding="utf-8") as stream:
            yield from csv.reader(stream, delimiter="\t", quoting=csv.QUOTE_NONE)
    vietnamese = {int(row[0]): {"text": row[2], "author": row[3]} for row in rows(vi_path) if len(row) >= 4}
    pairs = defaultdict(list)
    with tarfile.open(link_path, "r:bz2") as archive:
        member = next(m for m in archive if m.isfile())
        with archive.extractfile(member) as stream:
            for line in stream:
                fields = line.split()
                if len(fields) >= 2:
                    en_id, vi_id = int(fields[0]), int(fields[1])
                    if vi_id in vietnamese: pairs[en_id].append(vi_id)
    result = []
    for row in rows(en_path):
        if len(row) < 4 or int(row[0]) not in pairs: continue
        for vi_id in pairs[int(row[0])]:
            vi = vietnamese[vi_id]
            result.append({"id": "tatoeba-" + row[0] + "-" + str(vi_id), "en": row[2], "vi": vi["text"],
                "authors": [row[3], vi["author"]], "sentenceIds": [int(row[0]), vi_id], "sources": ["tatoeba"],
                "sourceUrl": "https://tatoeba.org/en/sentences/show/" + row[0], "translationUrl": "https://tatoeba.org/en/sentences/show/" + str(vi_id)})
    return result


def flatten_answers(value):
    if value is None: return []
    if isinstance(value, dict): return flatten_answers(value.get("value", value.get("answer")))
    if isinstance(value, list): return list(dict.fromkeys(a for v in value for a in flatten_answers(v)))
    return [str(value).strip()] if str(value).strip() else []


def options(value):
    if isinstance(value, dict): return [{"value": str(k), "label": str(v)} for k, v in value.items()]
    if not isinstance(value, list): return []
    return [{"value": str(v.get("key", v.get("label", v.get("id", i)))), "label": str(v.get("text", v.get("value", v.get("label", ""))))} if isinstance(v, dict)
            else {"value": re.match(r"^([A-Z]|[ivx]+)[.)]\s", str(v))[1] if re.match(r"^([A-Z]|[ivx]+)[.)]\s", str(v)) else str(v), "label": str(v)} for i, v in enumerate(value)]


def accepted_question(question):
    answers = question.get("answers", [])
    valid = bool(question.get("prompt", "").strip() and answers and all(isinstance(a, str) and a.strip() for a in answers))
    if question.get("choices"):
        valid = valid and any(key(a) == key(choice["value"]) for a in answers for choice in question["choices"])
    if re.search(r"choose (two|three)|select (two|three)|multiple.*multiple", question.get("instruction", "") + " " + question.get("type", ""), re.I):
        valid = False
    if not valid: rejected.append({"id": question.get("id"), "reason": "Missing prompt or supported answer", "source": question.get("sourceId")})
    return valid


def practice():
    result = []
    if (RAW / "toeic-ocean").exists():
        subprocess.run(["node", "scripts/extract_toeic.mjs"], cwd=ROOT, check=True)
        for row in read_json(PROCESSED / "toeic-static.json", []):
            choices = row.get("choices", [])
            if not 0 <= row["answer"] < len(choices): continue
            part = str(row.get("part") or re.search(r"P(\d)", row["id"])[1])
            q = {"id": "ocean-" + row["id"], "track": "toeic", "skill": "listening" if int(part) < 5 else "reading",
                "part": part, "prompt": row["prompt"], "choices": options(choices), "answers": [choices[row["answer"]]],
                "passage": row.get("passage", ""), "transcript": row.get("audioText", "") or ("\n".join(chr(65 + i) + ". " + choice for i, choice in enumerate(choices)) if part == "1" else ""),
                "explanation": row.get("explanation", ""), "explanationLanguage": "zh", "tags": row.get("tags", []),
                "sourceId": "toeic-ocean", "sourceUrl": "https://github.com/kdeppaei/toeic-question-ocean", "reviewStatus": "community"}
            if row.get("image") and isinstance(row["image"], str): q["image"] = "media/toeic/" + row["image"].lstrip("/")
            if accepted_question(q): result.append(q)
    band = RAW / "bandready/content/core-en/data"
    for kind, skill in [("reading_passages", "reading"), ("listening_scripts", "listening")]:
        for row in jsonl(band / (kind + ".jsonl")):
            payload = row.get("passage_json") or row.get("script_json") or {}
            passage = "\n\n".join((p.get("id", "") + ". " + p["text"]) for t in payload.get("texts", []) for p in t.get("paragraphs", []) if p.get("text"))
            transcript = "\n".join(line.get("speaker", "") + ": " + line.get("text", "") for line in payload.get("lines", []))
            groups = payload.get("question_groups", []) if skill == "reading" else [{"questions": payload.get("questions", [])}]
            for group in groups:
                group_options = options(group.get("options"))
                for index, item in enumerate(group.get("questions", [])):
                    if not isinstance(item, dict): continue
                    qtype = item.get("type", group.get("type", ""))
                    choices = options(item.get("options")) or group_options
                    if "true_false" in qtype: choices = options(["TRUE", "FALSE", "NOT GIVEN"])
                    if "yes_no" in qtype: choices = options(["YES", "NO", "NOT GIVEN"])
                    # Multi-slot tasks remain in raw snapshots until their shared-answer semantics are supported.
                    answers = flatten_answers(item.get("answers", item.get("answer")))
                    if len(item.get("answers", [])) > 1 and isinstance(item.get("answers", [None])[0], list):
                        rejected.append({"id": row["id"], "reason": "Multi-slot answer requires a grouped renderer", "source": "bandready"}); continue
                    q = {"id": "bandready-" + row["id"] + "-" + str(item.get("number", item.get("n", index))),
                        "track": "ielts", "skill": skill, "part": str(payload.get("part", payload.get("position", ""))),
                        "title": row.get("title", ""), "prompt": item.get("prompt", ""), "choices": choices, "answers": answers,
                        "passage": passage, "transcript": transcript, "instruction": item.get("instruction", group.get("instructions_extra", "")),
                        "explanation": item.get("explanation", ""), "explanationLanguage": "en", "evidence": item.get("evidence_quote", ""),
                        "type": qtype, "sourceId": "bandready", "sourceUrl": "https://github.com/Luxshan2000/ielts-prep", "reviewStatus": "community"}
                    image = item.get("asset", {}).get("src") or (group.get("layout") or {}).get("image")
                    if image and (RAW / "bandready/content/core-en" / image).exists():
                        q["image"] = "media/bandready/" + image.removeprefix("media/")
                        q["imageLabels"] = (group.get("layout") or {}).get("labels", [])
                        q["prompt"] = f"Question {item.get('number', item.get('n', index))}: " + q["prompt"]
                    if not re.sub(r"[_\s]", "", item.get("prompt", "")) and not image:
                        rejected.append({"id": q["id"], "reason": "Missing visual or question context", "source": "bandready"}); continue
                    if accepted_question(q): result.append(q)
    prompts = []
    for row in jsonl(band / "writing_prompts.jsonl"):
        prompts.append({"id": "bandready-" + row["id"], "track": "ielts", "skill": "writing", "title": row.get("genre", "Writing"),
            "prompt": row.get("prompt_text", ""), "chart": row.get("chart_spec"), "guidance": row.get("teaching_json", {}).get("plan", {}),
            "sourceId": "bandready", "sourceUrl": "https://github.com/Luxshan2000/ielts-prep"})
    for row in jsonl(band / "speaking_cards.jsonl"):
        payload = row.get("payload_json", {})
        prompts.append({"id": "bandready-" + row["id"], "track": "ielts", "skill": "speaking", "title": row.get("title", "Speaking"),
            "prompt": "\n".join(payload.get("questions", [])) or payload.get("cue_card", {}).get("task", ""), "part": str(row.get("part", "")),
            "sourceId": "bandready", "sourceUrl": "https://github.com/Luxshan2000/ielts-prep"})
    for path in (RAW / "ielts-ai/datasets").rglob("*.json"):
        if "config" in path.name: continue
        data = read_json(path, {})
        if not isinstance(data, dict): continue
        skill = "listening" if "listening" in str(path) else "reading" if "reading" in str(path) else "writing"
        containers = data.get("passages", data.get("sections", []))
        for section in containers:
            for group in section.get("question_groups", []):
                for index, item in enumerate(group.get("questions", [])):
                    qtype = group.get("question_type", "")
                    choices = options(item.get("options")) or options(group.get("options"))
                    if "true-false" in qtype: choices = options(["TRUE", "FALSE", "NOT GIVEN"])
                    if "yes-no" in qtype: choices = options(["YES", "NO", "NOT GIVEN"])
                    q = {"id": "ielts-ai-" + str(item.get("id", str(section.get("id")) + "-" + str(index))),
                        "track": "ielts", "skill": skill, "part": str(section.get("section_number", section.get("passage_number", ""))),
                        "title": data.get("title", ""), "prompt": item.get("text", item.get("question", "")), "choices": choices,
                        "answers": flatten_answers(item.get("accepted_answers", item.get("answer"))), "instruction": group.get("instructions", ""),
                        "passage": section.get("content", ""), "transcript": section.get("transcript", ""), "explanation": item.get("explanation", ""),
                        "sourceId": "ielts-ai", "sourceUrl": "https://github.com/LuchoBazz/ielts-ai-dataset", "reviewStatus": "ai-generated", "type": qtype}
                    mp3 = path.parent / f"section-{section.get('section_number')}.mp3"
                    if mp3.exists(): q["audio"] = "media/ielts-ai/" + mp3.relative_to(RAW / "ielts-ai/datasets").as_posix()
                    if accepted_question(q): result.append(q)
    unique = {q["id"]: q for q in result}
    return list(unique.values()), [p for p in prompts if p["prompt"]]


class Text(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts = []; self.skip = 0
    def handle_starttag(self, tag, attrs):
        if tag in ["script", "style", "svg"]: self.skip += 1
        if tag in ["p", "div", "br", "h1", "h2", "h3", "li"]: self.parts.append("\n")
    def handle_endtag(self, tag):
        if tag in ["script", "style", "svg"]: self.skip = max(0, self.skip - 1)
    def handle_data(self, data):
        if not self.skip: self.parts.append(data)


def plain(text):
    parser = Text(); parser.feed(text)
    return re.sub(r"\n\s*\n+", "\n\n", html.unescape("".join(parser.parts))).strip()


class ArticleText(HTMLParser):
    """Extract teaching paragraphs, excluding embedded player controls and site navigation."""
    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
    def __init__(self):
        super().__init__(); self.stack = []; self.active = False; self.skip = False; self.keep = 0; self.parts = []
    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag in self.VOID:
            if tag == "br" and self.active and not self.skip and self.keep: self.parts.append("\n")
            return
        self.stack.append((tag, self.active, self.skip, self.keep))
        if attrs.get("id") == "article-content":
            self.active = True; self.skip = False; self.keep = 0
        classes = attrs.get("class", "")
        self.skip = self.skip or tag in ["script", "style", "iframe", "audio", "video"] or any(word in classes for word in ["wsw__embed", "media-block", "share", "embed"])
        if self.active and not self.skip and (tag in ["p", "h2", "h3", "h4", "li", "dt", "dd"] or (tag == "div" and not attrs)):
            self.keep += 1; self.parts.append("\n\n")
    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                _, self.active, self.skip, self.keep = self.stack[index]
                del self.stack[index:]
                return
    def handle_data(self, data):
        if self.active and not self.skip and self.keep: self.parts.append(data)
    def text(self):
        return re.sub(r"[ \t]+", " ", re.sub(r"\n\s*\n+", "\n\n", "".join(self.parts))).strip()


def resources():
    result = []
    for row in read_json(RAW / "voa/lessons.json", []):
        page = (RAW / "voa" / row["path"]).read_text(encoding="utf-8")
        title = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S)
        # Keep a local safe text snapshot; never inject third-party HTML into the app.
        article = ArticleText(); article.feed(page)
        text = article.text()
        resource = {"id": "voa-" + str(row["number"]), "number": row["number"], "title": plain(title[1]) if title else f"VOA Lesson {row['number']}",
            "sourceId": "voa", "sourceUrl": row["url"], "text": text[:40000], "media": []}
        if row.get("video"): resource["video"] = "media/voa/" + row["video"]["path"]
        for media in row.get("media", []): resource["media"].append({"url": "media/voa/" + media["path"], "originalUrl": media["url"]})
        result.append(resource)
    for sid in ["esol", "esol-original", "wikibooks"]:
        for row in read_json(RAW / sid / "pages.json", []):
            page = (RAW / sid / row["path"]).read_text(encoding="utf-8")
            title = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S)
            content = re.search(r'<(?:div|section)[^>]*(?:id="mw-content-text"|class="[^"]*(?:entry-content|chapter)[^"]*")[^>]*>(.*)', page, re.S)
            text = plain(content[1] if content else page)
            result.append({"id": sid + "-" + Path(row["path"]).stem, "title": plain(title[1]) if title else row["url"].rstrip("/").rsplit("/", 1)[-1],
                "sourceId": "esol" if sid == "esol-original" else sid, "sourceUrl": row["url"], "text": text[:50000]})
    for path in (RAW / "esol/exports").glob("*.xml"):
        tree = ET.parse(path)
        for item in tree.findall(".//item"):
            post_type = next((node.text for node in item if node.tag.endswith("}post_type")), "")
            if post_type not in ["chapter", "front-matter", "back-matter"]: continue
            title = item.findtext("title", "")
            body = next((node.text for node in item if node.tag.endswith("}encoded") and "content" in node.tag), "") or ""
            if not body or not title: continue
            url = item.findtext("link", "https://pressbooks.pub/esl31/")
            result.append({"id": "esol-export-" + hashlib.sha1(url.encode()).hexdigest()[:12], "title": title,
                "sourceId": "esol", "sourceUrl": url, "text": plain(body)[:50000]})
    return result


def enrich(entries, pairs):
    by_word = {key(word["en"]): word for word in entries}
    for pair in pairs:
        for token in set(re.findall(r"[A-Za-z]+(?:'[A-Za-z]+)?", pair["en"])):
            word = by_word.get(key(token))
            if word and len(word.get("corpusExamples", [])) < 2:
                word.setdefault("corpusExamples", []).append(pair)
    for path in (RAW / "wordnet/json").rglob("*.json"):
        data = read_json(path, {})
        if not isinstance(data, dict): continue
        for synset, row in data.items():
            if not isinstance(row, dict) or not isinstance(row.get("members"), list): continue
            members = row["members"]
            for member in members:
                name = member if isinstance(member, str) else member.get("lemma", "")
                word = by_word.get(key(name.replace("_", " ")))
                if word and len(word.get("wordnet", [])) < 3:
                    word.setdefault("wordnet", []).append({"synset": synset, "definition": row.get("definition", []),
                        "synonyms": [m for m in members if isinstance(m, str) and m != name], "source": "wordnet"})


def copy_media():
    for src, dst in [(RAW / "word-atlas-vi/public/atlas", ROOT / "public/media/word-atlas/atlas"),
                     (RAW / "toeic-ocean/assets", ROOT / "public/media/toeic/assets"),
                     (RAW / "ielts-ai/datasets", ROOT / "public/media/ielts-ai"),
                     (RAW / "bandready/content/core-en/media", ROOT / "public/media/bandready"),
                     (RAW / "voa/media", ROOT / "public/media/voa/media"), (RAW / "voa/video", ROOT / "public/media/voa/video")]:
        if not src.exists(): continue
        for item in src.rglob("*"):
            if item.is_file() and item.suffix.lower() in [".mp3", ".mp4", ".ogg", ".wav", ".webp", ".png", ".jpg", ".jpeg", ".svg", ".pdf"]:
                target = dst / item.relative_to(src)
                target.parent.mkdir(parents=True, exist_ok=True)
                if not target.exists() or target.stat().st_size != item.stat().st_size: shutil.copyfile(item, target)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--allow-partial", action="store_true", help="Explicitly build from an incomplete source collection")
    args = parser.parse_args()
    current = read_json(ROOT / "data/download-report.json", {}).get("sources", {})
    expected = read_json(ROOT / "data/sources.json", {}).get("sources", [])
    missing = [source["id"] for source in expected if current.get(source["id"], {}).get("status") != "downloaded"]
    if missing and not args.allow_partial:
        raise SystemExit("Sources not ready; run npm run data:fetch first: " + ", ".join(missing))
    OUT.mkdir(parents=True, exist_ok=True); PROCESSED.mkdir(parents=True, exist_ok=True)
    cefr = levels()
    atlas, toeic = vocabulary(cefr)
    entries, toeic_words, kaikki_count = dictionary(cefr, atlas, toeic)
    print(f"Dictionary: {len(entries)} words; Atlas: {len(atlas)}; TOEIC with Vietnamese: {len(toeic_words)}; Kaikki English records: {kaikki_count}", flush=True)
    write("vocabulary.json", atlas + toeic_words)
    pairs = sentences(); write("sentences.json", pairs)
    enrich(entries, pairs)
    # Search index is lazy-loaded. Full definitions are sharded; one click fetches only the matching shard.
    shards = defaultdict(list)
    index = []
    for entry in entries:
        bucket = hashlib.sha1(key(entry["en"]).encode()).hexdigest()[:2]
        shards[bucket].append(entry)
        index.append({k: entry.get(k, "") for k in ["id", "en", "vi", "difficulty", "track", "tracks", "topic"]} | {"shard": bucket})
    write("dictionary-index.json", index)
    for bucket, rows in shards.items(): write(f"dictionary/{bucket}.json", rows)
    questions, prompts = practice()
    write("practice.json", questions); write("prompts.json", prompts)
    lessons = resources(); write("resources.json", lessons)
    # Expose WordNet structured data as a separate pack, without mixing English glosses into Vietnamese definitions.
    wn_files = list((RAW / "wordnet/json").rglob("*.json"))
    for path in wn_files:
        relative = path.relative_to(RAW / "wordnet/json")
        target = OUT / "wordnet" / relative
        target.parent.mkdir(parents=True, exist_ok=True); shutil.copyfile(path, target)
    registry = read_json(ROOT / "data/sources.json", {})
    report = read_json(ROOT / "data/download-report.json", {})
    attributions = []
    for source in registry.get("sources", []):
        notices = []
        for path in (RAW / source["id"]).glob("*"):
            if path.is_file() and any(t in path.name.upper() for t in ["LICENSE", "ATTRIBUTION", "NOTICE"]):
                if path.stat().st_size < 200000: notices.append({"file": path.name, "text": path.read_text(encoding="utf-8", errors="replace")})
        extra_notices = [RAW / source["id"] / "README.md"]
        if source["id"] == "toeic-ocean": extra_notices.append(RAW / source["id"] / "assets/part1/ATTRIBUTION.md")
        if source["id"] == "bandready": extra_notices.extend((RAW / source["id"] / "content").rglob("*LICENSE*"))
        for path in extra_notices:
            if path.is_file() and path.stat().st_size < 200000:
                notices.append({"file": path.relative_to(RAW / source["id"]).as_posix(), "text": path.read_text(encoding="utf-8", errors="replace")})
        attributions.append({**source, "commit": report.get("sources", {}).get(source["id"], {}).get("commit"), "notices": notices})
    write("attributions.json", attributions)
    copy_media()
    metadata = {"version": 1, "generatedAt": datetime.now(timezone.utc).isoformat(),
        "counts": {"vocabulary": len(atlas) + len(toeic_words), "dictionary": len(entries), "sentencePairs": len(pairs),
            "practice": len(questions), "prompts": len(prompts), "resources": len(lessons), "kaikkiEnglishRecords": kaikki_count},
        "practiceByTrack": dict(Counter(q["track"] for q in questions)),
        "practiceBySkill": dict(Counter(q["skill"] for q in questions)), "rejected": len(rejected),
        "availableSources": [s for s, v in report.get("sources", {}).items() if v.get("status") == "downloaded"]}
    write("manifest.json", metadata)
    (PROCESSED / "rejected.json").write_text(json.dumps(rejected, ensure_ascii=False, indent=2), encoding="utf-8")
    (ROOT / "data/import-report.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(metadata, ensure_ascii=True, indent=2), flush=True)


if __name__ == "__main__": main()
