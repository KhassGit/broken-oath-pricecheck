"""Read the same capture at a larger scale and map OCR rows back to game pixels."""

from pathlib import Path
from tempfile import TemporaryDirectory

from comparison_cards import coordinate, hovered_item_lines
from PIL import Image, ImageOps


def enlarged_tooltip_lines(image, first_rows, read):
    # Captures include the adjacent comparison panel. Keep its header in view
    # even when the first pass failed to find either the base or the title.
    factor = min(2, 4000 / max(image.size))
    width, height = image.size
    size = (round(width * factor), round(height * factor))
    with TemporaryDirectory() as tmp:
        path = Path(tmp) / "tooltip-zoom.png"
        enlarged = image.convert("RGB").resize(size, Image.Resampling.LANCZOS)
        ImageOps.autocontrast(enlarged).save(path)
        rows = [
            {
                "text": row["text"],
                "x": round(coordinate(row, "x") * width / size[0]),
                "y": round(coordinate(row, "y") * height / size[1]),
            }
            for row in read(path)
        ]
    # Use comparison markers from either read, but parse only the new OCR text.
    keep = {id(row) for row in hovered_item_lines(first_rows + rows)}
    return [row for row in rows if id(row) in keep]
