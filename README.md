# MEGAGEN 국내영업본부 미디어·자료 쇼룸 (`megagen-hub`)

메가젠 국내영업본부 영업사원이 현장에서 즉시 활용할 수 있는 **완전 자동화 미디어·자료 쇼룸**입니다.

---

## 1. 파일 구성

- `index.html` : 쇼룸 메인 UI (상단 헤더, ⭐ 주요 추천 콘텐츠 고정 영역, 2중 필터·실시간 검색, 유튜브 임베드 및 관리자 모달)
- `styles.css` : 메가젠 블루/네이비 브랜드 톤앤매너 기반 반응형 스타일시트
- `config.js` : Google Sheets JSON API URL, Google Drive 루트 폴더 URL, 로고/파비콘 자산 경로, 솔루션·포맷 상수 관리
- `app.js` : 데이터 연동, 복수 태그(`solutions`) 매칭, 2중 필터·검색, 모달 재생, 원클릭 영업 멘트 복사 로직
- `backup_data.json` : API 미연동 또는 장애 시 사용되는 초기 샘플/백업 데이터
- `automation.gs` : Google Apps Script 기반 완전 자동화 백엔드 (폴더/바로가기 스캔 → Gemini 멀티모달 분석 → YouTube 일부 공개 업로드 / Drive 공개 링크 생성 → Google Sheets Upsert 및 `doGet` JSON API)

> **기존 브랜드 자산 적용:** `assets/logo.png` 및 `assets/favicon.ico` 파일을 프로젝트 폴더 내 `assets/` 디렉터리에 배치하면 자동으로 헤더 로고와 파비콘에 반영됩니다. (파일이 없는 경우 텍스트 로고 `MEGAGEN`으로 안전하게 폴백됩니다.)

---

## 2. Google Drive 폴더 구조

루트 폴더 `MEGAGEN_국내영업_미디어허브` 아래에 아래와 같이 폴더를 구성하세요.

```text
MEGAGEN_국내영업_미디어허브/
├── 00_Featured/                    # 여기에 바로가기(Shortcut) 추가 시 isFeatured = TRUE
├── 01_Accelerated Loading Solution/
│   ├── Print Collateral/           # (선택) 포맷별 하위 폴더 구분 가능
│   ├── Long form/
│   └── Short form/
├── 02_Molar Immediate Solution/
├── 03_Full Mouth Solution/
├── 04_Waterlase_Biolase/
└── 05_ENDO Solution/
```

> 폴더명 앞에 `01_`, `05_` 같은 정렬용 번호 접두사를 붙여도 `automation.gs`가 자동으로 접두사를 제거해 표준 솔루션명(`ENDO Solution` 등)으로 시트에 기록합니다. (접두사 없이 솔루션명만 사용해도 동일하게 동작합니다.)

- **복수 솔루션 노출:** 원본 파일을 한 솔루션 폴더에 업로드한 뒤, 다른 솔루션 폴더나 `00_Featured` 폴더에 **드라이브 바로가기(Shortcut)**를 추가하면 새 행을 만들지 않고 기존 행의 `solutions` 태그에 추가되거나 `isFeatured`가 `TRUE`로 자동 업데이트됩니다.

---

## 3. Google Apps Script (`automation.gs`) 설정 방법

1. 새 Google Sheets 문서를 생성하고, **확장 프로그램 > Apps Script**를 엽니다.
2. `automation.gs` 파일 내용을 붙여넣고 저장합니다.
3. 좌측 **서비스(+)** 메뉴에서 아래 두 가지 고급 서비스를 추가합니다.
   - `Drive` (Drive API v3)
   - `YouTube` (YouTube Data API v3)
4. **프로젝트 설정 > 스크립트 속성**에 다음 값을 등록합니다.
   - `GEMINI_API_KEY` : Google AI Studio에서 발급받은 Gemini API 키
   - `ROOT_FOLDER_ID` : `MEGAGEN_국내영업_미디어허브` 드라이브 폴더 ID
   - `SPREADSHEET_ID` : 연동할 Google Sheets 문서 ID
   - `SHEET_NAME` : 시트 탭 이름 (기본값: `ShowroomData`)
5. 편집기에서 `setupInitialSheet` 함수를 1회 실행해 시트 헤더를 생성합니다.
6. **트리거** 메뉴에서 `syncMediaHub` 함수를 시간 기반(예: 10분 또는 1시간 간격)으로 등록합니다.
7. 우측 상단 **배포 > 새 배포 > 웹 앱**을 선택하고 액세스 권한을 **모든 사용자**로 설정하여 배포한 뒤, 생성된 웹 앱 URL을 `config.js`의 `SHEETS_API_URL`에 입력합니다.
   - 코드 수정 없이 쇼룸 우측 상단 **`⚙️ 관리자`** 버튼을 눌러 브라우저에서 직접 URL을 입력·저장할 수도 있습니다.
