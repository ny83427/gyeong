# 경(景)

당나라 경교를 다룬 장편 역사소설 《景》(老鐵 · CLAUDE 지음)의 한국어판입니다. 중국어 원본은 [ny83427/jing](https://github.com/ny83427/jing)이며, 읽기 사이트는 <https://ny83427.github.io/Gyeong/> 입니다.

## 디렉터리 구조

```
text/                     장별 한국어 Markdown 원고 (세 자리 번호-한국어 제목.md)
tools/
  contents.json           부·권·장 순서와 목차 제목 (원고가 아직 없는 장도 포함)
  build_site.py           사이트 생성 스크립트 (중국어판 工具/build_site.py 이식)
  check_links.py          docs/ 의 로컬 링크·자원 404 및 이전/다음 장 링크 검사
  site/                   style.css · app.js · interactive.css · interactive.js · cross.svg
docs/                     GitHub Pages 게시 원본 (main / docs)
  *.html                  생성된 페이지 (index, gallery, 각 장) — 직접 고치지 않음
  img/                    표지(Main, Vol1–3, Back1–3, Mockup), icon.png
  img/fig/                본문 삽화·지도 SVG·시리아 문자 그림 (원고에서는 ../docs/img/fig/… 로 참조)
  interactive/            부록 13·14의 3D 장면 (huichang, daqin; 중국어판 원본 그대로)
  atlas.html              부록 12 대화형 지도집 (중국어판 원본 그대로)
  trailer.mp4             예고편 (중국어판 원본)
translation-glossary.json 인명·용어 대역표
translation-progress.json 장별 원본 커밋·해시·상태
translation-plan-2026-12.md 2026년 12월 동기화 계획
translation-reviews/      장별 검토 기록
```

표지·삽화·지도·3D 장면·예고편은 모두 중국어판 원본 파일을 복사해 자체 호스팅합니다. `build_site.py`는 `docs/`의 HTML과 공용 CSS·JS만 다시 만들고 이미지 등은 지우지 않습니다.

## 사이트 생성

원고를 추가하거나 수정한 뒤 저장소 루트에서 실행합니다.

```sh
python3 -m pip install Markdown
python3 tools/build_site.py
python3 tools/check_links.py   # 404 0개, 이전/다음 장 링크 확인
```

원고와 생성된 HTML 파일을 함께 커밋합니다. 새 장을 추가할 때는 `text/`에 원고를 두고 `tools/contents.json`에 항목이 있는지 확인합니다.
