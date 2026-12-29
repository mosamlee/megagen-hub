/**
 * ============================================================================
 * MEGAGEN 국내영업본부 미디어·자료 쇼룸 완전 자동화 스크립트 (Google Apps Script)
 * ============================================================================
 * [사전 준비]
 * 1. Apps Script 편집기 > '서비스'에서 아래 고급 서비스 추가:
 *    - Drive (Drive API v3)
 *    - YouTube (YouTube Data API v3)
 * 2. 프로젝트 설정 > 스크립트 속성에 아래 키 등록:
 *    - GEMINI_API_KEY   : Google AI Studio Gemini API 키
 *    - ROOT_FOLDER_ID   : 'MEGAGEN_국내영업_미디어허브' 구글 드라이브 폴더 ID
 *    - SPREADSHEET_ID   : 데이터가 기록될 Google Sheets 문서 ID
 *    - SHEET_NAME       : 시트 탭 이름 (미설정 시 'ShowroomData' 사용)
 *    - YT_CLIENT_ID     : YouTube 브랜드 채널 OAuth2 Client ID
 *    - YT_CLIENT_SECRET : YouTube 브랜드 채널 OAuth2 Client Secret
 *    - YT_REFRESH_TOKEN : YouTube 브랜드 채널 OAuth2 Refresh Token
 *    - ADMIN_PASSWORD   : 관리자 페이지(admin.html) 로그인 및 수정/삭제 API 비밀번호
 * 3. 최초 1회 setupInitialSheet() 실행 후, syncMediaHub()에 시간 기반 트리거 등록.
 * 4. 웹 앱으로 배포(액세스 권한: 모든 사용자)하여 생성된 URL을 프론트엔드 config.js의
 *    SHEETS_API_URL에 입력.
 */

const FEATURED_FOLDER_NAME = '00_Featured';
const B2C_FOLDER_KEY = 'b2c';
const LOG_SHEET_NAME = 'AccessLog';
const FEEDBACK_SHEET_NAME = 'Feedback';
const ALLOWED_USERS_SHEET_NAME = 'AllowedUsers';
const ONE_POINT_MASTER_CHANNEL_ID = 'UCPxt9ttQPdTD5rjOysT-fNA';
const VALID_LOG_ACTIONS = ['view', 'play', 'copy', 'download', 'helpful'];
const VALID_SOLUTIONS = [
  'Accelerated Loading Solution',
  'Molar Immediate Solution',
  'Full Mouth Solution',
  'Waterlase_Biolase',
  'ENDO Solution',
  '장비_기타'
];
const VALID_MEDIA_TYPES = ['Print Collateral', 'Long form', 'Short form'];

const SHEET_HEADERS = [
  'id',
  'driveFileId',
  'title',
  'description',
  'mediaType',
  'solutions',
  'isFeatured',
  'youtubeUrl',
  'downloadUrl',
  'thumbnailUrl',
  'createdAt',
  'audience',
  'tier',
  'status'
];

const LOG_HEADERS = [
  'timestamp',
  'userId',
  'action',
  'itemId',
  'itemTitle',
  'mediaType',
  'solutions',
  'userAgent'
];

/**
 * 스크립트 속성 로드 헬퍼
 */
function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  const rootFolderId = props.getProperty('ROOT_FOLDER_ID');
  const spreadsheetId = props.getProperty('SPREADSHEET_ID');
  const geminiApiKey = props.getProperty('GEMINI_API_KEY');
  const sheetName = props.getProperty('SHEET_NAME') || 'ShowroomData';

  if (!rootFolderId || !spreadsheetId) {
    throw new Error('스크립트 속성에 ROOT_FOLDER_ID 및 SPREADSHEET_ID를 설정해주세요.');
  }
  return { rootFolderId, spreadsheetId, geminiApiKey, sheetName };
}

/**
 * 최초 1회 시트 헤더 초기화
 */
function setupInitialSheet() {
  const { spreadsheetId, sheetName } = getConfig_();
  const ss = SpreadsheetApp.openById(spreadsheetId);
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SHEET_HEADERS);
    sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  ensureAllowedUsersSheet_(ss);
}

/**
 * AllowedUsers(허용 사내 아이디 명단) 시트 초기화 헬퍼
 */
function ensureAllowedUsersSheet_(ss) {
  let userSheet = ss.getSheetByName(ALLOWED_USERS_SHEET_NAME);
  if (!userSheet) {
    userSheet = ss.insertSheet(ALLOWED_USERS_SHEET_NAME);
  }
  if (userSheet.getLastRow() === 0) {
    userSheet.appendRow(['부서', '이름 및 직위', '사내 아이디']);
    userSheet.getRange(1, 1, 1, 3).setFontWeight('bold');
    userSheet.setFrozenRows(1);
  }
  return userSheet;
}

/**
 * 사내 아이디 검증 (AllowedUsers 탭에 1명 이상 등록된 경우 명단 대조)
 */
function verifyEmployeeId_(userId) {
  const uid = String(userId || '').trim().toLowerCase();
  if (!uid) {
    return { ok: false, message: '사내 아이디를 입력해 주세요.' };
  }

  const { spreadsheetId } = getConfig_();
  const ss = SpreadsheetApp.openById(spreadsheetId);
  const userSheet = ensureAllowedUsersSheet_(ss);
  const lastRow = userSheet.getLastRow();

  // 명단이 아직 비어있으면 초기 운영 편의를 위해 통과
  if (lastRow <= 1) {
    return { ok: true };
  }

  // 헤더에 'userId'가 1열에 있으면 1열, 기본('부서 | 이름 및 직위 | 사내 아이디')이면 3열(C열) 조회
  const headers = userSheet.getRange(1, 1, 1, 3).getValues()[0];
  const idColIndex = String(headers[0] || '').trim().toLowerCase() === 'userid' ? 1 : 3;
  const values = userSheet.getRange(2, idColIndex, lastRow - 1, 1).getValues();
  for (let i = 0; i < values.length; i++) {
    const allowed = String(values[i][0] || '').trim().toLowerCase();
    if (allowed && allowed === uid) {
      return { ok: true };
    }
  }

  return { ok: false, message: '등록되지 않은 사내 아이디입니다. 관리자에게 문의하세요.' };
}

