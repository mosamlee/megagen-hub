(() => {
  const STORAGE_KEYS = {
    SHEETS_URL: 'megagen_hub_sheets_api_url',
    USER_ID: 'megagen_hub_user_id',
    CACHE_ITEMS: 'megagen_hub_cached_items',
    HELPFUL_IDS: 'megagen_hub_helpful_ids',
    FAVORITE_IDS: 'megagen_hub_favorite_ids',
    VIEW_MODE: 'megagen_v5_view_mode',
    TRAY_IDS: 'megagen_v5_tray_ids'
  };

  const cfg = window.MEGAGEN_CONFIG || {};
  const PAGE_SIZE = 24;
  const MAX_TRAY = 5;

  // Original v2 1st-level Solution Chapters (B2B)
  const B2B_CHAPTERS = [
    { id: 'home', label: '쇼룸 홈', color: '' },
    { id: 'Accelerated Loading Solution', label: 'Accelerated', color: '#0066B3' },
    { id: 'Molar Immediate Solution', label: 'Molar Immediate', color: '#0F766E' },
    { id: 'Full Mouth Solution', label: 'Full Mouth', color: '#1E3A5F' },
    { id: 'Waterlase_Biolase', label: 'Waterlase', color: '#0D9488' },
    { id: 'ENDO Solution', label: 'ENDO', color: '#475569' },
    { id: '장비_기타', label: '장비 · 기타', color: '#64748B' },
    { id: 'all', label: '전체 보기', color: '' }
  ];

  // Original v2 2nd-level Product/Topic Sub-Filters
  const B2B_TOPICS = [
    { id: '전체', label: '전체', keywords: [] },
    { id: 'ARi', label: 'ARi', keywords: ['ari'] },
    { id: 'BLUEDIAMOND', label: 'BLUEDIAMOND', keywords: ['bluediamond', '블루다이아몬드', 'bd cuff', 'bd에서'] },
    { id: 'AnyRidge', label: 'AnyRidge', keywords: ['anyridge', '애니리지'] },
    { id: 'R2GATE', label: 'R2GATE · 디지털', keywords: ['r2gate', 'r2i3', 'r2i5', 'r2 ', '디지털'] },
    { id: 'AXA', label: 'AXA · 보철', keywords: ['axa', '보철', 'asc', 'srp', '어버트먼트'] },
    { id: 'Sinus', label: 'Sinus · GBR', keywords: ['mica', 'mila', 'sinus', 'meg-col', 'mega-oss', '상악동', 'gbr'] },
    { id: 'MegGyver', label: 'MegGyver', keywords: ['meggyver', '제거', '파절', '끼임'], exclude: ['waterlase', '물방울레이저', '레이저'] },
    { id: 'Plasma', label: '플라즈마 X · 표면', keywords: ['plasma', '플라즈마', 'xpeed', 'clean implant'] },
    { id: 'Aligner', label: '투명교정 · 기타', keywords: ['megaligner', '투명교정'] }
  ];

  const B2C_TOPICS = [
    { id: '전체', label: '전체', keywords: [] },
    { id: 'waiting', label: '대기실 TV · 사이니지', keywords: ['대기실', 'did', 'signage', '사이니지'] },
    { id: 'aftercare', label: '치료 후 · 시술 안내', keywords: ['주의사항', '수술 후', '보톡스', '턱관절', '발치', '2차 수술', '상악동', '수면치료', '스케일링', '잇몸치료', '불소', '임시치아'] },
    { id: 'implant', label: '임플란트 · 보철', keywords: ['임플란트', '블루다이아몬드', 'ari', 'bd cuff', '애니릿지', '틀니', '보철', '뼈 이식', '뼈이식'] },
    { id: 'aesthetic', label: '심미 · 레이저', keywords: ['라미네이트', '미백', '잇몸 성형', '잇몸성형', '검은 잇몸', '시린이', '신경치료', '물방울레이저', '워터레이스', '물레이저', 'waterlase', '투명교정'] },
    { id: 'print', label: '상담용 PDF · 인쇄물', keywords: ['바인더', '포토북', '카탈로그', '홍보물', '인쇄용'], matchMediaType: 'Print Collateral' }
  ];

  const CURATED_SHELVES = {
    B2B: [
      { id: 'featured', title: '주요 추천 콘텐츠', match: (it) => it.isFeatured },
      { id: 'digital', title: '디지털 · 전악 수복 핵심', match: (it) => it.solutionList.includes('Full Mouth Solution') || /r2gate|axa|전악|디지털/i.test(cleanDisplayTitle(it.title, 'B2B')) },
      { id: 'implant', title: '임플란트 · 즉시식립 라인업', match: (it) => it.solutionList.includes('Molar Immediate Solution') || /ari|bluediamond|anyridge|cuff/i.test(cleanDisplayTitle(it.title, 'B2B')) },
      { id: 'clinical', title: 'Sinus · GBR · 레이저 실전', match: (it) => {
        const t = cleanDisplayTitle(it.title, 'B2B');
        if (/bd cuff/i.test(t) && !/waterlase|mica|mila|sinus|meg-col|mega-oss/i.test(t)) return false;
        return it.solutionList.includes('Waterlase_Biolase') || /mica|mila|sinus|gbr|meg-col|mega-oss|플라즈마|waterlase/i.test(t);
      } }
    ],
    B2C: [
      { id: 'b2c_waiting', title: '대기실 사이니지 · PDF', match: (it) => it.mediaType === 'Print Collateral' || /signage|사이니지|대기실|did/i.test(it.title) },
      { id: 'b2c_care', title: '치료 후 · 시술 안내', match: (it) => /주의사항|수술 후|보톡스|턱관절|발치|2차 수술|상악동|수면치료|스케일링|잇몸치료/i.test(it.title) },
      { id: 'b2c_consult', title: '임플란트 · 심미 · 상담', match: (it) => it.mediaType !== 'Print Collateral' && /임플란트|블루다이아몬드|ari|틀니|보철|라미네이트|미백|잇몸 ?성형|시린이|신경치료|물방울레이저|워터레이스|물레이저|바인더|포토북/i.test(it.title) }
    ]
  };

  const SYNONYMS = {
    '블다': ['bluediamond', '블루다이아몬드', 'bd'],
    'bd': ['bluediamond', '블루다이아몬드'],
    '애니릿지': ['anyridge'],
    '상악동': ['sinus', 'mica', 'mila'],
    '물방울': ['waterlase', '워터레이스', '물레이저', 'biolase'],
    '전악': ['full mouth', 'axa', 'r2gate'],
    '가이드': ['r2gate', '디지털'],
    '스캐너': ['r2i5', 'r2i3', '구강스캐너'],
    '체어': ['n2', '유니트체어'],
    '논문': ['print collateral', 'pdf', '임상'],
    '카탈로그': ['print collateral', 'catalog', 'pdf'],
    '대기실': ['signage', 'did', '사이니지'],
    '디지털': ['r2gate', 'r2i3', 'r2i5']
  };

  const state = {
    items: [],
    audience: 'B2B',
    view: 'home', // 'home' | 'explore'
    solution: 'all',
    shelfId: '',
    topic: '전체',
    format: 'all',
    tier: 'all',
    favOnly: false,
    sort: 'default',
    query: '',
    viewMode: localStorage.getItem(STORAGE_KEYS.VIEW_MODE) === 'list' ? 'list' : 'grid',
    visibleCount: PAGE_SIZE,
    activeItem: null,
    heroIdx: 0,
    tone: 'casual',
    bundleTone: 'casual',
    presentItems: [],
    presentIndex: 0,
    userId: '',
    cmdActiveIdx: 0,
    didApplyUrl: false
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    workspaceShell: $('workspace-shell'),
    btnBrandHome: $('btn-brand-home'),
    audB2B: $('aud-b2b'),
    audB2C: $('aud-b2c'),
    audB2BM: $('aud-b2b-m'),
    audB2CM: $('aud-b2c-m'),
    countB2B: $('count-b2b'),
    countB2C: $('count-b2c'),
    countB2BM: $('count-b2b-m'),
    countB2CM: $('count-b2c-m'),
    btnCmdOpen: $('btn-cmd-open'),
    btnCmdOpenM: $('btn-cmd-open-m'),
    cmdTriggerLabel: $('cmd-trigger-label'),
    cmdTriggerLabelM: $('cmd-trigger-label-m'),
    btnFavToggle: $('btn-fav-toggle'),
    favCount: $('fav-count'),
    btnFeedback: $('btn-feedback'),
    btnUserId: $('btn-user-id'),
    userIdLabel: $('user-id-label'),
    chapterNav: $('chapter-nav'),
    statusDot: $('status-dot'),
    statusText: $('status-text'),
    homeView: $('home-view'),
    homeTitle: $('home-title'),
    homeSub: $('home-sub'),
    btnHomeExploreAll: $('btn-home-explore-all'),
    homeShelves: $('home-shelves'),
    exploreView: $('explore-view'),
    btnBackHome: $('btn-back-home'),
    exploreTitle: $('explore-title'),
    resultMeta: $('result-meta'),
    tierWrap: $('tier-wrap'),
    tierSelect: $('tier-select'),
    sortSelect: $('sort-select'),
    viewGrid: $('view-grid'),
    viewList: $('view-list'),
    formatChips: $('format-chips'),
    topicChips: $('topic-chips'),
    activeBar: $('active-bar'),
    activePills: $('active-pills'),
    btnResetFilters: $('btn-reset-filters'),
    catalogContainer: $('catalog-container'),
    loadMoreWrap: $('load-more-wrap'),
    btnLoadMore: $('btn-load-more'),
    inspectorBackdrop: $('inspector-backdrop'),
    inspector: $('inspector'),
    inspMetaRow: $('insp-meta-row'),
    inspClose: $('insp-close'),
    inspTitle: $('insp-title'),
    inspStage: $('insp-stage'),
    inspIframe: $('insp-iframe'),
    inspNoPreview: $('insp-no-preview'),
    inspFallbackOpen: $('insp-fallback-open'),
    inspOpenExt: $('insp-open-ext'),
    inspPresentBtn: $('insp-present-btn'),
    inspTrayBtn: $('insp-tray-btn'),
    inspPoints: $('insp-points'),
    inspPitchSection: $('insp-pitch-section'),
    inspPitchTabs: $('insp-pitch-tabs'),
    inspPitchText: $('insp-pitch-text'),
    inspCopyPitch: $('insp-copy-pitch'),
    inspShareLink: $('insp-share-link'),
    inspDownload: $('insp-download'),
    inspHelpfulBtn: $('insp-helpful-btn'),
    inspFavBtn: $('insp-fav-btn'),
    shareTray: $('share-tray'),
    trayCount: $('tray-count'),
    trayChips: $('tray-chips'),
    btnTrayClear: $('btn-tray-clear'),
    btnTrayPresent: $('btn-tray-present'),
    btnTrayCompose: $('btn-tray-compose'),
    mdockHome: $('mdock-home'),
    mdockSearch: $('mdock-search'),
    mdockFav: $('mdock-fav'),
    mdockTray: $('mdock-tray'),
    mdockTrayBadge: $('mdock-tray-badge'),
    presentOverlay: $('present-overlay'),
    presentCounter: $('present-counter'),
    presentTitle: $('present-title'),
    btnPresentExt: $('btn-present-ext'),
    btnPresentPrev: $('btn-present-prev'),
    btnPresentNext: $('btn-present-next'),
    btnPresentExit: $('btn-present-exit'),
    presentIframe: $('present-iframe'),
    presentBridge: $('present-bridge'),
    presentBridgeText: $('present-bridge-text'),
    btnBridgeClose: $('btn-bridge-close'),
    btnBridgeSend: $('btn-bridge-send'),
    cmdModal: $('cmd-modal'),
    cmdInput: $('cmd-input'),
    btnCmdClose: $('btn-cmd-close'),
    cmdResults: $('cmd-results'),
    bundleModal: $('bundle-modal'),
    bundleClose: $('bundle-close'),
    bundleTabs: $('bundle-tabs'),
    bundleTextarea: $('bundle-textarea'),
    bundlePresent: $('bundle-present'),
    bundleCancel: $('bundle-cancel'),
    bundleCopy: $('bundle-copy'),
    userIdModal: $('user-id-modal'),
    userIdModalClose: $('user-id-modal-close'),
    userIdForm: $('user-id-form'),
    inputUserId: $('input-user-id'),
    userIdError: $('user-id-error'),
    userIdSubmitBtn: $('user-id-submit-btn'),
    feedbackModal: $('feedback-modal'),
    feedbackModalClose: $('feedback-modal-close'),
    feedbackModalCancel: $('feedback-modal-cancel'),
    feedbackForm: $('feedback-form'),
    feedbackCategory: $('feedback-category'),
    feedbackMessage: $('feedback-message'),
    toast: $('toast')
  };

  let toastTimer = null;
  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2200);
  }

  function getSheetsApiUrl() {
    return (localStorage.getItem(STORAGE_KEYS.SHEETS_URL) || cfg.SHEETS_API_URL || '').trim();
  }
  function getIdList(key) {
    try { const a = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
  }
  function saveIdList(key, arr) { try { localStorage.setItem(key, JSON.stringify(arr)); } catch {} }
  function isFav(id) { return getIdList(STORAGE_KEYS.FAVORITE_IDS).includes(id); }
  function isHelpful(id) { return getIdList(STORAGE_KEYS.HELPFUL_IDS).includes(id); }
  function isInTray(id) { return getIdList(STORAGE_KEYS.TRAY_IDS).includes(id); }

  function toggleFav(item) {
    if (!item) return;
    const list = getIdList(STORAGE_KEYS.FAVORITE_IDS);
    const idx = list.indexOf(item.id);
    if (idx >= 0) { list.splice(idx, 1); showToast('즐겨찾기에서 해제했습니다.'); }
    else { list.push(item.id); showToast('즐겨찾기에 저장했습니다.'); }
    saveIdList(STORAGE_KEYS.FAVORITE_IDS, list);
    renderAll();
    if (state.activeItem && state.activeItem.id === item.id) syncInspectorActions(item);
  }

  function markHelpful(item) {
    if (!item) return;
    const list = getIdList(STORAGE_KEYS.HELPFUL_IDS);
    if (!list.includes(item.id)) {
      list.push(item.id);
      saveIdList(STORAGE_KEYS.HELPFUL_IDS, list);
      sendAccessLog('helpful', item);
      showToast('도움돼요가 기록되었습니다.');
    } else showToast('이미 도움돼요를 누른 자료입니다.');
    syncInspectorActions(item);
  }

  function toggleTray(item) {
    if (!item) return;
    const list = getIdList(STORAGE_KEYS.TRAY_IDS);
    const idx = list.indexOf(item.id);
    if (idx >= 0) { list.splice(idx, 1); showToast('발송함에서 제외했습니다.'); }
    else {
      if (list.length >= MAX_TRAY) { showToast(`발송함은 최대 ${MAX_TRAY}개까지 담을 수 있습니다.`); return; }
      list.push(item.id);
      showToast(`발송함에 담았습니다 (${list.length}/${MAX_TRAY})`);
    }
    saveIdList(STORAGE_KEYS.TRAY_IDS, list);
    renderTray();
    renderAll();
    if (state.activeItem && state.activeItem.id === item.id) syncInspectorActions(item);
  }

  function formatSolutionLabel(sol) {
    if (sol === 'Waterlase_Biolase') return 'Waterlase';
    if (sol === '장비_기타') return '장비 · 기타';
    const found = B2B_CHAPTERS.find((c) => c.id === sol);
    return (found && found.label) || sol;
  }

  function getSolutionColor(sol) {
    const found = B2B_CHAPTERS.find((c) => c.id === sol);
    return (found && found.color) || '#0066B3';
  }

  function getB2CCategory(item) {
    const hay = cleanDisplayTitle(item.title, 'B2C').toLowerCase();
    if (/signage|사이니지|대기실|did|홍보/.test(hay)) return { label: '대기실 TV · DID', color: '#0066B3' };
    if (/주의사항|수술 후|치료 후|보톡스|턱관절|발치|2차 수술|상악동|수면치료|스케일링|잇몸치료|불소|임시치아/.test(hay)) return { label: '치료 후 · 시술 안내', color: '#0D7A6F' };
    if (/라미네이트|미백|투명교정|교정|잇몸 ?성형|검은 잇몸|심미|시린이|신경치료|물방울레이저|워터레이스|물레이저|waterlase/.test(hay)) return { label: '심미 · 레이저', color: '#7C3AED' };
    if (/임플란트|블루다이아몬드|ari|bd cuff|애니릿지|플라즈마|틀니|보철|뼈 이식|뼈이식/.test(hay)) return { label: '임플란트 · 보철', color: '#1E3A5F' };
    if (item.mediaType === 'Print Collateral') return { label: '상담용 PDF', color: '#475569' };
    return { label: '환자 안내', color: '#0D7A6F' };
  }

  function cleanDisplayTitle(title, audience = '') {
    let text = String(title || '제목 없음').replace(/\s*#[^\s#]+/g, '').replace(/\s{2,}/g, ' ').trim();
    if (String(audience || '').toUpperCase() === 'B2C') {
      const key = text.toLowerCase().replace(/\s+/g, ' ').trim();
      const map = {
        'waterlase_signage_dark gums_clean': '물방울레이저 검은 잇몸 개선 대기실 사이니지',
        'waterlase_signage_bacterial management_clean': '물방울레이저 잇몸 세균 관리 대기실 사이니지',
        'ari_signage': 'ARi 임플란트 대기실 사이니지',
        'bd cuff_signage': 'BD Cuff 임플란트 대기실 사이니지'
      };
      if (map[key]) return map[key];
      if (text.includes('_')) {
        text = text.replace(/^bluediamond_signage_/i, '블루다이아몬드 대기실 사이니지 · ')
          .replace(/^waterlase_signage_/i, '물방울레이저 대기실 사이니지 · ')
          .replace(/_signage_/gi, ' 대기실 사이니지 · ').replace(/_signage$/gi, ' 대기실 사이니지')
          .replace(/_clean$/gi, '').replace(/_+/g, ' ').replace(/\s{2,}/g, ' ').trim();
      }
    } else if (text.includes('_')) {
      text = text.replace(/_KOR_/gi, ' (국문) ').replace(/_KOR$/gi, ' (국문)')
        .replace(/_ENG_/gi, ' (영문) ').replace(/_9[x×]16/gi, ' 숏폼').replace(/_16[x×]9/gi, '')
        .replace(/_Hooking/gi, ' 핵심 요약').replace(/_Final|_Clean|_v\d+/gi, '')
        .replace(/_+/g, ' ').replace(/\s{2,}/g, ' ').trim();
    }
    return text;
  }

  function splitPoints(desc) {
    const normalized = String(desc || '').trim().replace(/\s+(?=[23]\.\s)/g, '\n');
    if (!normalized) return ['요약 설명이 등록되지 않았습니다.'];
    return normalized.split(/\n+/).map((l) => l.replace(/^\d+\.\s*/, '').trim()).filter(Boolean);
  }

  function getCleanDescription(item) {
    const raw = String(item?.description || '').trim();
    if (item && item.audience === 'B2C') {
      const b2bNoise = /수익|매출|경영|체어타임|체어 타임|블루오션|원장님|스태프|구전|내원율|영업|마진|프로토콜|술자|프렙|접착|임상 성공률|병원 신뢰도|경쟁력|공급하는|도입|메가젠임플란트가|특장점|현장 활용/;
      if (!raw || b2bNoise.test(raw)) {
        const clean = splitPoints(raw).filter((l) => !b2bNoise.test(l));
        if (clean.length > 0) return clean.map((l, i) => `${i + 1}. ${l}`).join('\n');
        return '대기실 TV 재생 및 환자 상담 시 직관적으로 안내할 수 있는 환자용(B2C) 자료입니다.';
      }
    }
    return raw;
  }

  function getFormatLabel(item) {
    if (item.mediaType === 'Short form') return 'Shorts';
    if (item.mediaType === 'Print Collateral') return 'PDF';
    return '영상';
  }

  function extractYouTubeId(url) {
    if (!url) return '';
    try {
      const p = new URL(url);
      if (p.hostname.includes('youtu.be')) return p.pathname.replace('/', '').split('/')[0];
      if (p.pathname.startsWith('/shorts/')) return p.pathname.split('/')[2] || '';
      if (p.pathname.startsWith('/embed/')) return p.pathname.split('/')[2] || '';
      return p.searchParams.get('v') || '';
    } catch {
      const m = String(url).match(/(?:v=|\/shorts\/|youtu\.be\/|\/embed\/)([A-Za-z0-9_-]{11})/);
      return m ? m[1] : '';
    }
  }

  function getEmbedUrl(item) {
    if (item.youtubeId) return `https://www.youtube.com/embed/${encodeURIComponent(item.youtubeId)}?rel=0&modestbranding=1`;
    if (item.driveFileId && !item.driveFileId.startsWith('sample-')) return `https://drive.google.com/file/d/${encodeURIComponent(item.driveFileId)}/preview`;
    return '';
  }

  function getExternalUrl(item) {
    if (item.youtubeUrl) return item.youtubeUrl;
    if (item.driveFileId && !item.driveFileId.startsWith('sample-')) return `https://drive.google.com/file/d/${encodeURIComponent(item.driveFileId)}/view`;
    return item.downloadUrl || '';
  }

  function createGraphicFallback(item) {
    const wrap = document.createElement('div');
    wrap.className = 'thumb-graphic';
    const kicker = document.createElement('span');
    kicker.className = 'thumb-graphic-kicker';
    kicker.textContent = item.audience === 'B2C' ? getB2CCategory(item).label : (item.solutionList[0] ? formatSolutionLabel(item.solutionList[0]) : 'MEGAGEN');
    const title = document.createElement('div');
    title.className = 'thumb-graphic-title';
    title.textContent = cleanDisplayTitle(item.title, item.audience);
    wrap.append(kicker, title);
    return wrap;
  }

  // Exact v2 priority: item.thumbnailUrl FIRST -> YouTube maxres -> hq -> mq -> Graphic Fallback
  function attachThumb(container, item, eager = false) {
    const cands = [];
    if (item.thumbnailUrl) cands.push(item.thumbnailUrl);
    if (item.youtubeId) {
      cands.push(`https://img.youtube.com/vi/${item.youtubeId}/maxresdefault.jpg`);
      cands.push(`https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`);
      cands.push(`https://img.youtube.com/vi/${item.youtubeId}/mqdefault.jpg`);
    }
    if (item.mediaType === 'Print Collateral' && item.driveFileId && !item.driveFileId.startsWith('sample-')) {
      const drv = `https://drive.google.com/thumbnail?id=${encodeURIComponent(item.driveFileId)}&sz=w600`;
      if (!cands.includes(drv)) cands.push(drv);
    }
    if (!cands.length) { container.prepend(createGraphicFallback(item)); return; }

    let idx = 0;
    const img = document.createElement('img');
    img.alt = cleanDisplayTitle(item.title, item.audience);
    img.loading = eager ? 'eager' : 'lazy';
    img.referrerPolicy = 'no-referrer';
    const next = () => {
      idx += 1;
      if (idx < cands.length) img.src = cands[idx];
      else { img.remove(); container.prepend(createGraphicFallback(item)); }
    };
    img.addEventListener('error', next);
    img.addEventListener('load', () => {
      if ((img.naturalWidth === 120 && img.naturalHeight === 90) || img.naturalWidth < 60) next();
    });
    img.src = cands[0];
    container.prepend(img);
  }

  function normalizeItem(raw, idx) {
    const mediaType = String(raw.mediaType || 'Long form').trim();
    const youtubeUrl = String(raw.youtubeUrl || '').trim();
    const driveFileId = String(raw.driveFileId || '').trim();
    let downloadUrl = String(raw.downloadUrl || '').trim();
    if (!downloadUrl && driveFileId && !driveFileId.startsWith('sample-')) {
      downloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveFileId)}`;
    }
    const rawAud = String(raw.audience || '').trim().toUpperCase();
    const sols = Array.isArray(raw.solutions)
      ? raw.solutions.map((s) => String(s).trim()).filter(Boolean)
      : String(raw.solutions || '').split(',').map((s) => s.trim()).filter(Boolean);
    return {
      id: String(raw.id || `ITEM-${idx + 1}`),
      driveFileId,
      audience: rawAud === 'B2C' ? 'B2C' : 'B2B',
      tier: String(raw.tier || '').trim() === '참고' ? '참고' : '추천',
      status: String(raw.status || '').trim(),
      title: String(raw.title || '제목 없음').trim(),
      description: String(raw.description || '').trim(),
      mediaType,
      solutionList: sols,
      isFeatured: raw.isFeatured === true || String(raw.isFeatured).trim().toUpperCase() === 'TRUE',
      youtubeUrl,
      youtubeId: extractYouTubeId(youtubeUrl),
      downloadUrl,
      thumbnailUrl: String(raw.thumbnailUrl || '').trim(),
      createdAt: String(raw.createdAt || '')
    };
  }

  function isItemVisible(it) { return it.status !== '숨김' && it.status !== '보류'; }
  function getAudienceItems(aud = state.audience) { return state.items.filter((it) => it.audience === aud && isItemVisible(it)); }
  function getTopics() { return state.audience === 'B2C' ? B2C_TOPICS : B2B_TOPICS; }

  function matchesTopic(item, topicObj) {
    if (!topicObj || topicObj.id === '전체') return true;
    if (topicObj.matchMediaType && item.mediaType === topicObj.matchMediaType) return true;
    const hay = cleanDisplayTitle(item.title, item.audience).toLowerCase();
    if (topicObj.exclude && topicObj.exclude.some((ex) => hay.includes(ex))) return false;
    return topicObj.keywords.some((kw) => hay.includes(kw));
  }

  function matchesQuery(item, rawQuery) {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return true;
    const groups = q.split(/\s+/).filter(Boolean).map((tok) => [tok, ...(SYNONYMS[tok] || [])]);
    const hay = `${cleanDisplayTitle(item.title, item.audience)} ${item.title} ${getCleanDescription(item)} ${item.solutionList.join(' ')} ${item.mediaType}`.toLowerCase();
    return groups.every((group) => group.some((kw) => hay.includes(kw)));
  }

  function getBaseExplorePool(audienceItems) {
    let list = audienceItems;
    if (state.favOnly) list = list.filter((it) => isFav(it.id));
    if (state.shelfId) {
      const shelf = (CURATED_SHELVES[state.audience] || []).find((s) => s.id === state.shelfId);
      if (shelf) list = list.filter((it) => shelf.match(it));
    }
    if (state.audience === 'B2B' && state.solution !== 'all') {
      list = list.filter((it) => it.solutionList.includes(state.solution));
    }
    if (state.audience === 'B2B' && state.tier !== 'all') {
      list = list.filter((it) => it.tier === state.tier);
    }
    if (state.query.trim()) {
      list = list.filter((it) => matchesQuery(it, state.query));
    }
    return list;
  }

  function getFilteredExploreItems(basePool) {
    const topicObj = getTopics().find((t) => t.id === state.topic);
    let list = basePool.filter((it) => {
      if (state.format !== 'all' && it.mediaType !== state.format) return false;
      if (topicObj && !matchesTopic(it, topicObj)) return false;
      return true;
    });

    if (state.sort === 'latest') list = [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    else if (state.sort === 'title') list = [...list].sort((a, b) => cleanDisplayTitle(a.title, a.audience).localeCompare(cleanDisplayTitle(b.title, b.audience), 'ko'));
    else if (state.sort === 'short_first') list = [...list].sort((a, b) => (a.mediaType === 'Short form' ? 0 : 1) - (b.mediaType === 'Short form' ? 0 : 1));
    else list = [...list].sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return (a.tier === '추천' ? 0 : 1) - (b.tier === '추천' ? 0 : 1);
    });
    return list;
  }

  function buildSinglePitch(item, tone = state.tone) {
    const title = cleanDisplayTitle(item.title, item.audience);
    const sol = item.solutionList[0] ? formatSolutionLabel(item.solutionList[0]) : '메가젠 솔루션';
    let intro = `원장님, 안녕하세요! 메가젠임플란트입니다.\n${sol} 관련 참고하실 핵심 자료 공유드립니다.`;
    let closing = '보시고 궁금하신 점이나 데모·추가 자료가 필요하시면 편하게 말씀해 주세요!';

    if (item.audience === 'B2C') {
      if (tone === 'b2c_patient') {
        intro = '안녕하세요, OO치과입니다.\n상담받으신 치료 내용을 쉽게 이해하실 수 있는 안내 자료를 보내드립니다.';
        closing = '보시고 궁금하신 점이 있으시면 언제든 치과로 편하게 문의해 주세요!';
      } else if (tone === 'b2c_waiting') {
        intro = '원장님·실장님, 안녕하세요! 메가젠임플란트입니다.\n치과 대기실 TV·DID 상영용 환자 안내 자료 공유드립니다.';
        closing = '원본 파일이나 추가 대기실 자료가 필요하시면 언제든 말씀해 주세요!';
      } else {
        intro = '원장님·실장님, 안녕하세요! 메가젠임플란트입니다.\n환자 상담 시 이해를 돕는 환자용(B2C) 안내 자료 공유드립니다.';
        closing = '체어사이드 상담이나 환자 카톡 안내용으로 편하게 활용해 주세요!';
      }
    } else if (tone === 'formal') {
      intro = `안녕하십니까, 원장님. 메가젠임플란트 담당자입니다.\n진료에 참고하실 ${sol} 공식 자료를 정리해 전달드립니다.`;
      closing = '관련 임상 자료나 원내 방문 데모가 필요하시면 언제든 연락 부탁드립니다. 감사합니다.';
    } else if (tone === 'followup') {
      intro = `원장님, 안녕하세요! 메가젠임플란트입니다.\n지난번 말씀 나누셨던 ${sol} 관련 자료 다시 한번 정리해 보내드립니다.`;
      closing = '시간 되실 때 편하게 확인해 보시고, 다음 방문 때 자세히 안내드리겠습니다!';
    }

    const parts = [intro, `[${title}]`];
    const cleanDesc = getCleanDescription(item);
    if (cleanDesc) parts.push(cleanDesc);
    if (item.youtubeUrl) parts.push(`▶ 영상 보기: ${item.youtubeUrl}`);
    if (item.downloadUrl && !(item.audience === 'B2C' && tone === 'b2c_patient')) {
      parts.push(`▶ 원본 다운로드: ${item.downloadUrl}`);
    }
    parts.push(closing);
    return parts.join('\n\n');
  }

  function buildBundlePitch(items, tone = state.bundleTone) {
    let intro = '원장님, 안녕하세요! 메가젠임플란트입니다.\n말씀하신 핵심 자료들을 한눈에 보실 수 있도록 묶어서 공유드립니다.';
    let closing = '확인해 보시고 궁금한 점이나 추가 자료·데모가 필요하시면 언제든 말씀해 주세요!';
    if (tone === 'formal') {
      intro = '안녕하십니까, 원장님. 메가젠임플란트 담당자입니다.\n요청하신 공식 임상·제품 자료를 한 번에 확인하실 수 있도록 정리해 전달드립니다.';
      closing = '추가 문의나 원내 방문 설명이 필요하시면 언제든 연락 부탁드립니다. 감사합니다.';
    } else if (tone === 'patient') {
      intro = '안녕하세요, OO치과입니다.\n상담받으신 내용과 관련된 안내 자료를 한곳에 모아 보내드립니다.';
      closing = '보시고 궁금하신 점이 있으시면 언제든 치과로 편하게 문의해 주세요!';
    }
    const body = items.map((it, i) => {
      const t = cleanDisplayTitle(it.title, it.audience);
      const link = it.youtubeUrl || (tone === 'patient' ? '' : it.downloadUrl);
      return `${i + 1}. [${getFormatLabel(it)}] ${t}${link ? `\n   ▶ ${link}` : ''}`;
    }).join('\n\n');
    return `${intro}\n\n${body}\n\n${closing}`;
  }

  async function copyText(text, msg, logItem) {
    if (logItem) sendAccessLog('copy', logItem);
    try { await navigator.clipboard.writeText(text); showToast(msg); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      showToast(msg);
    }
  }

  function sendAccessLog(logAction, item) {
    const apiUrl = getSheetsApiUrl();
    if (!apiUrl || !state.userId) return;
    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'log', userId: state.userId, logAction,
        itemId: item ? item.id : '', itemTitle: item ? item.title : '',
        mediaType: item ? item.mediaType : '', solutions: item ? item.solutionList.join(', ') : '',
        userAgent: navigator.userAgent || ''
      }),
      keepalive: true
    }).catch(() => {});
  }

  function getToneOptions(aud) {
    return aud === 'B2C'
      ? [{ id: 'b2c_clinic', label: '치과 전달용' }, { id: 'b2c_patient', label: '환자 카톡용' }, { id: 'b2c_waiting', label: '대기실 게시용' }]
      : [{ id: 'casual', label: '간결한 카톡' }, { id: 'formal', label: '정중한 첫 안내' }, { id: 'followup', label: '후속 팔로업' }];
  }

  // ===================== Rendering =====================
  function syncAudienceUI() {
    document.body.dataset.audience = state.audience;
    const isB2B = state.audience === 'B2B';
    [els.audB2B, els.audB2BM].forEach((b) => { if (b) { b.classList.toggle('active', isB2B); b.setAttribute('aria-selected', String(isB2B)); } });
    [els.audB2C, els.audB2CM].forEach((b) => { if (b) { b.classList.toggle('active', !isB2B); b.setAttribute('aria-selected', String(!isB2B)); } });
    els.tierWrap.classList.toggle('hidden', !isB2B);
  }

  function renderChapterNav(audienceItems) {
    els.chapterNav.innerHTML = '';
    if (state.audience === 'B2B') {
      B2B_CHAPTERS.forEach((ch) => {
        let cnt = audienceItems.length;
        if (ch.id !== 'home' && ch.id !== 'all') {
          cnt = audienceItems.filter((it) => it.solutionList.includes(ch.id)).length;
          if (cnt === 0) return;
        }
        const isActive = (ch.id === 'home' && state.view === 'home') ||
          (ch.id === 'all' && state.view === 'explore' && state.solution === 'all' && !state.shelfId && !state.favOnly && !state.query.trim()) ||
          (state.view === 'explore' && state.solution === ch.id);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `chapter-btn${isActive ? ' active' : ''}`;
        if (ch.color) btn.style.setProperty('--ch-color', ch.color);
        btn.innerHTML = `${ch.color ? '<span class="chapter-dot"></span>' : ''}<span>${ch.label}</span>${ch.id !== 'home' ? `<span class="chapter-cnt">${cnt}</span>` : ''}`;
        btn.addEventListener('click', () => {
          if (ch.id === 'home') {
            state.view = 'home'; state.solution = 'all'; state.shelfId = ''; state.topic = '전체'; state.format = 'all'; state.favOnly = false; state.query = '';
          } else {
            state.view = 'explore'; state.solution = ch.id === 'all' ? 'all' : ch.id; state.shelfId = ''; state.topic = '전체'; state.format = 'all'; state.favOnly = false; state.visibleCount = PAGE_SIZE;
          }
          renderAll();
        });
        els.chapterNav.appendChild(btn);
      });
    } else {
      const b2cTabs = [{ id: 'home', label: '쇼룸 홈' }, ...B2C_TOPICS.filter((t) => t.id !== '전체'), { id: 'all', label: '전체 보기' }];
      b2cTabs.forEach((tab) => {
        let cnt = audienceItems.length;
        if (tab.id !== 'home' && tab.id !== 'all') {
          cnt = audienceItems.filter((it) => matchesTopic(it, tab)).length;
          if (cnt === 0) return;
        }
        const isActive = (tab.id === 'home' && state.view === 'home') ||
          (tab.id === 'all' && state.view === 'explore' && state.topic === '전체' && !state.shelfId && !state.favOnly && !state.query.trim()) ||
          (state.view === 'explore' && state.topic === tab.id);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `chapter-btn${isActive ? ' active' : ''}`;
        btn.innerHTML = `<span>${tab.label}</span>${tab.id !== 'home' ? `<span class="chapter-cnt">${cnt}</span>` : ''}`;
        btn.addEventListener('click', () => {
          if (tab.id === 'home') {
            state.view = 'home'; state.topic = '전체'; state.shelfId = ''; state.format = 'all'; state.favOnly = false; state.query = '';
          } else {
            state.view = 'explore'; state.topic = tab.id === 'all' ? '전체' : tab.id; state.shelfId = ''; state.format = 'all'; state.favOnly = false; state.visibleCount = PAGE_SIZE;
          }
          renderAll();
        });
        els.chapterNav.appendChild(btn);
      });
    }
  }

  function createCard(item) {
    const card = document.createElement('article');
    card.className = `media-card${state.activeItem && state.activeItem.id === item.id ? ' is-selected' : ''}`;
    card.tabIndex = 0;

    const isPdf = item.mediaType === 'Print Collateral';
    const isShort = item.mediaType === 'Short form';

    const thumb = document.createElement('div');
    thumb.className = `card-thumb${isPdf ? ' is-pdf' : ''}${isShort ? ' is-short' : ''}`;
    attachThumb(thumb, item);

    const fmtBadge = document.createElement('span');
    fmtBadge.className = `thumb-badge-tl${isPdf ? ' is-pdf' : ''}${isShort ? ' is-short' : ''}`;
    fmtBadge.textContent = getFormatLabel(item);
    thumb.appendChild(fmtBadge);

    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = `thumb-fav-btn${isFav(item.id) ? ' active' : ''}`;
    favBtn.setAttribute('aria-label', '즐겨찾기 토글');
    favBtn.innerHTML = `<svg class="ic" viewBox="0 0 20 20" fill="${isFav(item.id) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7"><path d="M10 2.5l2.35 4.76 5.25.76-3.8 3.7.9 5.23L10 14.48l-4.7 2.47.9-5.23-3.8-3.7 5.25-.76L10 2.5z" stroke-linejoin="round"/></svg>`;
    favBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFav(item); });
    thumb.appendChild(favBtn);

    const body = document.createElement('div');
    body.className = 'card-body';

    const eyebrow = document.createElement('span');
    eyebrow.className = 'card-eyebrow';
    if (item.audience === 'B2C') {
      const cat = getB2CCategory(item);
      eyebrow.textContent = cat.label;
      eyebrow.style.setProperty('--eyebrow-color', cat.color);
    } else {
      const sol = item.solutionList[0] || '';
      eyebrow.textContent = sol ? formatSolutionLabel(sol) : 'MEGAGEN';
      eyebrow.style.setProperty('--eyebrow-color', getSolutionColor(sol));
    }

    const title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = cleanDisplayTitle(item.title, item.audience);
    body.append(eyebrow, title);

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const btnView = document.createElement('button');
    btnView.type = 'button';
    btnView.className = 'card-btn primary';
    btnView.textContent = isPdf ? '자료 보기' : '영상 · 멘트';
    btnView.addEventListener('click', (e) => { e.stopPropagation(); openInspector(item); });

    const inTray = isInTray(item.id);
    const btnTray = document.createElement('button');
    btnTray.type = 'button';
    btnTray.className = `card-btn${inTray ? ' in-tray' : ''}`;
    btnTray.textContent = inTray ? '✓ 담김' : '+ 담기';
    btnTray.addEventListener('click', (e) => { e.stopPropagation(); toggleTray(item); });

    actions.append(btnView, btnTray);
    card.append(thumb, body, actions);

    card.addEventListener('click', () => openInspector(item));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openInspector(item); } });
    return card;
  }

  function getBestThumbUrl(item) {
    if (item.thumbnailUrl) return item.thumbnailUrl;
    if (item.youtubeId) return `https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`;
    if (item.driveFileId && !item.driveFileId.startsWith('sample-')) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(item.driveFileId)}&sz=w600`;
    return '';
  }

  function renderHeroSpotlight(featuredList) {
    const list = featuredList.slice(0, 3);
    if (!list.length) return null;
    if (state.heroIdx >= list.length) state.heroIdx = 0;
    const item = list[state.heroIdx];
    const isPortrait = item.mediaType === 'Short form' || item.mediaType === 'Print Collateral';
    const thumbUrl = getBestThumbUrl(item);

    const hero = document.createElement('section');
    hero.className = 'hero-spotlight';

    const visual = document.createElement('div');
    visual.className = `hero-visual${isPortrait ? ' is-portrait' : ''}`;
    if (thumbUrl) {
      if (isPortrait) {
        const bg = document.createElement('img');
        bg.className = 'hero-visual-bg';
        bg.src = thumbUrl;
        bg.alt = '';
        bg.referrerPolicy = 'no-referrer';
        visual.appendChild(bg);
      }
      const fg = document.createElement('img');
      fg.className = 'hero-visual-fg';
      fg.src = thumbUrl;
      fg.alt = cleanDisplayTitle(item.title, item.audience);
      fg.referrerPolicy = 'no-referrer';
      fg.addEventListener('error', () => {
        if (item.youtubeId && !fg.src.includes('mqdefault')) fg.src = `https://img.youtube.com/vi/${item.youtubeId}/mqdefault.jpg`;
      });
      visual.appendChild(fg);
    } else {
      visual.appendChild(createGraphicFallback(item));
    }

    const playPill = document.createElement('span');
    playPill.className = 'hero-play-pill';
    playPill.textContent = item.mediaType === 'Print Collateral' ? 'PDF 미리보기' : '▶ 바로 미리보기';
    visual.appendChild(playPill);
    visual.addEventListener('click', () => openInspector(item));

    const copy = document.createElement('div');
    copy.className = 'hero-copy';

    const kickerRow = document.createElement('div');
    kickerRow.className = 'hero-kicker-row';
    const kicker = document.createElement('span');
    kicker.className = 'hero-kicker';
    const catName = item.audience === 'B2C' ? getB2CCategory(item).label : (item.solutionList[0] ? formatSolutionLabel(item.solutionList[0]) : 'MEGAGEN');
    kicker.textContent = `EDITOR'S PICK · ${catName}`;
    kickerRow.appendChild(kicker);

    if (list.length > 1) {
      const sw = document.createElement('div');
      sw.className = 'hero-switcher';
      list.forEach((f, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `hero-dot-btn${idx === state.heroIdx ? ' active' : ''}`;
        dot.setAttribute('aria-label', `추천 ${idx + 1} 보기`);
        dot.addEventListener('click', () => { state.heroIdx = idx; renderAll(); });
        sw.appendChild(dot);
      });
      kickerRow.appendChild(sw);
    }

    const headline = document.createElement('h1');
    headline.className = 'hero-headline';
    headline.textContent = cleanDisplayTitle(item.title, item.audience);

    const pts = document.createElement('ul');
    pts.className = 'hero-points';
    splitPoints(getCleanDescription(item)).slice(0, 2).forEach((p) => {
      const li = document.createElement('li');
      li.textContent = p;
      pts.appendChild(li);
    });

    const actions = document.createElement('div');
    actions.className = 'hero-actions';

    const btnOpen = document.createElement('button');
    btnOpen.type = 'button';
    btnOpen.className = 'hero-btn-primary';
    btnOpen.textContent = item.mediaType === 'Print Collateral' ? '자료 · 멘트 보기' : '영상 · 멘트 보기';
    btnOpen.addEventListener('click', () => openInspector(item));

    const inTray = isInTray(item.id);
    const btnTray = document.createElement('button');
    btnTray.type = 'button';
    btnTray.className = `hero-btn-ghost${inTray ? ' in-tray' : ''}`;
    btnTray.textContent = inTray ? '✓ 발송함 담김' : '+ 발송함 담기';
    btnTray.addEventListener('click', () => toggleTray(item));

    const btnPres = document.createElement('button');
    btnPres.type = 'button';
    btnPres.className = 'hero-btn-ghost';
    btnPres.textContent = '발표 모드';
    btnPres.addEventListener('click', () => openPresentation([item]));

    actions.append(btnOpen, btnTray, btnPres);
    copy.append(kickerRow, headline, pts, actions);
    hero.append(visual, copy);
    return hero;
  }

  function renderShortPoster(item) {
    const card = document.createElement('article');
    card.className = `short-poster${state.activeItem && state.activeItem.id === item.id ? ' is-selected' : ''}`;
    card.tabIndex = 0;
    attachThumb(card, item, true);

    const scrim = document.createElement('div');
    scrim.className = 'short-poster-scrim';

    const top = document.createElement('div');
    top.className = 'short-poster-top';
    top.innerHTML = '<span class="short-pill">9:16 Shorts</span>';
    const inTray = isInTray(item.id);
    const trayBtn = document.createElement('button');
    trayBtn.type = 'button';
    trayBtn.className = `short-tray-mini${inTray ? ' in-tray' : ''}`;
    trayBtn.setAttribute('aria-label', '발송함 담기');
    trayBtn.textContent = inTray ? '✓' : '+';
    trayBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleTray(item); });
    top.appendChild(trayBtn);

    const bottom = document.createElement('div');
    bottom.className = 'short-poster-bottom';
    const cat = document.createElement('span');
    cat.className = 'short-poster-cat';
    cat.textContent = item.audience === 'B2C' ? getB2CCategory(item).label : (item.solutionList[0] ? formatSolutionLabel(item.solutionList[0]) : 'MEGAGEN');
    const tit = document.createElement('h3');
    tit.className = 'short-poster-title';
    tit.textContent = cleanDisplayTitle(item.title, item.audience);
    bottom.append(cat, tit);

    card.append(scrim, top, bottom);
    card.addEventListener('click', () => openInspector(item));
    return card;
  }

  function renderBentoShelf(title, subtitle, items, onMore) {
    const sec = document.createElement('section');
    sec.className = 'shelf-section';
    const head = document.createElement('div');
    head.className = 'shelf-head';
    head.innerHTML = `<div class="shelf-head-left"><h2 class="shelf-title">${title}</h2><span class="shelf-sub">${subtitle}</span></div>`;
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'shelf-more';
    more.textContent = `모두 보기 (${items.length}건) ›`;
    more.addEventListener('click', onMore);
    head.appendChild(more);

    const grid = document.createElement('div');
    grid.className = 'bento-grid';

    const leadItem = items[0];
    const lead = document.createElement('article');
    lead.className = `bento-lead${state.activeItem && state.activeItem.id === leadItem.id ? ' is-selected' : ''}`;
    const lThumb = document.createElement('div');
    lThumb.className = 'bento-lead-thumb';
    attachThumb(lThumb, leadItem, true);
    const lBadge = document.createElement('span');
    lBadge.className = 'thumb-badge-tl';
    lBadge.textContent = getFormatLabel(leadItem);
    lThumb.appendChild(lBadge);

    const lBody = document.createElement('div');
    lBody.className = 'bento-lead-body';
    const lCat = document.createElement('span');
    lCat.className = 'card-eyebrow';
    lCat.textContent = leadItem.audience === 'B2C' ? getB2CCategory(leadItem).label : formatSolutionLabel(leadItem.solutionList[0] || '');
    const lTit = document.createElement('h3');
    lTit.className = 'bento-lead-title';
    lTit.textContent = cleanDisplayTitle(leadItem.title, leadItem.audience);
    const lDesc = document.createElement('p');
    lDesc.className = 'bento-lead-desc';
    lDesc.textContent = splitPoints(getCleanDescription(leadItem))[0] || '';
    const lFoot = document.createElement('div');
    lFoot.className = 'bento-lead-foot';
    const lBtn = document.createElement('button');
    lBtn.type = 'button'; lBtn.className = 'card-btn primary'; lBtn.textContent = '영상 · 멘트 보기';
    lBtn.addEventListener('click', (e) => { e.stopPropagation(); openInspector(leadItem); });
    const lIn = isInTray(leadItem.id);
    const lTray = document.createElement('button');
    lTray.type = 'button'; lTray.className = `card-btn${lIn ? ' in-tray' : ''}`; lTray.textContent = lIn ? '✓ 담김' : '+ 담기';
    lTray.addEventListener('click', (e) => { e.stopPropagation(); toggleTray(leadItem); });
    lFoot.append(lBtn, lTray);
    lBody.append(lCat, lTit, lDesc, lFoot);
    lead.append(lThumb, lBody);
    lead.addEventListener('click', () => openInspector(leadItem));

    const stack = document.createElement('div');
    stack.className = 'bento-stack';
    items.slice(1, 3).forEach((it) => {
      const row = document.createElement('article');
      row.className = `bento-row-card${state.activeItem && state.activeItem.id === it.id ? ' is-selected' : ''}`;
      const rThumb = document.createElement('div');
      rThumb.className = 'bento-row-thumb';
      attachThumb(rThumb, it, true);
      const rBody = document.createElement('div');
      rBody.className = 'bento-row-body';
      const rCat = document.createElement('span');
      rCat.className = 'card-eyebrow';
      rCat.textContent = it.audience === 'B2C' ? getB2CCategory(it).label : formatSolutionLabel(it.solutionList[0] || '');
      const rTit = document.createElement('h3');
      rTit.className = 'bento-row-title';
      rTit.textContent = cleanDisplayTitle(it.title, it.audience);
      const rDesc = document.createElement('p');
      rDesc.className = 'bento-row-desc';
      rDesc.textContent = splitPoints(getCleanDescription(it))[0] || '';
      const rAct = document.createElement('div');
      rAct.className = 'bento-row-actions';
      const rBtn = document.createElement('button');
      rBtn.type = 'button'; rBtn.className = 'card-btn primary'; rBtn.textContent = '미리보기';
      rBtn.addEventListener('click', (e) => { e.stopPropagation(); openInspector(it); });
      const rIn = isInTray(it.id);
      const rTray = document.createElement('button');
      rTray.type = 'button'; rTray.className = `card-btn${rIn ? ' in-tray' : ''}`; rTray.textContent = rIn ? '✓ 담김' : '+ 담기';
      rTray.addEventListener('click', (e) => { e.stopPropagation(); toggleTray(it); });
      rAct.append(rBtn, rTray);
      rBody.append(rCat, rTit, rDesc, rAct);
      row.append(rThumb, rBody);
      row.addEventListener('click', () => openInspector(it));
      stack.appendChild(row);
    });

    grid.append(lead, stack);
    sec.append(head, grid);
    return sec;
  }

  function renderPdfMagazineShelf(pdfs) {
    const sec = document.createElement('section');
    sec.className = 'shelf-section';
    const head = document.createElement('div');
    head.className = 'shelf-head';
    head.innerHTML = `<div class="shelf-head-left"><h2 class="shelf-title">${state.audience === 'B2C' ? '대기실 사이니지 · 원내 게시 PDF' : '제안서 · 카탈로그 PDF'}</h2><span class="shelf-sub">잘림 없는 세로 문서 보기</span></div>`;
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'shelf-more';
    more.textContent = `모두 보기 (${pdfs.length}건) ›`;
    more.addEventListener('click', () => {
      state.view = 'explore'; state.solution = 'all'; state.shelfId = ''; state.topic = '전체'; state.format = 'Print Collateral'; state.visibleCount = PAGE_SIZE;
      renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    head.appendChild(more);

    const grid = document.createElement('div');
    grid.className = 'pdf-shelf';
    pdfs.slice(0, 4).forEach((it) => {
      const card = document.createElement('article');
      card.className = `pdf-book-card${state.activeItem && state.activeItem.id === it.id ? ' is-selected' : ''}`;
      const mat = document.createElement('div');
      mat.className = 'pdf-book-mat';
      attachThumb(mat, it, true);
      const badge = document.createElement('span');
      badge.className = 'thumb-badge-tl is-pdf';
      badge.textContent = 'PDF';
      mat.appendChild(badge);

      const body = document.createElement('div');
      body.className = 'pdf-book-body';
      const tit = document.createElement('h3');
      tit.className = 'pdf-book-title';
      tit.textContent = cleanDisplayTitle(it.title, it.audience);
      const act = document.createElement('div');
      act.className = 'pdf-book-actions';
      const b1 = document.createElement('button');
      b1.type = 'button'; b1.className = 'card-btn primary'; b1.textContent = '자료 보기';
      b1.addEventListener('click', (e) => { e.stopPropagation(); openInspector(it); });
      const inT = isInTray(it.id);
      const b2 = document.createElement('button');
      b2.type = 'button'; b2.className = `card-btn${inT ? ' in-tray' : ''}`; b2.textContent = inT ? '✓' : '+ 담기';
      b2.addEventListener('click', (e) => { e.stopPropagation(); toggleTray(it); });
      act.append(b1, b2);
      body.append(tit, act);
      card.append(mat, body);
      card.addEventListener('click', () => openInspector(it));
      grid.appendChild(card);
    });

    sec.append(head, grid);
    return sec;
  }

  function renderHome(audienceItems) {
    els.homeShelves.innerHTML = '';
    const usedIds = new Set();

    // 1. Editorial Spotlight Hero (prefer featured, fallback to top longform)
    const featured = audienceItems.filter((it) => it.isFeatured);
    const heroPool = featured.length ? featured : audienceItems.filter((it) => it.mediaType === 'Long form').slice(0, 3);
    const heroEl = renderHeroSpotlight(heroPool.length ? heroPool : audienceItems.slice(0, 3));
    if (heroEl) {
      els.homeShelves.appendChild(heroEl);
      heroPool.slice(0, 3).forEach((it) => usedIds.add(it.id));
    }

    // 2. True 9:16 Portrait Shorts Rail (ZERO pillarbox bars!)
    const shortsAll = audienceItems.filter((it) => it.mediaType === 'Short form');
    if (shortsAll.length) {
      const sec = document.createElement('section');
      sec.className = 'shelf-section';
      const head = document.createElement('div');
      head.className = 'shelf-head';
      head.innerHTML = `<div class="shelf-head-left"><h2 class="shelf-title">${state.audience === 'B2C' ? '대기실 세로형 사이니지 (9:16)' : '1분 핵심 숏폼 (9:16)'}</h2><span class="shelf-sub">모바일·태블릿 즉시 재생</span></div>`;
      const more = document.createElement('button');
      more.type = 'button'; more.className = 'shelf-more'; more.textContent = `모두 보기 (${shortsAll.length}건) ›`;
      more.addEventListener('click', () => {
        state.view = 'explore'; state.solution = 'all'; state.shelfId = ''; state.topic = '전체'; state.format = 'Short form'; state.visibleCount = PAGE_SIZE;
        renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      head.appendChild(more);
      const rail = document.createElement('div');
      rail.className = 'shorts-rail';
      shortsAll.slice(0, 5).forEach((it) => { rail.appendChild(renderShortPoster(it)); usedIds.add(it.id); });
      sec.append(head, rail);
      els.homeShelves.appendChild(sec);
    }

    // 3. Asymmetric Editorial Bento Shelves (Long-form 16:9 videos, zero duplicate cards!)
    const bentoConfigs = state.audience === 'B2B'
      ? [
          { id: 'digital', title: '디지털 · 전악 수복 핵심', sub: 'R2GATE · AXA · 스캐너 워크플로우', match: CURATED_SHELVES.B2B[1].match },
          { id: 'implant', title: '임플란트 · 즉시식립 라인업', sub: 'BLUEDIAMOND · AnyRidge · ARi · BD Cuff', match: CURATED_SHELVES.B2B[2].match }
        ]
      : [
          { id: 'b2c_care', title: '치료 후 · 시술 안내 영상', sub: '16:9 환자 설명·주의사항', match: CURATED_SHELVES.B2C[1].match }
        ];

    bentoConfigs.forEach((cfgShelf) => {
      const allMatched = audienceItems.filter((it) => it.mediaType === 'Long form' && cfgShelf.match(it));
      const fresh = allMatched.filter((it) => !usedIds.has(it.id));
      const picks = (fresh.length >= 3 ? fresh : allMatched);
      if (picks.length >= 1) {
        picks.slice(0, 3).forEach((it) => usedIds.add(it.id));
        els.homeShelves.appendChild(renderBentoShelf(cfgShelf.title, cfgShelf.sub, picks, () => {
          state.view = 'explore'; state.shelfId = cfgShelf.id; state.solution = 'all'; state.topic = '전체'; state.format = 'all'; state.visibleCount = PAGE_SIZE;
          renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' });
        }));
      }
    });

    // 4. Upright PDF / Brochure Magazine Shelf
    const pdfs = audienceItems.filter((it) => it.mediaType === 'Print Collateral');
    if (pdfs.length) {
      els.homeShelves.appendChild(renderPdfMagazineShelf(pdfs));
    }

    // 5. Explore All Banner
    const banner = document.createElement('div');
    banner.className = 'home-footer-banner';
    banner.innerHTML = `<div><strong>전체 ${audienceItems.length}건 한 번에 탐색하기</strong><span>솔루션별 1차 탭과 제품·주제별 하부 필터, 리스트 보기로 빠르게 찾을 수 있습니다.</span></div>`;
    const goAll = document.createElement('button');
    goAll.type = 'button'; goAll.className = 'btn-primary'; goAll.textContent = '전체 탐색 ›';
    goAll.addEventListener('click', () => {
      state.view = 'explore'; state.shelfId = ''; state.solution = 'all'; state.topic = '전체'; state.format = 'all';
      renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    banner.appendChild(goAll);
    els.homeShelves.appendChild(banner);
  }

  function renderExplore(audienceItems) {
    const basePool = getBaseExplorePool(audienceItems);

    // Explore heading
    let title = state.audience === 'B2B' ? '원장님·임상용 전체' : '환자·대기실용 전체';
    if (state.favOnly) title = '내 즐겨찾기';
    else if (state.query.trim()) title = `"${state.query.trim()}" 검색 결과`;
    else if (state.shelfId) {
      const s = (CURATED_SHELVES[state.audience] || []).find((x) => x.id === state.shelfId);
      if (s) title = s.title;
    } else if (state.audience === 'B2B' && state.solution !== 'all') {
      title = formatSolutionLabel(state.solution);
    } else if (state.audience === 'B2C' && state.topic !== '전체') {
      const t = B2C_TOPICS.find((x) => x.id === state.topic);
      if (t) title = t.label;
    }
    els.exploreTitle.textContent = title;

    // Format sub-filter chips (hide 0-count)
    const formats = [
      { id: 'all', label: '전체 포맷' },
      { id: 'Long form', label: '영상 (16:9)' },
      { id: 'Short form', label: '숏폼 (9:16)' },
      { id: 'Print Collateral', label: 'PDF · 인쇄물' }
    ];
    els.formatChips.innerHTML = '';
    formats.forEach((f) => {
      const cnt = f.id === 'all' ? basePool.length : basePool.filter((it) => it.mediaType === f.id).length;
      if (f.id !== 'all' && cnt === 0) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `filter-chip${state.format === f.id ? ' active' : ''}`;
      b.innerHTML = `${f.label}<span class="filter-chip-cnt">${cnt}</span>`;
      b.addEventListener('click', () => { state.format = f.id; state.visibleCount = PAGE_SIZE; renderAll(); });
      els.formatChips.appendChild(b);
    });

    // Product / Topic sub-filter chips (hide 0-count)
    const poolForTopics = state.format === 'all' ? basePool : basePool.filter((it) => it.mediaType === state.format);
    els.topicChips.innerHTML = '';
    getTopics().forEach((t) => {
      const cnt = t.id === '전체' ? poolForTopics.length : poolForTopics.filter((it) => matchesTopic(it, t)).length;
      if (t.id !== '전체' && cnt === 0) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `filter-chip${state.topic === t.id ? ' active' : ''}`;
      b.innerHTML = `${t.label}<span class="filter-chip-cnt">${cnt}</span>`;
      b.addEventListener('click', () => { state.topic = t.id; state.visibleCount = PAGE_SIZE; renderAll(); });
      els.topicChips.appendChild(b);
    });

    // Active filter pills
    const pills = [];
    if (state.query.trim()) pills.push({ label: `검색: "${state.query.trim()}"`, clear: () => { state.query = ''; } });
    if (state.favOnly) pills.push({ label: '즐겨찾기', clear: () => { state.favOnly = false; } });
    if (state.format !== 'all') pills.push({ label: `포맷: ${state.format}`, clear: () => { state.format = 'all'; } });
    if (state.topic !== '전체') {
      const t = getTopics().find((x) => x.id === state.topic);
      if (t) pills.push({ label: `주제: ${t.label}`, clear: () => { state.topic = '전체'; } });
    }
    if (state.audience === 'B2B' && state.tier !== 'all') pills.push({ label: `용도: ${state.tier}`, clear: () => { state.tier = 'all'; } });

    els.activeBar.classList.toggle('hidden', pills.length === 0);
    els.activePills.innerHTML = '';
    pills.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'active-pill';
      b.textContent = `${p.label} ×`;
      b.addEventListener('click', () => { p.clear(); state.visibleCount = PAGE_SIZE; renderAll(); });
      els.activePills.appendChild(b);
    });

    const filtered = getFilteredExploreItems(basePool);
    els.resultMeta.textContent = `${filtered.length}건`;
    els.tierSelect.value = state.tier;
    els.sortSelect.value = state.sort;
    els.viewGrid.classList.toggle('active', state.viewMode === 'grid');
    els.viewList.classList.toggle('active', state.viewMode === 'list');
    els.catalogContainer.className = `catalog-container view-${state.viewMode}`;

    els.catalogContainer.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = `<h3>조건에 맞는 자료가 없습니다</h3><p>필터를 초기화하고 다시 확인해 보세요.</p>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-primary';
      btn.textContent = '필터 초기화';
      btn.addEventListener('click', resetExploreFilters);
      empty.appendChild(btn);
      els.catalogContainer.appendChild(empty);
      els.loadMoreWrap.classList.add('hidden');
      return;
    }

    const slice = filtered.slice(0, state.visibleCount);
    const frag = document.createDocumentFragment();
    slice.forEach((it) => frag.appendChild(createCard(it)));
    els.catalogContainer.appendChild(frag);

    const remain = filtered.length - slice.length;
    els.loadMoreWrap.classList.toggle('hidden', remain <= 0);
    if (remain > 0) els.btnLoadMore.textContent = `더 보기 (${remain}건 남음)`;
  }

  function renderAll() {
    syncAudienceUI();
    const b2bAll = getAudienceItems('B2B');
    const b2cAll = getAudienceItems('B2C');
    els.countB2B.textContent = b2bAll.length;
    els.countB2C.textContent = b2cAll.length;
    els.countB2BM.textContent = b2bAll.length;
    els.countB2CM.textContent = b2cAll.length;

    els.favCount.textContent = getIdList(STORAGE_KEYS.FAVORITE_IDS).length;
    els.btnFavToggle.setAttribute('aria-pressed', String(state.favOnly));
    els.mdockFav.classList.toggle('active', state.favOnly);
    els.mdockHome.classList.toggle('active', !state.favOnly);

    const qLabel = state.query.trim() || '제품명·증상·동의어 검색 (예: 블다, 물방울, 상악동)';
    els.cmdTriggerLabel.textContent = qLabel;
    els.cmdTriggerLabelM.textContent = state.query.trim() || '제품명·증상·동의어 검색 (블다, 물방울...)';
    els.btnCmdOpen.classList.toggle('has-query', Boolean(state.query.trim()));
    els.btnCmdOpenM.classList.toggle('has-query', Boolean(state.query.trim()));

    const audienceItems = state.audience === 'B2B' ? b2bAll : b2cAll;
    renderChapterNav(audienceItems);

    const isHome = state.view === 'home' && !state.favOnly && !state.query.trim();
    els.homeView.classList.toggle('hidden', !isHome);
    els.exploreView.classList.toggle('hidden', isHome);

    if (isHome) renderHome(audienceItems);
    else renderExplore(audienceItems);
  }

  function resetExploreFilters() {
    state.format = 'all'; state.topic = '전체'; state.tier = 'all'; state.favOnly = false; state.query = ''; state.visibleCount = PAGE_SIZE;
    renderAll();
  }

  // ===================== Right Non-Blocking Preview Panel =====================
  function openInspector(item) {
    state.activeItem = item;
    sendAccessLog('view', item);

    els.inspector.classList.remove('hidden');
    els.inspectorBackdrop.classList.remove('hidden');
    els.workspaceShell.classList.add('inspector-open');

    const catLabel = item.audience === 'B2C' ? getB2CCategory(item).label : (item.solutionList[0] ? formatSolutionLabel(item.solutionList[0]) : 'MEGAGEN');
    els.inspMetaRow.innerHTML = `<span class="meta-pill is-approved">${catLabel}</span><span class="meta-pill">${getFormatLabel(item)}</span>`;
    els.inspTitle.textContent = cleanDisplayTitle(item.title, item.audience);

    const isPdf = item.mediaType === 'Print Collateral';
    const isShort = item.mediaType === 'Short form';
    els.inspStage.className = `insp-stage${isPdf ? ' is-pdf' : ''}${isShort ? ' is-short' : ''}`;

    const embed = getEmbedUrl(item);
    const extUrl = getExternalUrl(item);
    if (embed) {
      els.inspIframe.src = embed;
      els.inspIframe.classList.remove('hidden');
      els.inspNoPreview.classList.add('hidden');
    } else {
      els.inspIframe.src = '';
      els.inspIframe.classList.add('hidden');
      els.inspNoPreview.classList.remove('hidden');
      els.inspFallbackOpen.href = extUrl || '#';
    }

    els.inspOpenExt.href = extUrl || '#';
    els.inspOpenExt.textContent = item.youtubeUrl ? '유튜브에서 재생 ↗' : '새 창 크게 보기 ↗';
    els.inspOpenExt.classList.toggle('hidden', !extUrl);

    els.inspPoints.innerHTML = '';
    splitPoints(getCleanDescription(item)).forEach((pt) => {
      const li = document.createElement('li');
      li.textContent = pt;
      els.inspPoints.appendChild(li);
    });

    state.tone = getToneOptions(item.audience)[0].id;
    renderInspectorTones(item);
    syncInspectorActions(item);
    renderAll();
  }

  function renderInspectorTones(item) {
    els.inspPitchTabs.innerHTML = '';
    getToneOptions(item.audience).forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `tone-tab${state.tone === t.id ? ' active' : ''}`;
      b.textContent = t.label;
      b.addEventListener('click', () => { state.tone = t.id; renderInspectorTones(item); });
      els.inspPitchTabs.appendChild(b);
    });
    els.inspPitchText.value = buildSinglePitch(item, state.tone);
    const hideDownload = !item.downloadUrl || (item.audience === 'B2C' && state.tone === 'b2c_patient');
    els.inspDownload.classList.toggle('hidden', hideDownload);
    if (!hideDownload) els.inspDownload.href = item.downloadUrl;
  }

  function syncInspectorActions(item) {
    const inTray = isInTray(item.id);
    els.inspTrayBtn.textContent = inTray ? '✓ 발송함 담김' : '+ 발송함 담기';
    els.inspTrayBtn.classList.toggle('in-tray', inTray);
    els.inspHelpfulBtn.classList.toggle('active', isHelpful(item.id));
    els.inspHelpfulBtn.textContent = isHelpful(item.id) ? '도움됨 ✓' : '도움돼요';
    els.inspFavBtn.classList.toggle('active', isFav(item.id));
    els.inspFavBtn.textContent = isFav(item.id) ? '즐겨찾기 ★' : '즐겨찾기 ☆';
  }

  function closeInspector() {
    state.activeItem = null;
    els.inspIframe.src = '';
    els.inspector.classList.add('hidden');
    els.inspectorBackdrop.classList.add('hidden');
    els.workspaceShell.classList.remove('inspector-open');
    renderAll();
  }

  // ===================== Tray & Presentation =====================
  function getTrayItems() {
    return getIdList(STORAGE_KEYS.TRAY_IDS).map((id) => state.items.find((it) => it.id === id && isItemVisible(it))).filter(Boolean);
  }

  function renderTray() {
    const items = getTrayItems();
    els.trayCount.textContent = items.length;
    els.shareTray.classList.toggle('hidden', items.length === 0);
    els.mdockTrayBadge.textContent = items.length;
    els.mdockTrayBadge.classList.toggle('hidden', items.length === 0);

    els.trayChips.innerHTML = '';
    items.forEach((it) => {
      const chip = document.createElement('span');
      chip.className = 'tray-chip';
      const title = document.createElement('span');
      title.className = 'tray-chip-title';
      title.textContent = cleanDisplayTitle(it.title, it.audience);
      const rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'tray-chip-rm'; rm.setAttribute('aria-label', '제거'); rm.textContent = '×';
      rm.addEventListener('click', () => toggleTray(it));
      chip.append(title, rm);
      els.trayChips.appendChild(chip);
    });
  }

  function openBundleModal(items = getTrayItems()) {
    if (!items.length) { showToast('발송함에 자료를 먼저 담아주세요.'); return; }
    state.presentItems = items;
    state.bundleTone = items.every((it) => it.audience === 'B2C') ? 'patient' : 'casual';
    els.bundleTabs.querySelectorAll('.tone-tab').forEach((btn) => btn.classList.toggle('active', btn.dataset.btone === state.bundleTone));
    els.bundleTextarea.value = buildBundlePitch(items, state.bundleTone);
    els.bundleModal.classList.remove('hidden');
  }

  function openPresentation(items) {
    if (!items || !items.length) return;
    state.presentItems = items;
    state.presentIndex = 0;
    els.presentBridge.classList.add('hidden');
    els.presentOverlay.classList.remove('hidden');
    renderPresentationSlide();
  }

  function renderPresentationSlide() {
    const it = state.presentItems[state.presentIndex];
    if (!it) return;
    els.presentCounter.textContent = `${state.presentIndex + 1} / ${state.presentItems.length}`;
    els.presentTitle.textContent = cleanDisplayTitle(it.title, it.audience);
    els.presentIframe.src = getEmbedUrl(it) || '';
    const ext = getExternalUrl(it);
    if (els.btnPresentExt) {
      els.btnPresentExt.href = ext || '#';
      els.btnPresentExt.classList.toggle('hidden', !ext);
    }
    els.btnPresentPrev.disabled = state.presentIndex === 0;
    els.btnPresentNext.disabled = state.presentIndex >= state.presentItems.length - 1;
  }

  function requestExitPresentation() {
    els.presentIframe.src = '';
    els.presentBridgeText.textContent = `방금 보신 ${state.presentItems.length}건의 자료를 카카오톡 멘트로 바로 복사할까요?`;
    els.presentBridge.classList.remove('hidden');
  }

  function closePresentation() {
    els.presentIframe.src = '';
    els.presentBridge.classList.add('hidden');
    els.presentOverlay.classList.add('hidden');
  }

  // ===================== Command Palette =====================
  function openCmdPalette() {
    els.cmdModal.classList.remove('hidden');
    els.cmdInput.value = state.query;
    state.cmdActiveIdx = 0;
    renderCmdResults();
    setTimeout(() => els.cmdInput.focus(), 20);
  }
  function closeCmdPalette() { els.cmdModal.classList.add('hidden'); }

  function renderCmdResults() {
    const q = els.cmdInput.value.trim();
    const pool = state.items.filter(isItemVisible);
    const matches = q ? pool.filter((it) => matchesQuery(it, q)).slice(0, 12) : pool.filter((it) => it.isFeatured).slice(0, 8);
    els.cmdResults.innerHTML = '';
    if (!matches.length) {
      els.cmdResults.innerHTML = '<div style="padding:20px;text-align:center;color:#6B7280;">일치하는 자료가 없습니다.</div>';
      return;
    }
    matches.forEach((it, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cmd-item${idx === state.cmdActiveIdx ? ' active' : ''}`;
      btn.innerHTML = `<div style="min-width:0;"><div class="cmd-item-title">${cleanDisplayTitle(it.title, it.audience)}</div><div class="cmd-item-sub">${it.audience} · ${getFormatLabel(it)}${it.solutionList[0] ? ` · ${formatSolutionLabel(it.solutionList[0])}` : ''}</div></div><span class="meta-pill">${it.audience}</span>`;
      btn.addEventListener('click', () => {
        state.audience = it.audience;
        if (q) { state.query = q; state.view = 'explore'; }
        closeCmdPalette();
        openInspector(it);
      });
      els.cmdResults.appendChild(btn);
    });
  }

  // ===================== Auth & Data =====================
  async function verifyUserId(userId) {
    const apiUrl = getSheetsApiUrl();
    if (!apiUrl) return { ok: true };
    try {
      const res = await fetch(`${apiUrl}?action=auth&userId=${encodeURIComponent(userId)}`);
      if (!res.ok) return { ok: true };
      const data = await res.json();
      if (data && data.allowed === false) return { ok: false, msg: data.message || '등록되지 않은 사내 아이디입니다.' };
      return { ok: true };
    } catch { return { ok: true }; }
  }

  function applyUserId(uid) {
    state.userId = uid;
    localStorage.setItem(STORAGE_KEYS.USER_ID, uid);
    els.userIdLabel.textContent = uid;
    els.userIdModal.classList.add('hidden');
  }

  function initAuth() {
    const params = new URLSearchParams(location.search);
    const uid = (params.get('uid') || localStorage.getItem(STORAGE_KEYS.USER_ID) || '').trim();
    if (uid) applyUserId(uid);
    else els.userIdModal.classList.remove('hidden');
  }

  function setStatus(ok, text) {
    els.statusDot.className = `status-dot ${ok ? 'ok' : 'warn'}`;
    els.statusText.textContent = text;
  }

  async function loadData() {
    const apiUrl = getSheetsApiUrl();
    let loaded = false;
    if (apiUrl) {
      try {
        const res = await fetch(apiUrl, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          const raw = Array.isArray(json) ? json : (Array.isArray(json.items) ? json.items : []);
          if (raw.length > 0) {
            state.items = raw.map(normalizeItem);
            try { localStorage.setItem(STORAGE_KEYS.CACHE_ITEMS, JSON.stringify(raw)); } catch {}
            setStatus(true, `실시간 연동 · ${state.items.filter(isItemVisible).length}건`);
            loaded = true;
          }
        }
      } catch {}
    }
    if (!loaded) {
      try {
        const res = await fetch('../backup_data.json');
        if (res.ok) {
          const raw = await res.json();
          const list = Array.isArray(raw) ? raw : (Array.isArray(raw.items) ? raw.items : []);
          state.items = list.map(normalizeItem);
          setStatus(false, `오프라인 백업 · ${state.items.filter(isItemVisible).length}건`);
          loaded = true;
        }
      } catch {}
    }
    if (!loaded) setStatus(false, '데이터 연결 실패');
    applyUrlParamsOnce();
    renderTray();
    renderAll();
  }

  function applyUrlParamsOnce() {
    if (state.didApplyUrl) return;
    state.didApplyUrl = true;
    const params = new URLSearchParams(location.search);
    const aud = (params.get('audience') || '').toUpperCase();
    if (aud === 'B2B' || aud === 'B2C') state.audience = aud;
    const itemId = params.get('item');
    if (itemId) {
      const found = state.items.find((it) => it.id === itemId && isItemVisible(it));
      if (found) { state.audience = found.audience; openInspector(found); }
    }
  }

  // ===================== Events =====================
  function bindEvents() {
    const switchAudience = (aud) => {
      if (state.audience === aud) return;
      state.audience = aud; state.view = 'home'; state.heroIdx = 0; state.solution = 'all'; state.shelfId = ''; state.topic = '전체'; state.format = 'all'; state.tier = 'all'; state.favOnly = false; state.query = '';
      renderAll();
    };
    [els.audB2B, els.audB2BM].forEach((b) => b && b.addEventListener('click', () => switchAudience('B2B')));
    [els.audB2C, els.audB2CM].forEach((b) => b && b.addEventListener('click', () => switchAudience('B2C')));

    els.btnBrandHome.addEventListener('click', () => { state.view = 'home'; state.solution = 'all'; state.shelfId = ''; state.topic = '전체'; state.format = 'all'; state.favOnly = false; state.query = ''; closeInspector(); });
    els.btnBackHome.addEventListener('click', () => { state.view = 'home'; state.shelfId = ''; state.solution = 'all'; state.topic = '전체'; state.format = 'all'; state.favOnly = false; state.query = ''; renderAll(); });
    els.btnHomeExploreAll.addEventListener('click', () => { state.view = 'explore'; state.shelfId = ''; state.solution = 'all'; state.topic = '전체'; state.format = 'all'; renderAll(); });

    els.btnCmdOpen.addEventListener('click', openCmdPalette);
    els.btnCmdOpenM.addEventListener('click', openCmdPalette);
    els.btnCmdClose.addEventListener('click', closeCmdPalette);
    els.cmdModal.addEventListener('click', (e) => { if (e.target === els.cmdModal) closeCmdPalette(); });
    els.cmdInput.addEventListener('input', () => { state.cmdActiveIdx = 0; renderCmdResults(); });
    els.cmdInput.addEventListener('keydown', (e) => {
      const items = [...els.cmdResults.querySelectorAll('.cmd-item')];
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); state.cmdActiveIdx = (state.cmdActiveIdx + 1) % items.length; renderCmdResults(); }
      else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); state.cmdActiveIdx = (state.cmdActiveIdx - 1 + items.length) % items.length; renderCmdResults(); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (items[state.cmdActiveIdx]) items[state.cmdActiveIdx].click();
        else { state.query = els.cmdInput.value.trim(); state.view = 'explore'; closeCmdPalette(); renderAll(); }
      }
    });
    document.querySelectorAll('.cmd-chip').forEach((c) => c.addEventListener('click', () => { els.cmdInput.value = c.dataset.q || ''; state.cmdActiveIdx = 0; renderCmdResults(); els.cmdInput.focus(); }));

    els.btnFavToggle.addEventListener('click', () => { state.favOnly = !state.favOnly; if (state.favOnly) state.view = 'explore'; renderAll(); });
    els.tierSelect.addEventListener('change', (e) => { state.tier = e.target.value; state.visibleCount = PAGE_SIZE; renderAll(); });
    els.sortSelect.addEventListener('change', (e) => { state.sort = e.target.value; renderAll(); });
    els.btnResetFilters.addEventListener('click', resetExploreFilters);
    els.viewGrid.addEventListener('click', () => { state.viewMode = 'grid'; localStorage.setItem(STORAGE_KEYS.VIEW_MODE, 'grid'); renderAll(); });
    els.viewList.addEventListener('click', () => { state.viewMode = 'list'; localStorage.setItem(STORAGE_KEYS.VIEW_MODE, 'list'); renderAll(); });
    els.btnLoadMore.addEventListener('click', () => { state.visibleCount += PAGE_SIZE; renderAll(); });

    els.inspClose.addEventListener('click', closeInspector);
    els.inspectorBackdrop.addEventListener('click', closeInspector);
    els.inspPresentBtn.addEventListener('click', () => state.activeItem && openPresentation([state.activeItem]));
    els.inspTrayBtn.addEventListener('click', () => state.activeItem && toggleTray(state.activeItem));
    els.inspCopyPitch.addEventListener('click', () => copyText(els.inspPitchText.value, '카톡 멘트를 복사했습니다!', state.activeItem));
    els.inspShareLink.addEventListener('click', () => {
      if (!state.activeItem) return;
      const url = `${location.origin}${location.pathname}?audience=${state.activeItem.audience}&item=${encodeURIComponent(state.activeItem.id)}`;
      copyText(url, '허브 바로가기 링크를 복사했습니다!', state.activeItem);
    });
    els.inspHelpfulBtn.addEventListener('click', () => markHelpful(state.activeItem));
    els.inspFavBtn.addEventListener('click', () => toggleFav(state.activeItem));

    els.btnTrayClear.addEventListener('click', () => { saveIdList(STORAGE_KEYS.TRAY_IDS, []); renderTray(); renderAll(); showToast('발송함을 비웠습니다.'); });
    els.btnTrayPresent.addEventListener('click', () => openPresentation(getTrayItems()));
    els.btnTrayCompose.addEventListener('click', () => openBundleModal(getTrayItems()));
    els.bundleClose.addEventListener('click', () => els.bundleModal.classList.add('hidden'));
    els.bundleCancel.addEventListener('click', () => els.bundleModal.classList.add('hidden'));
    els.bundlePresent.addEventListener('click', () => {
      const items = state.presentItems.length ? [...state.presentItems] : getTrayItems();
      els.bundleModal.classList.add('hidden');
      openPresentation(items);
    });
    els.bundleModal.addEventListener('click', (e) => { if (e.target === els.bundleModal) els.bundleModal.classList.add('hidden'); });
    els.bundleTabs.querySelectorAll('.tone-tab').forEach((btn) => btn.addEventListener('click', () => {
      state.bundleTone = btn.dataset.btone;
      els.bundleTabs.querySelectorAll('.tone-tab').forEach((x) => x.classList.toggle('active', x.dataset.btone === state.bundleTone));
      els.bundleTextarea.value = buildBundlePitch(state.presentItems.length ? state.presentItems : getTrayItems(), state.bundleTone);
    }));
    els.bundleCopy.addEventListener('click', () => { copyText(els.bundleTextarea.value, '카톡 묶음 메시지를 복사했습니다!'); els.bundleModal.classList.add('hidden'); });

    els.btnPresentPrev.addEventListener('click', () => { if (state.presentIndex > 0) { state.presentIndex -= 1; renderPresentationSlide(); } });
    els.btnPresentNext.addEventListener('click', () => { if (state.presentIndex < state.presentItems.length - 1) { state.presentIndex += 1; renderPresentationSlide(); } });
    els.btnPresentExit.addEventListener('click', requestExitPresentation);
    els.btnBridgeClose.addEventListener('click', closePresentation);
    els.btnBridgeSend.addEventListener('click', () => {
      const items = [...state.presentItems];
      closePresentation();
      if (items.length === 1) { openInspector(items[0]); els.inspPitchSection.scrollIntoView({ behavior: 'smooth' }); }
      else openBundleModal(items);
    });

    els.mdockHome.addEventListener('click', () => { state.view = 'home'; state.favOnly = false; renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    els.mdockSearch.addEventListener('click', openCmdPalette);
    els.mdockFav.addEventListener('click', () => { state.favOnly = !state.favOnly; state.view = state.favOnly ? 'explore' : 'home'; renderAll(); });
    els.mdockTray.addEventListener('click', () => openBundleModal(getTrayItems()));

    els.btnUserId.addEventListener('click', () => {
      els.inputUserId.value = state.userId || ''; els.userIdError.classList.add('hidden');
      els.userIdModalClose.classList.toggle('hidden', !state.userId);
      els.userIdModal.classList.remove('hidden');
    });
    els.userIdModalClose.addEventListener('click', () => els.userIdModal.classList.add('hidden'));
    els.userIdForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const uid = els.inputUserId.value.trim(); if (!uid) return;
      els.userIdSubmitBtn.disabled = true;
      const check = await verifyUserId(uid);
      els.userIdSubmitBtn.disabled = false;
      if (!check.ok) { els.userIdError.textContent = check.msg; els.userIdError.classList.remove('hidden'); return; }
      applyUserId(uid); showToast(`${uid} 계정으로 로그인했습니다.`);
    });

    const closeFb = () => els.feedbackModal.classList.add('hidden');
    els.btnFeedback.addEventListener('click', () => els.feedbackModal.classList.remove('hidden'));
    els.feedbackModalClose.addEventListener('click', closeFb);
    els.feedbackModalCancel.addEventListener('click', closeFb);
    els.feedbackModal.addEventListener('click', (e) => { if (e.target === els.feedbackModal) closeFb(); });
    els.feedbackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = els.feedbackMessage.value.trim(); if (!msg) return;
      const apiUrl = getSheetsApiUrl();
      if (apiUrl) fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'feedback', userId: state.userId || 'anonymous', category: els.feedbackCategory.value, message: msg }) }).catch(() => {});
      els.feedbackMessage.value = ''; closeFb(); showToast('자료 요청이 접수되었습니다!');
    });

    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmdPalette(); }
      else if (e.key === '/' && !isInput && els.cmdModal.classList.contains('hidden')) { e.preventDefault(); openCmdPalette(); }
      else if (e.key === 'Escape') {
        if (!els.cmdModal.classList.contains('hidden')) closeCmdPalette();
        else if (!els.presentOverlay.classList.contains('hidden')) requestExitPresentation();
        else if (!els.bundleModal.classList.contains('hidden')) els.bundleModal.classList.add('hidden');
        else if (!els.feedbackModal.classList.contains('hidden')) closeFb();
        else if (state.activeItem) closeInspector();
      } else if (!els.presentOverlay.classList.contains('hidden')) {
        if (e.key === 'ArrowRight') els.btnPresentNext.click();
        if (e.key === 'ArrowLeft') els.btnPresentPrev.click();
      }
    });
  }

  bindEvents();
  initAuth();
  loadData();
})();
