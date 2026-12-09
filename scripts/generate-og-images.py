"""Refresh committed social cards locally with Pillow and a Cyrillic TrueType font."""
import argparse
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("font", help="path to a Cyrillic TrueType font")
font_path = parser.parse_args().font
public = Path("public")
(public / "og").mkdir(exist_ok=True)


def render(path, label, title):
    image = Image.new("RGB", (1200, 630), "#0b0d10")
    draw = ImageDraw.Draw(image)
    accent = "#86b6ff"
    small = ImageFont.truetype(font_path, 25)
    for x in range(840, 1200, 60):
        draw.line((x, 0, x, 630), fill="#151c24")
    for y in range(30, 630, 60):
        draw.line((840, y, 1200, y), fill="#151c24")
    draw.line((72, 76, 138, 76), fill=accent, width=3)
    draw.text((160, 59), label, font=small, fill=accent)
    for size in range(72, 31, -2):
        font = ImageFont.truetype(font_path, size)
        lines = [""]
        for word in title.split():
            candidate = (lines[-1] + " " + word).strip()
            if lines[-1] and font.getlength(candidate) > 1050:
                lines.append(word)
            else:
                lines[-1] = candidate
        if len(lines) * (size + 12) <= 320:
            break
    y = (630 - len(lines) * (size + 12)) // 2
    for line in lines:
        draw.text((72, y), line, font=font, fill="#e8ecf0")
        y += size + 12
    draw.line((72, 510, 1128, 510), fill="#334459")
    draw.text((72, 542), "Сергей Нотевский · notevskii.tech", font=small, fill=accent)
    image.save(path)


keys = []
for source in sorted(Path("content/v3").rglob("*.mdx")):
    frontmatter = source.read_text().split("---", 2)[1]
    fields = dict(re.findall(r"^(\w+): (.+)$", frontmatter, re.M))
    if fields["publicationStatus"] != "published" or fields["slug"] == "null":
        continue
    labels = {"blog": "ЗАМЕТКА" if fields.get("editorialFormat") == "note" else "СТАТЬЯ",
              "projects": "ПРОЕКТ", "talks": "ВЫСТУПЛЕНИЕ", "ai-platform": "AI PLATFORM"}
    label = labels.get(source.parts[2])
    if label:
        key = fields["entityId"]
        keys.append(key)
        render(public / "og" / (key + ".png"), label, fields["title"].strip('"'))
Path("config/og-images.json").write_text(json.dumps(sorted(keys), indent=2) + "\n")
render(public / "og-image.png", "AI PLATFORM", "Сергей Нотевский")
