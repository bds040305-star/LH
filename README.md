# LH 청약플러스 · 2026-12-25 Figma 프로토타입 구현

- 배포: https://bds040305-star.github.io/LH/
- 전체 화면: https://bds040305-star.github.io/LH/screens.html
- 파일: https://www.figma.com/design/gY9exTcbDdqE2H5bykTqiJ/?node-id=1108-920
- Figma 화면·팝업·상태 151개를 실제 HTML 구조로 구성했습니다. 27개 대표 진입 URL을 유지하고 상태 전환 URL을 함께 제공합니다.
- 공통 CSS: `css/prototype.css` · 상태 관리 및 이벤트 연결: `js/prototype.js` · 화면 목록과 Figma 프로토타입 그래프: `js/prototype-registry.js`.
- 각 HTML 화면은 `prototype/screens/`에서 개별 로드합니다. Figma 페이지 전체 스크린샷을 화면 구현에 사용하지 않았습니다.
- 이미지/아이콘은 `images/prototype/`, 폰트는 `fonts/`에 분리합니다. Figma의 Pretendard, 390px 모바일 기준, 16px 좌우 및 24px 섹션 간격을 반영합니다.
- 실행: VS Code에서 폴더 열기 후 Live Server 또는 `python3 -m http.server 8000` 실행. 별도의 빌드 명령이나 npm 의존성 없이 GitHub Pages에서 실행됩니다.
- 이 사이트는 포트폴리오용 시연입니다. 카카오톡/문자 발송, 실제 전자서명 인증, 실제 청약 접수는 하지 않습니다. 개인 입력은 현재 브라우저 세션에서만 사용됩니다.

---

## 이전 구현 기록

# LH 청약플러스 · 새 디자인

새 디자인을 저장소 루트에 배포합니다. 기본 주소에서 `index.html`이 바로 열리며, 기존 디자인의 HTML·CSS·JavaScript는 제거했습니다. `lh-redesign/`에는 이전 공유 주소를 새 루트로 연결하는 자동 이동 파일만 있습니다. 원래 디자인은 Git 이전 커밋에서 복구할 수 있습니다.

- [홈에서 시작](index.html)
- [전체 23개 화면 모음](screens.html)
- [스타일 가이드](style-guide.html)
- [검증 결과](docs/verification.md)

## 실행

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

CSS, JavaScript, 이미지, Noto 계열 한글 폰트가 모두 포함되어 있습니다. 서비스 실행에는 별도 패키지 설치나 API 키가 필요하지 않습니다. 각 HTML에는 실제 화면 마크업이 있고, 공통 스크립트가 저장 상태에 맞게 화면과 상호작용을 갱신합니다.

## 연결 흐름

홈 → 맞춤 조건 → 지역 선택/소득 안내 → 조건 저장 → 맞춤 공고 → 공고 상세 → 서류 준비 → 가족 서명 요청 → 카카오톡/문자 선택 → 요청 메시지 → 내용 확인 → 동의 완료 → 직접 서명 → 입력 미리보기 → 서명 완료 → 신청자 서류 화면 → 나머지 서류 확인 → 신청 현황

요청 중에는 진행 현황과 재요청 화면으로 이동할 수 있습니다. 하단 메뉴는 홈·맞춤 공고·내 일정·부동산맵·MY를 연결합니다. 지도에서 선택한 공고가 상세·서류 준비까지 유지되고, 지역 선택은 호출한 화면으로 돌아갑니다. 관심 공고와 직접 추가한 일정도 저장됩니다.

## 화면별 파일과 다음 화면

