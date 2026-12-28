(() => {
  const STORAGE_KEYS = {
    SHEETS_URL: 'megagen_hub_sheets_api_url',
    USER_ID: 'megagen_hub_user_id',
    CACHE_ITEMS: 'megagen_hub_cached_items',
    HELPFUL_IDS: 'megagen_hub_helpful_ids',
    FAVORITE_IDS: 'megagen_hub_favorite_ids'
  };

  const cfg = window.MEGAGEN_CONFIG || {};
  const PAGE_SIZE = 24;

  const CHAPTER_META = [
    { id: 'home', label: '쇼룸 홈', icon: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>' },
    { id: 'Accelerated Loading Solution', label: 'Accelerated', icon: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>' },
    { id: 'Molar Immediate Solution', label: 'Molar Immediate', icon: '<path d="M7 4c-2 0-3 2-3 4.5 0 3 1.5 4.5 2 8.5.3 2 1.2 3 2 3s1.2-1.5 2-4.5c.4-1.5 1.6-1.5 2 0 .8 3 1.2 4.5 2 4.5s1.7-1 2-3c.5-4 2-5.5 2-8.5C20 6 19 4 17 4c-2 0-3 1.2-5 1.2S9 4 7 4z"/>' },
    { id: 'Full Mouth Solution', label: 'Full Mouth', icon: '<path d="M4 12c0-4 3.6-7 8-7s8 3 8 7-3.6 7-8 7-8-3-8-7z"/><path d="M8 12h8"/>' },
    { id: 'Waterlase_Biolase', label: 'Waterlase', icon: '<path d="M12 2.69 6.34 8.35a8 8 0 1 0 11.32 0L12 2.69z"/>' },
    { id: 'ENDO Solution', label: 'ENDO', icon: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9 12h6"/>' },
    { id: 'all', label: '전체 보기', icon: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>' }
  ];

  const B2B_TOPICS = [
    { id: '전체', label: '전체', keywords: [] },
    { id: 'ARi', label: 'ARi', keywords: ['ari'] },
    { id: 'BLUEDIAMOND', label: 'BLUEDIAMOND', keywords: ['bluediamond', 'bd cuff', 'bd에서'] },
    { id: 'AnyRidge', label: 'AnyRidge', keywords: ['anyridge'] },
    { id: 'R2GATE', label: 'R2GATE · 디지털', keywords: ['r2gate', 'r2 ', '디지털'] },
    { id: 'AXA', label: 'AXA · 보철', keywords: ['axa', '보철', 'asc', 'srp', '어버트먼트'] },
    { id: 'Sinus', label: 'Sinus · GBR', keywords: ['mica', 'mila', 'sinus', 'meg-col', 'mega-oss', '상악동', 'gbr'] },
    { id: 'MegGyver', label: 'MegGyver', keywords: ['meggyver', '제거', '파절', '끼임'] },
    { id: 'Plasma', label: '플라즈마 X · 표면', keywords: ['plasma', '플라즈마', 'xpeed', 'clean implant'] },
    { id: 'Aligner', label: '투명교정 · 기타', keywords: ['megaligner', 'r2i3', '투명교정', 'molar immediate', 'st 식립'] }
  ];

  const B2C_TOPICS = [
    { id: '전체', label: '전체', keywords: [] },
    { id: 'waiting', label: '대기실 TV · DID', keywords: ['대기실', 'did', '홍보', '브랜드', '루프', 'tv'] },
    { id: 'consult', label: '체어사이드 상담', keywords: ['상담', '설명', '이해', '과정', '비교'] },
    { id: 'kakao', label: '환자 카톡 발송', keywords: ['카톡', '안내', '발송', '가이드'] },
    { id: 'implant', label: '임플란트 이해', keywords: ['임플란트', '블루다이아몬드', 'ari', '애니릿지', '플라즈마'] },
    { id: 'aligner', label: '투명교정 · 심미', keywords: ['투명교정', '교정', 'megaligner', '심미'] },
    { id: 'aftercare', label: '수술 후 주의사항', keywords: ['주의사항', '관리', '회복', '수술 후', '통증'] }
  ];

  const CURATED_COLLECTIONS = {
    digital: {
      id: 'digital',
      title: '디지털 · 전악 수복 핵심',
      match: (it) => it.solutionList.includes('Full Mouth Solution') || /r2gate|axa|전악|디지털/i.test(it.title)
    },
    implant: {
      id: 'implant',
      title: '임플란트 · 즉시식립 라인업',
      match: (it) => it.solutionList.includes('Molar Immediate Solution') || /ari|bluediamond|anyridge|cuff/i.test(it.title)
    },
    clinical: {
      id: 'clinical',
      title: 'Sinus · GBR · 레이저 실전',
      match: (it) => it.solutionList.includes('Waterlase_Biolase') || /mica|mila|sinus|gbr|meg-col|플라즈마|waterlase/i.test(it.title)
    }
  };

  const state = {
    items: [],
    audience: 'B2B',
    view: 'home', // 'home' | 'explore'
    solution: 'all',
    collection: '', // '' | 'digital' | 'implant' | 'clinical'
    format: 'all', // 'all' | 'Short form' | 'Long form'
    topic: '전체',
    favOnly: false,
    sort: 'default',
    query: '',
    visibleCount: PAGE_SIZE,
    activeItem: null,
    tone: 'casual',
    userId: '',
    didApplyUrlParams: false
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    mainContent: $('main-content'),
    statusDot: $('status-dot'),
    statusText: $('status-text'),
    ribbonAction: $('ribbon-action'),
    brandHome: $('btn-brand-home'),
    navB2B: $('nav-b2b'),
    navB2C: $('nav-b2c'),
    navShorts: $('nav-shorts'),
    navExplore: $('nav-explore'),
    navFav: $('nav-fav'),
    mTabB2B: $('m-tab-b2b'),
    mTabB2C: $('m-tab-b2c'),
    btnFeedback: $('btn-feedback'),
    btnMobileFeedback: $('btn-mobile-feedback'),
    btnUserId: $('btn-user-id'),
    btnMobileMenu: $('btn-mobile-menu'),
    mobileMenu: $('mobile-menu'),
    mNavHome: $('m-nav-home'),
    mNavShorts: $('m-nav-shorts'),
    mNavExplore: $('m-nav-explore'),
    mNavFav: $('m-nav-fav'),
    mNavUid: $('m-nav-uid'),
    topSection: $('top'),
    heroHeading: $('hero-heading'),
    heroSub: $('hero-sub'),
    searchInput: $('search-input'),
    searchClear: $('search-clear'),
    chapterNav: $('chapter-nav'),
    homeView: $('home-view'),
    exploreView: $('explore-view'),
    b2cEmptyView: $('b2c-empty-view'),
    btnB2cGoB2b: $('btn-b2c-go-b2b'),
    btnB2cRequest: $('btn-b2c-request'),
    featuredCount: $('featured-count'),
    featuredTrack: $('featured-track'),
    linkFeaturedAll: $('link-featured-all'),
    carouselPrev: $('carousel-prev'),
    carouselNext: $('carousel-next'),
    shortsRail: $('shorts-rail'),
    linkShortsAll: $('link-shorts-all'),
    shelfSection1: $('shelf-section-1'),
    shelfSection2: $('shelf-section-2'),
    shelfSection3: $('shelf-section-3'),
    shelfTitle1: $('shelf-title-1'),
    shelfTitle2: $('shelf-title-2'),
    shelfTitle3: $('shelf-title-3'),
    shelfLink1: $('shelf-link-1'),
    shelfLink2: $('shelf-link-2'),
    shelfLink3: $('shelf-link-3'),
    shelfGrid1: $('shelf-grid-1'),
    shelfGrid2: $('shelf-grid-2'),
    shelfGrid3: $('shelf-grid-3'),
    browseAllDesc: $('browse-all-desc'),
    btnBrowseAll: $('btn-browse-all'),
    btnBackHome: $('btn-back-home'),
    exploreTitle: $('explore-title'),
    btnResetFilters: $('btn-reset-filters'),
    topicChips: $('topic-chips'),
    favToggle: $('fav-toggle'),
    sortSelect: $('sort-select'),
    catalogGrid: $('catalog-grid'),
    loadMoreWrap: $('load-more-wrap'),
    btnLoadMore: $('btn-load-more'),
    footerHome: $('footer-home'),
    footerExplore: $('footer-explore'),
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
    return sol === 'Waterlase_Biolase' ? 'Waterlase · Biolase' : sol;
  }

  function cleanDisplayTitle(title) {
    return String(title || '제목 없음')
      .replace(/\s*#[^\s#]+/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim() || String(title || '제목 없음').trim();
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
    img.alt = cleanDisplayTitle(item.title);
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
    // YouTube maxresdefault returns 120x90 grey placeholder instead of 404 when missing
    img.addEventListener('load', () => {
      if (img.naturalWidth === 120 && img.naturalHeight === 90 && idx < candidates.length - 1) {
        tryNext();
      }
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
    return {
      id: String(raw.id || `ITEM-${idx + 1}`),
      driveFileId,
      audience: rawAudience === 'B2C' ? 'B2C' : 'B2B',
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

  // Storage helpers
  function getIdSet(key) {
    try {
      const arr = JSON.parse(localStorage.getItem(key) || '[]');
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  function saveIdSet(key, set) {
    try {
      localStorage.setItem(key, JSON.stringify([...set]));
    } catch {}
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

  // Analytics & Logging
  function initGA4() {
    const tagId = String(cfg.GA4_MEASUREMENT_ID || '').trim();
    if (!tagId) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    if (tagId.toUpperCase().startsWith('GTM-')) {
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tagId)}`;
      document.head.appendChild(s);
    } else {
      window.gtag('js', new Date());
      window.gtag('config', tagId);
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`;
      document.head.appendChild(s);
    }
  }

  function sendAccessLog(logAction, item) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', `showroom_${logAction}`, {
        item_id: item ? item.id : '',
        item_title: item ? item.title : '',
        media_type: item ? item.mediaType : '',
        solutions: item ? item.solutionList.join(', ') : ''
      });
    }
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

  // Mandatory Employee ID Auth
  function updateUserUi() {
    if (els.btnUserId) els.btnUserId.textContent = state.userId || '아이디 등록';
    if (els.mNavUid) els.mNavUid.textContent = state.userId ? `계정 전환 (${state.userId})` : '사내 아이디 등록';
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

  function unlockShowroom(uid, logView) {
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
          unlockShowroom(resolved, true);
          return;
        }
        localStorage.removeItem(STORAGE_KEYS.USER_ID);
        updateUserUi();
        openUserIdModal(false);
        els.userIdError.textContent = check.message;
        els.userIdError.hidden = false;
        return;
      } catch {
        unlockShowroom(resolved, true);
        return;
      }
    }
    updateUserUi();
    openUserIdModal(false);
  }

  // Data Loading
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
        applyUrlParamsOnce();
        renderAll();
        return;
      } catch (err) {
        console.warn('Google Sheets API 호출 실패:', err);
        if (hasCached) {
          els.statusDot.classList.add('is-amber');
          els.statusText.textContent = `오프라인 캐시 표시 중 (${state.items.length}건)`;
          return;
        }
      }
    }

    try {
      const res = await fetch('../backup_data.json', { cache: 'no-store' });
      const rows = await res.json();
      state.items = (Array.isArray(rows) ? rows : []).map(normalizeItem);
      els.statusDot.classList.add('is-amber');
      els.statusText.textContent = `백업 데이터 표시 중 (${state.items.length}건)`;
    } catch {
      state.items = [];
      els.statusDot.classList.add('is-amber');
      els.statusText.textContent = '연결된 데이터가 없습니다.';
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
      state.view = 'explore';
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

  // Filtering helpers
  function getAudienceItems() {
    return state.items.filter((it) => it.audience === state.audience);
  }

  function getTopics() {
    return state.audience === 'B2C' ? B2C_TOPICS : B2B_TOPICS;
  }

  function matchesTopic(item, topicId) {
    if (!topicId || topicId === '전체') return true;
    const t = getTopics().find((x) => x.id === topicId);
    if (!t) return true;
    const hay = `${item.title} ${item.description} ${item.solutionList.join(' ')}`.toLowerCase();
    return t.keywords.some((kw) => hay.includes(kw));
  }

  function buildPitch(item, tone = state.tone) {
    const solLabel = item.solutionList[0] ? formatSolutionLabel(item.solutionList[0]) : '메가젠 솔루션';
    const title = cleanDisplayTitle(item.title);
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
    if (item.description) parts.push(item.description);
    if (item.youtubeUrl) parts.push(`▶ 영상 바로 보기: ${item.youtubeUrl}`);
    if (item.downloadUrl) parts.push(`▶ 원본 자료 다운로드: ${item.downloadUrl}`);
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

  // Rendering
  function createMediaCard(item) {
    const card = document.createElement('article');
    card.className = 'media-card';

    const thumb = document.createElement('div');
    thumb.className = 'card-thumb';
    thumb.addEventListener('click', () => openModal(item));

    const play = document.createElement('span');
    play.className = 'card-play-overlay';
    play.setAttribute('aria-hidden', 'true');
    play.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>';
    thumb.appendChild(play);

    const fmtPill = document.createElement('span');
    fmtPill.className = 'card-format-pill';
    fmtPill.textContent = item.mediaType === 'Short form' ? 'Shorts' : item.mediaType;
    thumb.appendChild(fmtPill);

    attachThumbWithFallback(thumb, item, cleanDisplayTitle(item.title));

    const body = document.createElement('div');
    body.className = 'card-body';

    const eyebrow = document.createElement('div');
    eyebrow.className = 'card-eyebrow';
    eyebrow.textContent = item.solutionList.length ? formatSolutionLabel(item.solutionList[0]) : 'MEGAGEN';

    const title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = cleanDisplayTitle(item.title);

    const summary = document.createElement('p');
    summary.className = 'card-summary';
    summary.textContent = firstSummaryLine(item.description);

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const left = document.createElement('div');
    left.className = 'card-actions-left';
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'pill-btn primary sm';
    playBtn.textContent = '영상 재생';
    playBtn.addEventListener('click', () => openModal(item));

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'pill-btn secondary sm';
    copyBtn.textContent = '멘트 복사';
    copyBtn.addEventListener('click', () => copyText(buildPitch(item, item.audience === 'B2C' ? 'b2c_clinic' : 'casual'), '영업 멘트를 복사했습니다.', item));
    left.append(playBtn, copyBtn);

    const right = document.createElement('div');
    right.className = 'card-actions-right';
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    const faved = isFav(item.id);
    favBtn.className = `icon-btn${faved ? ' fav-active' : ''}`;
    favBtn.setAttribute('aria-label', faved ? '즐겨찾기 해제' : '즐겨찾기 추가');
    favBtn.textContent = faved ? '★' : '☆';
    favBtn.addEventListener('click', () => toggleFav(item));

    const detailBtn = document.createElement('button');
    detailBtn.type = 'button';
    detailBtn.className = 'icon-btn';
    detailBtn.setAttribute('aria-label', '상세 가이드 보기');
    detailBtn.textContent = '+';
    detailBtn.addEventListener('click', () => openModal(item));
    right.append(favBtn, detailBtn);

    actions.append(left, right);
    body.append(eyebrow, title, summary, actions);
    card.append(thumb, body);
    return card;
  }

  function renderRibbonAndNav(audienceItems) {
    const isB2C = state.audience === 'B2C';
    els.navB2B.classList.toggle('active', !isB2C);
    els.navB2C.classList.toggle('active', isB2C);
    els.mTabB2B.classList.toggle('active', !isB2C);
    els.mTabB2B.setAttribute('aria-selected', !isB2C ? 'true' : 'false');
    els.mTabB2C.classList.toggle('active', isB2C);
    els.mTabB2C.setAttribute('aria-selected', isB2C ? 'true' : 'false');

    els.navExplore.classList.toggle('active', !isB2C && state.view === 'explore' && !state.favOnly);
    els.navFav.classList.toggle('active', !isB2C && state.view === 'explore' && state.favOnly);

    const b2cCount = state.items.filter((x) => x.audience === 'B2C').length;
    const b2bCount = state.items.filter((x) => x.audience === 'B2B').length;

    if (isB2C) {
      els.statusDot.classList.toggle('is-amber', b2cCount === 0);
      els.statusText.textContent = b2cCount === 0
        ? '환자·대기실용 (B2C) · 현재 등록된 자료 0건 (준비 중)'
        : `실시간 시트 연동 · 환자·대기실용 자료 ${b2cCount}건`;
      els.ribbonAction.hidden = false;
      els.ribbonAction.textContent = `원장님용(B2B) ${b2bCount}건 보기 ›`;
      els.ribbonAction.onclick = () => switchAudience('B2B');
    } else {
      els.statusDot.classList.remove('is-amber');
      els.statusText.textContent = `실시간 시트 연동 중 · 원장님 임상용 자료 ${audienceItems.length}건`;
      els.ribbonAction.hidden = false;
      els.ribbonAction.textContent = '최신 등록순 보기 ›';
      els.ribbonAction.onclick = () => openExplore({ solution: 'all', topic: '전체', format: 'all', sort: 'latest', favOnly: false });
    }
  }

  function renderChapterNav(audienceItems) {
    els.chapterNav.innerHTML = '';
    const activeId = state.view === 'home' ? 'home' : state.solution;

    CHAPTER_META.forEach((ch) => {
      let countLabel = '';
      if (ch.id === 'home') {
        countLabel = '추천';
      } else if (ch.id === 'all') {
        countLabel = String(audienceItems.length);
      } else {
        const cnt = audienceItems.filter((it) => it.solutionList.includes(ch.id)).length;
        if (cnt === 0) return;
        countLabel = String(cnt);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chapter-item${activeId === ch.id ? ' active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', activeId === ch.id ? 'true' : 'false');
      btn.innerHTML =
        `<span class="chapter-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ch.icon}</svg></span>` +
        `<span class="chapter-label">${ch.label}</span>` +
        `<span class="chapter-count">${countLabel}</span>`;
      btn.addEventListener('click', () => {
        if (ch.id === 'home') goHome();
        else openExplore({ collection: '', solution: ch.id, topic: '전체', format: 'all', favOnly: false });
      });
      els.chapterNav.appendChild(btn);
    });
  }

  function renderHome(audienceItems) {
    const featured = audienceItems.filter((it) => it.isFeatured);
    const themes = ['theme-light', 'theme-dark', 'theme-tint'];
    els.featuredCount.textContent = `영업본부 선정 ${featured.length}건`;
    els.linkFeaturedAll.textContent = `전체 ${audienceItems.length}건 보기 ›`;
    els.featuredTrack.innerHTML = '';

    featured.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = `hero-card ${themes[idx % themes.length]}`;

      const content = document.createElement('div');
      content.className = 'hero-card-content';

      const top = document.createElement('div');
      const ey = document.createElement('div');
      ey.className = 'hero-card-eyebrow';
      ey.textContent = `추천 · ${item.mediaType}`;
      const h3 = document.createElement('h3');
      h3.textContent = cleanDisplayTitle(item.title);
      const p = document.createElement('p');
      p.textContent = firstSummaryLine(item.description);
      top.append(ey, h3, p);

      const actions = document.createElement('div');
      actions.className = 'hero-card-actions';
      const grp = document.createElement('div');
      grp.className = 'btn-group';
      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'pill-btn primary';
      playBtn.textContent = '영상 재생';
      playBtn.addEventListener('click', () => openModal(item));
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'pill-btn secondary';
      copyBtn.textContent = '멘트 복사';
      copyBtn.addEventListener('click', () => copyText(buildPitch(item, item.audience === 'B2C' ? 'b2c_clinic' : 'casual'), '영업 멘트를 복사했습니다.', item));
      grp.append(playBtn, copyBtn);

      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'circle-btn';
      plus.setAttribute('aria-label', '상세 보기');
      plus.textContent = '+';
      plus.addEventListener('click', () => openModal(item));
      actions.append(grp, plus);

      content.append(top, actions);

      const media = document.createElement('div');
      media.className = 'hero-media';
      media.addEventListener('click', () => openModal(item));
      attachThumbWithFallback(media, item, cleanDisplayTitle(item.title));

      card.append(content, media);
      els.featuredTrack.appendChild(card);
    });

    // Shorts rail (true 9:16 + exact count)
    const shorts = audienceItems.filter((it) => it.mediaType === 'Short form');
    els.linkShortsAll.textContent = `숏폼 ${shorts.length}건 모두 보기 ›`;
    els.shortsRail.innerHTML = '';
    shorts.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'short-card';

      const thumb = document.createElement('div');
      thumb.className = 'short-thumb';
      thumb.addEventListener('click', () => openModal(item));
      const badge = document.createElement('span');
      badge.className = 'short-badge';
      badge.textContent = 'Shorts';
      const play = document.createElement('span');
      play.className = 'short-play';
      play.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>';
      thumb.append(badge, play);
      attachThumbWithFallback(thumb, item, '');

      const body = document.createElement('div');
      body.className = 'short-body';
      const title = document.createElement('div');
      title.className = 'short-title';
      title.textContent = cleanDisplayTitle(item.title);
      const footer = document.createElement('div');
      footer.className = 'short-footer';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'pill-btn secondary sm';
      copyBtn.textContent = '멘트 복사';
      copyBtn.addEventListener('click', () => copyText(buildPitch(item, item.audience === 'B2C' ? 'b2c_clinic' : 'casual'), '영업 멘트를 복사했습니다.', item));
      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'icon-btn';
      plus.textContent = '+';
      plus.setAttribute('aria-label', '상세 보기');
      plus.addEventListener('click', () => openModal(item));
      footer.append(copyBtn, plus);
      body.append(title, footer);
      card.append(thumb, body);
      els.shortsRail.appendChild(card);
    });

    // 3 Curated shelves (3 items each, distinct where possible)
    const usedIds = new Set(featured.map((f) => f.id));
    const pick = (predicate) => {
      const matches = audienceItems.filter((it) => !usedIds.has(it.id) && it.mediaType !== 'Short form' && predicate(it));
      const selected = matches.slice(0, 3);
      selected.forEach((s) => usedIds.add(s.id));
      return selected;
    };

    const s1 = pick(CURATED_COLLECTIONS.digital.match);
    const s2 = pick(CURATED_COLLECTIONS.implant.match);
    const s3 = pick(CURATED_COLLECTIONS.clinical.match);

    renderShelf(els.shelfSection1, els.shelfGrid1, s1);
    renderShelf(els.shelfSection2, els.shelfGrid2, s2);
    renderShelf(els.shelfSection3, els.shelfGrid3, s3);

    const c1Count = audienceItems.filter(CURATED_COLLECTIONS.digital.match).length;
    const c2Count = audienceItems.filter(CURATED_COLLECTIONS.implant.match).length;
    const c3Count = audienceItems.filter(CURATED_COLLECTIONS.clinical.match).length;
    els.shelfLink1.textContent = `모두 보기 (${c1Count}건) ›`;
    els.shelfLink2.textContent = `모두 보기 (${c2Count}건) ›`;
    els.shelfLink3.textContent = `모두 보기 (${c3Count}건) ›`;

    els.browseAllDesc.textContent = `솔루션·제품군·키워드로 ${audienceItems.length}건 전체 라이브러리를 빠르게 필터링해 보세요.`;
    els.btnBrowseAll.textContent = `전체 ${audienceItems.length}건 살펴보기`;
  }

  function renderShelf(sectionEl, gridEl, items) {
    if (!items || items.length === 0) {
      sectionEl.hidden = true;
      return;
    }
    sectionEl.hidden = false;
    gridEl.innerHTML = '';
    items.forEach((it) => gridEl.appendChild(createMediaCard(it)));
  }

  function renderExplore(audienceItems) {
    const q = state.query.trim().toLowerCase();
    const favCount = audienceItems.filter((it) => isFav(it.id)).length;
    els.favToggle.classList.toggle('active', state.favOnly);
    els.favToggle.textContent = `${state.favOnly ? '★' : '☆'} 내 즐겨찾기 (${favCount})`;

    // Topic chips
    els.topicChips.innerHTML = '';
    getTopics().forEach((t) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `chip${state.topic === t.id ? ' active' : ''}`;
      chip.textContent = t.label;
      chip.addEventListener('click', () => {
        state.topic = t.id;
        state.visibleCount = PAGE_SIZE;
        renderExplore(audienceItems);
      });
      els.topicChips.appendChild(chip);
    });

    let list = audienceItems.filter((it) => {
      if (state.collection && CURATED_COLLECTIONS[state.collection] && !CURATED_COLLECTIONS[state.collection].match(it)) return false;
      if (state.solution !== 'all' && !it.solutionList.includes(state.solution)) return false;
      if (state.format !== 'all' && it.mediaType !== state.format) return false;
      if (state.topic !== '전체' && !matchesTopic(it, state.topic)) return false;
      if (state.favOnly && !isFav(it.id)) return false;
      if (q) {
        const hay = `${it.title} ${it.description} ${it.solutionList.join(' ')} ${it.mediaType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === 'latest') {
      list = [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } else if (state.sort === 'title') {
      list = [...list].sort((a, b) => cleanDisplayTitle(a.title).localeCompare(cleanDisplayTitle(b.title), 'ko'));
    } else if (state.sort === 'short_first') {
      list = [...list].sort((a, b) => (a.mediaType === 'Short form' ? 0 : 1) - (b.mediaType === 'Short form' ? 0 : 1));
    }

    const titleBase = state.favOnly
      ? '내 즐겨찾기'
      : q
        ? `‘${state.query.trim()}’ 검색 결과`
        : state.collection && CURATED_COLLECTIONS[state.collection]
          ? CURATED_COLLECTIONS[state.collection].title
          : state.format !== 'all'
            ? state.format
            : state.solution !== 'all'
              ? formatSolutionLabel(state.solution)
              : state.topic !== '전체'
                ? (getTopics().find((t) => t.id === state.topic)?.label || state.topic)
                : '전체 자료';

    els.exploreTitle.innerHTML = `${titleBase}<span class="muted-count">${list.length}건</span>`;
    els.btnResetFilters.hidden = !(state.collection || state.solution !== 'all' || state.format !== 'all' || state.topic !== '전체' || state.favOnly || q);

    els.catalogGrid.innerHTML = '';
    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = '<h3>조건에 맞는 자료가 없습니다</h3><p>검색어를 바꾸거나 쇼룸 홈으로 돌아가 보세요.</p>';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn primary sm';
      btn.textContent = '필터·검색 초기화';
      btn.addEventListener('click', () => goHome());
      empty.appendChild(btn);
      els.catalogGrid.appendChild(empty);
      els.loadMoreWrap.hidden = true;
      return;
    }

    const visible = list.slice(0, state.visibleCount);
    visible.forEach((it) => els.catalogGrid.appendChild(createMediaCard(it)));

    const hasMore = visible.length < list.length;
    els.loadMoreWrap.hidden = !hasMore;
    if (hasMore) {
      els.btnLoadMore.textContent = `더 보기 (${visible.length} / ${list.length}건)`;
    }
  }

  function renderAll() {
    const audienceItems = getAudienceItems();
    renderRibbonAndNav(audienceItems);

    const isB2CEmpty = state.audience === 'B2C' && audienceItems.length === 0;
    els.topSection.classList.toggle('hidden', isB2CEmpty);
    els.homeView.classList.toggle('hidden', isB2CEmpty || state.view !== 'home');
    els.exploreView.classList.toggle('hidden', isB2CEmpty || state.view !== 'explore');
    els.b2cEmptyView.classList.toggle('hidden', !isB2CEmpty);

    if (isB2CEmpty) return;

    els.heroHeading.textContent = state.audience === 'B2C' ? '환자·대기실용 허브' : '미디어·자료 허브';
    els.heroSub.textContent = state.audience === 'B2C'
      ? '대기실 TV 재생과 환자 상담 설명에 바로 쓰는 자료입니다.'
      : '원장님 상담에 바로 쓰는 핵심 영상과 영업 가이드를 큐레이션했습니다.';

    renderChapterNav(audienceItems);
    if (state.view === 'home') renderHome(audienceItems);
    else renderExplore(audienceItems);
  }

  // Navigation actions
  function switchAudience(aud) {
    state.audience = aud;
    state.view = 'home';
    state.solution = 'all';
    state.collection = '';
    state.format = 'all';
    state.topic = '전체';
    state.favOnly = false;
    state.visibleCount = PAGE_SIZE;
    closeMobileMenu();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goHome() {
    state.view = 'home';
    state.solution = 'all';
    state.collection = '';
    state.format = 'all';
    state.topic = '전체';
    state.favOnly = false;
    state.query = '';
    state.visibleCount = PAGE_SIZE;
    els.searchInput.value = '';
    els.searchClear.classList.remove('visible');
    closeMobileMenu();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openExplore(opts = {}) {
    state.view = 'explore';
    if (opts.collection !== undefined) state.collection = opts.collection;
    if (opts.solution !== undefined) state.solution = opts.solution;
    if (opts.format !== undefined) state.format = opts.format;
    if (opts.topic !== undefined) state.topic = opts.topic;
    if (opts.favOnly !== undefined) state.favOnly = opts.favOnly;
    if (opts.sort !== undefined) {
      state.sort = opts.sort;
      els.sortSelect.value = opts.sort;
    }
    state.visibleCount = PAGE_SIZE;
    closeMobileMenu();
    renderAll();
    els.exploreView.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function closeMobileMenu() {
    els.mobileMenu.hidden = true;
    els.btnMobileMenu.setAttribute('aria-expanded', 'false');
  }

  // Modals
  function syncModalActionStates(item) {
    const faved = isFav(item.id);
    els.modalFavBtn.textContent = faved ? '★ 즐겨찾기됨' : '☆ 즐겨찾기';
    const helped = isHelpful(item.id);
    els.modalHelpfulBtn.textContent = helped ? '도움됨 ✓' : '도움돼요';
  }

  function renderPitchTabs(item) {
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
    els.pitchTabs.innerHTML = '';
    tones.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = `pitch-tab${state.tone === t.id ? ' active' : ''}`;
      btn.setAttribute('aria-selected', state.tone === t.id ? 'true' : 'false');
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        state.tone = t.id;
        renderPitchTabs(item);
        els.pitchTextarea.value = buildPitch(item, state.tone);
      });
      els.pitchTabs.appendChild(btn);
    });
  }

  function openModal(item) {
    if (!item) return;
    state.activeItem = item;
    els.modalEyebrow.textContent = `${item.solutionList.map(formatSolutionLabel).join(' · ') || 'MEGAGEN'} · ${item.mediaType}`;
    els.modalTitle.textContent = cleanDisplayTitle(item.title);
    els.modalStage.classList.toggle('is-short', item.mediaType === 'Short form');
    els.modalIframe.src = item.youtubeId
      ? `https://www.youtube.com/embed/${item.youtubeId}?rel=0&modestbranding=1`
      : '';
    els.modalOpenYt.hidden = !item.youtubeUrl;
    if (item.youtubeUrl) els.modalOpenYt.href = item.youtubeUrl;
    els.modalDownload.hidden = !item.downloadUrl;
    if (item.downloadUrl) els.modalDownload.href = item.downloadUrl;

    els.modalPoints.innerHTML = '';
    splitPoints(item.description).forEach((pt, i) => {
      const li = document.createElement('li');
      li.dataset.num = `${i + 1}.`;
      li.textContent = pt;
      els.modalPoints.appendChild(li);
    });

    renderPitchTabs(item);
    els.pitchTextarea.value = buildPitch(item, state.tone);
    syncModalActionStates(item);
    els.detailModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    sendAccessLog('play', item);
  }

  function closeModal() {
    els.detailModal.classList.remove('open');
    els.modalIframe.src = '';
    state.activeItem = null;
    document.body.style.overflow = '';
  }

  function openFeedbackModal() {
    closeMobileMenu();
    els.feedbackMessage.value = '';
    els.feedbackModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => els.feedbackMessage.focus(), 50);
  }

  function closeFeedbackModal() {
    els.feedbackModal.classList.remove('open');
    document.body.style.overflow = '';
  }

  // Event Bindings
  function bindEvents() {
    els.brandHome.addEventListener('click', goHome);
    els.navB2B.addEventListener('click', () => switchAudience('B2B'));
    els.navB2C.addEventListener('click', () => switchAudience('B2C'));
    els.mTabB2B.addEventListener('click', () => switchAudience('B2B'));
    els.mTabB2C.addEventListener('click', () => switchAudience('B2C'));

    els.navShorts.addEventListener('click', () => {
      if (state.audience === 'B2C' && getAudienceItems().length === 0) switchAudience('B2B');
      if (state.view !== 'home') goHome();
      setTimeout(() => $('shorts')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    });
    els.navExplore.addEventListener('click', () => openExplore({ collection: '', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.navFav.addEventListener('click', () => openExplore({ collection: '', solution: 'all', format: 'all', topic: '전체', favOnly: true }));

    els.btnMobileMenu.addEventListener('click', () => {
      const open = els.mobileMenu.hidden;
      els.mobileMenu.hidden = !open;
      els.btnMobileMenu.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    els.mNavHome.addEventListener('click', goHome);
    els.mNavShorts.addEventListener('click', () => {
      closeMobileMenu();
      if (state.view !== 'home') goHome();
      setTimeout(() => $('shorts')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    });
    els.mNavExplore.addEventListener('click', () => openExplore({ collection: '', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.mNavFav.addEventListener('click', () => openExplore({ collection: '', solution: 'all', format: 'all', topic: '전체', favOnly: true }));
    els.mNavUid.addEventListener('click', () => { closeMobileMenu(); openUserIdModal(true); });

    els.linkFeaturedAll.addEventListener('click', () => openExplore({ collection: '', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.linkShortsAll.addEventListener('click', () => openExplore({ collection: '', solution: 'all', format: 'Short form', topic: '전체', favOnly: false }));
    els.shelfLink1.addEventListener('click', () => openExplore({ collection: 'digital', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.shelfLink2.addEventListener('click', () => openExplore({ collection: 'implant', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.shelfLink3.addEventListener('click', () => openExplore({ collection: 'clinical', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.btnBrowseAll.addEventListener('click', () => openExplore({ collection: '', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.btnBackHome.addEventListener('click', goHome);
    els.footerHome.addEventListener('click', goHome);
    els.footerExplore.addEventListener('click', () => openExplore({ collection: '', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.btnResetFilters.addEventListener('click', goHome);

    els.btnB2cGoB2b.addEventListener('click', () => switchAudience('B2B'));
    els.btnB2cRequest.addEventListener('click', openFeedbackModal);

    els.carouselPrev.addEventListener('click', () => els.featuredTrack.scrollBy({ left: -560, behavior: 'smooth' }));
    els.carouselNext.addEventListener('click', () => els.featuredTrack.scrollBy({ left: 560, behavior: 'smooth' }));

    els.searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      els.searchClear.classList.toggle('visible', state.query.length > 0);
      if (state.query.trim()) {
        state.view = 'explore';
        state.visibleCount = PAGE_SIZE;
      } else if (state.solution === 'all' && state.format === 'all' && state.topic === '전체' && !state.favOnly) {
        state.view = 'home';
      }
      renderAll();
    });

    els.searchClear.addEventListener('click', () => {
      state.query = '';
      els.searchInput.value = '';
      els.searchClear.classList.remove('visible');
      if (state.solution === 'all' && state.format === 'all' && state.topic === '전체' && !state.favOnly) {
        state.view = 'home';
      }
      renderAll();
      els.searchInput.focus();
    });

    els.favToggle.addEventListener('click', () => {
      state.favOnly = !state.favOnly;
      state.visibleCount = PAGE_SIZE;
      renderExplore(getAudienceItems());
    });

    els.sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      state.visibleCount = PAGE_SIZE;
      renderExplore(getAudienceItems());
    });

    els.btnLoadMore.addEventListener('click', () => {
      state.visibleCount += PAGE_SIZE;
      renderExplore(getAudienceItems());
    });

    // Modal events
    els.modalClose.addEventListener('click', closeModal);
    els.detailModal.addEventListener('click', (e) => { if (e.target === els.detailModal) closeModal(); });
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

    // Auth modal events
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
        unlockShowroom(uid, first);
        showToast(`${uid}님으로 접속되었습니다.`);
      } catch (err) {
        els.userIdError.textContent = `확인 중 오류가 발생했습니다: ${err.message}`;
        els.userIdError.hidden = false;
      } finally {
        els.userIdSubmitBtn.disabled = false;
        els.userIdSubmitBtn.textContent = '확인하고 시작';
      }
    });

    // Feedback modal events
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

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeFeedbackModal();
        closeModal();
        closeUserIdModal();
        closeMobileMenu();
      }
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement?.tagName || '').toUpperCase())) {
        if (!els.mainContent.hidden) {
          e.preventDefault();
          els.searchInput.focus();
        }
      }
    });
  }

  initGA4();
  bindEvents();
  initUserIdentity();
})();