/**
 * Google Sheets 열기 시 상단 커스텀 메뉴 추가
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('⚡ 메가젠 쇼룸')
    .addItem('🔄 지금 즉시 동기화 (syncMediaHub)', 'runSyncFromSheetMenu_')
    .addItem('🎓 일타강사 유튜브 동기화', 'syncOnePointMasterChannel')
    .addItem('📊 활용 통계 피벗 시트 생성', 'createAnalyticsPivot')
    .addItem('🛠️ 시트 헤더 초기화 (setupInitialSheet)', 'setupInitialSheet')
    .addToUi();
}

/**
 * AccessLog 기반 활용 통계 피벗 테이블(사원별 + 콘텐츠별) 자동 생성
 */
function createAnalyticsPivot() {
  const { spreadsheetId } = getConfig_();
  const ss = SpreadsheetApp.openById(spreadsheetId);
  const logSheet = ensureLogSheet_(ss);

  const statsSheetName = 'ShowroomStats';
  let statsSheet = ss.getSheetByName(statsSheetName);
  if (statsSheet) {
    statsSheet.clear();
  } else {
    statsSheet = ss.insertSheet(statsSheetName);
  }

  statsSheet.getRange('A1').setValue('1. 사내 아이디별 쇼룸 활용 현황 (AccessLog 기준)').setFontWeight('bold').setFontSize(12);
  statsSheet.getRange('H1').setValue('2. 콘텐츠별 재생·복사·다운로드 현황').setFontWeight('bold').setFontSize(12);

  const sourceRange = logSheet.getRange('A1:H');

  // 피벗 1: 사내 아이디별 (행: userId, 열: action, 값: COUNTA)
  const pivotByUser = statsSheet.getRange('A3').createPivotTable(sourceRange);
  pivotByUser.addRowGroup(2).showTotals(true);
  pivotByUser.addColumnGroup(3).showTotals(true);
  pivotByUser.addPivotValue(3, SpreadsheetApp.PivotTableSummarizeFunction.COUNTA);

  // 피벗 2: 콘텐츠별 (행: itemTitle, 열: action, 값: COUNTA)
  const pivotByItem = statsSheet.getRange('H3').createPivotTable(sourceRange);
  pivotByItem.addRowGroup(5).showTotals(true);
  pivotByItem.addColumnGroup(3).showTotals(true);
  pivotByItem.addPivotValue(3, SpreadsheetApp.PivotTableSummarizeFunction.COUNTA);

  ss.setActiveSheet(statsSheet);
  ss.toast('ShowroomStats 탭에 피벗 테이블 2종을 생성했습니다!', '메가젠 쇼룸', 5);
}

/**
 * 시트 상단 메뉴에서 즉시 동기화 실행 및 알림 표시
 */
function runSyncFromSheetMenu_() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.toast('드라이브 스캔 및 쇼룸 동기화를 시작합니다...', '메가젠 쇼룸', 5);
  try {
    syncMediaHub();
    ss.toast('쇼룸 동기화가 완료되었습니다!', '메가젠 쇼룸', 5);
  } catch (e) {
    ui.alert('동기화 중 오류가 발생했습니다:\n' + e.message);
  }
}

/**
 * 프론트엔드 연동용 JSON API 엔드포인트 (GET)
 */
function doGet() {
  const { spreadsheetId, sheetName } = getConfig_();
  const ss = SpreadsheetApp.openById(spreadsheetId);
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'ok', items: [] }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const items = values.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = row[i];
    });
    return obj;
  });

  return jsonResponse_({
    status: 'ok',
    updatedAt: new Date().toISOString(),
    items: items
  });
}

/**
 * JSON 응답 생성 헬퍼
 */
function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * AccessLog 시트 초기화 헬퍼
 */
function ensureLogSheet_(ss) {
  let logSheet = ss.getSheetByName(LOG_SHEET_NAME);
  if (!logSheet) {
    logSheet = ss.insertSheet(LOG_SHEET_NAME);
  }
  if (logSheet.getLastRow() === 0) {
    logSheet.appendRow(LOG_HEADERS);
    logSheet.getRange(1, 1, 1, LOG_HEADERS.length).setFontWeight('bold');
    logSheet.setFrozenRows(1);
  }
  return logSheet;
}

/**
 * 접속 및 활용 로그(AccessLog) 기록
 */
function appendAccessLog_(body) {
  const userId = String(body.userId || '').trim();
  const action = String(body.logAction || '').trim();
  if (!userId || VALID_LOG_ACTIONS.indexOf(action) === -1) {
    return jsonResponse_({ status: 'error', message: '유효한 userId 및 logAction이 필요합니다.' });
  }

  const check = verifyEmployeeId_(userId);
  if (!check.ok) {
    return jsonResponse_({ status: 'error', code: 'UNAUTHORIZED_USER', message: check.message });
  }

  const { spreadsheetId } = getConfig_();
  const ss = SpreadsheetApp.openById(spreadsheetId);
  const logSheet = ensureLogSheet_(ss);

  const nowKst = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
  logSheet.appendRow([
    nowKst,
    userId,
    action,
    String(body.itemId || ''),
    String(body.itemTitle || ''),
    String(body.mediaType || ''),
    String(body.solutions || ''),
    String(body.userAgent || '').slice(0, 200)
  ]);

  return jsonResponse_({ status: 'ok', action: 'log' });
}

