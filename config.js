/**
 * MEGAGEN 국내영업본부 미디어·자료 쇼룸 설정 파일
 * Google Sheets 웹 앱(JSON API) URL 및 Google Drive 루트 폴더 URL을 이 파일에서 관리합니다.
 */
window.MEGAGEN_CONFIG = {
  // Google Apps Script 웹 앱 배포 URL (doGet JSON API)
  // 예: 'https://script.google.com/macros/s/AKfycb.../exec'
  SHEETS_API_URL: 'https://script.google.com/macros/s/AKfycbyRa1G2vXtknAv__IGVZ92icvpW4Fk8ejUfm7rbdKsxaEnBBU7F8gvfkRpcvSTBBqz8/exec',

  // [관리자] 버튼에서 연결할 Google Drive 루트 폴더(MEGAGEN_국내영업_미디어허브) URL
  DRIVE_ROOT_URL: 'https://drive.google.com/drive/my-drive',

  // Google Analytics 4 측정 ID (G-...) 또는 Google 태그 관리자 ID (GTM-...)
  // 비워두면 비활성화됩니다.
  GA4_MEASUREMENT_ID: 'G-7SW7RC87D3',

  // 브랜드 및 자산 경로 설정 (기존 프로젝트 자산 경로 유지)
  ASSETS: {
    LOGO_PATH: 'assets/logo.png',
    FAVICON_PATH: 'assets/favicon.ico'
  },

  // 1차 탭: 솔루션 목록 (순서대로 탭 렌더링)
  SOLUTIONS: [
    '전체',
    'Accelerated Loading Solution',
    'Molar Immediate Solution',
    'Full Mouth Solution',
    'Waterlase_Biolase',
    'ENDO Solution'
  ],

  // 2차 칩: 포맷 목록
  MEDIA_TYPES: [
    '전체',
    'Print Collateral',
    'Long form',
    'Short form',
    'Clinical Paper'
  ]
};
