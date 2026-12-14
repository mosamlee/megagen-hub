(() => {
  const SESSION_PW_KEY = 'megagen_admin_password';
  const STORAGE_KEYS = {
    SHEETS_URL: 'megagen_hub_sheets_api_url',
    DRIVE_URL: 'megagen_hub_drive_root_url'
  };

  const cfg = window.MEGAGEN_CONFIG || {};
  const SOLUTION_OPTIONS = (cfg.SOLUTIONS || []).filter((s) => s !== '전체');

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

  /**
   * Apps Script CORS 프리플라이트 회피를 위해 text/plain으로 JSON 전송
   */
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
      renderItems(items);
    } catch (err) {
      showToast('데이터를 불러오지 못했습니다: ' + err.message);
    }
  }

  function renderItems(items) {
    els.adminTotalCount.textContent = String(items.length);
    els.adminList.innerHTML = '';

    if (items.length === 0) {
      els.adminEmpty.hidden = false;
      return;
    }

    els.adminEmpty.hidden = true;
    items.forEach((raw) => {
      els.adminList.appendChild(createAdminCard(raw));
    });
  }

  function createAdminCard(raw) {
    const id = String(raw.id || '').trim();
    const mediaType = String(raw.mediaType || 'Print Collateral').trim();
    const currentSolutions = parseSolutions(raw.solutions);
    const isFeatured = parseBoolean(raw.isFeatured);
    const createdText = raw.createdAt ? new Date(raw.createdAt).toLocaleString('ko-KR') : '';

    const card = document.createElement('article');
    card.className = 'admin-item-card';

    // Header
    const header = document.createElement('div');
    header.className = 'admin-item-header';

    const meta = document.createElement('div');
    meta.className = 'admin-item-meta';

    const idBadge = document.createElement('span');
    idBadge.className = 'admin-item-id';
    idBadge.textContent = id;

    const fmtBadge = document.createElement('span');
    fmtBadge.className = `format-badge ${getFormatBadgeClass(mediaType)}`;
    fmtBadge.textContent = mediaType;

    meta.append(idBadge, fmtBadge);
    if (createdText) {
      const dateSpan = document.createElement('span');
      dateSpan.textContent = createdText;
      meta.appendChild(dateSpan);
    }

    // Featured toggle
    const toggleLabel = document.createElement('label');
    toggleLabel.className = 'toggle-switch';
    const toggleInput = document.createElement('input');
    toggleInput.type = 'checkbox';
    toggleInput.checked = isFeatured;
    const toggleSlider = document.createElement('span');
    toggleSlider.className = 'toggle-slider';
    const toggleText = document.createElement('span');
    toggleText.textContent = '⭐ 주요 추천 (상시 노출)';
    toggleLabel.append(toggleInput, toggleSlider, toggleText);

    header.append(meta, toggleLabel);

    // Title & Description
    const titleGroup = document.createElement('div');
    const titleLabel = document.createElement('label');
    titleLabel.className = 'form-label';
    titleLabel.textContent = '제목';
    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'form-input';
    titleInput.value = String(raw.title || '');
    titleGroup.append(titleLabel, titleInput);

    const descGroup = document.createElement('div');
    const descLabel = document.createElement('label');
    descLabel.className = 'form-label';
    descLabel.textContent = '원장님 전달용 3줄 요약';
    const descInput = document.createElement('textarea');
    descInput.className = 'admin-textarea';
    descInput.value = String(raw.description || '');
    descGroup.append(descLabel, descInput);

    // Solution Checkboxes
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
      cb.checked = currentSolutions.includes(sol);
      lbl.append(cb, document.createTextNode(sol));
      checkWrap.appendChild(lbl);
      return cb;
    });

    solGroup.append(solLabel, checkWrap);

    // Footer buttons
    const footer = document.createElement('div');
    footer.className = 'admin-item-footer';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger';
    deleteBtn.textContent = '🗑️ 삭제';
    deleteBtn.addEventListener('click', async () => {
      if (!confirm(`"${titleInput.value || id}" 항목을 시트에서 삭제할까요?`)) return;
      deleteBtn.disabled = true;
      deleteBtn.textContent = '삭제 중...';
      try {
        await postApi({ action: 'delete', id });
        card.remove();
        els.adminTotalCount.textContent = String(els.adminList.children.length);
        if (els.adminList.children.length === 0) els.adminEmpty.hidden = false;
        showToast('항목이 삭제되었습니다.');
      } catch (err) {
        if (err.code === 'UNAUTHORIZED') {
          sessionStorage.removeItem(SESSION_PW_KEY);
          showLogin('인증이 만료되었거나 비밀번호가 일치하지 않습니다.');
        } else {
          showToast('삭제 실패: ' + err.message);
        }
        deleteBtn.disabled = false;
        deleteBtn.textContent = '🗑️ 삭제';
      }
    });

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-primary';
    saveBtn.style.flex = '0 0 auto';
    saveBtn.textContent = '💾 저장';
    saveBtn.addEventListener('click', async () => {
      const selectedSolutions = checkboxes.filter((cb) => cb.checked).map((cb) => cb.value);
      saveBtn.disabled = true;
      saveBtn.textContent = '저장 중...';
      try {
        await postApi({
          action: 'update',
          id,
          title: titleInput.value.trim(),
          description: descInput.value.trim(),
          solutions: selectedSolutions,
          isFeatured: toggleInput.checked
        });
        showToast('변경사항이 시트에 저장되었습니다.');
      } catch (err) {
        if (err.code === 'UNAUTHORIZED') {
          sessionStorage.removeItem(SESSION_PW_KEY);
          showLogin('인증이 만료되었거나 비밀번호가 일치하지 않습니다.');
        } else {
          showToast('저장 실패: ' + err.message);
        }
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = '💾 저장';
      }
    });

    footer.append(deleteBtn, saveBtn);
    card.append(header, titleGroup, descGroup, solGroup, footer);
    return card;
  }

  function bindEvents() {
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
      els.btnSync.textContent = '🔄 드라이브 동기화 중...';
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
        els.btnSync.textContent = '🔄 지금 드라이브 동기화 실행';
      }
    });
  }

  async function init() {
    applyBrandAssets();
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