| 번호 | 화면 파일                                            | 연결 대상                                                                                                                                                   |
| ---- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01   | [홈](index.html)                                     | [home-menu](home-menu.html) · [custom-conditions](custom-conditions.html) · [custom-list](custom-list.html) · [document-checklist](document-checklist.html) |
| 02   | [빠른 메뉴](home-menu.html)                          | [custom-conditions](custom-conditions.html) · [schedule](schedule.html) · [document-checklist](document-checklist.html) · [help](help.html)                 |
| 03   | [맞춤 조건 설정](custom-conditions.html)             | [region-select](region-select.html) · [income-guide](income-guide.html) · [custom-list](custom-list.html)                                                   |
| 04   | [지역 선택](region-select.html)                      | [custom-conditions](custom-conditions.html)                                                                                                                 |
| 05   | [맞춤 공고](custom-list.html)                        | [notice-detail](notice-detail.html) · [custom-conditions](custom-conditions.html)                                                                           |
| 06   | [공고 상세](notice-detail.html)                      | [document-checklist](document-checklist.html) · [schedule](schedule.html)                                                                                   |
| 07   | [서류 준비](document-checklist.html)                 | [signature-share](signature-share.html)                                                                                                                     |
| 08   | [가족에게 서명 요청](signature-share.html)           | [signature-sent](signature-sent.html) · [signature-status](signature-status.html)                                                                           |
| 09   | [서명 요청 현황](signature-status.html)              | [signature-opened](signature-opened.html) · [signature-sent](signature-sent.html) · [signature-reminder](signature-reminder.html)                           |
| 10   | [요청 메시지](signature-sent.html)                   | [signature-request](signature-request.html) · [signature-status](signature-status.html)                                                                     |
| 11   | [서류 내용 확인 · 동의 전](signature-request.html)   | [signature-consent](signature-consent.html)                                                                                                                 |
| 12   | [서류 내용 확인 · 동의 완료](signature-consent.html) | [signature-request](signature-request.html) · [signature-pad](signature-pad.html)                                                                           |
| 13   | [직접 서명 · 입력 전](signature-pad.html)            | [signature-preview](signature-preview.html) · [signature-consent](signature-consent.html)                                                                   |
| 14   | [직접 서명 · 입력 완료](signature-preview.html)      | [signature-pad](signature-pad.html) · [signature-complete](signature-complete.html)                                                                         |
| 15   | [가족의 서류 확인 현황](signature-opened.html)       | [signature-status](signature-status.html) · [signature-request](signature-request.html)                                                                     |
| 16   | [가족 서명을 받은 서류](document-signed.html)        | [signature-complete](signature-complete.html) · [application-status](application-status.html)                                                               |
| 17   | [가족 서명 완료](signature-complete.html)            | [document-signed](document-signed.html)                                                                                                                     |
| 18   | [서명 재요청 안내](signature-reminder.html)          | [signature-share](signature-share.html) · [signature-status](signature-status.html)                                                                         |
| 19   | [내 일정](schedule.html)                             | [notice-detail](notice-detail.html) · [document-checklist](document-checklist.html)                                                                         |
| 20   | [신청 현황](application-status.html)                 | [mypage](mypage.html) · [document-signed](document-signed.html)                                                                                             |
| 21   | [부동산맵](estate-map.html)                          | [region-select](region-select.html) · [notice-detail](notice-detail.html)                                                                                   |
| 22   | [소득 기준 안내](income-guide.html)                  | [custom-conditions](custom-conditions.html)                                                                                                                 |
| 23   | [마이페이지](mypage.html)                            | [application-status](application-status.html) · [document-checklist](document-checklist.html) · [custom-conditions](custom-conditions.html)                 |

각 화면은 쿼리 문자열 없이 별도 HTML 주소로 열 수 있습니다. 화면 모음은 참조 상태를 독립적으로 표시하므로 실제 진행 데이터에 영향을 주지 않습니다.

## 스타일 기준

공통 색상과 간격은 `css/ui.css`의 CSS 변수에 정의했습니다. 기본 파랑 `#0066B3`, 완료 초록 `#84C814`, 본문 `#171717`, 안내 `#777777`, 구분선 `#EAEAEA`, 정보 배경 `#EEF5FC`를 사용합니다. 화면 기준 폭 390px, 헤더 66px, 하단 메뉴 80px이며 320px부터 작은 화면에 대응합니다. 로컬 한글 폰트와 라이선스는 `fonts/`에 있습니다. 스타일 가이드의 예시는 실제 화면과 같은 컴포넌트와 스타일을 사용합니다.

## 검증과 마크업 갱신

검증 환경은 Python 3, Playwright, Chromium입니다. 다른 환경에서는 다음과 같이 설치할 수 있습니다.