/**
 * Feedback 시트 초기화 헬퍼
 */
function ensureFeedbackSheet_(ss) {
  let fbSheet = ss.getSheetByName(FEEDBACK_SHEET_NAME);
  if (!fbSheet) {
    fbSheet = ss.insertSheet(FEEDBACK_SHEET_NAME);
  }
  if (fbSheet.getLastRow() === 0) {
    fbSheet.appendRow(['timestamp', 'userId', 'category', 'message', 'status']);
    fbSheet.getRange(1, 1, 1, 5).setFontWeight('bold');
    fbSheet.setFrozenRows(1);
  }
  return fbSheet;
}

/**
 * 사용자 피드백 및 자료 요청(Feedback) 기록
 */
function appendFeedback_(body) {
  const userId = String(body.userId || '').trim();
  const category = String(body.category || '기타 의견').trim();
  const message = String(body.message || '').trim();

  if (!message) {
    return jsonResponse_({ status: 'error', message: '피드백 내용을 입력해 주세요.' });
  }

  const check = verifyEmployeeId_(userId);
  if (!check.ok) {
    return jsonResponse_({ status: 'error', code: 'UNAUTHORIZED_USER', message: check.message });
  }

  const { spreadsheetId } = getConfig_();
  const ss = SpreadsheetApp.openById(spreadsheetId);
  const fbSheet = ensureFeedbackSheet_(ss);

  const nowKst = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
  fbSheet.appendRow([nowKst, userId, category, message, '접수']);

  return jsonResponse_({ status: 'ok', action: 'feedback' });
}

/**
 * POST API 엔드포인트:
 * - 일반 접속/활용 로그(action: 'log')는 비밀번호 없이 기록
 * - 관리자 작업(auth / update / delete / sync)은 ADMIN_PASSWORD 검증 필수
 */
function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);
    const action = String(body.action || '').trim();

    if (action === 'verify_user') {
      const check = verifyEmployeeId_(body.userId);
      if (!check.ok) {
        return jsonResponse_({ status: 'error', code: 'UNAUTHORIZED_USER', message: check.message });
      }
      return jsonResponse_({ status: 'ok', verified: true });
    }

    if (action === 'log') {
      return appendAccessLog_(body);
    }

    if (action === 'feedback') {
      return appendFeedback_(body);
    }

    const props = PropertiesService.getScriptProperties();
    const adminPassword = props.getProperty('ADMIN_PASSWORD');

    if (!adminPassword) {
      return jsonResponse_({
        status: 'error',
        message: 'Apps Script 스크립트 속성에 ADMIN_PASSWORD를 먼저 설정해주세요.'
      });
    }

    if (String(body.password || '') !== String(adminPassword)) {
      return jsonResponse_({
        status: 'error',
        code: 'UNAUTHORIZED',
        message: '비밀번호가 올바르지 않습니다.'
      });
    }

    if (action === 'auth') {
      return jsonResponse_({ status: 'ok', authenticated: true });
    }

    if (action === 'sync') {
      syncMediaHub();
      return jsonResponse_({ status: 'ok', action: 'sync', message: '드라이브 동기화가 완료되었습니다.' });
    }

    const { spreadsheetId, sheetName } = getConfig_();
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet || sheet.getLastRow() <= 1) {
      return jsonResponse_({ status: 'error', message: '시트에 데이터가 없습니다.' });
    }

    const targetId = String(body.id || '').trim();
    if (!targetId) {
      return jsonResponse_({ status: 'error', message: '대상 항목의 id가 필요합니다.' });
    }

    const rowNumber = findRowById_(sheet, targetId);
    if (rowNumber === -1) {
      return jsonResponse_({ status: 'error', message: '해당 id를 찾을 수 없습니다: ' + targetId });
    }

    if (action === 'update') {
      const titleCol = SHEET_HEADERS.indexOf('title') + 1;
      const descCol = SHEET_HEADERS.indexOf('description') + 1;
      const solCol = SHEET_HEADERS.indexOf('solutions') + 1;
      const featCol = SHEET_HEADERS.indexOf('isFeatured') + 1;
      const audCol = SHEET_HEADERS.indexOf('audience') + 1;
      const tierCol = SHEET_HEADERS.indexOf('tier') + 1;
      const statusCol = SHEET_HEADERS.indexOf('status') + 1;

      if (body.title !== undefined) {
        sheet.getRange(rowNumber, titleCol).setValue(String(body.title).trim());
      }
      if (body.description !== undefined) {
        sheet.getRange(rowNumber, descCol).setValue(String(body.description).trim());
      }
      if (body.solutions !== undefined) {
        const solStr = Array.isArray(body.solutions)
          ? body.solutions.map((s) => String(s).trim()).filter(Boolean).join(', ')
          : String(body.solutions).trim();
        sheet.getRange(rowNumber, solCol).setValue(solStr);
      }
      if (body.isFeatured !== undefined) {
        const featBool = body.isFeatured === true || String(body.isFeatured).toUpperCase() === 'TRUE';
        sheet.getRange(rowNumber, featCol).setValue(featBool);
      }
      if (body.audience !== undefined && audCol > 0) {
        const audVal = String(body.audience || '').trim().toUpperCase() === 'B2C' ? 'B2C' : 'B2B';
        sheet.getRange(rowNumber, audCol).setValue(audVal);
      }
      if (body.tier !== undefined && tierCol > 0) {
        const tierVal = String(body.tier || '').trim() === '참고' ? '참고' : '추천';
        sheet.getRange(rowNumber, tierCol).setValue(tierVal);
      }
      if (body.status !== undefined && statusCol > 0) {
        const rawStatus = String(body.status || '').trim();
        const statusVal = (rawStatus === '숨김' || rawStatus === '보류') ? rawStatus : '';
        sheet.getRange(rowNumber, statusCol).setValue(statusVal);
      }

      return jsonResponse_({ status: 'ok', action: 'update', id: targetId });
    }

    if (action === 'delete') {
      sheet.deleteRow(rowNumber);
      return jsonResponse_({ status: 'ok', action: 'delete', id: targetId });
    }

    return jsonResponse_({ status: 'error', message: '지원하지 않는 action입니다: ' + action });
  } catch (err) {
    return jsonResponse_({ status: 'error', message: err.message });
  }
}

