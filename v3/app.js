(() => {
  const STORAGE_KEYS = {
    SHEETS_URL: 'megagen_hub_sheets_api_url',
    USER_ID: 'megagen_hub_user_id',
    CACHE_ITEMS: 'megagen_hub_cached_items',
    HELPFUL_IDS: 'megagen_hub_helpful_ids',
    FAVORITE_IDS: 'megagen_hub_favorite_ids',
    VIEW_MODE: 'megagen_v3_view_mode'
  };

  const cfg = window.MEGAGEN_CONFIG || {};
  const PAGE_SIZE = 24;

  const SOLUTIONS_META = [
    { id: 'Accelerated Loading Solution', label: 'Accelerated', color: '#0066b3' },
    { id: 'Molar Immediate Solution', label: 'Molar Immediate', color: '#0f766e' },
    { id: 'Full Mouth Solution', label: 'Full Mouth', color: '#1e3a5f' },
    { id: 'Waterlase_Biolase', label: 'Waterlase', color: '#0d9488' },
    { id: 'ENDO Solution', label: 'ENDO', color: '#475569' },
    { id: '장비_기타', label: '장비 · 기타', color: '#64748b' }
  ];

  const B2B_TOPICS = [
    { id: '전체', label: '전체', keywords: [] },
    { id: 'ARi', label: 'ARi', keywords: ['ari'] },
    { id: 'BLUEDIAMOND', label: 'BLUEDIAMOND', keywords: ['bluediamond', '블루다이아몬드', 'bd cuff', 'bd에서'] },
    { id: 'AnyRidge', label: 'AnyRidge', keywords: ['anyridge'] },
    { id: 'R2GATE', label: 'R2GATE · 디지털', keywords: ['r2gate', 'r2i3', 'r2i5', 'r2 ', '디지털'] },
    { id: 'AXA', label: 'AXA · 보철', keywords: ['axa', '보철', 'asc', 'srp', '어버트먼트'] },
    { id: 'Sinus', label: 'Sinus · GBR', keywords: ['mica', 'mila', 'sinus', 'meg-col', 'mega-oss', '상악동', 'gbr'] },
    { id: 'MegGyver', label: 'MegGyver', keywords: ['meggyver', '제거', '파절', '끼임'] },
    { id: 'Plasma', label: '플라즈마 X · 표면', keywords: ['plasma', '플라즈마', 'xpeed', 'clean implant'] },
    { id: 'Aligner', label: '투명교정 · 기타', keywords: ['megaligner', '투명교정', 'st 식립'] }
  ];

  const B2C_TOPICS = [
    { id: '전체', label: '전체', keywords: [] },
    { id: 'waiting', label: '대기실 TV · 사이니지', keywords: ['대기실', 'did', 'signage', '사이니지'], color: '#0066b3' },
    { id: 'aftercare', label: '치료 후 · 시술 안내', keywords: ['주의사항', '수술 후', '보톡스', '턱관절', '발치', '2차 수술', '상악동', '수면치료', '스케일링', '잇몸치료'], color: '#0f766e' },
    { id: 'implant', label: '임플란트 · 보철', keywords: ['임플란트', '블루다이아몬드', 'ari', '애니릿지', '틀니', '보철'], color: '#1e3a5f' },
    { id: 'aesthetic', label: '심미 · 레이저', keywords: ['라미네이트', '미백', '잇몸 성형', '잇몸성형', '시린이', '신경치료', '물방울레이저', '워터레이스', '물레이저', '투명교정'], color: '#7c3aed' },
    { id: 'print', label: '상담용 PDF · 인쇄물', keywords: ['바인더', '포토북', '카탈로그', '홍보물', '인쇄용'], color: '#475569' }
  ];

  const FORMAT_META = [
    { id: 'all', label: '전체 유형' },
    { id: 'Long form', label: '영상 (Long)' },
    { id: 'Short form', label: '숏폼 (Shorts)' },
    { id: 'Print Collateral', label: 'PDF 자료' }
  ];

  const state = {
    items: [],
    audience: 'B2B',
    quickView: 'all', // 'all' | 'featured' | 'shorts' | 'fav'
    solution: 'all',
    format: 'all',
    tier: 'all',
    topic: '전체',
    sort: 'default',
    query: '',
    viewMode: localStorage.getItem(STORAGE_KEYS.VIEW_MODE) === 'list' ? 'list' : 'grid',
    visibleCount: PAGE_SIZE,
    activeItem: null,
    activePitchItem: null,
    tone: 'casual',
    userId: '',
    didApplyUrlParams: false
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    mainContent: $('main-content'),
    sidebar: $('sidebar'),
    drawerBackdrop: $('drawer-backdrop'),
    btnDrawerOpen: $('btn-drawer-open'),
    btnDrawerClose: $('btn-drawer-close'),
    btnBrandHome: $('btn-brand-home'),
    btnMobileBrand: $('btn-mobile-brand'),
    navB2B: $('nav-b2b'),
    navB2C: $('nav-b2c'),
    mAudB2B: $('m-aud-b2b'),
    mAudB2C: $('m-aud-b2c'),
    countB2B: $('count-b2b'),
    countB2C: $('count-b2c'),
    quickViews: $('quick-views'),
    categoryGroupLabel: $('category-group-label'),
    categoryList: $('category-list'),
    formatList: $('format-list'),
    statusDot: $('status-dot'),
    statusText: $('status-text'),
    btnUserId: $('btn-user-id'),
    btnFeedback: $('btn-feedback'),
    btnMobileFeedback: $('btn-mobile-feedback'),
    searchInput: $('search-input'),
    searchClear: $('search-clear'),
    tierSelect: $('tier-select'),
    sortSelect: $('sort-select'),
    viewGrid: $('view-grid'),
    viewList: $('view-list'),
    viewTitle: $('view-title'),
    viewCount: $('view-count'),
    viewSub: $('view-sub'),
    btnResetFilters: $('btn-reset-filters'),
    topicChips: $('topic-chips'),
    b2cEmptyView: $('b2c-empty-view'),
    btnB2cGoB2b: $('btn-b2c-go-b2b'),
    btnB2cRequest: $('btn-b2c-request'),
    catalogContainer: $('catalog-container'),
    loadMoreWrap: $('load-more-wrap'),
    btnLoadMore: $('btn-load-more'),
    detailModal: $('detail-modal'),
    modalClose: $('modal-close'),
    modalEyebrow: $('modal-eyebrow'),
    modalTitle: $('modal-title'),
    modalStage: $('modal-stage'),
    modalIframe: $('modal-iframe'),
    modalPoints: $('modal-points'),
    pitchTabs: $('pitch-tabs'),
    pitchTextarea: $('pitch-textarea'),
    modalCopyPitch: $('modal-copy-pitch'),
    modalOpenYt: $('modal-open-yt'),
    modalDownload: $('modal-download'),
    modalShareLink: $('modal-share-link'),
    modalHelpfulBtn: $('modal-helpful-btn'),
    modalFavBtn: $('modal-fav-btn'),
    pitchModal: $('pitch-modal'),
    pitchModalClose: $('pitch-modal-close'),
    pitchModalTitle: $('pitch-modal-title'),
    pitchModalTabs: $('pitch-modal-tabs'),
    pitchModalTextarea: $('pitch-modal-textarea'),
    pitchModalCancel: $('pitch-modal-cancel'),
    pitchModalConfirm: $('pitch-modal-confirm'),
    userIdModal: $('user-id-modal'),
    userIdModalClose: $('user-id-modal-close'),
    userIdForm: $('user-id-form'),
    inputUserId: $('input-user-id'),
    userIdSubmitBtn: $('user-id-submit-btn'),
    userIdError: $('user-id-error'),
    feedbackModal: $('feedback-modal'),
    feedbackModalClose: $('feedback-modal-close'),
    feedbackModalCancel: $('feedback-modal-cancel'),
    feedbackForm: $('feedback-form'),
    feedbackCategory: $('feedback-category'),
    feedbackMessage: $('feedback-message'),
    feedbackSubmitBtn: $('feedback-submit-btn'),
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

  function formatSolutionLabel(sol) {
    if (sol === 'Waterlase_Biolase') return 'Waterlase · Biolase';
    if (sol === '장비_기타') return '장비 · 기타';
    return sol;
  }

  function getSolutionColor(sol) {
    const found = SOLUTIONS_META.find((s) => s.id === sol);
    return (found && found.color) || '#0066b3';
  }

  function getB2CCategory(item) {
    const hay = `${item.title}`.toLowerCase();
    if (/signage|사이니지|대기실|did/.test(hay)) return { label: '대기실 TV · DID', color: '#0066b3' };
    if (/주의사항|수술 후|치료 후|회복|보톡스|턱관절|발치|2차 수술|상악동|수면치료|통증|스케일링|잇몸치료/.test(hay)) return { label: '치료 후 · 시술 안내', color: '#0f766e' };
    if (/라미네이트|미백|투명교정|교정|잇몸 ?성형|심미|시린이|신경치료|물방울레이저|워터레이스|물레이저/.test(hay)) return { label: '심미 · 레이저', color: '#7c3aed' };
    if (/임플란트|블루다이아몬드|ari|애니릿지|플라즈마|틀니|보철/.test(hay)) return { label: '임플란트 · 보철', color: '#1e3a5f' };
    if (/바인더|포토북|카탈로그|홍보물|인쇄용/.test(hay) || item.mediaType === 'Print Collateral') return { label: '상담용 PDF', color: '#475569' };
    return { label: '환자 안내', color: '#0f766e' };
  }

  function sanitizePatientDescription(desc) {
    const b2bNoise = /수익|매출|경영|체어타임|체어 타임|블루오션|원장님|스태프|구전|내원율|영업|마진|프로토콜|술자|프렙|접착|임상 성공률|병원 신뢰도|추가적인|경쟁력|공급하는|도입|메가젠임플란트가|특장점|솔루션 영업|현장 활용/;
    const cleanLines = splitPoints(desc).filter((line) => !b2bNoise.test(line));
    if (cleanLines.length === 0) return '';
    return cleanLines.map((line, i) => `${i + 1}. ${line}`).join('\n');
  }

  function getCleanDescription(item) {
    const raw = String(item?.description || '').trim();
    if (item && item.audience === 'B2C') {
      if (!raw || /메가젠 솔루션 영업 현장 활용|원장님 상담 시 핵심 특장점|치과 경쟁력을/.test(raw)) {
        return '치과 대기실 TV·DID 재생 및 환자 상담 시 직관적으로 안내할 수 있는 환자용(B2C) 자료입니다.';
      }
      const b2bCheck = /수익|매출|경영|체어타임|체어 타임|블루오션|원장님|스태프|구전|내원율|영업|마진|프로토콜|술자|프렙|접착|임상 성공률|병원 신뢰도|경쟁력|공급하는|도입|메가젠임플란트가|특장점/;
      const cleaned = splitPoints(raw).filter((line) => !b2bCheck.test(line));
      if (cleaned.length > 0) return cleaned.map((line, i) => `${i + 1}. ${line}`).join('\n');
      return '치과 대기실 TV·DID 재생 및 환자 상담 시 직관적으로 안내할 수 있는 환자용(B2C) 자료입니다.';
    }
    return raw;
  }

  function getPdfCoverTag(title) {
    const clean = String(title || '').trim();
    if (/검은\s*잇몸/.test(clean)) return '검은 잇몸 개선';
    if (/잇몸\s*성형/.test(clean)) return '잇몸 성형';
    if (/주위염/.test(clean)) return '임플란트주위염';
    if (/세균\s*관리|세균관리/.test(clean)) return '잇몸 세균 관리';
    if (/신경\s*치료|신경치료/.test(clean)) {
      const m = clean.match(/(\d+종)/);
      return m ? `신경치료 · ${m[1]}` : '신경치료';
    }
    if (/나노\s*표면/.test(clean)) {
      const m = clean.match(/(\d+종)/);
      return m ? `나노 표면 · ${m[1]}` : '나노 표면';
    }
    if (/높은\s*강도/.test(clean)) {
      const m = clean.match(/(\d+종)/);
      return m ? `강도·고정력 · ${m[1]}` : '강도·고정력';
    }
    if (/수출\s*1위/.test(clean)) {
      const m = clean.match(/(\d+종)/);
      return m ? `수출 1위 · ${m[1]}` : '수출 1위';
    }
    if (/bd\s*cuff/i.test(clean)) return 'BD Cuff 안내';
    if (/ari/i.test(clean)) {
      const m = clean.match(/(\d+종)/);
      return m ? `ARi · ${m[1]}` : 'ARi 안내';
    }
    if (/만족도/.test(clean)) return '환자 만족도';
    const short = clean.replace(/^(메가젠|물방울레이저로?\s*완성하는?|블루다이아몬드)\s*/i, '').trim();
    return short.length > 14 ? `${short.slice(0, 14)}…` : short;
  }

  function starIconSvg(filled) {
    return filled
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z"/></svg>';
  }

  function cleanDisplayTitle(title, audience = '') {
    let text = String(title || '제목 없음')
      .replace(/\s*#[^\s#]+/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim() || String(title || '제목 없음').trim();

    if (String(audience || '').toUpperCase() === 'B2C') {
      const key = text.toLowerCase().replace(/\s+/g, ' ').trim();
      const b2cMap = {
        'waterlase_signage_dark gums_clean': '물방울레이저 검은 잇몸 개선 대기실 사이니지',
        'waterlase_signage_bacterial management_clean': '물방울레이저 잇몸 세균 관리 대기실 사이니지',
        'ari_signage': 'ARi 임플란트 대기실 사이니지',
        'bd cuff_signage': 'BD Cuff 임플란트 대기실 사이니지'
      };
      if (b2cMap[key]) return b2cMap[key];
      if (text.includes('_')) {
        text = text
          .replace(/^bluediamond_signage_/i, '블루다이아몬드 대기실 사이니지 · ')
          .replace(/^waterlase_signage_/i, '물방울레이저 대기실 사이니지 · ')
          .replace(/_signage_/gi, ' 대기실 사이니지 · ')
          .replace(/_signage$/gi, ' 대기실 사이니지')
          .replace(/_clean$/gi, '')
          .replace(/_+/g, ' ')
          .replace(/\s{2,}/g, ' ')
          .trim();
      }
    }
    return text;
  }

  function splitPoints(description) {
    const normalized = String(description || '')
      .trim()
      .replace(/\s+(?=[23]\.\s)/g, '\n');
    if (!normalized) return ['요약 설명이 등록되지 않았습니다.'];
    return normalized
      .split(/\n+/)
      .map((line) => line.replace(/^\d+\.\s*/, '').trim())
      .filter(Boolean);
  }

  function firstSummaryLine(description) {
    const pts = splitPoints(description);
    return pts.slice(0, 2).join(' ');
  }

  function parseBoolean(val) {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') return val.trim().toUpperCase() === 'TRUE';
    return Boolean(val);
  }

  function parseSolutions(val) {
    if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
    if (typeof val === 'string') return val.split(',').map((s) => s.trim()).filter(Boolean);
    return [];
  }

  function extractYouTubeId(url) {
    if (!url) return '';
    try {
      const parsed = new URL(url);
      if (parsed.hostname.includes('youtu.be')) return parsed.pathname.replace('/', '').split('/')[0];
      if (parsed.pathname.startsWith('/shorts/')) return parsed.pathname.split('/')[2] || '';
      if (parsed.pathname.startsWith('/embed/')) return parsed.pathname.split('/')[2] || '';
      return parsed.searchParams.get('v') || '';
    } catch {
      const m = String(url).match(/(?:v=|\/shorts\/|youtu\.be\/|\/embed\/)([A-Za-z0-9_-]{11})/);
      return m ? m[1] : '';
    }
  }

  function getThumbnailCandidates(item) {
    const list = [];
    if (item.youtubeId) {
      list.push(`https://img.youtube.com/vi/${item.youtubeId}/maxresdefault.jpg`);
      list.push(`https://img.youtube.com/vi/${item.youtubeId}/hqdefault.jpg`);
      list.push(`https://img.youtube.com/vi/${item.youtubeId}/mqdefault.jpg`);
    }
    if (item.thumbnailUrl && !list.includes(item.thumbnailUrl)) {
      list.unshift(item.thumbnailUrl);
    }
    return list;
  }

  function attachThumbWithFallback(container, item, fallbackLabel) {
    const candidates = getThumbnailCandidates(item);
    if (candidates.length === 0) {
      if (fallbackLabel) {
        const lbl = document.createElement('span');
        lbl.className = 'card-thumb-fallback-label';
        lbl.textContent = fallbackLabel;
        container.prepend(lbl);
      }
      return;
    }
    let idx = 0;
    const img = document.createElement('img');
    img.alt = cleanDisplayTitle(item.title, item.audience);
    img.loading = 'lazy';
    const tryNext = () => {
      idx += 1;
      if (idx < candidates.length) {
        img.src = candidates[idx];
      } else {
        img.remove();
        if (fallbackLabel && !container.querySelector('.card-thumb-fallback-label')) {
          const lbl = document.createElement('span');
          lbl.className = 'card-thumb-fallback-label';
          lbl.textContent = fallbackLabel;
          container.prepend(lbl);
        }
      }
    };
    img.addEventListener('error', tryNext);
    img.addEventListener('load', () => {
      if (img.naturalWidth === 120 && img.naturalHeight === 90 && idx < candidates.length - 1) tryNext();
    });
    img.src = candidates[0];
    container.prepend(img);
  }

  function normalizeItem(raw, idx) {
    const mediaType = String(raw.mediaType || 'Long form').trim();
    const youtubeUrl = String(raw.youtubeUrl || '').trim();
    const driveFileId = String(raw.driveFileId || '').trim();
    const ytId = extractYouTubeId(youtubeUrl);
    let downloadUrl = String(raw.downloadUrl || '').trim();
    if (!downloadUrl && driveFileId && !driveFileId.startsWith('sample-')) {
      downloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveFileId)}`;
    }
    const rawAudience = String(raw.audience || '').trim().toUpperCase();
    const rawTier = String(raw.tier || '').trim();
    const rawStatus = String(raw.status || '').trim();
    return {
      id: String(raw.id || `ITEM-${idx + 1}`),
      driveFileId,
      audience: rawAudience === 'B2C' ? 'B2C' : 'B2B',
      tier: rawTier === '참고' ? '참고' : '추천',
      status: rawStatus,
      title: String(raw.title || '제목 없음').trim(),
      description: String(raw.description || '').trim(),
      mediaType,
      solutionList: parseSolutions(raw.solutions),
      isFeatured: parseBoolean(raw.isFeatured),
      youtubeUrl,
      youtubeId: ytId,
      downloadUrl,
      thumbnailUrl: String(raw.thumbnailUrl || '').trim(),
      createdAt: String(raw.createdAt || '')
    };
  }

  function getIdSet(key) {
    try {
      const arr = JSON.parse(localStorage.getItem(key) || '[]');
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  function saveIdSet(key, set) {
    try { localStorage.setItem(key, JSON.stringify([...set])); } catch {}
  }

  function isFav(id) { return getIdSet(STORAGE_KEYS.FAVORITE_IDS).has(id); }
  function isHelpful(id) { return getIdSet(STORAGE_KEYS.HELPFUL_IDS).has(id); }

  function toggleFav(item) {
    if (!item) return;
    const set = getIdSet(STORAGE_KEYS.FAVORITE_IDS);
    if (set.has(item.id)) {
      set.delete(item.id);
      showToast('즐겨찾기에서 해제했습니다.');
    } else {
      set.add(item.id);
      showToast('★ 즐겨찾기에 저장했습니다.');
    }
    saveIdSet(STORAGE_KEYS.FAVORITE_IDS, set);
    renderAll();
    if (state.activeItem && state.activeItem.id === item.id) syncModalActionStates(item);
  }

  function markHelpful(item) {
    if (!item) return;
    const set = getIdSet(STORAGE_KEYS.HELPFUL_IDS);
    if (!set.has(item.id)) {
      set.add(item.id);
      saveIdSet(STORAGE_KEYS.HELPFUL_IDS, set);
      sendAccessLog('helpful', item);
      showToast('도움돼요 피드백이 기록되었습니다.');
    } else {
      showToast('이미 도움돼요를 누르신 자료입니다.');
    }
    syncModalActionStates(item);
  }

  function sendAccessLog(logAction, item) {
    const apiUrl = getSheetsApiUrl();
    if (!apiUrl || !state.userId) return;
    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'log',
        userId: state.userId,
        logAction,
        itemId: item ? item.id : '',
        itemTitle: item ? item.title : '',
        mediaType: item ? item.mediaType : '',
        solutions: item ? item.solutionList.join(', ') : '',
        userAgent: navigator.userAgent || ''
      }),
      keepalive: true
    }).catch(() => {});
  }

  // Auth Gate
  function updateUserUi() {
    if (els.btnUserId) els.btnUserId.textContent = state.userId || '아이디 등록';
  }

  function openUserIdModal(allowDismiss) {
    els.inputUserId.value = state.userId || '';
    els.userIdError.hidden = true;
    els.userIdModalClose.hidden = !allowDismiss;
    els.userIdModal.dataset.dismissible = allowDismiss ? 'true' : 'false';
    els.userIdModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => els.inputUserId.focus(), 50);
  }

  function closeUserIdModal() {
    if (els.userIdModal.dataset.dismissible !== 'true' && !state.userId) return;
    els.userIdModal.classList.remove('open');
    document.body.style.overflow = '';
  }

  async function verifyEmployeeId(uid) {
    const apiUrl = getSheetsApiUrl();
    if (!apiUrl) return { ok: true };
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'verify_user', userId: uid })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.status === 'ok' ? { ok: true } : { ok: false, message: data.message || '사내 아이디 확인에 실패했습니다.' };
  }

  function unlockHub(uid, logView) {
    state.userId = uid;
    localStorage.setItem(STORAGE_KEYS.USER_ID, uid);
    updateUserUi();
    closeUserIdModal();
    els.mainContent.hidden = false;
    loadData();
    if (logView) sendAccessLog('view', null);
  }

  async function initUserIdentity() {
    const params = new URLSearchParams(window.location.search);
    const resolved = (params.get('uid') || localStorage.getItem(STORAGE_KEYS.USER_ID) || '').trim();
    if (resolved) {
      try {
        const check = await verifyEmployeeId(resolved);
        if (check.ok) {
          unlockHub(resolved, true);
          return;
        }
        localStorage.removeItem(STORAGE_KEYS.USER_ID);
        updateUserUi();
        openUserIdModal(false);
        els.userIdError.textContent = check.message;
        els.userIdError.hidden = false;
        return;
      } catch {
        unlockHub(resolved, true);
        return;
      }
    }
    updateUserUi();
    openUserIdModal(false);
  }

  async function loadData() {
    const apiUrl = getSheetsApiUrl();
    let hasCached = false;

    try {
      const cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.CACHE_ITEMS) || 'null');
      if (Array.isArray(cached) && cached.length > 0) {
        state.items = cached.map(normalizeItem);
        hasCached = true;
        applyUrlParamsOnce();
        renderAll();
      }
    } catch {}

    if (apiUrl) {
      try {
        const res = await fetch(apiUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        const rows = Array.isArray(payload) ? payload : payload.items || payload.data || [];
        try { localStorage.setItem(STORAGE_KEYS.CACHE_ITEMS, JSON.stringify(rows)); } catch {}
        state.items = rows.map(normalizeItem);
        els.statusDot.classList.remove('is-amber');
        els.statusText.textContent = `실시간 시트 연동 (${state.items.filter(isItemVisible).length}건)`;
        applyUrlParamsOnce();
        renderAll();
        return;
      } catch (err) {
        console.warn('Google Sheets API 호출 실패:', err);
        if (hasCached) {
          els.statusDot.classList.add('is-amber');
          els.statusText.textContent = `오프라인 캐시 (${state.items.filter(isItemVisible).length}건)`;
          return;
        }
      }
    }

    try {
      const res = await fetch('../backup_data.json', { cache: 'no-store' });
      const rows = await res.json();
      state.items = (Array.isArray(rows) ? rows : []).map(normalizeItem);
      els.statusDot.classList.add('is-amber');
      els.statusText.textContent = `백업 데이터 (${state.items.filter(isItemVisible).length}건)`;
    } catch {
      state.items = [];
      els.statusDot.classList.add('is-amber');
      els.statusText.textContent = '연결 데이터 없음';
    }
    applyUrlParamsOnce();
    renderAll();
  }

  function applyUrlParamsOnce() {
    if (state.didApplyUrlParams || state.items.length === 0) return;
    state.didApplyUrlParams = true;
    const params = new URLSearchParams(window.location.search);
    const aud = (params.get('audience') || '').toUpperCase();
    if (aud === 'B2C' || aud === 'B2B') state.audience = aud;
    const q = params.get('q');
    if (q) {
      state.query = q;
      els.searchInput.value = q;
      els.searchClear.classList.add('visible');
      els.searchInput.parentElement.classList.add('has-value');
    }
    const itemId = params.get('item');
    if (itemId) {
      const target = state.items.find((it) => it.id === itemId);
      if (target) {
        state.audience = target.audience;
        setTimeout(() => openModal(target), 80);
      }
    }
  }

  // Filtering
  function isItemVisible(item) {
    return item.status !== '숨김' && item.status !== '보류';
  }

  function getAudienceItems(aud = state.audience) {
    return state.items.filter((it) => it.audience === aud && isItemVisible(it));
  }

  function getTopics() {
    return state.audience === 'B2C' ? B2C_TOPICS : B2B_TOPICS;
  }

  function matchesTopic(item, topicId) {
    if (!topicId || topicId === '전체') return true;
    const t = getTopics().find((x) => x.id === topicId);
    if (!t) return true;
    const hay = `${item.title}`.toLowerCase();
    return t.keywords.some((kw) => hay.includes(kw));
  }

  function getFilteredItems(audienceItems) {
    const q = state.query.trim().toLowerCase();
    let list = audienceItems.filter((it) => {
      if (state.quickView === 'featured' && !it.isFeatured) return false;
      if (state.quickView === 'shorts' && it.mediaType !== 'Short form') return false;
      if (state.quickView === 'fav' && !isFav(it.id)) return false;
      if (state.solution !== 'all' && !it.solutionList.includes(state.solution)) return false;
      if (state.format !== 'all' && it.mediaType !== state.format) return false;
      if (state.tier !== 'all' && it.tier !== state.tier) return false;
      if (!matchesTopic(it, state.topic)) return false;
      if (q) {
        const hay = `${it.title} ${it.description} ${it.solutionList.join(' ')} ${it.mediaType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === 'latest') {
      list = [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } else if (state.sort === 'title') {
      list = [...list].sort((a, b) => cleanDisplayTitle(a.title, a.audience).localeCompare(cleanDisplayTitle(b.title, b.audience), 'ko'));
    } else if (state.sort === 'short_first') {
      list = [...list].sort((a, b) => (a.mediaType === 'Short form' ? 0 : 1) - (b.mediaType === 'Short form' ? 0 : 1));
    } else {
      list = [...list].sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return (a.tier === '추천' ? 0 : 1) - (b.tier === '추천' ? 0 : 1);
      });
    }
    return list;
  }

  function buildPitch(item, tone = state.tone) {
    const solLabel = item.solutionList[0] ? formatSolutionLabel(item.solutionList[0]) : '메가젠 솔루션';
    const title = cleanDisplayTitle(item.title, item.audience);
    let intro = `원장님, 안녕하세요! 메가젠임플란트입니다.\n${solLabel} 관련하여 진료에 참고하실 만한 핵심 자료 공유드립니다.`;
    let closing = '보시고 궁금하신 점이나 데모·추가 자료가 필요하시면 언제든 편하게 말씀해 주세요!';

    if (item.audience === 'B2C') {
      if (tone === 'b2c_patient') {
        intro = '안녕하세요, OO치과입니다.\n상담받으신 치료 과정에 대해 이해하기 쉽게 정리된 안내 자료를 보내드립니다.';
        closing = '보시고 궁금하신 점이 있으시면 언제든 편하게 치과로 문의해 주세요!';
      } else if (tone === 'b2c_waiting') {
        intro = '원장님·실장님, 안녕하세요! 메가젠임플란트입니다.\n치과 대기실 TV·DID나 원내 게시용으로 바로 활용하실 수 있는 환자용(B2C) 자료 공유드립니다.';
        closing = '원본 파일 다운로드나 추가 환자 안내 자료가 필요하시면 언제든 말씀해 주세요!';
      } else {
        intro = '원장님·실장님, 안녕하세요! 메가젠임플란트입니다.\n환자 상담 시 이해를 돕고 동의율을 높이는 데 활용하실 수 있는 환자용(B2C) 안내 자료입니다.';
        closing = '체어사이드 상담이나 환자 카톡 안내용으로 편하게 활용해 보세요!';
      }
    } else if (tone === 'formal') {
      intro = `안녕하십니까, 원장님. 메가젠임플란트 담당자입니다.\n진료에 실질적인 도움이 될 만한 ${solLabel} 공식 자료를 정리해 전달드립니다.`;
      closing = '관련하여 추가 임상 자료나 원내 방문 데모가 필요하시면 언제든 편하게 연락 부탁드립니다. 감사합니다.';
    } else if (tone === 'followup') {
      intro = `원장님, 안녕하세요! 메가젠임플란트입니다.\n지난번 말씀 나누셨던 ${solLabel} 관련 핵심 영상 다시 한번 정리해 보내드립니다.`;
      closing = '시간 되실 때 가볍게 확인해 보시고, 다음 방문 때 자세히 안내드리겠습니다!';
    }

    const parts = [intro, `[${title}]`];
    const cleanDesc = getCleanDescription(item);
    if (item.audience === 'B2C' && tone === 'b2c_patient') {
      const safeDesc = sanitizePatientDescription(cleanDesc);
      parts.push(safeDesc || '치료 과정과 관리 방법을 쉽고 편하게 이해하실 수 있도록 정리한 안내 자료입니다.');
    } else if (cleanDesc) {
      parts.push(cleanDesc);
    }
    if (item.youtubeUrl) parts.push(`▶ 영상 바로 보기: ${item.youtubeUrl}`);
    if (item.downloadUrl && !(item.audience === 'B2C' && tone === 'b2c_patient')) {
      parts.push(`▶ 원본 자료 다운로드: ${item.downloadUrl}`);
    }
    parts.push(closing);
    return parts.join('\n\n');
  }

  async function copyText(text, msg, logItem) {
    if (logItem) sendAccessLog('copy', logItem);
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(msg);
    }
  }

  // Sidebar Rendering
  function makeSideItem({ label, count, dotColor, active, onClick }) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `side-item${active ? ' active' : ''}`;

    const left = document.createElement('span');
    left.className = 'side-item-left';
    if (dotColor) {
      const dot = document.createElement('span');
      dot.className = 'side-dot';
      dot.style.background = dotColor;
      left.appendChild(dot);
    }
    const text = document.createElement('span');
    text.className = 'side-item-text';
    text.textContent = label;
    left.appendChild(text);

    const cnt = document.createElement('span');
    cnt.className = 'side-count';
    cnt.textContent = String(count);

    btn.append(left, cnt);
    btn.addEventListener('click', () => {
      onClick();
      closeDrawer();
    });
    li.appendChild(btn);
    return li;
  }

  function renderSidebar(audienceItems) {
    const b2bItems = getAudienceItems('B2B');
    const b2cItems = getAudienceItems('B2C');
    els.countB2B.textContent = String(b2bItems.length);
    els.countB2C.textContent = String(b2cItems.length);

    const isB2C = state.audience === 'B2C';
    els.navB2B.classList.toggle('active', !isB2C);
    els.navB2B.setAttribute('aria-selected', !isB2C ? 'true' : 'false');
    els.navB2C.classList.toggle('active', isB2C);
    els.navB2C.setAttribute('aria-selected', isB2C ? 'true' : 'false');
    els.mAudB2B.classList.toggle('active', !isB2C);
    els.mAudB2B.setAttribute('aria-selected', !isB2C ? 'true' : 'false');
    els.mAudB2C.classList.toggle('active', isB2C);
    els.mAudB2C.setAttribute('aria-selected', isB2C ? 'true' : 'false');

    // Quick views
    els.quickViews.innerHTML = '';
    const featuredCnt = audienceItems.filter((it) => it.isFeatured).length;
    const shortsCnt = audienceItems.filter((it) => it.mediaType === 'Short form').length;
    const favCnt = audienceItems.filter((it) => isFav(it.id)).length;

    els.quickViews.appendChild(makeSideItem({
      label: '전체 자료',
      count: audienceItems.length,
      active: state.quickView === 'all' && state.solution === 'all' && (!isB2C || state.topic === '전체') && state.format === 'all',
      onClick: () => resetFilters()
    }));
    if (featuredCnt > 0) {
      els.quickViews.appendChild(makeSideItem({
        label: '추천 자료',
        count: featuredCnt,
        dotColor: '#0066b3',
        active: state.quickView === 'featured',
        onClick: () => { state.quickView = 'featured'; state.solution = 'all'; state.topic = '전체'; state.visibleCount = PAGE_SIZE; renderAll(); }
      }));
    }
    if (shortsCnt > 0) {
      els.quickViews.appendChild(makeSideItem({
        label: '1분 숏폼',
        count: shortsCnt,
        dotColor: '#7c3aed',
        active: state.quickView === 'shorts',
        onClick: () => { state.quickView = 'shorts'; state.solution = 'all'; state.topic = '전체'; state.format = 'all'; state.visibleCount = PAGE_SIZE; renderAll(); }
      }));
    }
    els.quickViews.appendChild(makeSideItem({
      label: '내 즐겨찾기',
      count: favCnt,
      dotColor: '#d97706',
      active: state.quickView === 'fav',
      onClick: () => { state.quickView = 'fav'; state.solution = 'all'; state.topic = '전체'; state.visibleCount = PAGE_SIZE; renderAll(); }
    }));

    // Categories
    els.categoryList.innerHTML = '';
    if (isB2C) {
      els.categoryGroupLabel.textContent = '상황별 분류';
      B2C_TOPICS.forEach((t) => {
        if (t.id === '전체') return;
        const cnt = audienceItems.filter((it) => matchesTopic(it, t.id)).length;
        if (cnt === 0) return;
        els.categoryList.appendChild(makeSideItem({
          label: t.label,
          count: cnt,
          dotColor: t.color || '#0f766e',
          active: state.topic === t.id && state.quickView === 'all',
          onClick: () => { state.quickView = 'all'; state.solution = 'all'; state.topic = t.id; state.visibleCount = PAGE_SIZE; renderAll(); }
        }));
      });
    } else {
      els.categoryGroupLabel.textContent = '솔루션';
      SOLUTIONS_META.forEach((s) => {
        const cnt = audienceItems.filter((it) => it.solutionList.includes(s.id)).length;
        if (cnt === 0) return;
        els.categoryList.appendChild(makeSideItem({
          label: s.label,
          count: cnt,
          dotColor: s.color,
          active: state.solution === s.id,
          onClick: () => { state.quickView = 'all'; state.solution = s.id; state.topic = '전체'; state.visibleCount = PAGE_SIZE; renderAll(); }
        }));
      });
    }

    // Format filter (scoped to current solution/topic/tier/search/quickView excluding format itself)
    const q = state.query.trim().toLowerCase();
    const formatBasePool = audienceItems.filter((it) => {
      if (state.quickView === 'featured' && !it.isFeatured) return false;
      if (state.quickView === 'fav' && !isFav(it.id)) return false;
      if (state.solution !== 'all' && !it.solutionList.includes(state.solution)) return false;
      if (state.tier !== 'all' && it.tier !== state.tier) return false;
      if (!matchesTopic(it, state.topic)) return false;
      if (q) {
        const hay = `${it.title} ${it.description} ${it.solutionList.join(' ')} ${it.mediaType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    els.formatList.innerHTML = '';
    FORMAT_META.forEach((f) => {
      const cnt = f.id === 'all'
        ? formatBasePool.length
        : formatBasePool.filter((it) => it.mediaType === f.id).length;
      if (f.id !== 'all' && cnt === 0) return;
      const isFmtActive = state.quickView === 'shorts'
        ? f.id === 'Short form'
        : state.format === f.id;
      els.formatList.appendChild(makeSideItem({
        label: f.label,
        count: cnt,
        active: isFmtActive,
        onClick: () => { state.quickView = 'all'; state.format = f.id; state.visibleCount = PAGE_SIZE; renderAll(); }
      }));
    });
  }

  // Media Cards & List Rows
  function getItemMetaInfo(item) {
    const primarySol = item.solutionList[0] || '';
    const b2cCat = item.audience === 'B2C' && !primarySol ? getB2CCategory(item) : null;
    return {
      label: b2cCat ? b2cCat.label : (primarySol ? formatSolutionLabel(primarySol) : 'MEGAGEN'),
      color: b2cCat ? b2cCat.color : getSolutionColor(primarySol),
      isPrint: item.mediaType === 'Print Collateral',
      formatLabel: item.mediaType === 'Short form' ? 'Shorts' : (item.mediaType === 'Print Collateral' ? 'PDF' : 'Long form')
    };
  }

  function createGridCard(item) {
    const meta = getItemMetaInfo(item);
    const card = document.createElement('article');
    card.className = 'media-card';

    const thumb = document.createElement('div');
    thumb.className = `card-thumb${meta.isPrint ? ' is-print' : ''}`;
    thumb.addEventListener('click', () => openModal(item));

    const badges = document.createElement('div');
    badges.className = 'card-badges';
    const fmt = document.createElement('span');
    fmt.className = 'badge-pill';
    fmt.textContent = meta.formatLabel;
    badges.appendChild(fmt);
    if (item.isFeatured) {
      const feat = document.createElement('span');
      feat.className = 'badge-pill is-featured';
      feat.textContent = '추천';
      badges.appendChild(feat);
    }
    thumb.appendChild(badges);

    const play = document.createElement('span');
    play.className = 'card-play-overlay';
    play.setAttribute('aria-hidden', 'true');
    play.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>';
    thumb.appendChild(play);

    const displayTitle = cleanDisplayTitle(item.title, item.audience);
    attachThumbWithFallback(thumb, item, displayTitle);

    if (meta.isPrint) {
      const tag = document.createElement('span');
      tag.className = 'pdf-cover-tag';
      tag.textContent = getPdfCoverTag(displayTitle);
      thumb.appendChild(tag);
    }

    const body = document.createElement('div');
    body.className = 'card-body';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'card-eyebrow';
    eyebrow.style.color = meta.color;
    const dot = document.createElement('span');
    dot.className = 'eyebrow-dot';
    dot.style.background = meta.color;
    eyebrow.append(dot, document.createTextNode(meta.label));

    const title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = displayTitle;
    title.addEventListener('click', () => openModal(item));

    const summary = document.createElement('p');
    summary.className = 'card-summary';
    summary.textContent = firstSummaryLine(getCleanDescription(item));

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const left = document.createElement('div');
    left.className = 'card-actions-left';
    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'btn card-primary sm';
    viewBtn.textContent = meta.isPrint ? '자료 보기' : '영상 재생';
    viewBtn.addEventListener('click', () => openModal(item));

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn card-secondary sm';
    copyBtn.textContent = '멘트 복사';
    copyBtn.addEventListener('click', () => openPitchModal(item));
    left.append(viewBtn, copyBtn);

    const faved = isFav(item.id);
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = `icon-btn${faved ? ' fav-active' : ''}`;
    favBtn.setAttribute('aria-label', faved ? '즐겨찾기 해제' : '즐겨찾기 추가');
    favBtn.innerHTML = starIconSvg(faved);
    favBtn.addEventListener('click', () => toggleFav(item));

    actions.append(left, favBtn);
    body.append(eyebrow, title, summary, actions);
    card.append(thumb, body);
    return card;
  }

  function createListRow(item) {
    const meta = getItemMetaInfo(item);
    const row = document.createElement('article');
    row.className = 'media-row';

    const thumb = document.createElement('div');
    thumb.className = `row-thumb${meta.isPrint ? ' is-print' : ''}`;
    thumb.addEventListener('click', () => openModal(item));
    attachThumbWithFallback(thumb, item, meta.formatLabel);

    const main = document.createElement('div');
    main.className = 'row-main';

    const displayTitle = cleanDisplayTitle(item.title, item.audience);
    const metaRow = document.createElement('div');
    metaRow.className = 'row-meta';
    const catSpan = document.createElement('span');
    catSpan.style.color = meta.color;
    catSpan.textContent = meta.label;
    const fmtSpan = document.createElement('span');
    fmtSpan.className = 'row-format';
    fmtSpan.textContent = meta.formatLabel;
    metaRow.append(catSpan, fmtSpan);
    if (item.isFeatured) {
      const featSpan = document.createElement('span');
      featSpan.className = 'row-featured';
      featSpan.textContent = '추천';
      metaRow.appendChild(featSpan);
    }

    const title = document.createElement('h3');
    title.className = 'row-title';
    title.textContent = displayTitle;
    title.addEventListener('click', () => openModal(item));

    const summary = document.createElement('p');
    summary.className = 'row-summary';
    summary.textContent = firstSummaryLine(getCleanDescription(item));

    main.append(metaRow, title, summary);

    const actions = document.createElement('div');
    actions.className = 'row-actions';
    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'btn card-primary sm';
    viewBtn.textContent = meta.isPrint ? '자료 보기' : '재생';
    viewBtn.addEventListener('click', () => openModal(item));

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn card-secondary sm';
    copyBtn.textContent = '멘트 복사';
    copyBtn.addEventListener('click', () => openPitchModal(item));

    const faved = isFav(item.id);
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = `icon-btn${faved ? ' fav-active' : ''}`;
    favBtn.setAttribute('aria-label', faved ? '즐겨찾기 해제' : '즐겨찾기 추가');
    favBtn.innerHTML = starIconSvg(faved);
    favBtn.addEventListener('click', () => toggleFav(item));

    actions.append(viewBtn, copyBtn, favBtn);
    row.append(thumb, main, actions);
    return row;
  }

  function renderMain(audienceItems) {
    const isB2CEmpty = state.audience === 'B2C' && audienceItems.length === 0;
    els.tierSelect.hidden = state.audience === 'B2C';
    els.b2cEmptyView.hidden = !isB2CEmpty;
    els.topicChips.hidden = isB2CEmpty;
    els.catalogContainer.hidden = isB2CEmpty;
    if (isB2CEmpty) {
      els.viewTitle.textContent = '환자·대기실용 (B2C)';
      els.viewCount.textContent = '0건';
      els.viewSub.textContent = '대기실 TV 재생과 환자 상담 설명용 자료를 준비 중입니다.';
      els.loadMoreWrap.hidden = true;
      els.btnResetFilters.hidden = true;
      return;
    }

    // Topic chips computed against current base pool (excluding topic)
    const q = state.query.trim().toLowerCase();
    const basePool = audienceItems.filter((it) => {
      if (state.quickView === 'featured' && !it.isFeatured) return false;
      if (state.quickView === 'shorts' && it.mediaType !== 'Short form') return false;
      if (state.quickView === 'fav' && !isFav(it.id)) return false;
      if (state.solution !== 'all' && !it.solutionList.includes(state.solution)) return false;
      if (state.format !== 'all' && it.mediaType !== state.format) return false;
      if (state.tier !== 'all' && it.tier !== state.tier) return false;
      if (q) {
        const hay = `${it.title} ${it.description} ${it.solutionList.join(' ')} ${it.mediaType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    els.topicChips.innerHTML = '';
    getTopics().forEach((t) => {
      const cnt = t.id === '전체' ? basePool.length : basePool.filter((it) => matchesTopic(it, t.id)).length;
      if (t.id !== '전체' && cnt === 0) return;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `chip${state.topic === t.id ? ' active' : ''}`;
      chip.textContent = t.id === '전체' ? `전체 ${cnt}` : `${t.label} ${cnt}`;
      chip.addEventListener('click', () => {
        state.topic = t.id;
        state.visibleCount = PAGE_SIZE;
        renderAll();
      });
      els.topicChips.appendChild(chip);
    });

    const list = getFilteredItems(audienceItems);

    // Context Title
    const titleText = state.quickView === 'fav'
      ? '내 즐겨찾기'
      : state.quickView === 'featured'
        ? '추천 자료'
        : state.quickView === 'shorts'
          ? '1분 핵심 숏폼'
          : q
            ? `‘${state.query.trim()}’ 검색 결과`
            : state.solution !== 'all'
              ? formatSolutionLabel(state.solution)
              : state.topic !== '전체'
                ? (getTopics().find((t) => t.id === state.topic)?.label || state.topic)
                : state.format !== 'all'
                  ? (FORMAT_META.find((f) => f.id === state.format)?.label || state.format)
                  : (state.audience === 'B2C' ? '환자·대기실용 자료' : '전체 자료');

    els.viewTitle.textContent = titleText;
    els.viewCount.textContent = `${list.length}건`;
    els.viewSub.textContent = state.audience === 'B2C'
      ? '대기실 TV 재생과 환자 상담·카톡 안내에 바로 쓰는 자료입니다.'
      : '원장님 상담에 바로 쓰는 핵심 영상과 영업 가이드를 빠르게 찾아 공유하세요.';

    const hasFilter = state.quickView !== 'all' || state.solution !== 'all' || state.format !== 'all' || state.tier !== 'all' || state.topic !== '전체' || Boolean(q);
    els.btnResetFilters.hidden = !hasFilter;

    // View mode toggle
    const isList = state.viewMode === 'list';
    els.viewGrid.classList.toggle('active', !isList);
    els.viewGrid.setAttribute('aria-pressed', !isList ? 'true' : 'false');
    els.viewList.classList.toggle('active', isList);
    els.viewList.setAttribute('aria-pressed', isList ? 'true' : 'false');
    els.catalogContainer.className = isList ? 'media-list' : 'media-grid';
    els.catalogContainer.innerHTML = '';

    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = '<h3>조건에 맞는 자료가 없습니다</h3><p>검색어나 필터를 초기화해 전체 자료를 확인해 보세요.</p>';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn primary sm';
      btn.textContent = '필터 초기화';
      btn.addEventListener('click', resetFilters);
      empty.appendChild(btn);
      els.catalogContainer.appendChild(empty);
      els.loadMoreWrap.hidden = true;
      return;
    }

    const visible = list.slice(0, state.visibleCount);
    visible.forEach((it) => {
      els.catalogContainer.appendChild(isList ? createListRow(it) : createGridCard(it));
    });

    const hasMore = visible.length < list.length;
    els.loadMoreWrap.hidden = !hasMore;
    if (hasMore) {
      els.btnLoadMore.textContent = `더 보기 (${visible.length} / ${list.length}건)`;
    }
  }

  function renderAll() {
    const audienceItems = getAudienceItems();
    renderSidebar(audienceItems);
    renderMain(audienceItems);
  }

  function resetFilters() {
    state.quickView = 'all';
    state.solution = 'all';
    state.format = 'all';
    state.tier = 'all';
    if (els.tierSelect) els.tierSelect.value = 'all';
    state.topic = '전체';
    state.query = '';
    els.searchInput.value = '';
    els.searchClear.classList.remove('visible');
    els.searchInput.parentElement.classList.remove('has-value');
    state.visibleCount = PAGE_SIZE;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function switchAudience(aud) {
    if (state.audience === aud) return;
    state.audience = aud;
    state.quickView = 'all';
    state.solution = 'all';
    state.format = 'all';
    state.tier = 'all';
    if (els.tierSelect) els.tierSelect.value = 'all';
    state.topic = '전체';
    state.visibleCount = PAGE_SIZE;
    closeDrawer();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setViewMode(mode) {
    state.viewMode = mode === 'list' ? 'list' : 'grid';
    try { localStorage.setItem(STORAGE_KEYS.VIEW_MODE, state.viewMode); } catch {}
    renderAll();
  }

  // Mobile Drawer
  function openDrawer() {
    els.sidebar.classList.add('is-open');
    els.drawerBackdrop.hidden = false;
    els.btnDrawerOpen.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    els.sidebar.classList.remove('is-open');
    els.drawerBackdrop.hidden = true;
    els.btnDrawerOpen.setAttribute('aria-expanded', 'false');
    if (!els.detailModal.classList.contains('open') && !els.pitchModal.classList.contains('open') && !els.feedbackModal.classList.contains('open') && !els.userIdModal.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  // Modals
  function syncModalActionStates(item) {
    const faved = isFav(item.id);
    els.modalFavBtn.textContent = faved ? '★ 즐겨찾기됨' : '☆ 즐겨찾기';
    const helped = isHelpful(item.id);
    els.modalHelpfulBtn.textContent = helped ? '도움됨 ✓' : '도움돼요';
  }

  function renderPitchTabsInto(container, item, textarea) {
    if (!container) return;
    const tones = item.audience === 'B2C'
      ? [
          { id: 'b2c_clinic', label: '치과 전달용' },
          { id: 'b2c_patient', label: '환자 카톡용' },
          { id: 'b2c_waiting', label: '대기실 TV용' }
        ]
      : [
          { id: 'casual', label: '간결한 카톡용' },
          { id: 'formal', label: '정중한 첫 안내용' },
          { id: 'followup', label: '후속 팔로업용' }
        ];
    if (!tones.some((t) => t.id === state.tone)) state.tone = tones[0].id;
    container.innerHTML = '';
    tones.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = `pitch-tab${state.tone === t.id ? ' active' : ''}`;
      btn.setAttribute('aria-selected', state.tone === t.id ? 'true' : 'false');
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        state.tone = t.id;
        renderPitchTabsInto(container, item, textarea);
        if (textarea) textarea.value = buildPitch(item, state.tone);
      });
      container.appendChild(btn);
    });
  }

  function openPitchModal(item) {
    if (!item) return;
    state.activePitchItem = item;
    state.tone = item.audience === 'B2C' ? 'b2c_clinic' : 'casual';
    els.pitchModalTitle.textContent = cleanDisplayTitle(item.title, item.audience);
    renderPitchTabsInto(els.pitchModalTabs, item, els.pitchModalTextarea);
    els.pitchModalTextarea.value = buildPitch(item, state.tone);
    els.pitchModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => els.pitchModalTextarea.focus(), 50);
  }

  function closePitchModal() {
    els.pitchModal.classList.remove('open');
    state.activePitchItem = null;
    if (!els.detailModal.classList.contains('open')) document.body.style.overflow = '';
  }

  function openModal(item) {
    if (!item) return;
    state.activeItem = item;
    state.tone = item.audience === 'B2C' ? 'b2c_clinic' : 'casual';
    const isPrint = item.mediaType === 'Print Collateral';
    const meta = getItemMetaInfo(item);
    els.modalEyebrow.textContent = `${meta.label} · ${item.mediaType}`;
    els.modalTitle.textContent = cleanDisplayTitle(item.title, item.audience);
    const detailSheet = els.detailModal.querySelector('.modal-sheet');
    if (detailSheet) detailSheet.classList.toggle('is-print', isPrint);
    els.modalStage.classList.toggle('is-short', item.mediaType === 'Short form');
    els.modalStage.classList.toggle('is-print', isPrint);

    if (item.youtubeId) {
      els.modalIframe.src = `https://www.youtube.com/embed/${item.youtubeId}?rel=0&modestbranding=1`;
      els.modalOpenYt.hidden = !item.youtubeUrl;
      els.modalOpenYt.textContent = '유튜브 열기';
      if (item.youtubeUrl) els.modalOpenYt.href = item.youtubeUrl;
    } else if (isPrint && item.driveFileId && !item.driveFileId.startsWith('sample-')) {
      els.modalIframe.src = `https://drive.google.com/file/d/${encodeURIComponent(item.driveFileId)}/preview`;
      els.modalOpenYt.hidden = false;
      els.modalOpenYt.textContent = '새 창에서 크게 보기';
      els.modalOpenYt.href = `https://drive.google.com/file/d/${encodeURIComponent(item.driveFileId)}/view`;
    } else {
      els.modalIframe.src = '';
      els.modalOpenYt.hidden = true;
    }

    els.modalDownload.hidden = !item.downloadUrl;
    if (item.downloadUrl) els.modalDownload.href = item.downloadUrl;

    els.modalPoints.innerHTML = '';
    splitPoints(getCleanDescription(item)).forEach((pt, i) => {
      const li = document.createElement('li');
      li.dataset.num = `${i + 1}.`;
      li.textContent = pt;
      els.modalPoints.appendChild(li);
    });

    renderPitchTabsInto(els.pitchTabs, item, els.pitchTextarea);
    els.pitchTextarea.value = buildPitch(item, state.tone);
    syncModalActionStates(item);
    els.detailModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    sendAccessLog('play', item);
  }

  function closeModal() {
    els.detailModal.classList.remove('open');
    const detailSheet = els.detailModal.querySelector('.modal-sheet');
    if (detailSheet) detailSheet.classList.remove('is-print');
    els.modalStage.classList.remove('is-print');
    els.modalIframe.src = '';
    state.activeItem = null;
    document.body.style.overflow = '';
  }

  function openFeedbackModal() {
    closeDrawer();
    els.feedbackMessage.value = '';
    els.feedbackModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => els.feedbackMessage.focus(), 50);
  }

  function closeFeedbackModal() {
    els.feedbackModal.classList.remove('open');
    document.body.style.overflow = '';
  }

  function bindEvents() {
    els.btnBrandHome.addEventListener('click', () => { resetFilters(); closeDrawer(); });
    els.btnMobileBrand.addEventListener('click', resetFilters);
    els.btnDrawerOpen.addEventListener('click', openDrawer);
    els.btnDrawerClose.addEventListener('click', closeDrawer);
    els.drawerBackdrop.addEventListener('click', closeDrawer);

    els.navB2B.addEventListener('click', () => switchAudience('B2B'));
    els.navB2C.addEventListener('click', () => switchAudience('B2C'));
    els.mAudB2B.addEventListener('click', () => switchAudience('B2B'));
    els.mAudB2C.addEventListener('click', () => switchAudience('B2C'));

    els.btnB2cGoB2b.addEventListener('click', () => switchAudience('B2B'));
    els.btnB2cRequest.addEventListener('click', openFeedbackModal);
    els.btnResetFilters.addEventListener('click', resetFilters);

    els.viewGrid.addEventListener('click', () => setViewMode('grid'));
    els.viewList.addEventListener('click', () => setViewMode('list'));

    els.searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      const hasVal = state.query.length > 0;
      els.searchClear.classList.toggle('visible', hasVal);
      els.searchInput.parentElement.classList.toggle('has-value', hasVal);
      state.visibleCount = PAGE_SIZE;
      renderAll();
    });

    els.searchClear.addEventListener('click', () => {
      state.query = '';
      els.searchInput.value = '';
      els.searchClear.classList.remove('visible');
      els.searchInput.parentElement.classList.remove('has-value');
      state.visibleCount = PAGE_SIZE;
      renderAll();
      els.searchInput.focus();
    });

    els.tierSelect.addEventListener('change', (e) => {
      state.tier = e.target.value;
      state.visibleCount = PAGE_SIZE;
      renderAll();
    });

    els.sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      state.visibleCount = PAGE_SIZE;
      renderAll();
    });

    els.btnLoadMore.addEventListener('click', () => {
      state.visibleCount += PAGE_SIZE;
      renderMain(getAudienceItems());
    });

    // Modals
    els.modalClose.addEventListener('click', closeModal);
    els.detailModal.addEventListener('click', (e) => { if (e.target === els.detailModal) closeModal(); });
    els.pitchModalClose.addEventListener('click', closePitchModal);
    els.pitchModalCancel.addEventListener('click', closePitchModal);
    els.pitchModal.addEventListener('click', (e) => { if (e.target === els.pitchModal) closePitchModal(); });
    els.pitchModalConfirm.addEventListener('click', async () => {
      await copyText(els.pitchModalTextarea.value, '영업 멘트를 복사했습니다.', state.activePitchItem);
      closePitchModal();
    });
    els.modalCopyPitch.addEventListener('click', () => copyText(els.pitchTextarea.value, '영업 멘트를 복사했습니다.', state.activeItem));
    els.modalDownload.addEventListener('click', () => { if (state.activeItem) sendAccessLog('download', state.activeItem); });
    els.modalHelpfulBtn.addEventListener('click', () => markHelpful(state.activeItem));
    els.modalFavBtn.addEventListener('click', () => toggleFav(state.activeItem));
    els.modalShareLink.addEventListener('click', () => {
      if (!state.activeItem) return;
      const u = new URL(window.location.href);
      u.search = '';
      u.searchParams.set('item', state.activeItem.id);
      copyText(u.toString(), '허브 공유 링크를 복사했습니다.', null);
    });

    // Auth
    els.btnUserId.addEventListener('click', () => openUserIdModal(true));
    els.userIdModalClose.addEventListener('click', closeUserIdModal);
    els.userIdModal.addEventListener('click', (e) => { if (e.target === els.userIdModal) closeUserIdModal(); });
    els.userIdForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const uid = els.inputUserId.value.trim();
      if (!uid) return;
      els.userIdError.hidden = true;
      els.userIdSubmitBtn.disabled = true;
      els.userIdSubmitBtn.textContent = '확인 중...';
      try {
        const check = await verifyEmployeeId(uid);
        if (!check.ok) {
          els.userIdError.textContent = check.message;
          els.userIdError.hidden = false;
          return;
        }
        const first = !state.userId;
        unlockHub(uid, first);
        showToast(`${uid}님으로 접속되었습니다.`);
      } catch (err) {
        els.userIdError.textContent = `확인 중 오류가 발생했습니다: ${err.message}`;
        els.userIdError.hidden = false;
      } finally {
        els.userIdSubmitBtn.disabled = false;
        els.userIdSubmitBtn.textContent = '확인하고 시작';
      }
    });

    // Feedback
    els.btnFeedback.addEventListener('click', openFeedbackModal);
    els.btnMobileFeedback.addEventListener('click', openFeedbackModal);
    els.feedbackModalClose.addEventListener('click', closeFeedbackModal);
    els.feedbackModalCancel.addEventListener('click', closeFeedbackModal);
    els.feedbackModal.addEventListener('click', (e) => { if (e.target === els.feedbackModal) closeFeedbackModal(); });
    els.feedbackForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const apiUrl = getSheetsApiUrl();
      const msg = els.feedbackMessage.value.trim();
      if (!msg) return;
      els.feedbackSubmitBtn.disabled = true;
      els.feedbackSubmitBtn.textContent = '전송 중...';
      try {
        const res = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'feedback', userId: state.userId, category: els.feedbackCategory.value, message: msg })
        });
        const data = await res.json();
        if (data.status !== 'ok') throw new Error(data.message || '전송 실패');
        closeFeedbackModal();
        showToast('소중한 의견이 시트에 전달되었습니다.');
      } catch (err) {
        showToast(`전송 오류: ${err.message}`);
      } finally {
        els.feedbackSubmitBtn.disabled = false;
        els.feedbackSubmitBtn.textContent = '보내기';
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeFeedbackModal();
        closePitchModal();
        closeModal();
        closeUserIdModal();
        closeDrawer();
      }
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement?.tagName || '').toUpperCase())) {
        if (!els.mainContent.hidden) {
          e.preventDefault();
          els.searchInput.focus();
        }
      }
    });
  }

  bindEvents();
  initUserIdentity();
})();
