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
    { id: 'home', label: '쇼룸 홈', color: '' },
    { id: 'Accelerated Loading Solution', label: 'Accelerated', color: '#0066b3' },
    { id: 'Molar Immediate Solution', label: 'Molar Immediate', color: '#0f766e' },
    { id: 'Full Mouth Solution', label: 'Full Mouth', color: '#1e3a5f' },
    { id: 'Waterlase_Biolase', label: 'Waterlase', color: '#0d9488' },
    { id: 'ENDO Solution', label: 'ENDO', color: '#475569' },
    { id: '장비_기타', label: '장비 · 기타', color: '#64748b' },
    { id: 'all', label: '전체 보기', color: '' }
  ];

  function getSolutionColor(sol) {
    const found = CHAPTER_META.find((c) => c.id === sol);
    return (found && found.color) || '#0066b3';
  }

  function getB2CCategory(item) {
    const hay = cleanDisplayTitle(item.title).toLowerCase();
    if (/signage|사이니지|대기실|did|홍보/.test(hay)) return { label: '대기실 TV · DID', color: '#0066b3' };
    if (/주의사항|수술 후|치료 후|보톡스|턱관절|발치|2차 수술|상악동|수면치료|스케일링|잇몸치료|불소|임시치아/.test(hay)) return { label: '치료 후 · 시술 안내', color: '#0f766e' };
    if (/라미네이트|미백|투명교정|교정|잇몸 ?성형|검은 잇몸|심미|시린이|신경치료|물방울레이저|워터레이스|물레이저|waterlase/.test(hay)) return { label: '심미 · 레이저', color: '#7c3aed' };
    if (/임플란트|블루다이아몬드|ari|bd cuff|애니릿지|플라즈마|틀니|보철|뼈 이식|뼈이식/.test(hay)) return { label: '임플란트 · 보철', color: '#1e3a5f' };
    if (item.mediaType === 'Print Collateral') return { label: '상담용 PDF', color: '#475569' };
    return { label: '환자 안내', color: '#0f766e' };
  }

  function sanitizePatientDescription(desc) {
    const b2bNoise = /수익|매출|경영|체어타임|체어 타임|블루오션|원장님|스태프|구전|내원율|영업|마진|프로토콜|술자|프렙|접착|임상 성공률|병원 신뢰도|추가적인|경쟁력|공급하는|도입|메가젠임플란트가|특장점|솔루션 영업|현장 활용/;
    const cleanLines = splitPoints(desc).filter((line) => !b2bNoise.test(line));
    if (cleanLines.length === 0) return '';
    return cleanLines.map((line, i) => `${i + 1}. ${line}`).join('\n');
  }

  function starIconSvg(filled) {
    return filled
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z"/></svg>';
  }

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

  const CURATED_COLLECTIONS = {
    digital: {
      id: 'digital',
      title: '디지털 · 전악 수복 핵심',
      match: (it) => it.solutionList.includes('Full Mouth Solution') || /r2gate|axa|전악|디지털/i.test(cleanDisplayTitle(it.title))
    },
    implant: {
      id: 'implant',
      title: '임플란트 · 즉시식립 라인업',
      match: (it) => it.solutionList.includes('Molar Immediate Solution') || /ari|bluediamond|anyridge|cuff/i.test(cleanDisplayTitle(it.title))
    },
    clinical: {
      id: 'clinical',
      title: 'Sinus · GBR · 레이저 실전',
      match: (it) => {
        const t = cleanDisplayTitle(it.title);
        if (/bd cuff/i.test(t) && !/waterlase|mica|mila|sinus|meg-col|mega-oss/i.test(t)) return false;
        return it.solutionList.includes('Waterlase_Biolase') || /mica|mila|sinus|gbr|meg-col|mega-oss|플라즈마|waterlase/i.test(t);
      }
    },
    b2c_waiting: {
      id: 'b2c_waiting',
      title: '대기실 사이니지 · PDF',
      match: (it) => it.mediaType === 'Print Collateral' || /signage|사이니지|대기실|did/i.test(it.title)
    },
    b2c_care: {
      id: 'b2c_care',
      title: '치료 후 · 시술 안내',
      match: (it) => /주의사항|수술 후|보톡스|턱관절|발치|2차 수술|상악동|수면치료|스케일링|잇몸치료/i.test(it.title)
    },
    b2c_consult: {
      id: 'b2c_consult',
      title: '임플란트 · 심미 · 상담',
      match: (it) => it.mediaType !== 'Print Collateral' && /임플란트|블루다이아몬드|ari|틀니|보철|라미네이트|미백|잇몸 ?성형|시린이|신경치료|물방울레이저|워터레이스|물레이저|바인더|포토북/i.test(it.title)
    }
  };

  const state = {
    items: [],
    audience: 'B2B',
    view: 'home', // 'home' | 'explore'
    solution: 'all',
    collection: '', // '' | 'digital' | 'implant' | 'clinical'
    format: 'all', // 'all' | 'Short form' | 'Long form'
    tier: 'all', // 'all' | '추천' | '참고'
    topic: '전체',
    favOnly: false,
    sort: 'default',
    query: '',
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
    b2cHomeChips: $('b2c-home-chips'),
    browseAllDesc: $('browse-all-desc'),
    btnBrowseAll: $('btn-browse-all'),
    btnBackHome: $('btn-back-home'),
    exploreTitle: $('explore-title'),
    btnResetFilters: $('btn-reset-filters'),
    topicChips: $('topic-chips'),
    favToggle: $('fav-toggle'),
    tierSelect: $('tier-select'),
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
  function isItemVisible(item) {
    return item.status !== '숨김' && item.status !== '보류';
  }

  function getAudienceItems() {
    return state.items.filter((it) => it.audience === state.audience && isItemVisible(it));
  }

  function getTopics() {
    return state.audience === 'B2C' ? B2C_TOPICS : B2B_TOPICS;
  }

  function matchesTopic(item, topicId) {
    if (!topicId || topicId === '전체') return true;
    const t = getTopics().find((x) => x.id === topicId);
    if (!t) return true;
    if (t.matchMediaType && item.mediaType === t.matchMediaType) return true;
    // 제목 우선 매칭: 해시태그·설명 본문의 우연한 키워드 오분류 방지
    const hay = cleanDisplayTitle(item.title).toLowerCase();
    if (Array.isArray(t.exclude) && t.exclude.some((ex) => hay.includes(ex))) return false;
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
    if (item.audience === 'B2C' && tone === 'b2c_patient') {
      const safeDesc = sanitizePatientDescription(item.description);
      parts.push(safeDesc || '치료 과정과 관리 방법을 쉽고 편하게 이해하실 수 있도록 정리한 안내 자료입니다.');
    } else if (item.description) {
      parts.push(item.description);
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

  // Rendering
  function createMediaCard(item) {
    const card = document.createElement('article');
    card.className = 'media-card';

    const isPrint = item.mediaType === 'Print Collateral';
    const thumb = document.createElement('div');
    thumb.className = isPrint ? 'card-thumb is-print' : 'card-thumb';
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
    const primarySol = item.solutionList[0] || '';
    const b2cCat = item.audience === 'B2C' && !primarySol ? getB2CCategory(item) : null;
    const solColor = b2cCat ? b2cCat.color : getSolutionColor(primarySol);
    eyebrow.style.color = solColor;
    const dot = document.createElement('span');
    dot.className = 'eyebrow-dot';
    dot.style.background = solColor;
    eyebrow.append(dot, document.createTextNode(b2cCat ? b2cCat.label : (primarySol ? formatSolutionLabel(primarySol) : 'MEGAGEN')));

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
    playBtn.textContent = isPrint ? '자료 보기' : '영상 재생';
    playBtn.addEventListener('click', () => openModal(item));

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'pill-btn secondary sm';
    copyBtn.textContent = '멘트 복사';
    copyBtn.addEventListener('click', () => openPitchModal(item));
    left.append(playBtn, copyBtn);

    const right = document.createElement('div');
    right.className = 'card-actions-right';
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    const faved = isFav(item.id);
    favBtn.className = `icon-btn${faved ? ' fav-active' : ''}`;
    favBtn.setAttribute('aria-label', faved ? '즐겨찾기 해제' : '즐겨찾기 추가');
    favBtn.innerHTML = starIconSvg(faved);
    favBtn.addEventListener('click', () => toggleFav(item));
    right.appendChild(favBtn);

    actions.append(left, right);
    body.append(eyebrow, title, summary, actions);
    card.dataset.itemId = item.id;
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

    const b2cCount = state.items.filter((x) => x.audience === 'B2C' && isItemVisible(x)).length;
    const b2bCount = state.items.filter((x) => x.audience === 'B2B' && isItemVisible(x)).length;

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

    // B2C: 솔루션 대신 실제 환자용 용도별 챕터 탭 노출
    if (state.audience === 'B2C') {
      const b2cColors = {
        waiting: '#0066b3',
        aftercare: '#0f766e',
        implant: '#1e3a5f',
        aesthetic: '#7c3aed',
        print: '#475569'
      };
      const activeId = state.view === 'home' ? 'home' : (state.topic !== '전체' ? state.topic : 'all');
      const items = [{ id: 'home', label: '쇼룸 홈', color: '', countLabel: '추천' }];
      B2C_TOPICS.forEach((t) => {
        if (t.id === '전체') return;
        const cnt = audienceItems.filter((it) => matchesTopic(it, t.id)).length;
        if (cnt > 0) items.push({ id: t.id, label: t.label, color: b2cColors[t.id] || '#0f766e', countLabel: String(cnt) });
      });
      items.push({ id: 'all', label: '전체 보기', color: '', countLabel: String(audienceItems.length) });

      items.forEach((ch) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isActive = activeId === ch.id;
        btn.className = `chapter-item${isActive ? ' active' : ''}`;
        if (isActive && ch.color) {
          btn.style.background = ch.color;
          btn.style.borderColor = ch.color;
        }
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        btn.innerHTML =
          (ch.color ? `<span class="chapter-dot" style="background:${ch.color}"></span>` : '') +
          `<span class="chapter-label">${ch.label}</span>` +
          (ch.countLabel && ch.id !== 'home' ? `<span class="chapter-count">${ch.countLabel}</span>` : '');
        btn.addEventListener('click', () => {
          if (ch.id === 'home') goHome();
          else if (ch.id === 'all') openExplore({ collection: '', solution: 'all', topic: '전체', format: 'all', favOnly: false });
          else openExplore({ collection: '', solution: 'all', topic: ch.id, format: 'all', favOnly: false });
        });
        els.chapterNav.appendChild(btn);
      });
      return;
    }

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
      const isActive = activeId === ch.id;
      btn.className = `chapter-item${isActive ? ' active' : ''}`;
      if (isActive && ch.color) {
        btn.style.background = ch.color;
        btn.style.borderColor = ch.color;
      }
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.innerHTML =
        (ch.color ? `<span class="chapter-dot" style="background:${ch.color}"></span>` : '') +
        `<span class="chapter-label">${ch.label}</span>` +
        (countLabel && ch.id !== 'home' ? `<span class="chapter-count">${countLabel}</span>` : '');
      btn.addEventListener('click', () => {
        if (ch.id === 'home') goHome();
        else openExplore({ collection: '', solution: ch.id, topic: '전체', format: 'all', favOnly: false });
      });
      els.chapterNav.appendChild(btn);
    });
  }

  function renderHome(audienceItems) {
    const featured = audienceItems.filter((it) => it.isFeatured);
    const featuredSection = $('featured');
    if (featuredSection) featuredSection.hidden = featured.length === 0;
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
      copyBtn.addEventListener('click', () => openPitchModal(item));
      grp.append(playBtn, copyBtn);

      actions.append(grp);

      content.append(top, actions);

      const media = document.createElement('div');
      media.className = 'hero-media';
      media.addEventListener('click', () => openModal(item));
      attachThumbWithFallback(media, item, cleanDisplayTitle(item.title));

      card.dataset.itemId = item.id;
      card.append(content, media);
      els.featuredTrack.appendChild(card);
    });

    // Shorts rail (true 9:16 + exact count)
    const shorts = audienceItems.filter((it) => it.mediaType === 'Short form');
    const shortsSection = $('shorts');
    if (shortsSection) shortsSection.hidden = shorts.length === 0;
    els.linkShortsAll.textContent = `숏폼 ${shorts.length}건 모두 보기 ›`;
    els.shortsRail.innerHTML = '';
    shorts.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'short-card';
      card.dataset.itemId = item.id;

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
      copyBtn.addEventListener('click', () => openPitchModal(item));
      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      const faved = isFav(item.id);
      favBtn.className = `icon-btn${faved ? ' fav-active' : ''}`;
      favBtn.innerHTML = starIconSvg(faved);
      favBtn.setAttribute('aria-label', faved ? '즐겨찾기 해제' : '즐겨찾기 추가');
      favBtn.addEventListener('click', () => toggleFav(item));
      footer.append(copyBtn, favBtn);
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

    // Shelves: 3 curated shelves (3 cards each) for BOTH B2B and B2C
    if (els.b2cHomeChips) els.b2cHomeChips.hidden = true;
    const isB2C = state.audience === 'B2C';
    const col1 = isB2C ? CURATED_COLLECTIONS.b2c_waiting : CURATED_COLLECTIONS.digital;
    const col2 = isB2C ? CURATED_COLLECTIONS.b2c_care : CURATED_COLLECTIONS.implant;
    const col3 = isB2C ? CURATED_COLLECTIONS.b2c_consult : CURATED_COLLECTIONS.clinical;

    els.shelfTitle1.textContent = `${col1.title}.`;
    els.shelfTitle2.textContent = `${col2.title}.`;
    els.shelfTitle3.textContent = `${col3.title}.`;

    let s1 = [];
    let s2 = [];
    let s3 = [];
    if (isB2C) {
      const pool1 = audienceItems.filter((it) => !usedIds.has(it.id) && it.mediaType !== 'Short form' && col1.match(it));
      const oneEach = [
        pool1.find((it) => /waterlase|물방울레이저|워터레이스/i.test(it.title)),
        pool1.find((it) => /bluediamond|블루다이아몬드/i.test(it.title)),
        pool1.find((it) => /ari|bd cuff/i.test(it.title))
      ].filter(Boolean);
      const rest = pool1.filter((it) => !oneEach.includes(it));
      s1 = [...oneEach, ...rest].slice(0, 3);
      s1.forEach((s) => usedIds.add(s.id));
      s2 = pick(col2.match);
      s3 = pick(col3.match);
    } else {
      s1 = pick(col1.match);
      const pool2 = audienceItems.filter((it) => !usedIds.has(it.id) && it.mediaType !== 'Short form' && col2.match(it));
      const pick2 = [
        pool2.find((it) => /\bari\b|ari[, ]/i.test(cleanDisplayTitle(it.title))),
        pool2.find((it) => /bluediamond|블루다이아몬드|bd cuff|\bbd\b/i.test(cleanDisplayTitle(it.title))),
        pool2.find((it) => /anyridge|애니릿지/i.test(cleanDisplayTitle(it.title)))
      ].filter(Boolean);
      s2 = [...new Set([...pick2, ...pool2])].slice(0, 3);
      s2.forEach((s) => usedIds.add(s.id));

      const pool3 = audienceItems.filter((it) => !usedIds.has(it.id) && it.mediaType !== 'Short form' && col3.match(it));
      const pick3 = [
        pool3.find((it) => it.solutionList.includes('Waterlase_Biolase') || /waterlase|워터레이스|물방울레이저/i.test(cleanDisplayTitle(it.title))),
        pool3.find((it) => /mica|mila|sinus|상악동/i.test(cleanDisplayTitle(it.title))),
        pool3.find((it) => /meg-col|mega-oss|gbr/i.test(cleanDisplayTitle(it.title)))
      ].filter(Boolean);
      s3 = [...new Set([...pick3, ...pool3])].slice(0, 3);
      s3.forEach((s) => usedIds.add(s.id));
    }

    renderShelf(els.shelfSection1, els.shelfGrid1, s1);
    renderShelf(els.shelfSection2, els.shelfGrid2, s2);
    renderShelf(els.shelfSection3, els.shelfGrid3, s3);

    const c1Count = audienceItems.filter(col1.match).length;
    const c2Count = audienceItems.filter(col2.match).length;
    const c3Count = audienceItems.filter(col3.match).length;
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

    // Base pool (before topic chip) so 0-count chips inside current solution/collection are hidden
    const basePool = audienceItems.filter((it) => {
      if (state.collection && CURATED_COLLECTIONS[state.collection] && !CURATED_COLLECTIONS[state.collection].match(it)) return false;
      if (state.solution !== 'all' && !it.solutionList.includes(state.solution)) return false;
      if (state.format !== 'all' && it.mediaType !== state.format) return false;
      if (state.tier !== 'all' && it.tier !== state.tier) return false;
      if (state.favOnly && !isFav(it.id)) return false;
      if (q) {
        const hay = `${it.title} ${it.description} ${it.solutionList.join(' ')} ${it.mediaType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Topic chips (only show chips that actually have >= 1 item in current view)
    els.topicChips.innerHTML = '';
    getTopics().forEach((t) => {
      const cnt = t.id === '전체' ? basePool.length : basePool.filter((it) => matchesTopic(it, t.id)).length;
      if (t.id !== '전체' && cnt === 0) return;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `chip${state.topic === t.id ? ' active' : ''}`;
      chip.textContent = t.id === '전체' ? t.label : `${t.label} ${cnt}`;
      chip.addEventListener('click', () => {
        state.topic = t.id;
        state.visibleCount = PAGE_SIZE;
        renderExplore(audienceItems);
      });
      els.topicChips.appendChild(chip);
    });

    let list = state.topic === '전체' ? basePool : basePool.filter((it) => matchesTopic(it, state.topic));

    if (state.sort === 'latest') {
      list = [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } else if (state.sort === 'title') {
      list = [...list].sort((a, b) => cleanDisplayTitle(a.title).localeCompare(cleanDisplayTitle(b.title), 'ko'));
    } else if (state.sort === 'short_first') {
      list = [...list].sort((a, b) => (a.mediaType === 'Short form' ? 0 : 1) - (b.mediaType === 'Short form' ? 0 : 1));
    } else {
      list = [...list].sort((a, b) => (a.tier === '추천' ? 0 : 1) - (b.tier === '추천' ? 0 : 1));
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
    els.btnResetFilters.hidden = !(state.collection || state.solution !== 'all' || state.format !== 'all' || state.tier !== 'all' || state.topic !== '전체' || state.favOnly || q);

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
    state.tier = 'all';
    if (els.tierSelect) els.tierSelect.value = 'all';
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
    state.tier = 'all';
    if (els.tierSelect) els.tierSelect.value = 'all';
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
    if (opts.tier !== undefined) {
      state.tier = opts.tier;
      if (els.tierSelect) els.tierSelect.value = opts.tier;
    }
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

  function renderPitchTabs(item) {
    renderPitchTabsInto(els.pitchTabs, item, els.pitchTextarea);
  }

  function openPitchModal(item) {
    if (!item) return;
    state.activePitchItem = item;
    els.pitchModalTitle.textContent = cleanDisplayTitle(item.title);
    renderPitchTabsInto(els.pitchModalTabs, item, els.pitchModalTextarea);
    els.pitchModalTextarea.value = buildPitch(item, state.tone);
    els.pitchModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => els.pitchModalTextarea.focus(), 50);
  }

  function closePitchModal() {
    els.pitchModal.classList.remove('open');
    state.activePitchItem = null;
    if (!els.detailModal.classList.contains('open')) {
      document.body.style.overflow = '';
    }
  }

  function openModal(item) {
    if (!item) return;
    state.activeItem = item;
    els.modalEyebrow.textContent = `${item.solutionList.map(formatSolutionLabel).join(' · ') || 'MEGAGEN'} · ${item.mediaType}`;
    els.modalTitle.textContent = cleanDisplayTitle(item.title);
    const isPrint = item.mediaType === 'Print Collateral';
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
    document.body.classList.add('v6-panel-open');
    if (window.innerWidth <= 768) document.body.style.overflow = 'hidden';
    sendAccessLog('play', item);
    window.dispatchEvent(new CustomEvent('v6:modal-opened', { detail: item }));
  }

  function closeModal() {
    els.detailModal.classList.remove('open');
    document.body.classList.remove('v6-panel-open');
    const detailSheet = els.detailModal.querySelector('.modal-sheet');
    if (detailSheet) detailSheet.classList.remove('is-print');
    els.modalStage.classList.remove('is-print');
    els.modalIframe.src = '';
    state.activeItem = null;
    document.body.style.overflow = '';
    window.dispatchEvent(new CustomEvent('v6:modal-closed'));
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
    els.shelfLink1.addEventListener('click', () => openExplore({ collection: state.audience === 'B2C' ? 'b2c_waiting' : 'digital', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.shelfLink2.addEventListener('click', () => openExplore({ collection: state.audience === 'B2C' ? 'b2c_care' : 'implant', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
    els.shelfLink3.addEventListener('click', () => openExplore({ collection: state.audience === 'B2C' ? 'b2c_consult' : 'clinical', solution: 'all', format: 'all', topic: '전체', favOnly: false }));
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

    if (els.tierSelect) {
      els.tierSelect.addEventListener('change', (e) => {
        state.tier = e.target.value;
        state.visibleCount = PAGE_SIZE;
        renderExplore(getAudienceItems());
      });
    }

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
        closePitchModal();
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

  window.__v6 = {
    getItems: () => state.items,
    getActiveItem: () => state.activeItem,
    isItemVisible,
    openModal,
    closeModal,
    switchAudience,
    openExplore,
    cleanDisplayTitle,
    buildPitch,
    showToast,
    formatSolutionLabel
  };

  const _origRenderAll = renderAll;
  renderAll = function () {
    _origRenderAll();
    window.dispatchEvent(new CustomEvent('v6:rendered'));
  };

  initGA4();
  bindEvents();
  initUserIdentity();
})();