/**
 * id 컬럼 기준으로 시트 행 번호(1-based) 검색
 */
function findRowById_(sheet, targetId) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  const idCol = SHEET_HEADERS.indexOf('id') + 1;
  const ids = sheet.getRange(2, idCol, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === targetId) {
      return i + 2;
    }
  }
  return -1;
}

/**
 * 메인 동기화 함수 (시간 기반 트리거로 주기적 실행 권장)
 */
function syncMediaHub() {
  const config = getConfig_();
  setupInitialSheet();

  const ss = SpreadsheetApp.openById(config.spreadsheetId);
  const sheet = ss.getSheetByName(config.sheetName);
  const sheetIndex = loadSheetIndex_(sheet);

  const rootFolder = DriveApp.getFolderById(config.rootFolderId);
  Logger.log('루트 폴더 스캔 시작: ' + rootFolder.getName() + ' (ID: ' + config.rootFolderId + ')');
  const subFolders = rootFolder.getFolders();

  let folderCount = 0;
  while (subFolders.hasNext()) {
    folderCount++;
    const folder = subFolders.next();
    const folderName = folder.getName().trim();

    if (folderName === FEATURED_FOLDER_NAME) {
      Logger.log('Featured 폴더 스캔: ' + folderName);
      scanFolderRecursive_(folder, null, true, null, 'B2B', sheet, sheetIndex, config);
    } else if (normalizeKey_(folderName) === B2C_FOLDER_KEY) {
      Logger.log('B2C 전용 폴더 스캔: ' + folderName);
      scanFolderRecursive_(folder, null, false, null, 'B2C', sheet, sheetIndex, config);
    } else {
      const solutionName = resolveSolutionName_(folderName);
      if (solutionName) {
        Logger.log('솔루션 폴더 스캔: ' + folderName + ' -> ' + solutionName);
        scanFolderRecursive_(folder, solutionName, false, null, 'B2B', sheet, sheetIndex, config);
      } else {
        Logger.log('매칭되지 않은 폴더 스킵: "' + folderName + '"');
      }
    }
  }

  Logger.log('드라이브 동기화 종료 (하위 폴더 ' + folderCount + '개 확인)');

  // 메가젠 일타강사(@MegaGen-Mr.Albert) 유튜브 채널 신규 영상 자동 수집 (유튜브 재생 전용)
  syncYouTubeChannel_(sheet, config);
}

/**
 * 시트 메뉴/단독 실행용 메가젠 일타강사 유튜브 동기화
 */
function syncOnePointMasterChannel() {
  const config = getConfig_();
  setupInitialSheet();
  const ss = SpreadsheetApp.openById(config.spreadsheetId);
  const sheet = ss.getSheetByName(config.sheetName);
  syncYouTubeChannel_(sheet, config);
  try {
    ss.toast('메가젠 일타강사 유튜브 동기화가 완료되었습니다!', '메가젠 쇼룸', 5);
  } catch (e) {
    // 트리거 실행 시 UI 없음 무시
  }
}

/**
 * YouTube Data API v3를 이용해 메가젠 일타강사 채널 전체 업로드 영상 스캔 (1회 최대 25건 처리)
 * - 다운로드 링크 없이 유튜브 재생 전용으로 등록
 */
