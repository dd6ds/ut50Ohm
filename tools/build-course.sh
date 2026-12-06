#!/usr/bin/env bash
# Builds the course of 50ohm.de for offline use and packs it as
# assets/course.tar.gz, which CMakeLists.txt puts into the app (www/course/).
#
#   tools/build-course.sh
#
# Uses the site generator (github.com/DARC-e-V/50ohm, AGPL-3.0) and the
# course contents (github.com/DARC-e-V/50ohm-contents-dl, CC BY 4.0), both
# at the commits below. The photos are scaled down and stored as JPEG, which
# shrinks them from about 550 MB to about 20 MB.
#
# Needs: git, python3 (3.12 or newer) with venv.

set -euo pipefail

GENERATOR_REPO="https://github.com/DARC-e-V/50ohm.git"
GENERATOR_REF="28cf11437e80e03920e5ef1cb00f43b7fc375c29"
CONTENTS_REPO="https://github.com/DARC-e-V/50ohm-contents-dl.git"
CONTENTS_REF="45ac57939d94356910700a2e4eb2b7af4ec23c2b"
EDITIONS=(N NE NEA E EA A)
PHOTO_SIZE=1280
PHOTO_QUALITY=82

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

die() {
    echo "build-course.sh: $*" >&2
    exit 1
}

for tool in git python3; do
    command -v "$tool" >/dev/null || die "$tool fehlt."
done

fetch() {
    local repo="$1" ref="$2" dir="$3"
    git init -q "$dir"
    git -C "$dir" fetch -q --depth 1 "$repo" "$ref"
    git -C "$dir" checkout -q FETCH_HEAD
}

echo "build-course.sh: Generator und Inhalte holen (die Inhalte sind gut 500 MB)"
fetch "$GENERATOR_REPO" "$GENERATOR_REF" "$WORK/generator"
fetch "$CONTENTS_REPO" "$CONTENTS_REF" "$WORK/contents"

echo "build-course.sh: Lehrgang erzeugen"
python3 -m venv "$WORK/venv"
"$WORK/venv/bin/pip" install -q -r "$WORK/generator/requirements.txt" Pillow
edition_args=()
for e in "${EDITIONS[@]}"; do
    edition_args+=(--edition "$e")
done
(cd "$WORK/generator" &&
    "$WORK/venv/bin/python" main.py "${edition_args[@]}" \
        --input "$WORK/contents" --output "$WORK/course")

echo "build-course.sh: Fotos verkleinern"
"$WORK/venv/bin/python" - "$WORK/course/photos" "$PHOTO_SIZE" "$PHOTO_QUALITY" <<'PY'
import sys
from pathlib import Path
from PIL import Image

folder, size, quality = Path(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
for png in sorted(folder.glob("*.png")):
    with Image.open(png) as image:
        image = image.convert("RGBA")
        image.thumbnail((size, size))
        flat = Image.new("RGB", image.size, "white")
        flat.paste(image, mask=image.getchannel("A"))
        flat.save(png.with_suffix(".jpg"), quality=quality, optimize=True)
    png.unlink()
PY
# The pages name the photos as photos/<id>.png.
find "$WORK/course" -name '*.html' -exec \
    sed -i -E 's#(photos/[A-Za-z0-9_.-]+)\.png#\1.jpg#g' {} +

echo "build-course.sh: Umlaute aus Dateinamen entfernen"
# The click review rejects file names outside ASCII (e.g. E_detektorempfänger.html).
# Same spelling as OfflineCourse::localUrl.
"$WORK/venv/bin/python" - "$WORK/course" <<'PY'
import sys
from pathlib import Path
from urllib.parse import quote

UMLAUTS = str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue", "Ä": "Ae", "Ö": "Oe", "Ü": "Ue", "ß": "ss"})
root = Path(sys.argv[1])
renames = {}
for path in sorted(root.rglob("*"), reverse=True):
    new = path.name.translate(UMLAUTS)
    if new != path.name:
        renames[path.name] = new
        path.rename(path.with_name(new))
if renames:
    for page in root.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        changed = text
        for old, new in renames.items():
            changed = changed.replace(old, new).replace(quote(old), new)
        if changed != text:
            page.write_text(changed, encoding="utf-8")
print(f"{len(renames)} Dateien umbenannt")
PY

mkdir -p "$ROOT/assets"
tar -czf "$ROOT/assets/course.tar.gz" -C "$WORK/course" .
echo "build-course.sh: $(du -h "$ROOT/assets/course.tar.gz" | cut -f1) in assets/course.tar.gz"
