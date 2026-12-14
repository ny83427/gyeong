#!/usr/bin/env python3
"""text/*.md 로 한국어판 읽기 사이트를 만들어 docs/ 에 출력한다.

중국어판 ny83427/jing 의 工具/build_site.py 를 옮겨 온 것이다.
사용법: 저장소 루트에서  python3 tools/build_site.py

- 목차 순서와 제목은 tools/contents.json 을 따른다. 원고가 아직 없는 장은
  목차에 '번역 준비 중'으로 표시하고, 이전/다음 장 이동에서는 건너뛴다.
- 표지·삽화·지도집·3D 부록·예고편은 docs/ 안에 직접 두고(자체 호스팅),
  이 스크립트는 HTML 과 tools/site/ 의 CSS·JS 만 다시 만든다.
"""
import hashlib
import html
import json
import re
import shutil
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "text"
OUT = ROOT / "docs"
SITE = Path(__file__).resolve().parent / "site"
CONTENTS = json.loads((ROOT / "tools" / "contents.json").read_text(encoding="utf-8"))

# 각 장 첫머리의 비문 제사: 중국어판과 같이 웹에서는 보이지 않게 한다(원고에는 남김).
SHOW_EPIGRAPH = False
# 장 끝 '부기/부주/주'(인명 대조, 사실 설명 등): 웹에서는 숨겨 읽기 흐름을 지킨다.
SHOW_CHAPTER_NOTES = False

PART_START = {1: 1, 7: 2, 10: 3}  # 부가 시작하는 권
PART_COVERS = ["Vol1", "Vol2", "Vol3"]
NUM_KO = "영일이삼사오육칠팔구"


def part_of(volume):
    part = 0
    for v, p in PART_START.items():
        if volume >= v:
            part = p
    return part


def nianbiao(body_html):
    """연표: 머리행이 '서기·연호'로 시작하는 표에 class 와 data-label 을 붙여 휴대폰에서 카드로 보이게 한다."""
    def fix(m):
        t = m.group(0)
        heads = re.findall(r"<th[^>]*>(.*?)</th>", t)
        if heads[:2] != ["서기", "연호"]:
            return t
        t = t.replace("<table>", '<table class="nianbiao">', 1)

        def row(rm):
            cells = re.findall(r"<td[^>]*>(.*?)</td>", rm.group(0), flags=re.S)
            out = []
            for i, c in enumerate(cells):
                lab = heads[i] if i < len(heads) else ""
                cls = ' class="e"' if not c.strip() else ""
                out.append(f'<td data-label="{lab}"{cls}>{c}</td>')
            return "<tr>" + "".join(out) + "</tr>"
        return re.sub(r"<tr>\s*(<td.*?)</tr>", row, t, flags=re.S)
    return re.sub(r"<table>.*?</table>", fix, body_html, flags=re.S)


def parse(path):
    lines = path.read_text(encoding="utf-8").splitlines()
    part = vol = title = None
    body_start = 0
    for i, ln in enumerate(lines):
        if ln.startswith("# ") or ln.startswith("## "):
            h = ln.lstrip("#").strip()
            if re.match(r"제\d+부", h):
                part = h
            elif re.match(r"제\d+권", h) and ln.startswith("# "):
                vol = h
            else:
                title = h
            body_start = i + 1
        elif ln.strip():
            break
    body = "\n".join(lines[body_start:])
    version = ""
    m = re.search(r"\n---\s*\n\s*\*\*(?:중국어 원고 판본|판본|버전)\*\*(.+)$", body, re.S)
    if m:
        version = "중국어 원고 판본 " + re.sub(r"\*\*(.+?)\*\*", r"\1", m.group(1)).strip()
        # 중국어판처럼 최종 수정 시각은 표시하지 않고 판본과 상태만 남긴다.
        version = re.sub(r"\s*최종 수정.*?시간\)", "", version)
        version = re.sub(r"\s*·\s*\d{4}-\d\d-\d\d", "", version).strip()
        body = body[: m.start()]
    plain = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", body)
    chars = len(re.findall(r"[가-힣一-鿿]", plain))
    return dict(part=part, vol=vol, title=title, body=body, version=version, chars=chars)


