#!/usr/bin/env python3
"""Builds the question data of the trainer from a 50ohm-pocket checkout.

    git clone --depth 1 https://github.com/DARC-e-V/50ohm-pocket.git
    tools/update-data.py ../50ohm-pocket

Writes www/data/catalog.js (questions, learning paths, solution and video
links), copies the pictures the questions use to www/img/ and the exam aids
to www/pdf/, each also as page pictures (pdftoppm from poppler-utils), which
every web view can show. These generated files are kept in the repository as
one archive, assets/www-data.tar.gz, which CMakeLists.txt unpacks. The data of 50ohm-pocket is checked by its own update script;
this one only converts it.
"""

import json
import shutil
import subprocess
import sys
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WWW = ROOT / "www"

# Learning paths in the order the app lists them (50ohm-pocket, docs/question-assets.md).
COURSES = ["N", "NE", "NEA", "E", "EA", "A"]
# Exam aids: source file, name in www/pdf/, title.
PDFS = [
    ("Hilfsmittel_12062024.pdf", "hilfsmittel", "Hilfsmittel der Bundesnetzagentur"),
    ("Formelsammlung.pdf", "formelsammlung", "Formelsammlung"),
    ("Anlage_1_AFuV.pdf", "anlage1_afuv", "Anlage 1 AFuV (Frequenzbereiche)"),
]
PAGE_DPI = "130"
# Top level of Questions.json: technology (split by class), operation, regulations.
CLASS_PARTS = {"1": "N", "2": "E", "3": "A"}


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def picture_file(svgs, name, used):
    for ext in (".png", ".svg"):
        if (svgs / (name + ext)).exists():
            used.add(name + ext)
            return "img/" + name + ext
    sys.exit(f"Bild {name} fehlt in {svgs}")


def convert_question(raw, part, category, svgs, used):
    question = {
        "t": raw["question"],
        "a": [raw.get("answer_" + k, "") for k in "abcd"],
        "part": part,
        "cat": category,
    }
    pictures = {}
    for key in ("question", "a", "b", "c", "d"):
        name = raw.get("picture_" + key)
        if name:
            pictures[key[0]] = picture_file(svgs, name, used)
    if pictures:
        question["p"] = pictures
    return question


def walk_catalog(section, part_of, category, out, svgs, used):
    for raw in section.get("questions", []):
        part = part_of(raw)
        out[raw["number"]] = convert_question(raw, part, category, svgs, used)
    for index, child in enumerate(section.get("sections", [])):
        walk_catalog(child, part_of, category + [index], out, svgs, used)


def build_questions(questions_json, svgs, used):
    out = {}
    parts = [lambda q: CLASS_PARTS[str(q["class"])], lambda q: "B", lambda q: "V"]
    for part_of, section in zip(parts, questions_json["sections"]):
        walk_catalog(section, part_of, [], out, svgs, used)
    return out


def build_course(course_id, data, questions):
    chapters = []
    for chapter in data["sections"]:
        sections = []
        for section in chapter["sections"]:
            ids = [q["number"] for q in section.get("questions", [])]
            missing = [i for i in ids if i not in questions]
            if missing:
                sys.exit(f"{course_id}: unbekannte Fragen {missing}")
            sections.append({"title": section["title"], "slug": section.get("section", ""), "ids": ids})
        chapters.append({"title": chapter["title"], "sections": sections})
    return {"id": course_id, "title": data["title"], "chapters": chapters}


def build_aids(pdf_dir):
    out = WWW / "pdf"
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir()
    aids = []
    for src, name, title in PDFS:
        shutil.copy2(pdf_dir / src, out / (name + ".pdf"))
        (out / name).mkdir()
        subprocess.run(["pdftoppm", "-r", PAGE_DPI, "-gray", "-png",
                        str(out / (name + ".pdf")), str(out / name / "p")], check=True)
        pages = sorted(p.name for p in (out / name).iterdir())
        aids.append({"id": name, "title": title, "pdf": f"pdf/{name}.pdf",
                     "pages": [f"pdf/{name}/{p}" for p in pages]})
    return aids


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    assets = Path(sys.argv[1]) / "assets"
    qdir, svgs = assets / "questions", assets / "svgs"

    questions_json = load(qdir / "Questions.json")
    used = set()
    questions = build_questions(questions_json, svgs, used)
    catalog = {
        "meta": questions_json["metadata"],
        "questions": questions,
        "courses": [build_course(c, load(qdir / f"{c}.json"), questions) for c in COURSES],
        "solutions": load(qdir / "solutions.json")["question_ids"],
        "videos": load(qdir / "videos.json")["question_urls"],
        "aids": build_aids(assets / "pdf"),
    }

    (WWW / "data").mkdir(parents=True, exist_ok=True)
    with open(WWW / "data" / "catalog.js", "w", encoding="utf-8") as f:
        f.write("// Erzeugt von tools/update-data.py aus 50ohm-pocket. Nicht von Hand ändern.\n")
        f.write("window.CATALOG = ")
        json.dump(catalog, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")

    shutil.rmtree(WWW / "img", ignore_errors=True)
    (WWW / "img").mkdir()
    for name in sorted(used):
        shutil.copy2(svgs / name, WWW / "img" / name)

    with tarfile.open(ROOT / "assets" / "www-data.tar.gz", "w:gz") as archive:
        for name in ("data", "img", "pdf"):
            archive.add(WWW / name, arcname=name)

    print(f"{len(questions)} Fragen, {len(used)} Bilder, {len(COURSES)} Lernwege, {len(PDFS)} Hilfsmittel")


if __name__ == "__main__":
    main()
