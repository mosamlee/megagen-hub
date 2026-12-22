(() => {
  const STORAGE_KEYS = {
    SHEETS_URL: 'megagen_hub_sheets_api_url',
    DRIVE_URL: 'megagen_hub_drive_root_url',
    USER_ID: 'megagen_hub_user_id',
    CACHE_ITEMS: 'megagen_hub_cached_items',
    HELPFUL_IDS: 'megagen_hub_helpful_ids',
    FAVORITE_IDS: 'megagen_hub_favorite_ids'
  };

  const cfg = window.MEGAGEN_CONFIG || {};
  const SOLUTIONS = cfg.SOLUTIONS || [
    '전체',
    'ENDO Solution',
    'Accelerated Loading Solution',
    'Molar Immediate Solution',
    'Full Mouth Solution',
    'Waterlase_Biolase'
  ];
  const MEDIA_TYPES = cfg.MEDIA_TYPES || [
    '전체',
    'Print Collateral',
    'Long form',
    'Short form'
  ];

  const PAPER_META = {
    'PAPER-2026-001': {
      englishTitle: 'Influence of Implant Macrodesign on Primary Stability Across Different Bone Density Models: A Comparative In Vitro Study',
      journal: 'Journal of functional biomaterials',
      year: '2026',
      pmid: '43083014'
    },
    'PAPER-2026-002': {
      englishTitle: 'Influence of splinted vs. non-splinted scan bodies on digital impression accuracy in all-on-four implant rehabilitation',
      journal: 'BMC oral health',
      year: '2026',
      pmid: '43064970'
    },
    'PAPER-2026-003': {
      englishTitle: 'Histological evaluation of energy-intensive irrigation systems for debridement of uninstrumented oval root canals with different access cavity designs',
      journal: 'Lasers in medical science',
      year: '2026',
      pmid: '42430013'
    },
    'PAPER-2026-004': {
      englishTitle: 'Spectrometric Analysis of Titanium Particle Release Based on Various Implant Surface Detoxification Methods',
      journal: 'Int J Oral Maxillofac Implants',
      year: '2026',
      pmid: '41061196'
    }
  };

  function formatSolutionLabel(sol) {
    return sol === 'Waterlase_Biolase' ? 'Waterlase · Biolase' : sol;
  }

  function normalizeDescription(text) {
    return String(text || '')
      .trim()
      .replace(/\s+(?=[23]\.\s)/g, '\n');
  }

  const TOPIC_FILTERS = [
    { id: '전체', label: '전체', keywords: [] },
    { id: 'ARi', label: 'ARi', keywords: ['ari'] },
    { id: 'BLUEDIAMOND', label: 'BLUEDIAMOND · BD Cuff', keywords: ['bluediamond', 'bd cuff', 'bd에서'] },
    { id: 'AnyRidge', label: 'AnyRidge', keywords: ['anyridge'] },
    { id: 'R2GATE', label: 'R2GATE · 디지털', keywords: ['r2gate', 'r2 ', '디지털'] },
    { id: 'AXA', label: 'AXA · 보철', keywords: ['axa', '보철', 'asc', 'srp', '어버트먼트'] },
    { id: 'Sinus', label: 'Sinus · GBR', keywords: ['mica', 'mila', 'sinus', 'meg-col', 'mega-oss', '상악동', 'gbr'] },
    { id: 'MegGyver', label: 'MegGyver · 유지관리', keywords: ['meggyver', '제거', '파절', '끼임'] },
    { id: 'Plasma', label: '플라즈마 X · 표면', keywords: ['plasma', '플라즈마', 'xpeed', 'clean implant'] },
    { id: 'Aligner', label: '투명교정 · 기타', keywords: ['megaligner', 'r2i3', '투명교정', 'molar immediate', 'st 식립'] }
  ];

  const B2C_TOPICS = [
    { id: '전체', label: '전체', keywords: [] },
    { id: 'waiting', label: '대기실 TV · DID', keywords: ['대기실', 'did', '홍보', '브랜드', '루프', 'tv'] },
    { id: 'consult', label: '체어사이드 상담', keywords: ['상담', '설명', '이해', '과정', '비교'] },
    { id: 'kakao', label: '환자 카톡 발송', keywords: ['카톡', '안내', '발송', '가이드'] },
    { id: 'implant', label: '임플란트 이해', keywords: ['임플란트', '블루다이아몬드', 'ari', '애니릿지', '플라즈마'] },
    { id: 'aligner', label: '투명교정 · 심미', keywords: ['투명교정', '교정', 'megaligner', '심미', '라미네이트'] },
    { id: 'aftercare', label: '수술 후 주의사항', keywords: ['주의사항', '관리', '회복', '수술 후', '통증'] }
  ];

  const PAGE_SIZE = 24;

  const state = {
    items: [],
    selectedAudience: 'B2B',
    selectedSolution: '전체',
    selectedFormat: '전체',
    selectedTopic: '전체',
    onlyFavorites: false,
    selectedSort: 'default',
    pitchTone: 'casual',
    searchQuery: '',
    visibleCount: PAGE_SIZE,
    activeModalItem: null,
    activePitchItem: null,
    didApplyUrlParams: false,
    userId: ''
  };

  const els = {
    mainContent: document.getElementById('main-content'),
    audienceTabB2B: document.getElementById('tab-audience-b2b'),
    audienceTabB2C: document.getElementById('tab-audience-b2c'),
    audienceCountB2B: document.getElementById('audience-count-b2b'),
    audienceCountB2C: document.getElementById('audience-count-b2c'),
    emptyStateText: document.getElementById('empty-state-text'),
    brandLogoImg: document.getElementById('brand-logo-img'),
    siteFavicon: document.getElementById('site-favicon'),
    dataStatusPill: document.getElementById('data-status-pill'),
    dataStatusText: document.getElementById('data-status-text'),
    featuredSection: document.getElementById('featured-section'),
    featuredGrid: document.getElementById('featured-grid'),
    featuredCount: document.getElementById('featured-count'),
    solutionTabs: document.getElementById('solution-tabs'),
    formatChips: document.getElementById('format-chips'),
    topicChips: document.getElementById('topic-chips'),
    sortSelect: document.getElementById('sort-select'),
    btnResetFilters: document.getElementById('btn-reset-filters'),
    btnEmptyReset: document.getElementById('btn-empty-reset'),
    videoModalShareLink: document.getElementById('video-modal-share-link'),
    pitchToneTabs: document.getElementById('pitch-tone-tabs'),
    mobileSolutionSelect: document.getElementById('mobile-solution-select'),
    mobileFormatSelect: document.getElementById('mobile-format-select'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    catalogGrid: document.getElementById('catalog-grid'),
    catalogTitleText: document.getElementById('catalog-title-text'),
    catalogCount: document.getElementById('catalog-count'),
    emptyState: document.getElementById('empty-state'),
    loadMoreWrap: document.getElementById('load-more-wrap'),
    btnLoadMore: document.getElementById('btn-load-more'),
    btnScrollTop: document.getElementById('btn-scroll-top'),
    videoModal: document.getElementById('video-modal'),
    videoModalTitle: document.getElementById('video-modal-title'),
    videoIframe: document.getElementById('video-iframe'),
    videoModalTags: document.getElementById('video-modal-tags'),
    videoModalFormat: document.getElementById('video-modal-format'),
    videoModalDesc: document.getElementById('video-modal-desc'),
    videoModalOpenYt: document.getElementById('video-modal-open-yt'),
    videoModalDownload: document.getElementById('video-modal-download'),
    videoModalHelpful: document.getElementById('video-modal-helpful'),
    videoModalCopy: document.getElementById('video-modal-copy'),
    videoModalClose: document.getElementById('video-modal-close'),
    btnFeedback: document.getElementById('btn-feedback'),
    feedbackModal: document.getElementById('feedback-modal'),
    feedbackModalClose: document.getElementById('feedback-modal-close'),
    feedbackModalCancel: document.getElementById('feedback-modal-cancel'),
    feedbackForm: document.getElementById('feedback-form'),
    feedbackCategory: document.getElementById('feedback-category'),
    feedbackMessage: document.getElementById('feedback-message'),
    feedbackSubmitBtn: document.getElementById('feedback-submit-btn'),
    pitchModal: document.getElementById('pitch-modal'),
    pitchModalClose: document.getElementById('pitch-modal-close'),
    pitchPreviewText: document.getElementById('pitch-preview-text'),
    pitchModalCancel: document.getElementById('pitch-modal-cancel'),
    pitchModalConfirm: document.getElementById('pitch-modal-confirm'),
    btnAdmin: document.getElementById('btn-admin'),
    btnUserId: document.getElementById('btn-user-id'),
    userIdModal: document.getElementById('user-id-modal'),
    userIdModalClose: document.getElementById('user-id-modal-close'),
    userIdForm: document.getElementById('user-id-form'),
    inputUserId: document.getElementById('input-user-id'),
    userIdSubmitBtn: document.getElementById('user-id-submit-btn'),
    userIdError: document.getElementById('user-id-error'),
    adminModal: document.getElementById('admin-modal'),
    adminModalClose: document.getElementById('admin-modal-close'),
    adminDriveLink: document.getElementById('admin-drive-link'),
    inputSheetsUrl: document.getElementById('input-sheets-url'),
    inputDriveUrl: document.getElementById('input-drive-url'),
    adminSaveBtn: document.getElementById('admin-save-btn'),
    adminResetBtn: document.getElementById('admin-reset-btn'),
    toast: document.getElementById('toast')
  };

  function getSheetsApiUrl() {
    return (localStorage.getItem(STORAGE_KEYS.SHEETS_URL) || cfg.SHEETS_API_URL || '').trim();
  }

  function getDriveRootUrl() {
    return (localStorage.getItem(STORAGE_KEYS.DRIVE_URL) || cfg.DRIVE_ROOT_URL || 'https://drive.google.com/drive/my-drive').trim();
  }

  function applyBrandAssets() {
    if (cfg.ASSETS) {
      if (cfg.ASSETS.LOGO_PATH && els.brandLogoImg) {
        els.brandLogoImg.src = cfg.ASSETS.LOGO_PATH;
      }
      if (cfg.ASSETS.FAVICON_PATH && els.siteFavicon) {
        els.siteFavicon.href = cfg.ASSETS.FAVICON_PATH;
      }
    }
  }

  function initGA4() {
    const tagId = String(cfg.GA4_MEASUREMENT_ID || '').trim();
    if (!tagId) return;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };

    if (tagId.toUpperCase().startsWith('GTM-')) {
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tagId)}`;
      document.head.appendChild(script);
    } else {
      window.gtag('js', new Date());
      window.gtag('config', tagId);
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`;
      document.head.appendChild(script);
    }
  }

  function sendAccessLog(logAction, item) {
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({
        event: `showroom_${logAction}`,
        item_id: item ? item.id : '',
        item_title: item ? item.title : '',
        media_type: item ? item.mediaType : '',
        solutions: item ? item.solutionList.join(', ') : ''
      });
    }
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

    const payload = {
      action: 'log',
      userId: state.userId,
      logAction,
      itemId: item ? item.id : '',
      itemTitle: item ? item.title : '',
      mediaType: item ? item.mediaType : '',
      solutions: item ? item.solutionList.join(', ') : '',
      userAgent: navigator.userAgent || ''
    };

    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      keepalive: true
    }).catch(() => {});
  }

  function updateUserIdUi() {
    if (!els.btnUserId) return;
    els.btnUserId.textContent = state.userId ? state.userId : '아이디 등록';
  }

  function openUserIdModal(allowDismiss) {
    if (!els.userIdModal) return;
    els.inputUserId.value = state.userId || '';
    if (els.userIdError) els.userIdError.hidden = true;
    if (els.userIdModalClose) {
      els.userIdModalClose.hidden = !allowDismiss;
    }
    els.userIdModal.dataset.dismissible = allowDismiss ? 'true' : 'false';
    els.userIdModal.classList.add('is-open');
    setTimeout(() => els.inputUserId.focus(), 50);
  }

  function closeUserIdModal() {
    if (!els.userIdModal) return;
    if (els.userIdModal.dataset.dismissible !== 'true' && !state.userId) return;
    els.userIdModal.classList.remove('is-open');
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
    if (data.status !== 'ok') {
      return { ok: false, message: data.message || '사내 아이디 확인에 실패했습니다.' };
    }
    return { ok: true };
  }

  function unlockShowroom(uid, sendViewLog) {
    state.userId = uid;
    localStorage.setItem(STORAGE_KEYS.USER_ID, uid);
    updateUserIdUi();
    closeUserIdModal();
    if (els.mainContent) els.mainContent.hidden = false;
    loadData();
    if (sendViewLog) sendAccessLog('view', null);
  }

  async function initUserIdentity() {
    const params = new URLSearchParams(window.location.search);
    const urlUid = (params.get('uid') || '').trim();
    const savedUid = (localStorage.getItem(STORAGE_KEYS.USER_ID) || '').trim();
    const resolved = urlUid || savedUid;

    if (resolved) {
      try {
        const check = await verifyEmployeeId(resolved);
        if (check.ok) {
          unlockShowroom(resolved, true);
          return;
        }
        localStorage.removeItem(STORAGE_KEYS.USER_ID);
        updateUserIdUi();
        openUserIdModal(false);
        if (els.userIdError) {
          els.userIdError.textContent = check.message;
          els.userIdError.hidden = false;
        }
        return;
      } catch {
        // 네트워크 일시 오류 시 기존 저장 아이디로 진행
        unlockShowroom(resolved, true);
        return;
      }
    }

    updateUserIdUi();
    openUserIdModal(false);
  }

  function parseBoolean(val) {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') return val.trim().toUpperCase() === 'TRUE';
    return Boolean(val);
  }

  function parseSolutions(val) {
    if (Array.isArray(val)) {
      return val.map((s) => String(s).trim()).filter(Boolean);
    }
    if (typeof val === 'string') {
      return val
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return [];
  }

  function extractYouTubeId(url) {
    if (!url) return '';
    try {
      const parsed = new URL(url);
      if (parsed.hostname.includes('youtu.be')) {
        return parsed.pathname.replace('/', '').split('/')[0];
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        return parsed.pathname.split('/')[2] || '';
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return parsed.pathname.split('/')[2] || '';
      }
      return parsed.searchParams.get('v') || '';
    } catch {
      const match = String(url).match(/(?:v=|\/shorts\/|youtu\.be\/|\/embed\/)([A-Za-z0-9_-]{11})/);
      return match ? match[1] : '';
    }
  }

  function normalizeItem(raw, idx) {
    const mediaType = String(raw.mediaType || 'Print Collateral').trim();
    const youtubeUrl = String(raw.youtubeUrl || '').trim();
    const driveFileId = String(raw.driveFileId || '').trim();
    const ytId = extractYouTubeId(youtubeUrl);

    let thumbnailUrl = String(raw.thumbnailUrl || '').trim();
    if (!thumbnailUrl && ytId) {
      thumbnailUrl = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
    } else if (!thumbnailUrl && mediaType === 'Print Collateral' && driveFileId && !driveFileId.startsWith('sample-')) {
      thumbnailUrl = `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveFileId)}&sz=w800`;
    }

    let downloadUrl = String(raw.downloadUrl || '').trim();
    if (!downloadUrl && driveFileId && !driveFileId.startsWith('sample-')) {
      downloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(driveFileId)}`;
    }

    const id = String(raw.id || `ITEM-${idx + 1}`);
    const paperInfo = PAPER_META[id] || {};
    const englishTitle = String(raw.englishTitle || paperInfo.englishTitle || '').trim();
    const journal = String(raw.journal || paperInfo.journal || '').trim();
    const pubYear = String(raw.pubYear || paperInfo.year || '').trim();
    const pmid = String(raw.pmid || paperInfo.pmid || '').trim();

    const rawAudience = String(raw.audience || '').trim().toUpperCase();
    const audience = rawAudience === 'B2C' ? 'B2C' : 'B2B';

    return {
      id,
      driveFileId,
      audience,
      title: String(raw.title || '제목 없음').trim(),
      englishTitle,
      journal,
      pubYear,
      pmid,
      description: normalizeDescription(raw.description),
      mediaType,
      solutionList: parseSolutions(raw.solutions),
      isFeatured: parseBoolean(raw.isFeatured),
      youtubeUrl,
      youtubeId: ytId,
      downloadUrl,
      thumbnailUrl,
      createdAt: String(raw.createdAt || '')
    };
  }

  function setStatus(text, isBackup) {
    els.dataStatusText.textContent = text;
    els.dataStatusPill.classList.toggle('is-backup', Boolean(isBackup));
  }

  function renderSkeletons(count) {
    if (!els.catalogGrid) return;
    if (els.featuredSection) els.featuredSection.hidden = true;
    if (els.emptyState) els.emptyState.hidden = true;
    els.catalogGrid.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const card = document.createElement('div');
      card.className = 'skeleton-card';
      card.innerHTML =
        '<div class="skeleton-thumb"></div>' +
        '<div class="skeleton-body">' +
        '<div class="skeleton-line is-short"></div>' +
        '<div class="skeleton-line is-title"></div>' +
        '<div class="skeleton-line"></div>' +
        '<div class="skeleton-line"></div>' +
        '</div>';
      els.catalogGrid.appendChild(card);
    }
  }

  async function loadData() {
    const apiUrl = getSheetsApiUrl();
    let hasCached = false;

    // 1. 캐시된 시트 데이터가 있으면 즉시 렌더링해 체감 로딩 최소화
    try {
      const cachedRaw = localStorage.getItem(STORAGE_KEYS.CACHE_ITEMS);
      if (cachedRaw) {
        const cachedRows = JSON.parse(cachedRaw);
        if (Array.isArray(cachedRows)) {
          state.items = cachedRows.map(normalizeItem);
          hasCached = true;
          setStatus(`실시간 시트 연동 (${state.items.length}건)`, false);
          renderAll();
        }
      }
    } catch {
      // 캐시 파싱 실패 시 무시
    }

    if (apiUrl) {
      try {
        if (!hasCached) {
          setStatus('시트 동기화 중...', false);
          renderFilterControls();
          renderSkeletons(3);
        }
        const res = await fetch(apiUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        const rows = Array.isArray(payload) ? payload : payload.items || payload.data || [];
        try {
          localStorage.setItem(STORAGE_KEYS.CACHE_ITEMS, JSON.stringify(rows));
        } catch {
          // 저장소 용량 초과 시 무시
        }
        state.items = rows.map(normalizeItem);
        setStatus(`실시간 시트 연동 (${state.items.length}건)`, false);
        applyUrlParamsOnce();
        renderAll();
        return;
      } catch (err) {
        console.warn('Google Sheets API 호출 실패:', err);
        if (hasCached) {
          setStatus(`오프라인 캐시 (${state.items.length}건)`, true);
          return;
        }
      }
    }

    try {
      const res = await fetch('backup_data.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      state.items = (Array.isArray(rows) ? rows : []).map(normalizeItem);
      setStatus(apiUrl ? '시트 연결 실패 · 백업 데이터 표시' : '샘플 백업 데이터 모드', true);
    } catch (err) {
      console.warn('backup_data.json 로드 실패:', err);
      state.items = [];
      setStatus('연결된 데이터 없음', true);
    }

    applyUrlParamsOnce();
    renderAll();
  }

  function applyUrlParamsOnce() {
    if (state.didApplyUrlParams || state.items.length === 0) return;
    state.didApplyUrlParams = true;
    const params = new URLSearchParams(window.location.search);
    const audienceParam = (params.get('audience') || '').toUpperCase();
    const sol = params.get('solution');
    const fmt = params.get('format');
    const topic = params.get('topic');
    const q = params.get('q');
    const sort = params.get('sort');
    const fav = params.get('fav');
    const itemId = params.get('item');

    if (audienceParam === 'B2C' || audienceParam === 'B2B') {
      state.selectedAudience = audienceParam;
    }
    if (sol && SOLUTIONS.includes(sol)) state.selectedSolution = sol;
    if (fmt && MEDIA_TYPES.includes(fmt)) state.selectedFormat = fmt;
    const activeTopics = state.selectedAudience === 'B2C' ? B2C_TOPICS : TOPIC_FILTERS;
    if (topic && activeTopics.some((t) => t.id === topic)) state.selectedTopic = topic;
    if (q) {
      state.searchQuery = q;
      if (els.searchInput) els.searchInput.value = q;
      if (els.searchClear) els.searchClear.classList.add('is-visible');
    }
    if (sort && ['default', 'newest', 'title', 'short_first'].includes(sort)) {
      state.selectedSort = sort;
      if (els.sortSelect) els.sortSelect.value = sort;
    }
    if (fav === '1' || fav === 'true') state.onlyFavorites = true;

    if (itemId) {
      const target = state.items.find((it) => it.id === itemId);
      if (target) {
        state.selectedAudience = target.audience;
        if (isVideoType(target.mediaType)) {
          setTimeout(() => openVideoModal(target), 80);
        }
      }
    }
  }

  function getFormatBadgeClass(mediaType) {
    if (mediaType === 'Long form') return 'is-long';
    if (mediaType === 'Short form') return 'is-short';
    if (mediaType === 'Clinical Paper') return 'is-paper';
    return 'is-print';
  }

  function isVideoType(mediaType) {
    return mediaType === 'Long form' || mediaType === 'Short form';
  }

  function createCardElement(item, isHero = false) {
    const card = document.createElement('article');
    card.className = isHero ? 'media-card is-hero' : 'media-card';

    if (item.mediaType === 'Clinical Paper' && !item.thumbnailUrl) {
      const banner = document.createElement('div');
      banner.className = 'card-paper-banner';
      if (item.downloadUrl) {
        banner.addEventListener('click', () => {
          sendAccessLog('download', item);
          window.open(item.downloadUrl, '_blank', 'noopener,noreferrer');
        });
      }

      const topRow = document.createElement('div');
      topRow.className = 'card-paper-banner-top';

      const formatBadge = document.createElement('span');
      formatBadge.className = `format-badge ${getFormatBadgeClass(item.mediaType)}`;
      formatBadge.textContent = item.mediaType;
      topRow.appendChild(formatBadge);

      const metaParts = [item.journal, item.pubYear, item.pmid ? `PMID ${item.pmid}` : ''].filter(Boolean);
      if (metaParts.length > 0) {
        const metaEl = document.createElement('span');
        metaEl.className = 'paper-citation-meta';
        metaEl.textContent = metaParts.join(' · ');
        topRow.appendChild(metaEl);
      }

      if (item.isFeatured) {
        const starBadge = document.createElement('span');
        starBadge.className = 'featured-star-badge';
        starBadge.textContent = '추천';
        topRow.appendChild(starBadge);
      }

      banner.appendChild(topRow);
      if (item.englishTitle) {
        const enTitle = document.createElement('p');
        enTitle.className = 'paper-en-subtitle';
        enTitle.textContent = item.englishTitle;
        banner.appendChild(enTitle);
      }
      card.appendChild(banner);
    } else {
      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'card-thumb-wrap';

      if (item.thumbnailUrl) {
        const img = document.createElement('img');
        img.className = 'card-thumb';
        img.src = item.thumbnailUrl;
        img.alt = cleanDisplayTitle(item.title);
        img.loading = 'lazy';
        img.onerror = () => {
          img.remove();
          thumbWrap.prepend(createPlaceholder(item));
        };
        thumbWrap.appendChild(img);
      } else {
        thumbWrap.appendChild(createPlaceholder(item));
      }

      if (isVideoType(item.mediaType)) {
        const overlay = document.createElement('div');
        overlay.className = 'card-play-overlay';
        overlay.innerHTML = '<div class="play-circle" aria-hidden="true">▶</div>';
        thumbWrap.appendChild(overlay);
        thumbWrap.addEventListener('click', () => openVideoModal(item));
      } else if (item.downloadUrl) {
        thumbWrap.addEventListener('click', () => {
          sendAccessLog('download', item);
          window.open(item.downloadUrl, '_blank', 'noopener,noreferrer');
        });
      }

      const badgesTop = document.createElement('div');
      badgesTop.className = 'card-badges-top';

      const formatBadge = document.createElement('span');
      formatBadge.className = `format-badge ${getFormatBadgeClass(item.mediaType)}`;
      formatBadge.textContent = item.mediaType;
      badgesTop.appendChild(formatBadge);

      if (item.audience === 'B2C') {
        const b2cBadge = document.createElement('span');
        b2cBadge.className = 'b2c-badge';
        b2cBadge.textContent = '환자용 B2C';
        badgesTop.appendChild(b2cBadge);
      }
      if (item.isFeatured) {
        const starBadge = document.createElement('span');
        starBadge.className = 'featured-star-badge';
        starBadge.textContent = '추천';
        badgesTop.appendChild(starBadge);
      }
      thumbWrap.appendChild(badgesTop);
      card.appendChild(thumbWrap);
    }

    const body = document.createElement('div');
    body.className = 'card-body';

    const tagsEl = document.createElement('div');
    tagsEl.className = 'solution-tags';
    item.solutionList.forEach((sol) => {
      const tag = document.createElement('span');
      tag.className = 'solution-tag';
      tag.textContent = formatSolutionLabel(sol);
      tagsEl.appendChild(tag);
    });

    const titleEl = document.createElement('h3');
    titleEl.className = 'card-title';
    titleEl.textContent = cleanDisplayTitle(item.title);

    const descEl = document.createElement('p');
    descEl.className = 'card-desc';
    descEl.textContent = item.description || '등록된 요약 설명이 없습니다.';

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    if (isVideoType(item.mediaType)) {
      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'btn btn-primary';
      playBtn.textContent = '영상 재생';
      playBtn.addEventListener('click', () => openVideoModal(item));

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-secondary';
      copyBtn.textContent = '멘트 복사';
      copyBtn.addEventListener('click', () => openPitchModal(item));

      const favBtn = createFavoriteButton(item);
      if (item.downloadUrl) {
        const dlBtn = document.createElement('a');
        dlBtn.className = 'btn btn-download';
        dlBtn.href = item.downloadUrl;
        dlBtn.target = '_blank';
        dlBtn.rel = 'noopener noreferrer';
        dlBtn.textContent = '원본 다운로드';
        dlBtn.addEventListener('click', () => sendAccessLog('download', item));
        actions.append(playBtn, dlBtn, copyBtn, favBtn);
      } else {
        actions.append(playBtn, copyBtn, favBtn);
      }
    } else {
      const isPaper = item.mediaType === 'Clinical Paper';
      const dlLink = document.createElement('a');
      dlLink.className = 'btn btn-download';
      dlLink.href = item.downloadUrl || '#';
      dlLink.target = '_blank';
      dlLink.rel = 'noopener noreferrer';
      dlLink.textContent = isPaper ? '논문 원문 보기' : '자료 다운로드';
      if (!item.downloadUrl) {
        dlLink.addEventListener('click', (e) => {
          e.preventDefault();
          showToast(isPaper ? '논문 URL이 아직 등록되지 않았습니다.' : '다운로드 URL이 아직 등록되지 않았습니다.');
        });
      } else {
        dlLink.addEventListener('click', () => sendAccessLog('download', item));
      }

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn btn-secondary';
      copyBtn.textContent = isPaper ? '멘트 복사' : '설명 복사';
      copyBtn.addEventListener('click', () => openPitchModal(item));

      const helpfulBtn = createHelpfulButton(item);
      const favBtn = createFavoriteButton(item);
      actions.append(dlLink, copyBtn, helpfulBtn, favBtn);
    }

    body.append(tagsEl, titleEl, descEl, actions);
    card.append(body);
    return card;
  }

  function createPlaceholder(item) {
    const box = document.createElement('div');
    if (item.mediaType === 'Clinical Paper') {
      box.className = 'card-thumb-placeholder is-paper-thumb';
      const kicker = document.createElement('div');
      kicker.className = 'paper-thumb-kicker';
      kicker.textContent = 'CLINICAL EVIDENCE';
      const title = document.createElement('div');
      title.className = 'paper-thumb-title';
      title.textContent = item.englishTitle || item.title;
      box.append(kicker, title);
      return box;
    }
    box.className = 'card-thumb-placeholder';
    const label = document.createElement('span');
    label.className = 'placeholder-label';
    label.textContent = item.mediaType;
    box.appendChild(label);
    return box;
  }

  function cleanDisplayTitle(title) {
    return String(title || '제목 없음')
      .replace(/\s*#[^\s#]+/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim() || String(title || '제목 없음').trim();
  }

  function getAudienceItems() {
    return state.items.filter((item) => item.audience === state.selectedAudience);
  }

  function getActiveTopicList() {
    return state.selectedAudience === 'B2C' ? B2C_TOPICS : TOPIC_FILTERS;
  }

  function matchesTopic(item, topicId) {
    if (!topicId || topicId === '전체') return true;
    const topic = getActiveTopicList().find((t) => t.id === topicId);
    if (!topic) return true;
    const haystack = `${item.title} ${item.description} ${item.solutionList.join(' ')}`.toLowerCase();
    return topic.keywords.some((kw) => haystack.includes(kw));
  }

  function countByTopic(topicId) {
    return getAudienceItems().filter((item) => {
      const matchSol = state.selectedSolution === '전체' || item.solutionList.includes(state.selectedSolution);
      const matchFmt = state.selectedFormat === '전체' || item.mediaType === state.selectedFormat;
      return matchSol && matchFmt && matchesTopic(item, topicId);
    }).length;
  }

  function countBySolution(sol) {
    return getAudienceItems().filter((item) => {
      const matchSol = sol === '전체' || item.solutionList.includes(sol);
      const matchFmt = state.selectedFormat === '전체' || item.mediaType === state.selectedFormat;
      return matchSol && matchFmt;
    }).length;
  }

  function countByFormat(fmt) {
    return getAudienceItems().filter((item) => {
      const matchSol = state.selectedSolution === '전체' || item.solutionList.includes(state.selectedSolution);
      const matchFmt = fmt === '전체' || item.mediaType === fmt;
      return matchSol && matchFmt;
    }).length;
  }

  function syncAudienceSwitcher() {
    const isB2C = state.selectedAudience === 'B2C';
    document.body.classList.toggle('is-b2c-mode', isB2C);
    if (els.audienceTabB2B) {
      els.audienceTabB2B.classList.toggle('is-active', !isB2C);
      els.audienceTabB2B.setAttribute('aria-selected', !isB2C ? 'true' : 'false');
    }
    if (els.audienceTabB2C) {
      els.audienceTabB2C.classList.toggle('is-active', isB2C);
      els.audienceTabB2C.setAttribute('aria-selected', isB2C ? 'true' : 'false');
    }
    if (els.audienceCountB2B) {
      els.audienceCountB2B.textContent = String(state.items.filter((it) => it.audience === 'B2B').length);
    }
    if (els.audienceCountB2C) {
      els.audienceCountB2C.textContent = String(state.items.filter((it) => it.audience === 'B2C').length);
    }
  }

  function renderFilterControls() {
    syncAudienceSwitcher();
    els.solutionTabs.innerHTML = '';
    if (els.mobileSolutionSelect) els.mobileSolutionSelect.innerHTML = '';

    SOLUTIONS.forEach((sol) => {
      const cnt = countBySolution(sol);
      const isDisabled = sol !== '전체' && cnt === 0;
      const label = `${formatSolutionLabel(sol)} (${cnt})`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.disabled = isDisabled;
      btn.className = `solution-tab${state.selectedSolution === sol ? ' is-active' : ''}${isDisabled ? ' is-disabled' : ''}`;
      btn.setAttribute('aria-selected', state.selectedSolution === sol ? 'true' : 'false');
      btn.textContent = label;
      btn.addEventListener('click', () => {
        if (isDisabled) return;
        state.selectedSolution = sol;
        state.visibleCount = PAGE_SIZE;
        renderFeatured();
        renderFilterControls();
        renderCatalog();
      });
      els.solutionTabs.appendChild(btn);

      if (els.mobileSolutionSelect) {
        const opt = document.createElement('option');
        opt.value = sol;
        opt.textContent = label;
        opt.disabled = isDisabled;
        opt.selected = state.selectedSolution === sol;
        els.mobileSolutionSelect.appendChild(opt);
      }
    });

    const existingLabel = els.formatChips.querySelector('.filter-label');
    els.formatChips.innerHTML = '';
    if (existingLabel) els.formatChips.appendChild(existingLabel);
    if (els.mobileFormatSelect) els.mobileFormatSelect.innerHTML = '';

    MEDIA_TYPES.forEach((fmt) => {
      const cnt = countByFormat(fmt);
      if (fmt !== '전체' && cnt === 0) return;
      const isDisabled = false;
      const label = `${fmt} (${cnt})`;

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.disabled = isDisabled;
      chip.className = `format-chip${state.selectedFormat === fmt ? ' is-active' : ''}`;
      chip.textContent = label;
      chip.addEventListener('click', () => {
        state.selectedFormat = fmt;
        state.visibleCount = PAGE_SIZE;
        renderFeatured();
        renderFilterControls();
        renderCatalog();
      });
      els.formatChips.appendChild(chip);

      if (els.mobileFormatSelect) {
        const opt = document.createElement('option');
        opt.value = fmt;
        opt.textContent = label;
        opt.selected = state.selectedFormat === fmt;
        els.mobileFormatSelect.appendChild(opt);
      }
    });

    if (els.topicChips) {
      els.topicChips.innerHTML = '';

      const favCount = getAudienceItems().filter((item) => isFavorite(item.id)).length;
      const favChip = document.createElement('button');
      favChip.type = 'button';
      favChip.className = `topic-chip is-fav-chip${state.onlyFavorites ? ' is-active' : ''}`;
      favChip.textContent = `★ 내 즐겨찾기 (${favCount})`;
      favChip.addEventListener('click', () => {
        state.onlyFavorites = !state.onlyFavorites;
        state.visibleCount = PAGE_SIZE;
        renderFeatured();
        renderFilterControls();
        renderCatalog();
      });
      els.topicChips.appendChild(favChip);

      getActiveTopicList().forEach((topic) => {
        const cnt = countByTopic(topic.id);
        if (topic.id !== '전체' && cnt === 0) return;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `topic-chip${!state.onlyFavorites && state.selectedTopic === topic.id ? ' is-active' : ''}`;
        chip.textContent = `${topic.label} (${cnt})`;
        chip.addEventListener('click', () => {
          state.onlyFavorites = false;
          state.selectedTopic = topic.id;
          state.visibleCount = PAGE_SIZE;
          renderFeatured();
          renderFilterControls();
          renderCatalog();
        });
        els.topicChips.appendChild(chip);
      });
    }
  }

  function hasActiveFilters() {
    return (
      state.selectedSolution !== '전체' ||
      state.selectedFormat !== '전체' ||
      state.selectedTopic !== '전체' ||
      state.onlyFavorites ||
      state.searchQuery.trim() !== ''
    );
  }

  function resetAllFilters() {
    state.selectedSolution = '전체';
    state.selectedFormat = '전체';
    state.selectedTopic = '전체';
    state.onlyFavorites = false;
    state.searchQuery = '';
    state.visibleCount = PAGE_SIZE;
    if (els.searchInput) els.searchInput.value = '';
    if (els.searchClear) els.searchClear.classList.remove('is-visible');
    renderAll();
  }

  function renderFeatured() {
    const isFiltering = hasActiveFilters();
    const featuredItems = getAudienceItems().filter((item) => item.isFeatured);
    els.featuredCount.textContent = `${featuredItems.length}건`;
    els.featuredGrid.innerHTML = '';
    els.featuredGrid.classList.toggle('is-single-hero', featuredItems.length === 1);

    if (featuredItems.length === 0 || isFiltering) {
      els.featuredSection.hidden = true;
      return;
    }

    els.featuredSection.hidden = false;
    const isSingleHero = featuredItems.length === 1;
    featuredItems.forEach((item) => {
      els.featuredGrid.appendChild(createCardElement(item, isSingleHero));
    });
  }

  function renderCatalog() {
    const query = state.searchQuery.trim().toLowerCase();
    const excludeFeaturedInAll =
      !hasActiveFilters() &&
      !els.featuredSection.hidden;

    const audienceItems = getAudienceItems();
    const filtered = audienceItems.filter((item) => {
      if (excludeFeaturedInAll && item.isFeatured) return false;
      if (state.onlyFavorites && !isFavorite(item.id)) return false;

      const matchSolution =
        state.selectedSolution === '전체' ||
        item.solutionList.includes(state.selectedSolution);

      const matchFormat =
        state.selectedFormat === '전체' ||
        item.mediaType === state.selectedFormat;

      const matchTopic =
        state.selectedTopic === '전체' ||
        matchesTopic(item, state.selectedTopic);

      const matchSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query);

      return matchSolution && matchFormat && matchTopic && matchSearch;
    });

    if (els.btnResetFilters) {
      els.btnResetFilters.hidden = !hasActiveFilters();
    }

    if (state.selectedSort === 'newest') {
      filtered.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } else if (state.selectedSort === 'title') {
      filtered.sort((a, b) => cleanDisplayTitle(a.title).localeCompare(cleanDisplayTitle(b.title), 'ko'));
    } else if (state.selectedSort === 'short_first') {
      filtered.sort((a, b) => {
        const aShort = a.mediaType === 'Short form' ? 0 : 1;
        const bShort = b.mediaType === 'Short form' ? 0 : 1;
        return aShort - bShort || (b.createdAt || '').localeCompare(a.createdAt || '');
      });
    }

    if (els.catalogTitleText) {
      if (query) {
        els.catalogTitleText.textContent = `‘${state.searchQuery.trim()}’ 검색 결과`;
      } else if (state.onlyFavorites) {
        els.catalogTitleText.textContent = '★ 내 즐겨찾기';
      } else {
        const defaultLabel = state.selectedAudience === 'B2C' ? '환자 · 대기실용 콘텐츠 (B2C)' : '전체 콘텐츠';
        const solLabel = state.selectedSolution === '전체' ? defaultLabel : formatSolutionLabel(state.selectedSolution);
        const parts = [solLabel];
        if (state.selectedFormat !== '전체') parts.push(state.selectedFormat);
        if (state.selectedTopic !== '전체') {
          const topicObj = getActiveTopicList().find((t) => t.id === state.selectedTopic);
          parts.push(topicObj ? topicObj.label : state.selectedTopic);
        }
        els.catalogTitleText.textContent = parts.join(' · ');
      }
    }
    els.catalogCount.textContent = `${filtered.length}건`;
    els.catalogGrid.innerHTML = '';

    if (filtered.length === 0) {
      els.emptyState.hidden = false;
      if (els.emptyStateText && els.btnEmptyReset) {
        if (state.selectedAudience === 'B2C' && audienceItems.length === 0) {
          els.emptyStateText.textContent =
            '아직 등록된 환자·대기실용(B2C) 콘텐츠가 없습니다. 구글 시트(ShowroomData)의 audience 열에 B2C를 입력하거나 관리자 페이지에서 지정하면 바로 표시됩니다.';
          els.btnEmptyReset.textContent = '원장님용(B2B) 콘텐츠 보기';
          els.btnEmptyReset.dataset.mode = 'to-b2b';
        } else {
          els.emptyStateText.textContent = '선택한 조건에 맞는 미디어·자료가 없습니다.';
          els.btnEmptyReset.textContent = '필터·검색 초기화';
          els.btnEmptyReset.dataset.mode = 'reset';
        }
      }
      if (els.loadMoreWrap) els.loadMoreWrap.hidden = true;
      return;
    }

    els.emptyState.hidden = true;
    const visibleItems = filtered.slice(0, state.visibleCount);
    visibleItems.forEach((item) => {
      els.catalogGrid.appendChild(createCardElement(item, false));
    });

    if (els.loadMoreWrap && els.btnLoadMore) {
      const hasMore = visibleItems.length < filtered.length;
      els.loadMoreWrap.hidden = !hasMore;
      if (hasMore) {
        els.btnLoadMore.textContent = `더 보기 (${visibleItems.length} / ${filtered.length}건)`;
      }
    }
  }

  function renderAll() {
    renderFeatured();
    renderFilterControls();
    renderCatalog();
  }

  function buildSalesPitchText(item, tone = state.pitchTone) {
    const solutionLabel = item.solutionList && item.solutionList.length > 0 ? formatSolutionLabel(item.solutionList[0]) : '메가젠 솔루션';
    const cleanTitle = cleanDisplayTitle(item.title);
    let intro = `원장님, 안녕하세요! 메가젠임플란트입니다.\n${solutionLabel} 관련하여 진료에 참고하실 만한 자료를 공유드립니다.`;
    let closing = '보시고 궁금하신 점이나 데모·추가 자료가 필요하시면 언제든 편하게 말씀해 주세요!';

    if (item.audience === 'B2C') {
      if (tone === 'b2c_patient') {
        intro = `안녕하세요, OO치과입니다.\n상담받으신 치료 과정에 대해 이해하기 쉽게 정리된 안내 자료를 보내드립니다.`;
        closing = '보시고 궁금하신 점이 있으시면 언제든 편하게 치과로 문의해 주세요!';
      } else if (tone === 'b2c_waiting') {
        intro = `원장님·실장님, 안녕하세요! 메가젠임플란트입니다.\n치과 대기실 TV·DID나 원내 게시용으로 바로 활용하실 수 있는 환자용(B2C) 자료 공유드립니다.`;
        closing = '원본 파일 다운로드나 추가 환자 안내 자료가 필요하시면 언제든 말씀해 주세요!';
      } else {
        intro = `원장님·실장님, 안녕하세요! 메가젠임플란트입니다.\n환자 상담 시 이해를 돕고 동의율을 높이는 데 활용하실 수 있는 환자용(B2C) 안내 자료입니다.`;
        closing = '체어사이드 상담이나 환자 카톡 안내용으로 편하게 활용해 보세요!';
      }
    } else if (tone === 'formal') {
      intro = `안녕하십니까, 원장님. 메가젠임플란트 담당자입니다.\n진료에 실질적인 도움이 될 만한 ${solutionLabel} 공식 자료를 정리해 전달드립니다.`;
      closing = '관련하여 추가 임상 자료나 원내 방문 데모가 필요하시면 언제든 편하게 연락 부탁드립니다. 감사합니다.';
    } else if (tone === 'followup') {
      intro = `원장님, 안녕하세요! 메가젠임플란트입니다.\n지난번 말씀 나누셨던 ${solutionLabel} 관련 핵심 영상 다시 한번 정리해 보내드립니다.`;
      closing = '시간 되실 때 가볍게 확인해 보시고, 다음 방문 때 자세히 안내드리겠습니다!';
    } else if (item.mediaType === 'Short form') {
      intro = `원장님, 안녕하세요! 메가젠임플란트입니다.\n진료 틈틈이 1분 내로 가볍게 보실 수 있는 ${solutionLabel} 핵심 영상 공유드립니다.`;
      closing = '관련 케이스나 장비 데모가 궁금하시면 편하게 회신 주세요!';
    } else if (item.mediaType === 'Clinical Paper') {
      intro = `원장님, 안녕하세요! 메가젠임플란트입니다.\n${solutionLabel} 관련 최신 PubMed 임상 근거 논문을 정리해 공유드립니다.`;
      closing = '학술 자료나 임상 프로토콜 상세 문의는 언제든 말씀해 주세요!';
    } else if (item.mediaType === 'Print Collateral') {
      intro = `원장님, 안녕하세요! 메가젠임플란트입니다.\n${solutionLabel} 핵심 내용을 한눈에 보실 수 있는 브로슈어(PDF)를 보내드립니다.`;
      closing = '인쇄본 전달이나 원내 브리핑이 필요하시면 언제든 말씀해 주세요!';
    }

    const parts = [intro, `[${cleanTitle}]`];
    if (item.description) parts.push(item.description);
    if (item.youtubeUrl) {
      parts.push(`▶ 영상 바로 보기: ${item.youtubeUrl}`);
    }
    if (item.downloadUrl) {
      parts.push(item.mediaType === 'Clinical Paper' ? `▶ 논문 원문 보기: ${item.downloadUrl}` : `▶ 원본 자료 다운로드: ${item.downloadUrl}`);
    }
    parts.push(closing);
    return parts.join('\n\n');
  }

  function renderPitchToneTabs(item) {
    if (!els.pitchToneTabs) return;
    const isB2C = item && item.audience === 'B2C';
    const tones = isB2C
      ? [
          { id: 'b2c_clinic', label: '치과 전달용 (원장님·실장님)' },
          { id: 'b2c_patient', label: '환자 카톡 발송용' },
          { id: 'b2c_waiting', label: '대기실 TV·게시용' }
        ]
      : [
          { id: 'casual', label: '간결한 카톡용' },
          { id: 'formal', label: '정중한 첫 안내용' },
          { id: 'followup', label: '후속 팔로업용' }
        ];
    if (!tones.some((t) => t.id === state.pitchTone)) {
      state.pitchTone = tones[0].id;
    }
    els.pitchToneTabs.innerHTML = '';
    tones.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pitch-tone-btn${state.pitchTone === t.id ? ' is-active' : ''}`;
      btn.dataset.tone = t.id;
      btn.textContent = t.label;
      els.pitchToneTabs.appendChild(btn);
    });
  }

  function syncPitchToneTabs() {
    if (!els.pitchToneTabs) return;
    els.pitchToneTabs.querySelectorAll('.pitch-tone-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tone === state.pitchTone);
    });
  }

  function openPitchModal(item) {
    if (!els.pitchModal || !els.pitchPreviewText) {
      copySalesPitch(item, buildSalesPitchText(item));
      return;
    }
    state.activePitchItem = item;
    renderPitchToneTabs(item);
    els.pitchPreviewText.value = buildSalesPitchText(item, state.pitchTone);
    els.pitchModal.classList.add('is-open');
    setTimeout(() => els.pitchPreviewText.focus(), 50);
  }

  async function copyItemHubLink(item) {
    if (!item) return;
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('item', item.id);
    const shareUrl = url.toString();
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('허브 공유 링크를 복사했습니다.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('허브 공유 링크가 복사되었습니다.');
    }
  }

  function getFavoriteIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.FAVORITE_IDS);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function isFavorite(itemId) {
    return getFavoriteIds().includes(itemId);
  }

  function toggleFavorite(item) {
    if (!item) return;
    const ids = getFavoriteIds();
    const idx = ids.indexOf(item.id);
    if (idx >= 0) {
      ids.splice(idx, 1);
      showToast('즐겨찾기에서 해제했습니다.');
    } else {
      ids.push(item.id);
      showToast('★ 내 즐겨찾기에 저장했습니다.');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.FAVORITE_IDS, JSON.stringify(ids));
    } catch {}
    renderAll();
  }

  function createFavoriteButton(item) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const active = isFavorite(item.id);
    btn.className = `btn btn-secondary btn-fav-card${active ? ' is-active' : ''}`;
    btn.setAttribute('aria-label', active ? '즐겨찾기 해제' : '즐겨찾기 추가');
    btn.title = active ? '즐겨찾기 해제' : '내 즐겨찾기에 저장';
    btn.textContent = active ? '★' : '☆';
    btn.addEventListener('click', () => toggleFavorite(item));
    return btn;
  }

  function closePitchModal() {
    if (!els.pitchModal) return;
    els.pitchModal.classList.remove('is-open');
    state.activePitchItem = null;
  }

  async function copySalesPitch(item, customText) {
    const text = customText !== undefined ? customText : buildSalesPitchText(item);
    if (item) sendAccessLog('copy', item);
    try {
      await navigator.clipboard.writeText(text);
      showToast('영업 멘트 및 링크가 클립보드에 복사되었습니다.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('영업 멘트 및 링크가 복사되었습니다.');
    }
  }

  function getHelpfulIds() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.HELPFUL_IDS);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function isMarkedHelpful(itemId) {
    return getHelpfulIds().includes(itemId);
  }

  function syncHelpfulButtonState(btn, itemId) {
    if (!btn) return;
    const active = isMarkedHelpful(itemId);
    btn.classList.toggle('is-active', active);
    btn.textContent = active ? '도움됨 ✓' : '도움돼요';
  }

  function markItemHelpful(item, btn) {
    if (!item) return;
    const ids = getHelpfulIds();
    if (!ids.includes(item.id)) {
      ids.push(item.id);
      try {
        localStorage.setItem(STORAGE_KEYS.HELPFUL_IDS, JSON.stringify(ids));
      } catch {}
      sendAccessLog('helpful', item);
      showToast('피드백이 기록되었습니다.');
    } else {
      showToast('이미 도움돼요를 누르신 자료입니다.');
    }
    syncHelpfulButtonState(btn, item.id);
    if (els.videoModalHelpful && state.activeModalItem && state.activeModalItem.id === item.id) {
      syncHelpfulButtonState(els.videoModalHelpful, item.id);
    }
  }

  function createHelpfulButton(item) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary btn-helpful';
    btn.style.flex = '0 0 auto';
    syncHelpfulButtonState(btn, item.id);
    btn.addEventListener('click', () => markItemHelpful(item, btn));
    return btn;
  }

  function openFeedbackModal() {
    if (!els.feedbackModal) return;
    if (els.feedbackMessage) els.feedbackMessage.value = '';
    els.feedbackModal.classList.add('is-open');
    if (els.feedbackMessage) setTimeout(() => els.feedbackMessage.focus(), 50);
  }

  function closeFeedbackModal() {
    if (!els.feedbackModal) return;
    els.feedbackModal.classList.remove('is-open');
  }

  function openVideoModal(item) {
    state.activeModalItem = item;
    if (els.videoModalHelpful) {
      syncHelpfulButtonState(els.videoModalHelpful, item.id);
    }
    els.videoModalTitle.textContent = cleanDisplayTitle(item.title);
    els.videoModalDesc.textContent = item.description || '등록된 요약 설명이 없습니다.';
    els.videoModalOpenYt.href = item.youtubeUrl || '#';
    els.videoModalOpenYt.style.display = item.youtubeUrl ? 'inline-flex' : 'none';
    if (els.videoModalDownload) {
      els.videoModalDownload.href = item.downloadUrl || '#';
      els.videoModalDownload.style.display = item.downloadUrl ? 'inline-flex' : 'none';
    }

    els.videoModalFormat.textContent = item.mediaType;
    els.videoModalFormat.className = `format-badge ${getFormatBadgeClass(item.mediaType)}`;

    els.videoModalTags.innerHTML = '';
    item.solutionList.forEach((sol) => {
      const tag = document.createElement('span');
      tag.className = 'solution-tag';
      tag.textContent = formatSolutionLabel(sol);
      els.videoModalTags.appendChild(tag);
    });

    if (els.videoIframe && els.videoIframe.parentElement) {
      els.videoIframe.parentElement.classList.toggle('is-short', item.mediaType === 'Short form');
    }

    if (item.youtubeId) {
      els.videoIframe.referrerPolicy = 'strict-origin-when-cross-origin';
      els.videoIframe.src = `https://www.youtube.com/embed/${item.youtubeId}?rel=0&playsinline=1`;
    } else {
      els.videoIframe.src = '';
      showToast('유효한 유튜브 URL이 없어 임베드를 표시할 수 없습니다.');
    }

    els.videoModal.classList.add('is-open');
    sendAccessLog('play', item);
  }

  function closeVideoModal() {
    els.videoModal.classList.remove('is-open');
    els.videoIframe.src = '';
    state.activeModalItem = null;
  }

  function openAdminModal() {
    els.inputSheetsUrl.value = getSheetsApiUrl();
    els.inputDriveUrl.value = getDriveRootUrl();
    els.adminDriveLink.href = getDriveRootUrl();
    els.adminModal.classList.add('is-open');
  }

  function closeAdminModal() {
    els.adminModal.classList.remove('is-open');
  }

  let toastTimer = null;
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2600);
  }

  function bindEvents() {
    if (els.mobileSolutionSelect) {
      els.mobileSolutionSelect.addEventListener('change', (e) => {
        state.selectedSolution = e.target.value;
        state.visibleCount = PAGE_SIZE;
        renderFeatured();
        renderFilterControls();
        renderCatalog();
      });
    }
    if (els.mobileFormatSelect) {
      els.mobileFormatSelect.addEventListener('change', (e) => {
        state.selectedFormat = e.target.value;
        state.visibleCount = PAGE_SIZE;
        renderFeatured();
        renderFilterControls();
        renderCatalog();
      });
    }

    els.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      state.visibleCount = PAGE_SIZE;
      els.searchClear.classList.toggle('is-visible', Boolean(state.searchQuery));
      renderFeatured();
      renderCatalog();
    });

    els.searchClear.addEventListener('click', () => {
      state.searchQuery = '';
      state.visibleCount = PAGE_SIZE;
      els.searchInput.value = '';
      els.searchClear.classList.remove('is-visible');
      renderFeatured();
      renderCatalog();
      els.searchInput.focus();
    });

    if (els.sortSelect) {
      els.sortSelect.addEventListener('change', (e) => {
        state.selectedSort = e.target.value;
        state.visibleCount = PAGE_SIZE;
        renderCatalog();
      });
    }

    [els.audienceTabB2B, els.audienceTabB2C].forEach((tab) => {
      if (!tab) return;
      tab.addEventListener('click', () => {
        const nextAudience = tab.dataset.audience === 'B2C' ? 'B2C' : 'B2B';
        if (state.selectedAudience === nextAudience) return;
        state.selectedAudience = nextAudience;
        state.selectedSolution = '전체';
        state.selectedFormat = '전체';
        state.selectedTopic = '전체';
        state.onlyFavorites = false;
        state.visibleCount = PAGE_SIZE;
        renderAll();
      });
    });

    if (els.btnResetFilters) {
      els.btnResetFilters.addEventListener('click', resetAllFilters);
    }

    if (els.btnEmptyReset) {
      els.btnEmptyReset.addEventListener('click', () => {
        if (els.btnEmptyReset.dataset.mode === 'to-b2b') {
          state.selectedAudience = 'B2B';
        }
        resetAllFilters();
      });
    }

    if (els.videoModalShareLink) {
      els.videoModalShareLink.addEventListener('click', () => {
        if (state.activeModalItem) copyItemHubLink(state.activeModalItem);
      });
    }

    if (els.pitchToneTabs) {
      els.pitchToneTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('.pitch-tone-btn');
        if (!btn || !btn.dataset.tone) return;
        state.pitchTone = btn.dataset.tone;
        syncPitchToneTabs();
        if (state.activePitchItem && els.pitchPreviewText) {
          els.pitchPreviewText.value = buildSalesPitchText(state.activePitchItem, state.pitchTone);
        }
      });
    }

    if (els.btnLoadMore) {
      els.btnLoadMore.addEventListener('click', () => {
        state.visibleCount += PAGE_SIZE;
        renderCatalog();
      });
    }

    if (els.btnScrollTop) {
      window.addEventListener('scroll', () => {
        els.btnScrollTop.hidden = window.scrollY < 400;
      }, { passive: true });
      els.btnScrollTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    els.videoModalClose.addEventListener('click', closeVideoModal);
    els.videoModal.addEventListener('click', (e) => {
      if (e.target === els.videoModal) closeVideoModal();
    });

    els.videoModalCopy.addEventListener('click', () => {
      if (state.activeModalItem) openPitchModal(state.activeModalItem);
    });

    if (els.pitchModalClose) {
      els.pitchModalClose.addEventListener('click', closePitchModal);
    }
    if (els.pitchModalCancel) {
      els.pitchModalCancel.addEventListener('click', closePitchModal);
    }
    if (els.pitchModal) {
      els.pitchModal.addEventListener('click', (e) => {
        if (e.target === els.pitchModal) closePitchModal();
      });
    }
    if (els.pitchModalConfirm) {
      els.pitchModalConfirm.addEventListener('click', async () => {
        const text = els.pitchPreviewText ? els.pitchPreviewText.value : '';
        await copySalesPitch(state.activePitchItem, text);
        closePitchModal();
      });
    }

    if (els.videoModalDownload) {
      els.videoModalDownload.addEventListener('click', () => {
        if (state.activeModalItem) sendAccessLog('download', state.activeModalItem);
      });
    }

    if (els.videoModalHelpful) {
      els.videoModalHelpful.addEventListener('click', () => {
        if (state.activeModalItem) markItemHelpful(state.activeModalItem, els.videoModalHelpful);
      });
    }

    if (els.btnFeedback) {
      els.btnFeedback.addEventListener('click', openFeedbackModal);
    }
    if (els.feedbackModalClose) {
      els.feedbackModalClose.addEventListener('click', closeFeedbackModal);
    }
    if (els.feedbackModalCancel) {
      els.feedbackModalCancel.addEventListener('click', closeFeedbackModal);
    }
    if (els.feedbackModal) {
      els.feedbackModal.addEventListener('click', (e) => {
        if (e.target === els.feedbackModal) closeFeedbackModal();
      });
    }
    if (els.feedbackForm) {
      els.feedbackForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const apiUrl = getSheetsApiUrl();
        const category = els.feedbackCategory ? els.feedbackCategory.value : '기타 의견';
        const message = els.feedbackMessage ? els.feedbackMessage.value.trim() : '';
        if (!message) return;

        if (els.feedbackSubmitBtn) {
          els.feedbackSubmitBtn.disabled = true;
          els.feedbackSubmitBtn.textContent = '전송 중...';
        }

        try {
          const res = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({
              action: 'feedback',
              userId: state.userId,
              category,
              message
            })
          });
          const data = await res.json();
          if (data.status !== 'ok') throw new Error(data.message || '전송 실패');
          closeFeedbackModal();
          showToast('소중한 의견이 시트에 전달되었습니다.');
        } catch (err) {
          showToast('전송 중 오류가 발생했습니다: ' + err.message);
        } finally {
          if (els.feedbackSubmitBtn) {
            els.feedbackSubmitBtn.disabled = false;
            els.feedbackSubmitBtn.textContent = '보내기';
          }
        }
      });
    }

    if (els.btnUserId) {
      els.btnUserId.addEventListener('click', () => openUserIdModal(true));
    }
    if (els.userIdModalClose) {
      els.userIdModalClose.addEventListener('click', closeUserIdModal);
    }
    if (els.userIdModal) {
      els.userIdModal.addEventListener('click', (e) => {
        if (e.target === els.userIdModal) closeUserIdModal();
      });
    }
    if (els.userIdForm) {
      els.userIdForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const uid = els.inputUserId.value.trim();
        if (!uid) return;

        if (els.userIdError) els.userIdError.hidden = true;
        if (els.userIdSubmitBtn) {
          els.userIdSubmitBtn.disabled = true;
          els.userIdSubmitBtn.textContent = '확인 중...';
        }

        try {
          const check = await verifyEmployeeId(uid);
          if (!check.ok) {
            if (els.userIdError) {
              els.userIdError.textContent = check.message;
              els.userIdError.hidden = false;
            }
            return;
          }

          const isFirstEntry = !state.userId;
          unlockShowroom(uid, isFirstEntry);
          showToast(`${uid}님으로 접속되었습니다.`);
        } catch (err) {
          if (els.userIdError) {
            els.userIdError.textContent = '확인 중 오류가 발생했습니다: ' + err.message;
            els.userIdError.hidden = false;
          }
        } finally {
          if (els.userIdSubmitBtn) {
            els.userIdSubmitBtn.disabled = false;
            els.userIdSubmitBtn.textContent = '확인하고 시작';
          }
        }
      });
    }

    els.adminModalClose.addEventListener('click', closeAdminModal);
    els.adminModal.addEventListener('click', (e) => {
      if (e.target === els.adminModal) closeAdminModal();
    });

    els.adminSaveBtn.addEventListener('click', () => {
      const sheetsVal = els.inputSheetsUrl.value.trim();
      const driveVal = els.inputDriveUrl.value.trim();

      if (sheetsVal) localStorage.setItem(STORAGE_KEYS.SHEETS_URL, sheetsVal);
      else localStorage.removeItem(STORAGE_KEYS.SHEETS_URL);

      if (driveVal) localStorage.setItem(STORAGE_KEYS.DRIVE_URL, driveVal);
      else localStorage.removeItem(STORAGE_KEYS.DRIVE_URL);

      closeAdminModal();
      showToast('설정이 저장되었습니다. 데이터를 다시 불러옵니다.');
      loadData();
    });

    els.adminResetBtn.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEYS.SHEETS_URL);
      localStorage.removeItem(STORAGE_KEYS.DRIVE_URL);
      els.inputSheetsUrl.value = cfg.SHEETS_API_URL || '';
      els.inputDriveUrl.value = cfg.DRIVE_ROOT_URL || '';
      els.adminDriveLink.href = getDriveRootUrl();
      showToast('기본 설정(config.js)으로 복원되었습니다.');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeFeedbackModal();
        closePitchModal();
        closeVideoModal();
        closeAdminModal();
        closeUserIdModal();
      }
    });
  }

  applyBrandAssets();
  initGA4();
  bindEvents();
  initUserIdentity();
})();