function syncYouTubeChannel_(sheet, config) {
  if (!ONE_POINT_MASTER_CHANNEL_ID) return;

  try {
    const uploadsPlaylistId = 'UU' + ONE_POINT_MASTER_CHANNEL_ID.slice(2);
    const existingYtIds = loadExistingYouTubeIds_(sheet);
    const props = PropertiesService.getScriptProperties();
    let skippedMap = {};
    try {
      skippedMap = JSON.parse(props.getProperty('SKIPPED_YT_IDS') || '{}');
    } catch (e) {
      skippedMap = {};
    }

    const MAX_PER_RUN = 25;
    let processedNew = 0;
    let addedCount = 0;
    let pageToken = '';

    do {
      const params = {
        playlistId: uploadsPlaylistId,
        maxResults: 50
      };
      if (pageToken) params.pageToken = pageToken;

      const resp = YouTube.PlaylistItems.list('snippet,contentDetails', params);
      const items = resp.items || [];

      for (let i = 0; i < items.length; i++) {
        if (processedNew >= MAX_PER_RUN) break;

        const snippet = items[i].snippet || {};
        const details = items[i].contentDetails || {};
        const videoId = String(details.videoId || (snippet.resourceId && snippet.resourceId.videoId) || '').trim();
        if (!videoId || existingYtIds[videoId] || skippedMap[videoId]) continue;

        processedNew++;
        const rawTitle = String(snippet.title || '').trim();
        const rawDesc = String(snippet.description || '').trim();

        const aiMeta = classifyYouTubeVideoWithGemini_(rawTitle, rawDesc, config.geminiApiKey);
        if (aiMeta.skip || !aiMeta.solutions) {
          skippedMap[videoId] = 1;
          Logger.log('솔루션 무관 유튜브 영상 스킵: ' + rawTitle);
          continue;
        }

        const mediaType = isYouTubeShort_(videoId) ? 'Short form' : 'Long form';
        const youtubeUrl =
          mediaType === 'Short form'
            ? 'https://www.youtube.com/shorts/' + videoId
            : 'https://www.youtube.com/watch?v=' + videoId;
        const thumbnailUrl = 'https://img.youtube.com/vi/' + videoId + '/hqdefault.jpg';
        const createdAt = details.videoPublishedAt || snippet.publishedAt || new Date().toISOString();

        const newRow = [
          'YT-' + videoId,
          '', // driveFileId 비움 -> 다운로드 버튼 미노출 (유튜브 재생 전용)
          aiMeta.title,
          aiMeta.description,
          mediaType,
          aiMeta.solutions,
          false,
          youtubeUrl,
          '', // downloadUrl 비움 -> 유튜브 재생 전용
          thumbnailUrl,
          createdAt
        ];

        sheet.appendRow(newRow);
        existingYtIds[videoId] = true;
        addedCount++;
        Logger.log('일타강사 유튜브 등록 완료: ' + aiMeta.title + ' (' + aiMeta.solutions + ')');
      }

      pageToken = resp.nextPageToken || '';
    } while (pageToken && processedNew < MAX_PER_RUN);

    props.setProperty('SKIPPED_YT_IDS', JSON.stringify(skippedMap));
    Logger.log('일타강사 유튜브 전체 스캔 완료 (신규 등록 ' + addedCount + '건, 스킵 누적 ' + Object.keys(skippedMap).length + '건)');
  } catch (e) {
    Logger.log('YouTube 채널 동기화 예외: ' + e.message);
  }
}

/**
 * YouTube /shorts/{id} HTTP 상태코드(200=Shorts, 303=일반 Long form)로 정확한 포맷 판별
 */
function isYouTubeShort_(videoId) {
  try {
    const res = UrlFetchApp.fetch('https://www.youtube.com/shorts/' + encodeURIComponent(videoId), {
      method: 'get',
      followRedirects: false,
      muteHttpExceptions: true
    });
    return res.getResponseCode() === 200;
  } catch (e) {
    return false;
  }
}

/**
 * 시트에 이미 등록된 YouTube Video ID 인덱스 로드
 */
function loadExistingYouTubeIds_(sheet) {
  const map = {};
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return map;
  const ytCol = SHEET_HEADERS.indexOf('youtubeUrl') + 1;
  const vals = sheet.getRange(2, ytCol, lastRow - 1, 1).getValues();
  vals.forEach((row) => {
    const url = String(row[0] || '');
    const m = url.match(/(?:v=|\/shorts\/|youtu\.be\/|\/embed\/)([A-Za-z0-9_-]{11})/);
    if (m) map[m[1]] = true;
  });
  return map;
}

/**
 * Gemini 3.5 Flash Lite로 유튜브 영상의 솔루션 매칭 및 3줄 요약 생성
 */
function classifyYouTubeVideoWithGemini_(rawTitle, rawDesc, apiKey) {
  const fallback = {
    skip: false,
    title: rawTitle,
    description:
      '1. 메가젠 일타강사 채널의 공식 임상·제품 가이드 영상입니다.\n' +
      '2. 원장님 상담 시 핵심 포인트를 쉽고 명확하게 전달할 수 있습니다.\n' +
      '3. 유튜브 링크를 통해 바로 시청해 보세요.',
    solutions: 'Accelerated Loading Solution',
    mediaType: rawTitle.toLowerCase().indexOf('short') !== -1 ? 'Short form' : 'Long form'
  };

  if (!apiKey) return fallback;

  try {
    const prompt =
      '당신은 메가젠임플란트(MEGAGEN) 국내영업본부 마케팅 전문가입니다.\n' +
      '아래 유튜브 영상(메가젠 일타강사)을 분석하여 JSON으로 응답하세요.\n' +
      '허용 솔루션 목록: ["Accelerated Loading Solution", "Molar Immediate Solution", "Full Mouth Solution", "Waterlase_Biolase", "ENDO Solution"]\n' +
      '- skip: 위 5개 솔루션과 무관한 단순 행사/전시회 브이로그면 true, 임상/제품/솔루션 영상이면 false\n' +
      '- solutions: 해당되는 솔루션명을 콤마(,)로 구분해 문자열로 반환 (없으면 빈 문자열)\n' +
      '- mediaType: 쇼츠/1분 내외 핵심 팁이면 "Short form", 일반 해설 영상이면 "Long form"\n' +
      '- title: 영업 현장에서 쓰기 좋은 깔끔한 한국어 제목 (40자 이내)\n' +
      '- description: 원장님 카톡 전달용 3줄 요약 ("1. ...\\n2. ...\\n3. ...")\n\n' +
      '제목: ' + rawTitle + '\n설명: ' + String(rawDesc || '').slice(0, 800);

    const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + encodeURIComponent(apiKey);
    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            skip: { type: 'BOOLEAN' },
            solutions: { type: 'STRING' },
            mediaType: { type: 'STRING' },
            title: { type: 'STRING' },
            description: { type: 'STRING' }
          },
          required: ['skip', 'solutions', 'mediaType', 'title', 'description']
        }
      }
    };

    const res = UrlFetchApp.fetch(endpoint, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    if (res.getResponseCode() >= 200 && res.getResponseCode() < 300) {
      const json = JSON.parse(res.getContentText());
      return JSON.parse(json.candidates[0].content.parts[0].text);
    }
  } catch (e) {
    Logger.log('YouTube Gemini 분류 예외: ' + e.message);
  }
  return fallback;
}

