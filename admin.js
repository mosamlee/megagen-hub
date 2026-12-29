(() => {
  const SESSION_PW_KEY = 'megagen_admin_password';
  const STORAGE_KEYS = {
    SHEETS_URL: 'megagen_hub_sheets_api_url',
    DRIVE_URL: 'megagen_hub_drive_root_url'
  };

  const cfg = window.MEGAGEN_CONFIG || {};
  const SOLUTIONS = cfg.SOLUTIONS || ['전체'];
  const MEDIA_TYPES = cfg.MEDIA_TYPES || ['전체', 'Print Collateral', 'Long form', 'Short form'];
  const SOLUTION_OPTIONS = SOLUTIONS.filter((s) => s !== '전체');

  const state = {
    allItems: [],
    filterAudience: 'all',
    filterSolution: '전체',
    filterFormat: '전체',
    filterFeatured: 'all',
    filterTier: 'all',
    filterStatus: 'all',
    sortBy: 'newest',
    searchQuery: '',
    editingId: null
  };

  const els = {
    brandLogoImg: document.getElementById('brand-logo-img'),
    siteFavicon: document.getElementById('site-favicon'),
    btnLogout: document.getElementById('btn-logout'),
    loginSection: document.getElementById('login-section'),
    loginForm: document.getElementById('login-form'),
    passwordInput: document.getElementById('admin-password'),
    btnLogin: document.getElementById('btn-login'),
    loginError: document.getElementById('login-error'),
    dashboardSection: document.getElementById('dashboard-section'),
    adminTotalCount: document.getElementById('admin-total-count'),
    btnSync: document.getElementById('btn-sync'),
    btnDriveFolder: document.getElementById('btn-drive-folder'),
    filterAudience: document.getElementById('admin-filter-audience'),
    filterSolution: document.getElementById('admin-filter-solution'),
    filterFormat: document.getElementById('admin-filter-format'),
    filterFeatured: document.getElementById('admin-filter-featured'),
    filterTier: document.getElementById('admin-filter-tier'),
    filterStatus: document.getElementById('admin-filter-status'),
    sortSelect: document.getElementById('admin-sort'),
    searchInput: document.getElementById('admin-search-input'),
    adminList: document.getElementById('admin-list'),
    adminEmpty: document.getElementById('admin-empty'),
    toast: document.getElementById('toast')
  };

  let adminPassword = sessionStorage.getItem(SESSION_PW_KEY) || '';
  let toastTimer = null;

  function getApiUrl() {
    return (localStorage.getItem(STORAGE_KEYS.SHEETS_URL) || cfg.SHEETS_API_URL || '').trim();
  }

  function getDriveUrl() {
    return (localStorage.getItem(STORAGE_KEYS.DRIVE_URL) || cfg.DRIVE_ROOT_URL || 'https://drive.google.com/drive/my-drive').trim();
  }

  function applyBrandAssets() {
    if (cfg.ASSETS) {
      if (cfg.ASSETS.LOGO_PATH && els.brandLogoImg) els.brandLogoImg.src = cfg.ASSETS.LOGO_PATH;
      if (cfg.ASSETS.FAVICON_PATH && els.siteFavicon) els.siteFavicon.href = cfg.ASSETS.FAVICON_PATH;
    }
    if (els.btnDriveFolder) {
      els.btnDriveFolder.href = getDriveUrl();
    }
  }

  function formatSolutionLabel(sol) {
    return sol === 'Waterlase_Biolase' ? 'Waterlase · Biolase' : sol;
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 2800);
  }

  function parseBoolean(val) {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') return val.trim().toUpperCase() === 'TRUE';
    return Boolean(val);
  }

  function parseSolutions(val) {
    if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
    if (typeof val === 'string') {
      return val.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return [];
  }

  function getFormatBadgeClass(mediaType) {
    if (mediaType === 'Long form') return 'is-long';
    if (mediaType === 'Short form') return 'is-short';
    return 'is-print';
  }

  function initFilterOptions() {
    if (els.filterSolution) {
      els.filterSolution.innerHTML = '';
      SOLUTIONS.forEach((sol) => {
        const opt = document.createElement('option');
        opt.value = sol;
        opt.textContent = sol === '전체' ? '솔루션: 전체' : formatSolutionLabel(sol);
        els.filterSolution.appendChild(opt);
      });
    }
    if (els.filterFormat) {
      els.filterFormat.innerHTML = '';
      MEDIA_TYPES.forEach((fmt) => {
        const opt = document.createElement('option');
        opt.value = fmt;
        opt.textContent = fmt === '전체' ? '포맷: 전체' : fmt;
        els.filterFormat.appendChild(opt);
      });
    }
  }

  async function postApi(payload) {
    const apiUrl = getApiUrl();
    if (!apiUrl) {
      throw new Error('config.js에 SHEETS_API_URL이 설정되어 있지 않습니다.');
    }

    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({ ...payload, password: adminPassword })
    });

    if (!res.ok) {
      throw new Error(`서버 응답 오류 (HTTP ${res.status})`);
    }

    const data = await res.json();
    if (data.status !== 'ok') {
      const err = new Error(data.message || '요청 처리 중 오류가 발생했습니다.');
      err.code = data.code || '';
      throw err;
    }
    return data;
  }

  async function fetchItems() {
    const apiUrl = getApiUrl();
    if (!apiUrl) throw new Error('SHEETS_API_URL이 비어 있습니다.');
    const res = await fetch(apiUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    return Array.isArray(payload) ? payload : payload.items || [];
  }

  function showLogin(errorMessage = '') {
    els.loginSection.hidden = false;
    els.dashboardSection.hidden = true;
    els.btnLogout.hidden = true;
    if (errorMessage) {
      els.loginError.textContent = errorMessage;
      els.loginError.hidden = false;
    } else {
      els.loginError.hidden = true;
    }
  }

  function showDashboard() {
    els.loginSection.hidden = true;
    els.dashboardSection.hidden = false;
    els.btnLogout.hidden = false;
    els.loginError.hidden = true;
  }

  async function loadAndRenderItems() {
    try {
      const items = await fetchItems();
      state.allItems = items.map((raw) => ({
        ...raw,
        id: String(raw.id || '').trim(),
        audience: String(raw.audience || '').trim().toUpperCase() === 'B2C' ? 'B2C' : 'B2B',
        tier: String(raw.tier || '').trim() === '참고' ? '참고' : '추천',
        status: String(raw.status || '').trim(),
        title: String(raw.title || '').trim(),
        description: String(raw.description || '').trim(),
        mediaType: String(raw.mediaType || 'Print Collateral').trim(),
        solutionList: parseSolutions(raw.solutions),
        isFeatured: parseBoolean(raw.isFeatured),
        youtubeUrl: String(raw.youtubeUrl || '').trim(),
        downloadUrl: String(raw.downloadUrl || '').trim(),
        thumbnailUrl: String(raw.thumbnailUrl || '').trim(),
        createdAt: String(raw.createdAt || '')
      }));
      renderList();
    } catch (err) {
      showToast('데이터를 불러오지 못했습니다: ' + err.message);
    }
  }

  function getFilteredItems() {
    const query = state.searchQuery.trim().toLowerCase();
    const list = state.allItems.filter((item) => {
      const matchAud = state.filterAudience === 'all' || item.audience === state.filterAudience;
      const matchSol = state.filterSolution === '전체' || item.solutionList.includes(state.filterSolution);
      const matchFmt = state.filterFormat === '전체' || item.mediaType === state.filterFormat;
      const matchFeat =
        state.filterFeatured === 'all' ||
        (state.filterFeatured === 'featured' && item.isFeatured) ||
        (state.filterFeatured === 'normal' && !item.isFeatured);
      const matchTier = state.filterTier === 'all' || item.tier === state.filterTier;
      const isHidden = item.status === '숨김' || item.status === '보류';
      const matchStatus =
        state.filterStatus === 'all' ||
        (state.filterStatus === 'visible' && !isHidden) ||
        (state.filterStatus === 'hidden' && isHidden);
      const matchQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query);
      return matchAud && matchSol && matchFmt && matchFeat && matchTier && matchStatus && matchQuery;
    });

    list.sort((a, b) => {
      if (state.sortBy === 'title') {
        return a.title.localeCompare(b.title, 'ko');
      }
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    return list;
  }

  function renderList() {
    const filtered = getFilteredItems();
    els.adminTotalCount.textContent =
      filtered.length === state.allItems.length
        ? `${state.allItems.length}건`
        : `${filtered.length}건 / 전체 ${state.allItems.length}건`;

    els.adminList.innerHTML = '';
    if (filtered.length === 0) {
      els.adminList.hidden = true;
      els.adminEmpty.hidden = false;
      return;
    }

    els.adminList.hidden = false;
    els.adminEmpty.hidden = true;
    filtered.forEach((item) => {
      els.adminList.appendChild(createCompactRow(item));
    });
  }

  function createCompactRow(item) {
    const wrap = document.createElement('div');
    wrap.className = 'admin-row-wrap';
    const isEditing = state.editingId === item.id;

    const row = document.createElement('div');
    row.className = isEditing ? 'admin-row is-editing' : 'admin-row';

    // 1. Mini thumbnail
    const thumb = document.createElement('div');
    thumb.className = 'admin-row-thumb';
    if (item.thumbnailUrl) {
      const img = document.createElement('img');
      img.src = item.thumbnailUrl;
      img.alt = '';
      img.loading = 'lazy';
      img.onerror = () => {
        img.remove();
        thumb.textContent = item.mediaType === 'Print Collateral' ? 'PDF' : 'VIDEO';
      };
      thumb.appendChild(img);
    } else {
      thumb.textContent = item.mediaType === 'Print Collateral' ? 'PDF' : 'VIDEO';
    }

    // 2. Main title + meta
    const main = document.createElement('div');
    main.className = 'admin-row-main';

    const titleEl = document.createElement('div');
    titleEl.className = 'admin-row-title';
    titleEl.textContent = item.title || '(제목 없음)';
    titleEl.title = item.title;

    const sub = document.createElement('div');
    sub.className = 'admin-row-sub';

    const fmtBadge = document.createElement('span');
    fmtBadge.className = `format-badge ${getFormatBadgeClass(item.mediaType)}`;
    fmtBadge.style.padding = '2px 7px';
    fmtBadge.style.fontSize = '11px';
    fmtBadge.textContent = item.mediaType;
    sub.appendChild(fmtBadge);

    item.solutionList.forEach((sol) => {
      const tag = document.createElement('span');
      tag.className = 'solution-tag';
      tag.style.padding = '2px 7px';
      tag.style.fontSize = '11px';
      tag.textContent = formatSolutionLabel(sol);
      sub.appendChild(tag);
    });

    if (item.tier === '참고') {
      const tierTag = document.createElement('span');
      tierTag.className = 'solution-tag';
      tierTag.style.padding = '2px 7px';
      tierTag.style.fontSize = '11px';
      tierTag.style.background = '#e2e8f0';
      tierTag.style.color = '#334155';
      tierTag.textContent = '참고';
      sub.appendChild(tierTag);
    }

    if (item.status === '숨김' || item.status === '보류') {
      const stTag = document.createElement('span');
      stTag.className = 'solution-tag';
      stTag.style.padding = '2px 7px';
      stTag.style.fontSize = '11px';
      stTag.style.background = '#fee2e2';
      stTag.style.color = '#b91c1c';
      stTag.textContent = item.status;
      sub.appendChild(stTag);
    }

    if (item.createdAt) {
      const dateSpan = document.createElement('span');
      dateSpan.textContent = new Date(item.createdAt).toLocaleDateString('ko-KR');
      sub.appendChild(dateSpan);
    }

    main.append(titleEl, sub);

    // 3. Direct preview link
    const previewUrl = item.youtubeUrl || item.downloadUrl;
    const linkEl = document.createElement(previewUrl ? 'a' : 'span');
    linkEl.className = 'admin-row-link';
    if (previewUrl) {
      linkEl.href = previewUrl;
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      linkEl.textContent = item.youtubeUrl ? '영상 보기' : '자료 보기';
    } else {
      linkEl.style.opacity = '0.4';
      linkEl.textContent = '링크 없음';
    }

    // 4. Instant Featured toggle
    const toggleLabel = document.createElement('label');
    toggleLabel.className = 'toggle-switch';
    toggleLabel.title = '주요 추천 상시 노출 전환';
    const toggleInput = document.createElement('input');
    toggleInput.type = 'checkbox';
    toggleInput.checked = item.isFeatured;
    toggleInput.addEventListener('change', async () => {
      const nextVal = toggleInput.checked;
      toggleInput.disabled = true;
      try {
        await postApi({ action: 'update', id: item.id, isFeatured: nextVal });
        item.isFeatured = nextVal;
        showToast(nextVal ? '주요 추천에 등록되었습니다.' : '주요 추천에서 해제되었습니다.');
        if (state.filterFeatured !== 'all') renderList();
      } catch (err) {
        toggleInput.checked = !nextVal;
        if (err.code === 'UNAUTHORIZED') {
          sessionStorage.removeItem(SESSION_PW_KEY);
          showLogin('인증이 만료되었거나 비밀번호가 일치하지 않습니다.');
        } else {
          showToast('추천 상태 변경 실패: ' + err.message);
        }
      } finally {
        toggleInput.disabled = false;
      }
    });
    const toggleSlider = document.createElement('span');
    toggleSlider.className = 'toggle-slider';
    const toggleText = document.createElement('span');
    toggleText.style.fontSize = '12.5px';
    toggleText.textContent = '추천';
    toggleLabel.append(toggleInput, toggleSlider, toggleText);

    // 5. Edit / Delete buttons
    const actions = document.createElement('div');
    actions.className = 'admin-row-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = isEditing ? 'btn btn-primary admin-btn-sm' : 'btn btn-secondary admin-btn-sm';
    editBtn.style.flex = '0 0 auto';
    editBtn.textContent = isEditing ? '접기' : '수정';
    editBtn.addEventListener('click', () => {
      state.editingId = isEditing ? null : item.id;
      renderList();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger admin-btn-sm';
    deleteBtn.textContent = '삭제';
    deleteBtn.addEventListener('click', async () => {
      if (!confirm(`"${item.title || item.id}" 항목을 시트에서 삭제할까요?`)) return;
      deleteBtn.disabled = true;
      deleteBtn.textContent = '삭제 중...';
      try {
        await postApi({ action: 'delete', id: item.id });
        state.allItems = state.allItems.filter((x) => x.id !== item.id);
        if (state.editingId === item.id) state.editingId = null;
        renderList();
        showToast('항목이 삭제되었습니다.');
      } catch (err) {
        if (err.code === 'UNAUTHORIZED') {
          sessionStorage.removeItem(SESSION_PW_KEY);
          showLogin('인증이 만료되었거나 비밀번호가 일치하지 않습니다.');
        } else {
          showToast('삭제 실패: ' + err.message);
        }
        deleteBtn.disabled = false;
        deleteBtn.textContent = '삭제';
      }
    });

    actions.append(editBtn, deleteBtn);
    row.append(thumb, main, linkEl, toggleLabel, actions);
    wrap.appendChild(row);

    if (isEditing) {
      wrap.appendChild(createInlineEditor(item));
    }

    return wrap;
  }

  function createInlineEditor(item) {
    const editor = document.createElement('div');
    editor.className = 'admin-row-editor';

    const titleGroup = document.createElement('div');
    const titleLabel = document.createElement('label');
    titleLabel.className = 'form-label';
    titleLabel.textContent = `제목 (${item.id})`;
    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'form-input';
    titleInput.value = item.title;
    titleGroup.append(titleLabel, titleInput);

    const descGroup = document.createElement('div');
    const descLabel = document.createElement('label');
    descLabel.className = 'form-label';
    descLabel.textContent = '원장님 전달용 3줄 요약';
    const descInput = document.createElement('textarea');
    descInput.className = 'admin-textarea';
    descInput.value = item.description;
    descGroup.append(descLabel, descInput);

    const solGroup = document.createElement('div');
    const solLabel = document.createElement('label');
    solLabel.className = 'form-label';
    solLabel.textContent = '노출 솔루션 (복수 선택 가능)';
    const checkWrap = document.createElement('div');
    checkWrap.className = 'solution-checkbox-group';

    const checkboxes = SOLUTION_OPTIONS.map((sol) => {
      const lbl = document.createElement('label');
      lbl.className = 'solution-check-label';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = sol;
      cb.checked = item.solutionList.includes(sol);
      lbl.append(cb, document.createTextNode(formatSolutionLabel(sol)));
      checkWrap.appendChild(lbl);
      return cb;
    });
    solGroup.append(solLabel, checkWrap);

    const audGroup = document.createElement('div');
    const audLabel = document.createElement('label');
    audLabel.className = 'form-label';
    audLabel.textContent = '콘텐츠 대상 (B2B / B2C)';
    const audSelect = document.createElement('select');
    audSelect.className = 'admin-filter-select';
    audSelect.innerHTML =
      '<option value="B2B">원장님 · 임상용 (B2B)</option>' +
      '<option value="B2C">환자 · 대기실용 (B2C)</option>';
    audSelect.value = item.audience === 'B2C' ? 'B2C' : 'B2B';
    audGroup.append(audLabel, audSelect);

    const tierGroup = document.createElement('div');
    const tierLabel = document.createElement('label');
    tierLabel.className = 'form-label';
    tierLabel.textContent = '용도 구분 (추천 / 참고)';
    const tierSelect = document.createElement('select');
    tierSelect.className = 'admin-filter-select';
    tierSelect.innerHTML =
      '<option value="추천">추천 (제안용)</option>' +
      '<option value="참고">참고 (핸즈온·AS)</option>';
    tierSelect.value = item.tier === '참고' ? '참고' : '추천';
    tierGroup.append(tierLabel, tierSelect);

    const statusGroup = document.createElement('div');
    const statusLabel = document.createElement('label');
    statusLabel.className = 'form-label';
    statusLabel.textContent = '노출 상태 (노출 / 숨김 / 보류)';
    const statusSelect = document.createElement('select');
    statusSelect.className = 'admin-filter-select';
    statusSelect.innerHTML =
      '<option value="">노출 중</option>' +
      '<option value="숨김">숨김 (비노출 · 삭제 안 함)</option>' +
      '<option value="보류">보류 (검토 대기)</option>';
    statusSelect.value = (item.status === '숨김' || item.status === '보류') ? item.status : '';
    statusGroup.append(statusLabel, statusSelect);

    const footer = document.createElement('div');
    footer.className = 'admin-item-footer';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn-secondary';
    cancelBtn.textContent = '취소';
    cancelBtn.addEventListener('click', () => {
      state.editingId = null;
      renderList();
    });

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-primary';
    saveBtn.style.flex = '0 0 auto';
    saveBtn.textContent = '변경사항 저장';
    saveBtn.addEventListener('click', async () => {
      const nextTitle = titleInput.value.trim();
      const nextDesc = descInput.value.trim();
      const nextSolutions = checkboxes.filter((cb) => cb.checked).map((cb) => cb.value);
      const nextAudience = audSelect.value === 'B2C' ? 'B2C' : 'B2B';
      const nextTier = tierSelect.value === '참고' ? '참고' : '추천';
      const nextStatus = statusSelect.value;

      saveBtn.disabled = true;
      saveBtn.textContent = '저장 중...';
      try {
        await postApi({
          action: 'update',
          id: item.id,
          title: nextTitle,
          description: nextDesc,
          solutions: nextSolutions,
          audience: nextAudience,
          tier: nextTier,
          status: nextStatus,
          isFeatured: item.isFeatured
        });
        item.title = nextTitle;
        item.description = nextDesc;
        item.solutionList = nextSolutions;
        item.audience = nextAudience;
        item.tier = nextTier;
        item.status = nextStatus;
        state.editingId = null;
        renderList();
        showToast('변경사항이 시트에 저장되었습니다.');
      } catch (err) {
        if (err.code === 'UNAUTHORIZED') {
          sessionStorage.removeItem(SESSION_PW_KEY);
          showLogin('인증이 만료되었거나 비밀번호가 일치하지 않습니다.');
        } else {
          showToast('저장 실패: ' + err.message);
        }
        saveBtn.disabled = false;
        saveBtn.textContent = '변경사항 저장';
      }
    });

    footer.append(cancelBtn, saveBtn);
    editor.append(titleGroup, descGroup, audGroup, tierGroup, statusGroup, solGroup, footer);
    return editor;
  }

  function bindEvents() {
    if (els.filterAudience) {
      els.filterAudience.addEventListener('change', (e) => {
        state.filterAudience = e.target.value;
        renderList();
      });
    }
    if (els.filterSolution) {
      els.filterSolution.addEventListener('change', (e) => {
        state.filterSolution = e.target.value;
        renderList();
      });
    }
    if (els.filterFormat) {
      els.filterFormat.addEventListener('change', (e) => {
        state.filterFormat = e.target.value;
        renderList();
      });
    }
    if (els.filterFeatured) {
      els.filterFeatured.addEventListener('change', (e) => {
        state.filterFeatured = e.target.value;
        renderList();
      });
    }
    if (els.filterTier) {
      els.filterTier.addEventListener('change', (e) => {
        state.filterTier = e.target.value;
        renderList();
      });
    }
    if (els.filterStatus) {
      els.filterStatus.addEventListener('change', (e) => {
        state.filterStatus = e.target.value;
        renderList();
      });
    }
    if (els.sortSelect) {
      els.sortSelect.addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderList();
      });
    }
    if (els.searchInput) {
      els.searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        renderList();
      });
    }

    els.loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pw = els.passwordInput.value;
      if (!pw) return;

      els.btnLogin.disabled = true;
      els.btnLogin.textContent = '인증 확인 중...';
      els.loginError.hidden = true;
      adminPassword = pw;

      try {
        await postApi({ action: 'auth' });
        sessionStorage.setItem(SESSION_PW_KEY, adminPassword);
        showDashboard();
        await loadAndRenderItems();
      } catch (err) {
        adminPassword = '';
        sessionStorage.removeItem(SESSION_PW_KEY);
        showLogin(err.message);
      } finally {
        els.btnLogin.disabled = false;
        els.btnLogin.textContent = '로그인';
      }
    });

    els.btnLogout.addEventListener('click', () => {
      adminPassword = '';
      sessionStorage.removeItem(SESSION_PW_KEY);
      els.passwordInput.value = '';
      showLogin();
    });

    els.btnSync.addEventListener('click', async () => {
      els.btnSync.disabled = true;
      els.btnSync.textContent = '드라이브 동기화 중...';
      try {
        await postApi({ action: 'sync' });
        await loadAndRenderItems();
        showToast('드라이브 동기화가 완료되었습니다.');
      } catch (err) {
        if (err.code === 'UNAUTHORIZED') {
          sessionStorage.removeItem(SESSION_PW_KEY);
          showLogin('비밀번호가 일치하지 않습니다.');
        } else {
          showToast('동기화 실패: ' + err.message);
        }
      } finally {
        els.btnSync.disabled = false;
        els.btnSync.textContent = '지금 드라이브 동기화 실행';
      }
    });
  }

  async function init() {
    applyBrandAssets();
    initFilterOptions();
    bindEvents();

    if (adminPassword) {
      try {
        await postApi({ action: 'auth' });
        showDashboard();
        await loadAndRenderItems();
        return;
      } catch {
        adminPassword = '';
        sessionStorage.removeItem(SESSION_PW_KEY);
      }
    }
    showLogin();
  }

  init();
})();
