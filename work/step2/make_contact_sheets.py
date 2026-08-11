"""Create contact sheets from rendered PDF pages for visual QA only."""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(r"C:\Users\LUCIANO\Documents\ChatGPT\DISSERTAÇÃO - DANIEL\work\step2\rendered")

for folder in sorted(path for path in ROOT.iterdir() if path.is_dir()):
    images = []
    for path in sorted(folder.glob("*.png")):
        image = Image.open(path).convert("RGB")
        image.thumbnail((700, 990))
        images.append((path.name, image.copy()))
    if not images:
        continue
    cell_w, cell_h = 720, 1040
    cols = 2
    rows = (len(images) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), "white")
    draw = ImageDraw.Draw(sheet)
    for index, (name, image) in enumerate(images):
        x = (index % cols) * cell_w
        y = (index // cols) * cell_h
        draw.text((x + 10, y + 8), name, fill="black")
        sheet.paste(image, (x + 10, y + 35))
    sheet.save(ROOT / f"{folder.name}_contact.png")