/**
 * 드라이브 폴더명에서 앞쪽 번호 접두사(예: '01_', '05_', '5. ')를 제거
 */
function stripNumberPrefix_(name) {
  return String(name || '').replace(/^\d+[._\-\s]+/, '').trim();
}

/**
 * 비교용 정규화 문자열(소문자, 공백/언더스코어 통일)
 */
function normalizeKey_(name) {
  return stripNumberPrefix_(name).toLowerCase().replace(/[\s_]+/g, ' ').trim();
}

/**
 * 드라이브 폴더명을 표준 솔루션명으로 매칭
 */
function resolveSolutionName_(folderName) {
  const key = normalizeKey_(folderName);
  for (let i = 0; i < VALID_SOLUTIONS.length; i++) {
    if (normalizeKey_(VALID_SOLUTIONS[i]) === key) {
      return VALID_SOLUTIONS[i];
    }
  }
  return null;
}

/**
 * 드라이브 폴더명을 표준 포맷명(Print Collateral / Long form / Short form)으로 매칭
 */
function resolveMediaType_(folderName) {
  const key = normalizeKey_(folderName);
  for (let i = 0; i < VALID_MEDIA_TYPES.length; i++) {
    if (normalizeKey_(VALID_MEDIA_TYPES[i]) === key) {
      return VALID_MEDIA_TYPES[i];
    }
  }
  return null;
}

/**
 * 솔루션/Featured 폴더 및 하위 포맷 폴더 재귀 스캔
 */
function scanFolderRecursive_(folder, solutionName, isFeaturedFolder, inheritedMediaType, targetAudience, sheet, sheetIndex, config) {
  const audienceVal = targetAudience === 'B2C' ? 'B2C' : 'B2B';
  // 하위 폴더가 포맷명(01_Print Collateral / Long form / Short form 등)인 경우 숫자 접두사 제거 후 매칭
  const childFolders = folder.getFolders();
  while (childFolders.hasNext()) {
    const child = childFolders.next();
    const childName = child.getName().trim();
    const matchedMediaType = resolveMediaType_(childName);
    const nextMediaType = matchedMediaType || inheritedMediaType;
    const nextAudience = normalizeKey_(childName) === B2C_FOLDER_KEY ? 'B2C' : audienceVal;
    scanFolderRecursive_(child, solutionName, isFeaturedFolder, nextMediaType, nextAudience, sheet, sheetIndex, config);
  }

  const files = folder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    const mimeType = file.getMimeType();
    const isShortcut = mimeType === 'application/vnd.google-apps.shortcut';

    // 바로가기인 경우 원본 fileId 추출
    let targetFileId = file.getId();
    if (isShortcut) {
      targetFileId = resolveShortcutTargetId_(file.getId());
      if (!targetFileId) continue;
    }

    const existing = sheetIndex[targetFileId];

    if (existing) {
      // 이미 시트에 등록된 원본 파일인 경우: 태그 병합 또는 Featured / B2C 업데이트
      let changed = false;
      if (solutionName) {
        const merged = mergeSolutionTag_(existing.solutions, solutionName);
        if (merged !== existing.solutions) {
          existing.solutions = merged;
          sheet.getRange(existing.rowNumber, SHEET_HEADERS.indexOf('solutions') + 1).setValue(merged);
          changed = true;
        }
      }
      if (isFeaturedFolder && !existing.isFeatured) {
        existing.isFeatured = true;
        sheet.getRange(existing.rowNumber, SHEET_HEADERS.indexOf('isFeatured') + 1).setValue(true);
        changed = true;
      }
      if (audienceVal === 'B2C' && existing.audience !== 'B2C') {
        existing.audience = 'B2C';
        sheet.getRange(existing.rowNumber, SHEET_HEADERS.indexOf('audience') + 1).setValue('B2C');
        changed = true;
      }
      if (changed) {
        Logger.log('기존 행 업데이트 완료: ' + targetFileId);
      }
      continue;
    }

    // 바로가기만 있고 원본이 아직 등록 전이라면 원본 파일 메타데이터로 처리
    const targetFile = isShortcut ? DriveApp.getFileById(targetFileId) : file;
    const targetMime = targetFile.getMimeType();
    const mediaType = inheritedMediaType || detectMediaType_(targetFile.getName(), targetMime);

    if (!mediaType) {
      Logger.log('지원하지 않는 파일 형식 스킵: ' + targetFile.getName() + ' (' + targetMime + ')');
      continue;
    }

    // Gemini 멀티모달 분석으로 제목 및 원장님 전달용 3줄 요약 추출
    const aiMeta = analyzeWithGemini_(targetFile, mediaType, solutionName, config.geminiApiKey);

    let youtubeUrl = '';
    let downloadUrl = '';
    let thumbnailUrl = '';

    if (mediaType === 'Long form' || mediaType === 'Short form') {
      const ytResult = uploadToYouTubeUnlisted_(targetFile, aiMeta.title, aiMeta.description, mediaType);
      youtubeUrl = ytResult.youtubeUrl;
      thumbnailUrl = ytResult.thumbnailUrl;
      const driveLinks = publishPrintCollateral_(targetFile);
      downloadUrl = driveLinks.downloadUrl;
    } else {
      const driveLinks = publishPrintCollateral_(targetFile);
      downloadUrl = driveLinks.downloadUrl;
      thumbnailUrl = driveLinks.thumbnailUrl;
    }

    const newId = 'MG-' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd-HHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
    const newRow = [
      newId,
      targetFileId,
      aiMeta.title,
      aiMeta.description,
      mediaType,
      solutionName || '',
      isFeaturedFolder ? true : false,
      youtubeUrl,
      downloadUrl,
      thumbnailUrl,
      new Date().toISOString(),
      audienceVal
    ];

    sheet.appendRow(newRow);
    const rowNumber = sheet.getLastRow();
    sheetIndex[targetFileId] = {
      rowNumber: rowNumber,
      solutions: solutionName || '',
      isFeatured: isFeaturedFolder ? true : false,
      audience: audienceVal
    };

    Logger.log('신규 콘텐츠 등록 완료: ' + aiMeta.title);
  }
}