ASSET_V = hashlib.md5((SITE / "style.css").read_bytes() + (SITE / "app.js").read_bytes()).hexdigest()[:8]


def page(title, content, extra_head="", body_class=""):
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f3ecdc">
<title>{html.escape(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+KR:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css?v={ASSET_V}">
<link rel="icon" href="img/icon.png">
{extra_head}
</head>
<body class="{body_class}">
<script>try{{if(localStorage.getItem('gyeong-dark')==='1')document.body.classList.add('dark');var fs=localStorage.getItem('gyeong-fs');if(fs)document.documentElement.style.setProperty('--fs',fs+'px');}}catch(e){{}}</script>
{content}
<script src="app.js?v={ASSET_V}"></script>
</body>
</html>
"""


def is_appendix(c):
    return c.get("kind") == "appendix"


def main():
    files = {}
    for f in sorted(SRC.glob("*.md")):
        num = f.name[:3]
        if num in files:
            raise ValueError(f"원고 번호 중복: {num}")
        files[num] = f
    listed = {c["id"] for c in CONTENTS["chapters"]}
    extra = sorted(set(files) - listed)
    if extra:
        raise ValueError(f"contents.json 에 없는 원고: {extra}")

    chapters = []
    for entry in CONTENTS["chapters"]:
        c = dict(entry)
        c["num"] = c["id"]
        c["slug"] = f'{c["id"]}.html'
        v = c.get("volume") or 0
        c["group_part"] = f'제{part_of(v)}부　{CONTENTS["parts"][part_of(v) - 1]}' if v else None
        c["group_vol"] = f'제{v}권　{CONTENTS["volumes"][v - 1]}' if v else None
        if c["id"] in files:
            d = parse(files[c["id"]])
            c.update(part=d["part"], vol=d["vol"], body=d["body"], version=d["version"], chars=d["chars"])
            c["title"] = d["title"] or c["title"]
            c["available"] = True
        else:
            c.update(part=None, vol=None, body="", version="", chars=0, available=False)
        chapters.append(c)
    avail = [c for c in chapters if c["available"]]

    # 이전에 만든 HTML 과 옛 스크립트를 지우고 사이트 공용 파일을 복사한다(이미지·3D 부록·예고편은 그대로 둔다).
    OUT.mkdir(exist_ok=True)
    for p in OUT.glob("*.html"):
        if p.name != "atlas.html":
            p.unlink()
    for name in ("reader.js",):
        if (OUT / name).exists():
            (OUT / name).unlink()
    for name in ("style.css", "app.js", "interactive.css", "interactive.js"):
        shutil.copy(SITE / name, OUT / name)
    (OUT / ".nojekyll").write_text("")
    interactive = OUT / "interactive"

    md = markdown.Markdown(extensions=["extra", "sane_lists"])
    n_main = sum(1 for c in chapters if 1 <= int(c["num"]) <= 86)
    n_app = sum(1 for c in chapters if is_appendix(c))
    avail_main = sum(1 for c in avail if 1 <= int(c["num"]) <= 86)
    avail_all = len(avail)

    for i, c in enumerate(avail):
        md.reset()
        body_html = md.convert(c["body"])
        if not SHOW_EPIGRAPH:
            body_html = re.sub(r"\A\s*<blockquote>.*?</blockquote>\s*", "", body_html, count=1, flags=re.S)
        if not SHOW_CHAPTER_NOTES:
            body_html = re.sub(r"<hr\s*/?>\s*<p>(?:부기|부주|주|附注)\s*[：:].*\Z", "", body_html, flags=re.S)
        body_html = body_html.replace('src="../docs/', 'src="').replace('href="../docs/', 'href="')
        body_html = nianbiao(body_html)
        body_html = re.sub(r'<p><img alt="([^"]*)" src="([^"]+)" ?/?></p>',
                           r'<figure class="fig"><a href="\2" target="_blank"><img src="\2" alt="\1" loading="lazy"></a><figcaption>\1</figcaption></figure>',
                           body_html)
        prev_c = avail[i - 1] if i > 0 else None
        next_c = avail[i + 1] if i + 1 < len(avail) else None
        crumbs = " · ".join(x for x in (c["group_part"], c["group_vol"]) if x)
        nav = '<nav class="pn">'
        nav += f'<a href="{prev_c["slug"]}" rel="prev">← {html.escape(prev_c["title"])}</a>' if prev_c else "<span></span>"
        nav += '<a href="index.html#toc" class="up">목차</a>'
        nav += f'<a href="{next_c["slug"]}" rel="next">{html.escape(next_c["title"])} →</a>' if next_c else "<span></span>"
        nav += "</nav>"
        head_part = f'<div class="part-title">{html.escape(c["part"])}</div>' if c["part"] else ""
        ver = " · ".join(x for x in (c["version"], f'이 장 약 {c["chars"]:,}자') if x)
        content = f"""
<header class="bar">
  <a href="index.html" class="brand">景</a>
  <span class="crumb">{html.escape(crumbs)}</span>
  <span class="tools"><button id="tts-btn" title="이 장 낭독" hidden>▶ 낭독</button><button data-act="smaller" title="글자 작게">가−</button><button data-act="bigger" title="글자 크게">가＋</button><button data-act="dark" title="주간/야간">◐</button></span>
</header>
<main class="reader" data-slug="{c['slug']}" data-title="{html.escape(c['title'])}">
  {head_part}
  {f'<div class="vol-title">{html.escape(c["vol"])}</div>' if c['vol'] else ''}
  <h1>{html.escape(c['title'])}</h1>
  <article>
{body_html}
  </article>
  <p class="ver">{html.escape(ver)}</p>
  {nav}
</main>
<div id="tts-bar" class="tts-bar" hidden>
  <button data-tts="prev" title="이전 단락">⏮</button>
  <button data-tts="toggle" class="tts-main" title="재생/일시 정지">❚❚</button>
  <button data-tts="next" title="다음 단락">⏭</button>
  <button data-tts="stop" title="정지">■</button>
  <label>속도<select data-tts="rate"><option value="0.8">0.8×</option><option value="1" selected>1.0×</option><option value="1.2">1.2×</option><option value="1.5">1.5×</option><option value="1.8">1.8×</option></select></label>
  <label class="tts-voice">목소리<select data-tts="voice"></select></label>
  <label class="tts-auto"><input type="checkbox" data-tts="auto" checked>다 읽으면 다음 장으로</label>
  <span class="tts-tip">낭독 중에 단락을 누르면 그 단락부터 읽습니다</span>
</div>
"""
        extra_head = ""
        if prev_c:
            extra_head += f'<link rel="prev" href="{prev_c["slug"]}">'
        if next_c:
            extra_head += f'<link rel="next" href="{next_c["slug"]}">'
        viewer = re.search(r'<!--\s*interactive:\s*([a-z0-9-]+)\s*-->', c["body"])
        if viewer:
            scene = viewer.group(1)
            if not (interactive / scene / "index.html").is_file():
                raise ValueError(f"3D 장면이 없음: {scene}")
            explanation = re.sub(r'<iframe\b.*?</iframe>', '', body_html, flags=re.S)
            explanation = re.sub(r'<p><strong><a href="interactive/.*?</p>', '', explanation, flags=re.S)
            links = '<a href="index.html#toc">목차</a>'
            if prev_c:
                links += f'<a href="{prev_c["slug"]}" title="{html.escape(prev_c["title"])}">이전</a>'
            if next_c:
                links += f'<a href="{next_c["slug"]}" title="{html.escape(next_c["title"])}">다음</a>'
            content = f'''<header class="viewer-bar">
<a class="viewer-brand" href="index.html">景</a>
<h1>{html.escape(c["title"])}</h1>
<nav aria-label="부록 이동">{links}<button id="viewer-info">사용 안내</button><button id="viewer-fullscreen">전체 화면</button></nav>
</header>
<main class="viewer-stage"><iframe src="interactive/{scene}/index.html?embed=1" title="{html.escape(c["title"])}" allow="fullscreen" allowfullscreen></iframe></main>
<dialog id="viewer-explanation" aria-labelledby="viewer-info-title"><div class="dialog-heading"><h2 id="viewer-info-title">사용 안내와 근거</h2><button id="viewer-close">안내 닫기</button></div><article>{explanation}</article></dialog>'''
            extra_head += f'<link rel="stylesheet" href="interactive.css?v={ASSET_V}"><script src="interactive.js?v={ASSET_V}" defer></script>'
            (OUT / c["slug"]).write_text(page(f"{c['title']} | 경(景)", content, extra_head, "interactive-page"), encoding="utf-8")
            continue
        (OUT / c["slug"]).write_text(page(f"{c['title']} | 경(景)", content, extra_head), encoding="utf-8")

    # 목차
    def item(c):
        if c["available"]:
            return f'<li><a href="{c["slug"]}">{html.escape(c["title"])}</a><span class="n">{c["chars"]:,}</span></li>'
        return f'<li><span class="pending">{html.escape(c["title"])}<small>번역 준비 중</small></span></li>'

    def app_item(c):
        lab, _, rest = c["title"].partition("　")
        inner = f'<b>{html.escape(lab)}</b><span class="t">{html.escape(rest or lab)}</span>'
        if c["available"]:
            return f'<li><a href="{c["slug"]}">{inner}</a><span class="n">{c["chars"]:,}</span></li>'
        return f'<li><span class="pending">{inner}<small>번역 준비 중</small></span></li>'

    toc = []
    last_part = last_vol = None
    open_vol = False
    apps, tails = [], []
    for c in chapters:
        if c["group_part"] and c["group_part"] != last_part:
            if open_vol:
                toc.append("</ol></section>")
                open_vol = False
            pid = "p" + str(part_of(c["volume"]))
            toc.append(f'<h2 class="toc-part" id="{pid}">{html.escape(c["group_part"])}</h2>')
            last_part = c["group_part"]
        if c["group_vol"] != last_vol:
            if open_vol:
                toc.append("</ol></section>")
                open_vol = False
            if c["group_vol"]:
                toc.append(f'<section class="toc-vol"><h3>{html.escape(c["group_vol"])}</h3><ol>')
                open_vol = True
            last_vol = c["group_vol"]
        if not c["group_vol"] and c["num"] != "000":
            (apps if is_appendix(c) else tails).append(c)
            continue
        toc.append(item(c) if open_vol else f'<ol class="toc-single">{item(c)}</ol>')
    if open_vol:
        toc.append("</ol></section>")
    if tails or apps:
        toc.append('<div class="toc-gap"></div><div class="toc-extra">')
        if tails:
            toc.append('<section class="toc-vol toc-tail"><h3>에필로그　작가의 말</h3><ol>')
            toc.extend(item(c) for c in tails)
            toc.append("</ol></section>")
        if apps:
            toc.append('<section class="toc-vol toc-app"><h3>부　록</h3><ol>')
            toc.extend(app_item(c) for c in apps)
            toc.append("</ol></section>")
        toc.append("</div>")

    if avail_all < len(chapters):
        status = f'한국어판 {avail_all} / {len(chapters)}편 공개'
    else:
        status = "한국어판 전편 공개"
    vols = "".join(
        f'<a href="#p{i}"><img src="img/{PART_COVERS[i - 1]}.jpg" alt="제{i}부 표지"><span>제{i}부　{html.escape(name)}</span></a>'
        for i, name in enumerate(CONTENTS["parts"], 1))
    index = f"""
<header class="bar">
  <a href="index.html" class="brand">景</a>
  <span class="crumb">장편소설　한국어판</span>
  <span class="tools"><a href="atlas.html">지도</a><a href="gallery.html">표지</a><button data-act="dark" title="주간/야간">◐</button></span>
</header>
<main class="home">
  <section class="hero">
    <img src="img/Main.jpg" alt="《景》 표지(중국어판)" class="cover-main">
    <div class="hero-text">
      <h1 class="big">景</h1>
      <p class="reading">경</p>
      <p class="by">老鐵 · CLAUDE 지음</p>
      <p class="blurb">명나라 천계 3년, 서안성 밖에서 당나라 비석 하나가 땅속에서 나왔다. 비석 밑에는 모래가 한 켜 깔려 있었고, 비면은 삭아 버린 털깔개 두 겹으로 덮여 있었다. 받침돌의 깨져 나간 모서리는 누군가 빈틈없이 도로 끼워 맞춰 놓았다. 비석은 쓰러진 것이 아니었다. 누군가 조금씩 조금씩 흙 속에 눕혀 놓은 것이었다. 비석에는 천칠백여 자를 새길 수 있었으나, 그 글자 뒤에 선 사람들은 새길 수 없었다. 곽자의를 위해 길을 살핀 호승(胡僧), 경전을 번역하고 비석을 세운 그의 아들, 그리고 제 손으로 비석을 땅에 묻은 손제자.</p>
      <p class="blurb">비문을 읽은 천주교 신부들은 비석 속 사람들이 자기네 형제라고 믿었다. 그들은 몰랐다. 이 사람들이 이미 5세기에 로마와 길을 달리한 뒤 천 년 넘게 제 길을 걸어온 교회에 속해 있었다는 것을. 서방에서 이 교회는 줄곧 ‘네스토리우스파’라는 이단의 이름을 짊어지고 있었다.</p>
      <p class="stat">3부　12권　{n_main}장　서장·에필로그·작가의 말·부록 {n_app}편　·　{status}</p>
      <p class="cta"><a href="000.html" class="btn">서장부터 읽기</a><a href="#" class="btn ghost" id="resume" hidden>이어 읽기</a></p>
    </div>
  </section>
  <section class="trailer">
    <video src="trailer.mp4" poster="img/Mockup.jpg" controls preload="none" playsinline></video>
    <p>예고편　75초 · 중국어</p>
  </section>
  <section class="vols">{vols}</section>
  <section class="toc" id="toc">
    <h2 class="toc-head">목　차</h2>
    {''.join(toc)}
  </section>
  <section class="mock">
    <img src="img/Mockup.jpg" alt="세 권 합본">
  </section>
  <footer class="foot">한국어판　·　<a href="https://ny83427.github.io/jing/" lang="zh-CN">中文版</a></footer>
</main>
"""
    (OUT / "index.html").write_text(page("경(景) | 老鐵 · CLAUDE 지음", index), encoding="utf-8")

    gallery_items = [
        ("Main", "전체 표지"), ("Vol1", "제1부 표지　아라하"), ("Vol2", "제2부 표지　미시하"),
        ("Vol3", "제3부 표지　정풍왕"), ("Back1", "제1부 뒤표지"), ("Back2", "제2부 뒤표지"),
        ("Back3", "제3부 뒤표지"), ("Mockup", "세 권 합본"),
    ]
    g = "".join(
        f'<figure class="{"wide" if k == "Mockup" else ""}"><a href="img/{k}.jpg"><img src="img/{k}.jpg" alt="{t}" loading="lazy"></a><figcaption>{t}</figcaption></figure>'
        for k, t in gallery_items)
    gallery = f"""
<header class="bar">
  <a href="index.html" class="brand">景</a>
  <span class="crumb">표지와 뒤표지(중국어판)</span>
  <span class="tools"><a href="index.html#toc">목차</a><button data-act="dark" title="주간/야간">◐</button></span>
</header>
<main class="gallery">{g}</main>
"""
    (OUT / "gallery.html").write_text(page("표지 | 경(景)", gallery), encoding="utf-8")
    print(f"{len(avail)}개 장 페이지 생성 (목차 {len(chapters)}편, 본편 {avail_main}/{n_main})")


if __name__ == "__main__":
    main()
