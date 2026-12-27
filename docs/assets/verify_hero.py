#!/usr/bin/env python3
"""Fail-closed verifier for Arkansas Orchard light/dark hero plates (BLK-4302)."""

import pathlib
import re
import sys
import xml.etree.ElementTree as ET

ASSETS = pathlib.Path(__file__).resolve().parent
MAX_BYTES = 12_288

# Forbidden seal glyphs while SEAL_APPROVED=false (Hebrew block + Chi-Rho)
FORBIDDEN_RE = re.compile(r"[\u0590-\u05FF\u2627\u03A7\u03A1]")
EXTERNAL_RE = re.compile(r"(https?://|url\(\s*[\x27\x22]?https?:|<script|\son[a-z]+\s*=)", re.IGNORECASE)


def rel_lum(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in (r, g, b)]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast(c1: str, c2: str) -> float:
    l1, l2 = rel_lum(c1), rel_lum(c2)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


PALETTES = {
    "hero-light.svg": {
        "bg": "#F7F5EE",
        "text": [("#152921", 4.5), ("#233C32", 4.5), ("#2E4A3E", 4.5), ("#3B5348", 4.5), ("#4B5F55", 4.5)],
        "non_text": [("#8A6118", 3.0), ("#1E4D3B", 3.0), ("#3B5F6E", 3.0)],
    },
    "hero-dark.svg": {
        "bg": "#0E1714",
        "text": [("#EDEAE0", 4.5), ("#D4E2DA", 4.5), ("#A8C2B5", 4.5), ("#9BB5A8", 4.5)],
        "non_text": [("#DFBA6A", 3.0), ("#6AC09C", 3.0), ("#89B4C7", 3.0)],
    },
}


def main() -> int:
    failures: list[str] = []
    for name, checks in PALETTES.items():
        path = ASSETS / name
        if not path.is_file():
            failures.append(f"{name}: missing")
            continue
        raw = path.read_bytes()
        text = raw.decode("utf-8")
        if len(raw) > MAX_BYTES:
            failures.append(f"{name}: {len(raw)} B exceeds {MAX_BYTES} B cap")
        if "SEAL_APPROVED=false" not in text:
            failures.append(f"{name}: missing SEAL_APPROVED=false marker")
        if FORBIDDEN_RE.search(text):
            failures.append(f"{name}: contains forbidden seal/Hebrew/Chi-Rho glyph")
        sanitized = text.replace('xmlns="http://www.w3.org/2000/svg"', "")
        m = EXTERNAL_RE.search(sanitized)
        if m:
            failures.append(f"{name}: contains external URL, script, or inline event handler ({m.group(0)!r})")
        try:
            root = ET.fromstring(text)
        except ET.ParseError as exc:
            failures.append(f"{name}: invalid XML ({exc})")
            continue
        if root.attrib.get("viewBox") != "0 0 1280 480":
            failures.append(f"{name}: viewBox must be '0 0 1280 480'")
        if "Diamond meridian" not in text or "Orchard canopy" not in text:
            failures.append(f"{name}: missing shape+hue legend labels")

        bg = checks["bg"]
        min_text = 99.0
        for fg, threshold in checks["text"]:
            ratio = contrast(fg, bg)
            min_text = min(min_text, ratio)
            if ratio < threshold:
                failures.append(f"{name}: text {fg} on {bg} contrast {ratio:.2f}:1 < {threshold}:1")
        min_nt = 99.0
        for fg, threshold in checks["non_text"]:
            ratio = contrast(fg, bg)
            min_nt = min(min_nt, ratio)
            if ratio < threshold:
                failures.append(f"{name}: non-text {fg} on {bg} contrast {ratio:.2f}:1 < {threshold}:1")

        print(f"PASS {name}: {len(raw)} B, min text contrast {min_text:.2f}:1, min non-text contrast {min_nt:.2f}:1")

    if failures:
        for f in failures:
            print(f"FAIL {f}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