/**
 * 시트의 driveFileId 인덱스 로드
 */
function loadSheetIndex_(sheet) {
  const index = {};
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return index;

  const data = sheet.getRange(2, 1, lastRow - 1, SHEET_HEADERS.length).getValues();
  const idCol = SHEET_HEADERS.indexOf('driveFileId');
  const solCol = SHEET_HEADERS.indexOf('solutions');
  const featCol = SHEET_HEADERS.indexOf('isFeatured');
  const audCol = SHEET_HEADERS.indexOf('audience');

  data.forEach((row, idx) => {
    const driveFileId = String(row[idCol] || '').trim();
    if (driveFileId) {
      index[driveFileId] = {
        rowNumber: idx + 2,
        solutions: String(row[solCol] || ''),
        isFeatured: row[featCol] === true || String(row[featCol]).toUpperCase() === 'TRUE',
        audience: String(row[audCol] || '').trim().toUpperCase() === 'B2C' ? 'B2C' : 'B2B'
      };
    }
  });
  return index;
}

/**
 * Drive API v3를 이용해 바로가기(Shortcut)의 원본 파일 ID 조회
 */
function resolveShortcutTargetId_(shortcutFileId) {
  try {
    const meta = Drive.Files.get(shortcutFileId, {
      fields: 'shortcutDetails/targetId',
      supportsAllDrives: true
    });
    return meta.shortcutDetails ? meta.shortcutDetails.targetId : null;
  } catch (e) {
    Logger.log('바로가기 원본 조회 실패 (' + shortcutFileId + '): ' + e.message);
    return null;
  }
}

/**
 * 콤마 구분 솔루션 태그 중복 없이 병합
 */
function mergeSolutionTag_(existingCsv, newTag) {
  const list = String(existingCsv || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (list.indexOf(newTag) === -1) {
    list.push(newTag);
  }
  return list.join(', ');
}

/**
 * 파일명 및 MIME 타입 기반 포맷 자동 판별
 */
function detectMediaType_(fileName, mimeType) {
  if (mimeType === 'application/pdf' || mimeType.indexOf('image/') === 0) {
    return 'Print Collateral';
  }
  if (mimeType.indexOf('video/') === 0) {
    const lower = fileName.toLowerCase();
    if (lower.indexOf('short') !== -1 || lower.indexOf('숏') !== -1 || lower.indexOf('릴스') !== -1) {
      return 'Short form';
    }
    return 'Long form';
  }
  return null;
}

/**
 * Gemini 멀티모달 API 호출: 영업 현장 적합 제목 + 원장님 전달용 3줄 요약 JSON 추출
 */
function analyzeWithGemini_(file, mediaType, solutionName, apiKey) {
  const fallbackTitle = file.getName().replace(/\.[^/.]+$/, '');
  const fallbackDesc =
    '1. ' + (solutionName || '메가젠 솔루션') + ' 영업 현장 활용 자료입니다.\n' +
    '2. 원장님 상담 시 핵심 특장점을 직관적으로 전달할 수 있습니다.\n' +
    '3. 자세한 내용은 본 자료를 통해 확인해 주세요.';

  if (!apiKey) {
    return { title: fallbackTitle, description: fallbackDesc };
  }

  try {
    // 50MB 초과 파일은 Apps Script getBlob() 제한 회피를 위해 file.getSize()로 먼저 체크 후 우회
    const fileSize = file.getSize();
    const maxBlobBytes = 50 * 1024 * 1024;
    const maxInlineBytes = 18 * 1024 * 1024;

    const prompt =
      '당신은 메가젠임플란트(MEGAGEN) 국내영업본부 마케팅 전문가입니다.\n' +
      '첨부된 ' + mediaType + ' 자료(솔루션: ' + (solutionName || '공통') + ', 파일명: ' + file.getName() + ')를 분석하여\n' +
      '치과 원장님께 카카오톡이나 대면 브리핑으로 바로 전달하기 좋은 결과물을 JSON으로 작성하세요.\n' +
      '- title: 영업 현장에서 한눈에 파악할 수 있는 명확하고 매력적인 한국어 제목 (40자 이내)\n' +
      '- description: 원장님 전달용 핵심 3줄 요약 설명 (각 줄은 "1. ", "2. ", "3. "으로 시작하고 줄바꿈(\\n)으로 구분)';

    const parts = [{ text: prompt }];

    if (fileSize <= maxBlobBytes) {
      const blob = file.getBlob();
      if (fileSize <= maxInlineBytes) {
        parts.push({
          inline_data: {
            mime_type: blob.getContentType(),
            data: Utilities.base64Encode(blob.getBytes())
          }
        });
      }
    } else {
      Logger.log('50MB 초과 파일 getBlob() 우회 (파일명/메타 기반 요약): ' + file.getName() + ' (' + fileSize + ' bytes)');
    }

    const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + encodeURIComponent(apiKey);
    const payload = {
      contents: [{ parts: parts }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            title: { type: 'STRING' },
            description: { type: 'STRING' }
          },
          required: ['title', 'description']
        }
      }
    };

    const res = UrlFetchApp.fetch(endpoint, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    if (res.getResponseCode() >= 200 && res.getResponseCode() < 300) {
      const json = JSON.parse(res.getContentText());
      const text = json.candidates[0].content.parts[0].text;
      const parsed = JSON.parse(text);
      return {
        title: parsed.title || fallbackTitle,
        description: parsed.description || fallbackDesc
      };
    }
    Logger.log('Gemini API 응답 오류: ' + res.getContentText());
  } catch (e) {
    Logger.log('Gemini 분석 예외 발생: ' + e.message);
  }

  return { title: fallbackTitle, description: fallbackDesc };
}

