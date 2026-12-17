"""Import or verify the Chinese and English final editions, without rewriting Markdown."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1] / "content"
IDS = [*range(17), "eof", "extra1", "extra2"]
FILES = [f"chapter-{n:02}" for n in range(1, 18)] + ["eof", "extra-01", "extra-02"]


def collect(path, lang, manifest):
    texts = {}
    with ZipFile(path) as archive:
        names = sorted(n for n in archive.namelist() if n.startswith("chapters/") and n.endswith(".md"))
        if len(names) != len(IDS):
            raise ValueError(f"{path.name}: expected 20 chapters")
        for n, (name, item) in enumerate(zip(names, manifest["chapters"]), 1):
            data = archive.read(name)
            text = data.decode("utf-8-sig")
            title, body = re.split(r"\r?\n\r?\n", text, maxsplit=1)
            if not name.startswith(f"chapters/{n:02}_") or not body.strip() or "\ufffd" in text:
                raise ValueError(f"Invalid source: {name}")
            if n == 18:
                valid = title == "# E0F"
            elif lang == "zh":
                valid = re.fullmatch(r"# 第[一二三四五六七八九十]+章：.+", title) if n <= 17 else (
                    title.startswith("# 番外" + ("一" if n == 19 else "二") + "："))
            else:
                prefix = f"Chapter {n}" if n <= 17 else f"Side Story {n - 18}"
                valid = title.startswith(f"# {prefix}: ")
            if not valid:
                raise ValueError(f"Check language and title: {name}")
            if n == 1:
                manifest["intro"][lang] = body.splitlines()[0]
            item[lang] = title[2:]
            texts[ROOT / lang / (item["file"] + ".md")] = data
    return texts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("zh", type=Path)
    parser.add_argument("en", type=Path)
    parser.add_argument("--check", action="store_true", help="Compare only, do not write")
    args = parser.parse_args()
    manifest = {"intro": {}, "chapters": [dict(id=i, file=f) for i, f in zip(IDS, FILES)]}
    texts = collect(args.zh, "zh", manifest)
    texts.update(collect(args.en, "en", manifest))
    texts[ROOT / "chapters.json"] = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()
    for path, data in texts.items():
        if not args.check:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        if path.read_bytes() != data:
            raise ValueError(f"Content differs: {path}")
        print(hashlib.sha256(data).hexdigest(), path.relative_to(ROOT))
    print("Verified 40 Markdown sources and bilingual index.")


if __name__ == "__main__":
    main()
