(() => {
  const TRAY_KEY = 'megagen_v6_tray_ids';
  const MAX_TRAY = 5;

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

  let presentItems = [];
  let presentIdx = 0;
  let bundleTone = 'casual';
  let cmdIdx = 0;

  const api = () => window.__v6 || null;

  function getTrayIds() {
    try { const a = JSON.parse(localStorage.getItem(TRAY_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
  }
  function saveTrayIds(arr) { try { localStorage.setItem(TRAY_KEY, JSON.stringify(arr)); } catch {} }
  function isInTray(id) { return getTrayIds().includes(id); }

  function getTrayItems() {
    const bridge = api();
    if (!bridge) return [];
    const all = bridge.getItems();
    return getTrayIds().map((id) => all.find((it) => it.id === id && bridge.isItemVisible(it))).filter(Boolean);
  }

  function getEmbedUrl(it) {
    if (!it) return '';
    if (it.youtubeId) return `https://www.youtube.com/embed/${encodeURIComponent(it.youtubeId)}?rel=0&modestbranding=1`;
    if (it.driveFileId && !it.driveFileId.startsWith('sample-')) return `https://drive.google.com/file/d/${encodeURIComponent(it.driveFileId)}/preview`;
    return '';
  }

  function getExtUrl(it) {
    if (!it) return '';
    if (it.youtubeUrl) return it.youtubeUrl;
    if (it.driveFileId && !it.driveFileId.startsWith('sample-')) return `https://drive.google.com/file/d/${encodeURIComponent(it.driveFileId)}/view`;
    return it.downloadUrl || '';
  }

  function toggleTray(item) {
    const bridge = api();
    if (!bridge || !item) return;
    const list = getTrayIds();
    const idx = list.indexOf(item.id);
    if (idx >= 0) {
      list.splice(idx, 1);
      bridge.showToast('발송함에서 제외했습니다.');
    } else {
      if (list.length >= MAX_TRAY) { bridge.showToast(`발송함은 최대 ${MAX_TRAY}개까지 담을 수 있습니다.`); return; }
      list.push(item.id);
      bridge.showToast(`발송함에 담았습니다 (${list.length}/${MAX_TRAY})`);
    }
    saveTrayIds(list);
    renderTray();
    syncCardTrayButtons();
    syncPanelButtons();
  }

  function buildBundlePitch(items, tone) {
    const bridge = api();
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
      const t = bridge ? bridge.cleanDisplayTitle(it.title) : it.title;
      const fmt = it.mediaType === 'Short form' ? 'Shorts' : (it.mediaType === 'Print Collateral' ? 'PDF' : '영상');
      const link = it.youtubeUrl || (tone === 'patient' ? '' : it.downloadUrl);
      return `${i + 1}. [${fmt}] ${t}${link ? `\n   ▶ ${link}` : ''}`;
    }).join('\n\n');
    return `${intro}\n\n${body}\n\n${closing}`;
  }

  async function copyClipboard(text, msg) {
    const bridge = api();
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    if (bridge) bridge.showToast(msg);
  }

  // Inject floating UI containers once
  const trayEl = document.createElement('div');
  trayEl.className = 'v6-share-tray hidden';
  trayEl.id = 'v6-share-tray';
  trayEl.innerHTML = `
    <div class="v6-tray-left">
      <span class="v6-tray-badge">발송함 <strong id="v6-tray-cnt">0</strong>/5</span>
      <div class="v6-tray-chips" id="v6-tray-chips"></div>
    </div>
    <div class="v6-tray-actions">
      <button type="button" class="v6-tray-ghost" id="v6-tray-clear">비우기</button>
      <button type="button" class="v6-tray-present" id="v6-tray-present">발표 모드</button>
      <button type="button" class="v6-tray-kakao" id="v6-tray-compose">카톡 묶음 복사</button>
    </div>
  `;

  const fabEl = document.createElement('button');
  fabEl.type = 'button';
  fabEl.className = 'v6-mobile-tray-fab hidden';
  fabEl.id = 'v6-mobile-tray-fab';
  fabEl.innerHTML = `<span>발송함</span><span class="v6-fab-cnt" id="v6-fab-cnt">0</span>`;

  const presentEl = document.createElement('div');
  presentEl.className = 'v6-present-overlay hidden';
  presentEl.id = 'v6-present-overlay';
  presentEl.innerHTML = `
    <div class="v6-present-top">
      <div class="v6-present-info">
        <span class="v6-present-cnt" id="v6-p-cnt">1 / 1</span>
        <h2 class="v6-present-title" id="v6-p-title"></h2>
      </div>
      <div class="v6-present-controls">
        <a href="#" target="_blank" rel="noopener noreferrer" class="v6-pbtn" id="v6-p-ext">새 창 ↗</a>
        <button type="button" class="v6-pbtn" id="v6-p-prev">‹ 이전</button>
        <button type="button" class="v6-pbtn" id="v6-p-next">다음 ›</button>
        <button type="button" class="v6-pbtn v6-pbtn-exit" id="v6-p-exit">발표 종료</button>
      </div>
    </div>
    <div class="v6-present-stage">
      <div class="v6-present-frame">
        <iframe id="v6-p-iframe" title="발표 자료" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
      </div>
    </div>
    <div class="v6-present-bridge hidden" id="v6-p-bridge">
      <div class="v6-bridge-card">
        <h3>발표를 마쳤습니다</h3>
        <p id="v6-p-bridge-txt">방금 보신 자료를 카카오톡 멘트로 바로 복사할까요?</p>
        <div class="v6-bridge-actions">
          <button type="button" class="v6-btn-sec" id="v6-b-close">그냥 닫기</button>
          <button type="button" class="v6-btn-kakao" id="v6-b-send">카톡으로 바로 보내기</button>
        </div>
      </div>
    </div>
  `;

  const cmdEl = document.createElement('div');
  cmdEl.className = 'v6-modal-bg hidden';
  cmdEl.id = 'v6-cmd-modal';
  cmdEl.innerHTML = `
    <div class="v6-cmd-box">
      <div class="v6-cmd-head">
        <input type="search" id="v6-cmd-input" placeholder="제품명·증상·동의어 입력 (예: 블다, 물방울, 상악동, 전악)" autocomplete="off" />
        <button type="button" class="v6-cmd-x" id="v6-cmd-close" aria-label="닫기">×</button>
      </div>
      <div class="v6-cmd-hints">
        <button type="button" class="v6-cmd-chip" data-q="블다">블다</button>
        <button type="button" class="v6-cmd-chip" data-q="물방울">물방울</button>
        <button type="button" class="v6-cmd-chip" data-q="상악동">상악동</button>
        <button type="button" class="v6-cmd-chip" data-q="전악">전악</button>
        <button type="button" class="v6-cmd-chip" data-q="대기실">대기실</button>
        <button type="button" class="v6-cmd-chip" data-q="주의사항">주의사항</button>
      </div>
      <div class="v6-cmd-list" id="v6-cmd-list"></div>
    </div>
  `;

  const bundleEl = document.createElement('div');
  bundleEl.className = 'v6-modal-bg hidden';
  bundleEl.id = 'v6-bundle-modal';
  bundleEl.innerHTML = `
    <div class="v6-bundle-box">
      <div class="v6-bundle-head">
        <h3>카톡 묶음 발송 메시지</h3>
        <button type="button" class="v6-cmd-x" id="v6-bundle-close" aria-label="닫기">×</button>
      </div>
      <div class="v6-bundle-tabs" id="v6-bundle-tabs">
        <button type="button" class="v6-btab active" data-bt="casual">간결한 카톡용</button>
        <button type="button" class="v6-btab" data-bt="formal">정중한 첫 안내</button>
        <button type="button" class="v6-btab" data-bt="patient">환자 안내용 (B2C)</button>
      </div>
      <textarea class="v6-bundle-ta" id="v6-bundle-ta" rows="10"></textarea>
      <div class="v6-bundle-foot">
        <button type="button" class="v6-btn-sec" id="v6-bundle-present">발표 모드</button>
        <button type="button" class="v6-btn-sec" id="v6-bundle-cancel">취소</button>
        <button type="button" class="v6-btn-kakao" id="v6-bundle-copy">묶음 멘트 복사</button>
      </div>
    </div>
  `;

  document.body.append(trayEl, fabEl, presentEl, cmdEl, bundleEl);

  // Renderers
  function renderTray() {
    const bridge = api();
    const items = getTrayItems();
    document.getElementById('v6-tray-cnt').textContent = items.length;
    document.getElementById('v6-fab-cnt').textContent = items.length;
    trayEl.classList.toggle('hidden', items.length === 0);
    fabEl.classList.toggle('hidden', items.length === 0);

    const chips = document.getElementById('v6-tray-chips');
    chips.innerHTML = '';
    items.forEach((it) => {
      const chip = document.createElement('span');
      chip.className = 'v6-tray-chip';
      const t = document.createElement('span');
      t.className = 'v6-tray-chip-t';
      t.textContent = bridge ? bridge.cleanDisplayTitle(it.title) : it.title;
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'v6-tray-chip-x'; x.textContent = '×';
      x.addEventListener('click', () => toggleTray(it));
      chip.append(t, x);
      chips.appendChild(chip);
    });
  }

  function syncCardTrayButtons() {
    const bridge = api();
    if (!bridge) return;
    const items = bridge.getItems();
    const active = bridge.getActiveItem();

    document.querySelectorAll('[data-item-id]').forEach((card) => {
      const id = card.dataset.itemId;
      const item = items.find((x) => x.id === id);
      if (!item) return;
      card.classList.toggle('v6-selected', Boolean(active && active.id === id));

      const inT = isInTray(id);
      if (card.classList.contains('short-card')) {
        let btn = card.querySelector('.v6-short-tray');
        if (!btn) {
          btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'v6-short-tray';
          btn.setAttribute('aria-label', '발송함 담기');
          btn.addEventListener('click', (e) => { e.stopPropagation(); toggleTray(item); });
          card.querySelector('.short-thumb')?.appendChild(btn);
        }
        btn.classList.toggle('in-tray', inT);
        btn.textContent = inT ? '✓' : '+';
      } else {
        let btn = card.querySelector('.v6-tray-pill');
        if (!btn) {
          btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'v6-tray-pill';
          btn.addEventListener('click', (e) => { e.stopPropagation(); toggleTray(item); });
          const target = card.querySelector('.card-actions-left') || card.querySelector('.btn-group');
          if (target) target.appendChild(btn);
        }
        btn.classList.toggle('in-tray', inT);
        btn.textContent = inT ? '✓ 담김' : '+ 담기';
      }
    });
  }

  function syncPanelButtons() {
    const bridge = api();
    const active = bridge && bridge.getActiveItem();
    const trayBtn = document.getElementById('v6-panel-tray');
    if (trayBtn && active) {
      const inT = isInTray(active.id);
      trayBtn.textContent = inT ? '✓ 발송함 담김' : '+ 발송함 담기';
      trayBtn.classList.toggle('primary', inT);
      trayBtn.classList.toggle('secondary', !inT);
    }
  }

  function openPresentation(items) {
    if (!items || !items.length) return;
    presentItems = items;
    presentIdx = 0;
    document.getElementById('v6-p-bridge').classList.add('hidden');
    presentEl.classList.remove('hidden');
    renderPresentSlide();
  }

  function renderPresentSlide() {
    const bridge = api();
    const it = presentItems[presentIdx];
    if (!it) return;
    document.getElementById('v6-p-cnt').textContent = `${presentIdx + 1} / ${presentItems.length}`;
    document.getElementById('v6-p-title').textContent = bridge ? bridge.cleanDisplayTitle(it.title) : it.title;
    document.getElementById('v6-p-iframe').src = getEmbedUrl(it);
    const ext = getExtUrl(it);
    const extEl = document.getElementById('v6-p-ext');
    extEl.href = ext || '#';
    extEl.classList.toggle('hidden', !ext);
    document.getElementById('v6-p-prev').disabled = presentIdx === 0;
    document.getElementById('v6-p-next').disabled = presentIdx >= presentItems.length - 1;
  }

  function openBundleModal(items) {
    if (!items || !items.length) return;
    presentItems = items;
    bundleTone = items.every((it) => it.audience === 'B2C') ? 'patient' : 'casual';
    document.querySelectorAll('#v6-bundle-tabs .v6-btab').forEach((b) => b.classList.toggle('active', b.dataset.bt === bundleTone));
    document.getElementById('v6-bundle-ta').value = buildBundlePitch(items, bundleTone);
    bundleEl.classList.remove('hidden');
  }

  function matchesSynonymQuery(it, rawQ) {
    const bridge = api();
    const q = rawQ.trim().toLowerCase();
    if (!q) return true;
    const groups = q.split(/\s+/).filter(Boolean).map((tok) => [tok, ...(SYNONYMS[tok] || [])]);
    const hay = `${bridge ? bridge.cleanDisplayTitle(it.title) : it.title} ${it.title} ${it.description || ''} ${(it.solutionList || []).join(' ')} ${it.mediaType}`.toLowerCase();
    return groups.every((g) => g.some((kw) => hay.includes(kw)));
  }

  function renderCmdList() {
    const bridge = api();
    if (!bridge) return;
    const q = document.getElementById('v6-cmd-input').value.trim();
    const visible = bridge.getItems().filter((it) => bridge.isItemVisible(it));
    const hits = q ? visible.filter((it) => matchesSynonymQuery(it, q)).slice(0, 12) : visible.filter((it) => it.isFeatured).slice(0, 8);
    const list = document.getElementById('v6-cmd-list');
    list.innerHTML = '';
    if (!hits.length) {
      list.innerHTML = '<div style="padding:20px;text-align:center;color:#6e6e73;">일치하는 자료가 없습니다.</div>';
      return;
    }
    hits.forEach((it, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `v6-cmd-row${idx === cmdIdx ? ' active' : ''}`;
      btn.innerHTML = `<div style="min-width:0;"><div class="v6-cmd-row-t">${bridge.cleanDisplayTitle(it.title)}</div><div class="v6-cmd-row-s">${it.audience} · ${it.mediaType}${it.solutionList[0] ? ` · ${bridge.formatSolutionLabel(it.solutionList[0])}` : ''}</div></div><span class="v6-cmd-tag">${it.audience}</span>`;
      btn.addEventListener('click', () => {
        cmdEl.classList.add('hidden');
        if (it.audience) bridge.switchAudience(it.audience);
        bridge.openModal(it);
      });
      list.appendChild(btn);
    });
  }

  function openCmd() {
    cmdIdx = 0;
    cmdEl.classList.remove('hidden');
    renderCmdList();
    setTimeout(() => document.getElementById('v6-cmd-input').focus(), 20);
  }

  // Bindings
  document.getElementById('v6-btn-cmd')?.addEventListener('click', openCmd);
  document.getElementById('v6-cmd-close').addEventListener('click', () => cmdEl.classList.add('hidden'));
  cmdEl.addEventListener('click', (e) => { if (e.target === cmdEl) cmdEl.classList.add('hidden'); });
  document.getElementById('v6-cmd-input').addEventListener('input', () => { cmdIdx = 0; renderCmdList(); });
  document.getElementById('v6-cmd-input').addEventListener('keydown', (e) => {
    const rows = [...document.querySelectorAll('#v6-cmd-list .v6-cmd-row')];
    if (e.key === 'ArrowDown' && rows.length) { e.preventDefault(); cmdIdx = (cmdIdx + 1) % rows.length; renderCmdList(); }
    else if (e.key === 'ArrowUp' && rows.length) { e.preventDefault(); cmdIdx = (cmdIdx - 1 + rows.length) % rows.length; renderCmdList(); }
    else if (e.key === 'Enter' && rows[cmdIdx]) { e.preventDefault(); rows[cmdIdx].click(); }
  });
  document.querySelectorAll('.v6-cmd-chip').forEach((c) => c.addEventListener('click', () => {
    document.getElementById('v6-cmd-input').value = c.dataset.q || '';
    cmdIdx = 0; renderCmdList();
    document.getElementById('v6-cmd-input').focus();
  }));

  document.getElementById('v6-panel-present')?.addEventListener('click', () => {
    const active = api()?.getActiveItem();
    if (active) openPresentation([active]);
  });
  document.getElementById('v6-panel-tray')?.addEventListener('click', () => {
    const active = api()?.getActiveItem();
    if (active) toggleTray(active);
  });

  document.getElementById('v6-tray-clear').addEventListener('click', () => {
    saveTrayIds([]); renderTray(); syncCardTrayButtons(); syncPanelButtons();
    api()?.showToast('발송함을 비웠습니다.');
  });
  document.getElementById('v6-tray-present').addEventListener('click', () => openPresentation(getTrayItems()));
  document.getElementById('v6-tray-compose').addEventListener('click', () => openBundleModal(getTrayItems()));
  fabEl.addEventListener('click', () => openBundleModal(getTrayItems()));

  document.getElementById('v6-bundle-close').addEventListener('click', () => bundleEl.classList.add('hidden'));
  document.getElementById('v6-bundle-cancel').addEventListener('click', () => bundleEl.classList.add('hidden'));
  bundleEl.addEventListener('click', (e) => { if (e.target === bundleEl) bundleEl.classList.add('hidden'); });
  document.getElementById('v6-bundle-present').addEventListener('click', () => {
    const items = presentItems.length ? [...presentItems] : getTrayItems();
    bundleEl.classList.add('hidden');
    openPresentation(items);
  });
  document.querySelectorAll('#v6-bundle-tabs .v6-btab').forEach((b) => b.addEventListener('click', () => {
    bundleTone = b.dataset.bt;
    document.querySelectorAll('#v6-bundle-tabs .v6-btab').forEach((x) => x.classList.toggle('active', x.dataset.bt === bundleTone));
    document.getElementById('v6-bundle-ta').value = buildBundlePitch(presentItems.length ? presentItems : getTrayItems(), bundleTone);
  }));
  document.getElementById('v6-bundle-copy').addEventListener('click', () => {
    copyClipboard(document.getElementById('v6-bundle-ta').value, '카톡 묶음 메시지를 복사했습니다!');
    bundleEl.classList.add('hidden');
  });

  document.getElementById('v6-p-prev').addEventListener('click', () => { if (presentIdx > 0) { presentIdx -= 1; renderPresentSlide(); } });
  document.getElementById('v6-p-next').addEventListener('click', () => { if (presentIdx < presentItems.length - 1) { presentIdx += 1; renderPresentSlide(); } });
  document.getElementById('v6-p-exit').addEventListener('click', () => {
    document.getElementById('v6-p-iframe').src = '';
    document.getElementById('v6-p-bridge-txt').textContent = `방금 보신 ${presentItems.length}건의 자료를 카카오톡 멘트로 바로 복사할까요?`;
    document.getElementById('v6-p-bridge').classList.remove('hidden');
  });
  document.getElementById('v6-b-close').addEventListener('click', () => {
    document.getElementById('v6-p-bridge').classList.add('hidden');
    presentEl.classList.add('hidden');
  });
  document.getElementById('v6-b-send').addEventListener('click', () => {
    const items = [...presentItems];
    document.getElementById('v6-p-bridge').classList.add('hidden');
    presentEl.classList.add('hidden');
    if (items.length === 1) api()?.openModal(items[0]);
    else openBundleModal(items);
  });

  window.addEventListener('v6:rendered', () => { renderTray(); syncCardTrayButtons(); });
  window.addEventListener('v6:modal-opened', () => { syncCardTrayButtons(); syncPanelButtons(); });
  window.addEventListener('v6:modal-closed', () => { syncCardTrayButtons(); });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCmd();
    } else if (e.key === 'Escape') {
      if (!cmdEl.classList.contains('hidden')) cmdEl.classList.add('hidden');
      else if (!presentEl.classList.contains('hidden')) document.getElementById('v6-p-exit').click();
      else if (!bundleEl.classList.contains('hidden')) bundleEl.classList.add('hidden');
    } else if (!presentEl.classList.contains('hidden')) {
      if (e.key === 'ArrowRight') document.getElementById('v6-p-next').click();
      if (e.key === 'ArrowLeft') document.getElementById('v6-p-prev').click();
    }
  });
})();