/**
 * 스크립트 속성(YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN)으로 브랜드 채널 Access Token 발급
 */
function getYouTubeAccessToken_() {
  const props = PropertiesService.getScriptProperties();
  const clientId = props.getProperty('YT_CLIENT_ID');
  const clientSecret = props.getProperty('YT_CLIENT_SECRET');
  const refreshToken = props.getProperty('YT_REFRESH_TOKEN');

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('스크립트 속성에 YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN을 설정해주세요.');
  }

  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post',
    payload: {
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    },
    muteHttpExceptions: true
  });

  if (res.getResponseCode() < 200 || res.getResponseCode() >= 300) {
    throw new Error('YouTube Access Token 발급 실패: ' + res.getContentText());
  }

  const data = JSON.parse(res.getContentText());
  if (!data.access_token) {
    throw new Error('YouTube Access Token 응답에 access_token이 없습니다.');
  }
  return data.access_token;
}

/**
 * YouTube Resumable Upload(10MB 청크 분할)로 브랜드 채널에 '일부 공개(unlisted)' 업로드
 */
function uploadToYouTubeUnlisted_(file, title, description, mediaType) {
  const accessToken = getYouTubeAccessToken_();
  const fileId = file.getId();
  const fileSize = file.getSize();
  const mimeType = file.getMimeType() || 'video/mp4';

  const metadata = {
    snippet: {
      title: title,
      description: description,
      categoryId: '28' // Science & Technology
    },
    status: {
      privacyStatus: 'unlisted',
      embeddable: true,
      selfDeclaredMadeForKids: false
    }
  };

  // 1. Resumable Upload 세션 초기화
  const initRes = UrlFetchApp.fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'post',
      contentType: 'application/json; charset=UTF-8',
      headers: {
        Authorization: 'Bearer ' + accessToken,
        'X-Upload-Content-Length': String(fileSize),
        'X-Upload-Content-Type': mimeType
      },
      payload: JSON.stringify(metadata),
      muteHttpExceptions: true
    }
  );

  if (initRes.getResponseCode() < 200 || initRes.getResponseCode() >= 300) {
    throw new Error('YouTube 업로드 세션 생성 실패: ' + initRes.getContentText());
  }

  const headers = initRes.getAllHeaders();
  const uploadUrl = headers.Location || headers.location;
  if (!uploadUrl) {
    throw new Error('YouTube Resumable Upload Location 헤더를 받지 못했습니다.');
  }

  // 2. 10MB 청크 단위로 Drive API에서 스트림 조회 후 YouTube로 분할 PUT
  const CHUNK_SIZE = 10 * 1024 * 1024;
  const driveToken = ScriptApp.getOAuthToken();
  let start = 0;
  let uploadedVideo = null;

  while (start < fileSize) {
    const end = Math.min(start + CHUNK_SIZE - 1, fileSize - 1);

    const driveRes = UrlFetchApp.fetch(
      'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(fileId) + '?alt=media&supportsAllDrives=true',
      {
        method: 'get',
        headers: {
          Authorization: 'Bearer ' + driveToken,
          Range: 'bytes=' + start + '-' + end
        },
        muteHttpExceptions: true
      }
    );

    const driveCode = driveRes.getResponseCode();
    if (driveCode !== 200 && driveCode !== 206) {
      throw new Error('Drive 청크 읽기 실패 (' + start + '-' + end + '): ' + driveRes.getContentText());
    }

    const chunkBytes = driveRes.getContent();
    const putRes = UrlFetchApp.fetch(uploadUrl, {
      method: 'put',
      contentType: mimeType,
      headers: {
        'Content-Range': 'bytes ' + start + '-' + end + '/' + fileSize
      },
      payload: chunkBytes,
      muteHttpExceptions: true
    });

    const putCode = putRes.getResponseCode();
    if (putCode === 200 || putCode === 201) {
      uploadedVideo = JSON.parse(putRes.getContentText());
      break;
    } else if (putCode === 308) {
      start = end + 1;
    } else {
      throw new Error('YouTube 청크 업로드 실패 (' + putCode + '): ' + putRes.getContentText());
    }
  }

  if (!uploadedVideo || !uploadedVideo.id) {
    throw new Error('YouTube 업로드 완료 응답에서 video.id를 확인할 수 없습니다.');
  }

  const videoId = uploadedVideo.id;
  const youtubeUrl =
    mediaType === 'Short form'
      ? 'https://www.youtube.com/shorts/' + videoId
      : 'https://www.youtube.com/watch?v=' + videoId;

  return {
    youtubeUrl: youtubeUrl,
    thumbnailUrl: 'https://img.youtube.com/vi/' + videoId + '/hqdefault.jpg'
  };
}

/**
 * Print Collateral(PDF/이미지) 공개 공유 설정 및 직통 다운로드 링크 생성
 */
function publishPrintCollateral_(file) {
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const fileId = file.getId();
  return {
    downloadUrl: 'https://drive.google.com/uc?export=download&id=' + fileId,
    thumbnailUrl: 'https://drive.google.com/thumbnail?id=' + fileId + '&sz=w800'
  };
}