```sh
python3 -m pip install -r requirements-dev.txt
python3 -m playwright install chromium
```

기본 실행 경로는 `/usr/bin/chromium`입니다. 다른 위치라면 `CHROMIUM_PATH`에 지정하세요. Playwright 브라우저 경로는 `python3 -c "from playwright.sync_api import sync_playwright; p=sync_playwright().start(); print(p.chromium.executable_path); p.stop()"`로 확인할 수 있습니다.

```sh
python3 -m unittest discover -s tests -v
LH_SCREENSHOTS_DIR=/tmp/lh-redesign-verification python3 -m unittest discover -s tests -v
python3 tools/export_static.py
```

검사는 임시 로컬 서버와 독립 브라우저를 실행해 23개 화면의 에셋·링크, 조건 저장, 북마크, 실제 마우스 서명, 동의/빈 서명 제한, 다시 쓰기, 새로고침 후 보존, 완료 반영, 초기화, 재요청, 일정, 지도, 팝업 키보드 동작, 모바일 폭을 확인합니다. `tools/export_static.py`는 공통 템플릿을 바꾼 후 각 HTML의 기본 마크업을 갱신할 때 사용합니다.

## 데이터 범위

첨부된 UX 화면을 사용하는 브라우저 내 시연입니다. 실제 메시지 발송, 전자서명 인증이나 LH 청약 제출은 하지 않습니다. 조건·관심 공고·일정·서명 상태는 기존 사이트와 다른 `lh-redesign-v1` 키에 저장합니다. 지도는 저장소에 포함된 클릭 가능한 위치 개략도입니다.

## 피그마 아이콘 반영

첨부 ZIP 14개에 들어 있던 PNG를 `images/figma/`에 바이트 변경 없이 저장했습니다. 하단 메뉴, 체크박스, 시계, 필터, 달력, 사용자, 문서, 닫기와 위치 표시에 연결했으며 원본 경로와 SHA-256은 `images/figma/sources.json`에 기록했습니다. 북마크는 함께 보내주신 파란 테두리 모양을 SVG로 구현했습니다. 모든 화면에서 가상 시간과 통신·배터리 상태 표시줄을 제거했습니다.

## 전체 버튼 동작

홈의 공고 숫자는 해당 목록과 필터를 엽니다. 준비 항목은 실제 버튼이며 체크 상태가 저장됩니다. 주민등록등본 체크는 홈과 서류 준비 화면에서 동일한 상태를 사용합니다. 가족 서명 항목은 요청·진행 화면으로 연결됩니다.

서류 3종의 준비 체크를 바꾸면 진행률이 즉시 갱신되고, 모든 서류를 준비한 후 신청 현황으로 넘어갑니다. 관심 공고 목록에서 저장을 해제하면 그 항목이 즉시 사라집니다. 복사 권한이 없어도 서명 링크를 선택하거나 바로 열 수 있습니다. 검색은 Enter 키로 실행할 수 있고, 달력의 이전·다음 주는 월을 넘어 이동합니다. 화면 모음과 스타일 가이드의 개인정보 안내도 동작합니다.

서명 동의와 실제 입력이 필요한 다음 단계 버튼, 스타일 가이드에 표시한 비활성 버튼 예시는 해당 조건과 상태를 유지합니다.

## GitHub Pages 배포

배포 기준은 `main` 브랜치의 `/ (root)`입니다. `.nojekyll`을 포함해 빌드 없이 현재 정적 파일을 제공합니다. 기본 Pages 주소는 `https://bds040305-star.github.io/LH/`이며, 루트 `index.html`이 새 디자인의 홈입니다. 커스텀 도메인이 이 저장소를 가리키는 경우에도 동일한 루트가 사용됩니다.

이전 `/lh-redesign/` 및 해당 폴더의 각 HTML 주소는 쿼리 문자열과 해시를 보존해 루트의 같은 페이지로 자동 이동합니다. 새 페이지의 CSS·JavaScript에는 배포 버전 쿼리를 붙여 이전 파일 캐시가 재사용되지 않게 했습니다.
