#!/usr/bin/env python3
"""docs/ 의 모든 HTML 에서 로컬 href/src 가 실제 파일을 가리키는지, 이전/다음 장 링크가 목차 순서와 맞는지 검사한다."""
import json, re, sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
bad, checked = [], 0
for page in DOCS.rglob("*.html"):
    text = page.read_text(encoding="utf-8", errors="replace")
    for ref in re.findall(r'(?:href|src)\s*=\s*["\']([^"\']+)["\']', text):
        if re.match(r'^(?:[a-z][a-z0-9+.-]*:|//|#|\$\{|data:)', ref, re.I) or "${" in ref or "'+" in ref:
            continue
        path = unquote(urlsplit(ref).path)
        if not path:
            continue
        target = (page.parent / path).resolve()
        if target.is_dir():
            target = target / "index.html"
        checked += 1
        if not target.exists():
            bad.append(f"{page.relative_to(DOCS)} -> {ref}")
contents = json.loads((ROOT / "tools/contents.json").read_text(encoding="utf-8"))["chapters"]
order = [c["id"] for c in contents if (DOCS / f'{c["id"]}.html').exists()]
for i, cid in enumerate(order):
    t = (DOCS / f"{cid}.html").read_text(encoding="utf-8")
    prev = re.search(r'<link rel="prev" href="([^"]+)"', t)
    nxt = re.search(r'<link rel="next" href="([^"]+)"', t)
    want_p = f"{order[i-1]}.html" if i else None
    want_n = f"{order[i+1]}.html" if i + 1 < len(order) else None
    if (prev.group(1) if prev else None) != want_p or (nxt.group(1) if nxt else None) != want_n:
        bad.append(f"{cid}.html 이전/다음 링크 오류: {prev and prev.group(1)} / {nxt and nxt.group(1)}")
print(f"로컬 참조 {checked}개, 장 페이지 {len(order)}개 검사, 문제 {len(bad)}개")
for b in bad:
    print("  ", b)
sys.exit(1 if bad else 0)
