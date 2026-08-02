'use strict';

/* ================================================================
   REALIZM STUDIO — ADMIN PANEL JS
   Full CRUD for Videos, Pricing, Contact + One-Click Publish
   ================================================================ */

let adminData = null;  // working copy
let isDirty   = false; // unsaved changes flag

/* ── Init ──────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initPasswordGate();
  initToastSystem();
  initConfirmModal();
});

/* ── Password Gate ─────────────────────────────────────────────── */
function initPasswordGate() {
  const gate       = document.getElementById('password-gate');
  const app        = document.getElementById('admin-app');
  const input      = document.getElementById('gate-password');
  const btn        = document.getElementById('gate-submit');
  const errEl      = document.getElementById('gate-error');
  const logoutBtn  = document.getElementById('btn-logout');

  // Auto-login if session is active
  if (sessionStorage.getItem('realizm_admin_auth') === '1') {
    unlockAdmin();
    return;
  }

  function attempt() {
    const data = getData();
    const correctPw = data.settings?.adminPassword || 'admin123';
    if (input.value === correctPw) {
      sessionStorage.setItem('realizm_admin_auth', '1');
      gate.style.opacity = '0';
      gate.style.transition = 'opacity 0.4s';
      setTimeout(() => {
        gate.style.display = 'none';
        unlockAdmin();
      }, 400);
    } else {
      errEl.textContent = 'Incorrect password. Try again.';
      errEl.classList.add('visible');
      input.value = '';
      input.focus();
      setTimeout(() => errEl.classList.remove('visible'), 3000);
    }
  }

  btn.addEventListener('click', attempt);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') attempt(); });

  logoutBtn?.addEventListener('click', () => {
    sessionStorage.removeItem('realizm_admin_auth');
    location.reload();
  });
}

function unlockAdmin() {
  document.getElementById('password-gate').style.display = 'none';
  const app = document.getElementById('admin-app');
  app.classList.add('visible');

  adminData = getData();
  initSidebar();
  initPublishBtn();
  renderUGCPanel();
  renderHeroPanel();
  renderVideosPanel();
  renderPricingPanel();
  renderContactPanel();
  renderSettingsPanel();
  showPanel('videos');
}

/* ── Sidebar Navigation ────────────────────────────────────────── */
function initSidebar() {
  document.querySelectorAll('.sidebar-btn[data-panel]').forEach(btn => {
    btn.addEventListener('click', () => showPanel(btn.dataset.panel));
  });
}

function showPanel(id) {
  document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.sidebar-btn[data-panel]').forEach(b => b.classList.remove('active'));

  const panel = document.getElementById(`panel-${id}`);
  const btn   = document.querySelector(`.sidebar-btn[data-panel="${id}"]`);
  if (panel) panel.classList.add('active');
  if (btn)   btn.classList.add('active');
}

/* ── Publish Button ────────────────────────────────────────────── */
function initPublishBtn() {
  const btn    = document.getElementById('btn-publish');
  const status = document.getElementById('publish-status-text');
  if (!btn) return;

  btn.addEventListener('click', () => {
    btn.classList.add('publishing');
    btn.innerHTML = `<span>⏳</span> Publishing…`;
    setTimeout(() => {
      const ok = saveData(adminData);
      btn.classList.remove('publishing');
      btn.innerHTML = `<span>🚀</span> Publish`;
      if (ok) {
        isDirty = false;
        showToast('✅ Published! Public site is updated.', 'success');
        if (status) status.textContent = `Last published: ${new Date().toLocaleTimeString()}`;
      } else {
        showToast('❌ Publish failed. Check storage permissions.', 'error');
      }
    }, 800);
  });
}

function markDirty() {
  isDirty = true;
  const btn = document.getElementById('btn-publish');
  if (btn) {
    btn.style.animation = 'none';
    btn.style.boxShadow = '0 0 0 2px rgba(201,255,71,0.5)';
    setTimeout(() => btn.style.boxShadow = '', 600);
  }
}

/* ================================================================
   UGC PANEL
   ================================================================ */
function renderUGCPanel() {
  if (!adminData.ugcVideos) adminData.ugcVideos = [];

  const list = document.getElementById('ugc-list');
  const addBtn = document.getElementById('btn-add-ugc');
  if (!list) return;

  function buildList() {
    if (adminData.ugcVideos.length === 0) {
      list.innerHTML = `<div style="font-size:13px;color:var(--text3);padding:12px 0">No UGC videos yet. Add one below.</div>`;
      return;
    }
    list.innerHTML = adminData.ugcVideos.map((v, i) => `
      <div class="video-list-item" id="ugcitem-${v.id}">
        <img src="https://img.youtube.com/vi/${v.youtubeId}/default.jpg"
          class="video-thumb-mini" onerror="this.style.display='none'">
        <div class="video-list-info">
          <div class="video-list-title">${v.title}</div>
          <div class="video-list-id">${v.subtext || 'ID: ' + v.youtubeId}</div>
        </div>
        <div class="video-list-actions">
          <a href="https://youtube.com/watch?v=${v.youtubeId}" target="_blank" rel="noopener" class="btn-sm btn-outline">👁</a>
          <button class="btn-sm btn-danger" onclick="deleteUGCVideo('${v.id}')" title="Delete">🗑</button>
        </div>
      </div>
    `).join('');
  }

  buildList();

  if (addBtn && !addBtn.dataset.bound) {
    addBtn.dataset.bound = 'true';
    addBtn.addEventListener('click', () => {
      const urlInput    = document.getElementById('ugc-input-url');
      const titleInput  = document.getElementById('ugc-input-title');
      const subtextInput = document.getElementById('ugc-input-subtext');
      const yid = extractYoutubeId(urlInput.value);
      if (!yid) { showToast('⚠️ Invalid YouTube URL or ID.', 'error'); return; }
      const title   = titleInput.value.trim() || `UGC Video ${adminData.ugcVideos.length + 1}`;
      const subtext = subtextInput.value.trim();
      adminData.ugcVideos.push({ id: generateId('ugc'), youtubeId: yid, title, subtext });
      urlInput.value = '';
      titleInput.value = '';
      subtextInput.value = '';
      markDirty();
      buildList();
      showToast(`✅ "${title}" added to UGC section.`, 'success');
    });
  }
}

window.deleteUGCVideo = function(id) {
  showConfirm('Delete UGC Video', 'Remove this video from the UGC section?', () => {
    adminData.ugcVideos = adminData.ugcVideos.filter(v => v.id !== id);
    markDirty();
    renderUGCPanel();
  });
};

/* ================================================================
   HERO PANEL
   ================================================================ */
function renderHeroPanel() {
  if (!adminData.heroImages) adminData.heroImages = [];

  const list = document.getElementById('hero-images-list');
  const addBtn = document.getElementById('btn-add-hero-image');
  if (!list) return;

  function buildList() {
    if (adminData.heroImages.length === 0) {
      list.innerHTML = `<div style="font-size:13px;color:var(--text3);padding:12px 0">No images yet. Add one below.</div>`;
      return;
    }
    
    list.innerHTML = adminData.heroImages.map((img, i) => `
      <div class="video-list-item">
        <img src="${img.url}" class="video-thumb-mini" onerror="this.style.display='none'">
        <div class="video-list-info">
          <div class="video-list-id" style="word-break: break-all;">${img.url}</div>
        </div>
        <div class="video-list-actions">
          <a href="${img.url}" target="_blank" rel="noopener" class="btn-sm btn-outline">👁</a>
          <button class="btn-sm btn-danger" onclick="deleteHeroImage(${i})" title="Delete">🗑</button>
        </div>
      </div>
    `).join('');
  }

  buildList();
  
  if (addBtn && !addBtn.dataset.bound) {
    addBtn.dataset.bound = 'true';
    addBtn.addEventListener('click', () => {
      const input = document.getElementById('hero-image-input');
      const url = input.value.trim();
      if (!url) { showToast('⚠️ Enter a valid URL.', 'error'); return; }
      adminData.heroImages.push({ id: generateId('hi'), url });
      input.value = '';
      markDirty();
      buildList();
      showToast('✅ Image added to Hero Carousel.', 'success');
    });
  }
}

window.deleteHeroImage = function(index) {
  showConfirm('Delete Image', 'Remove this image from the hero carousel?', () => {
    adminData.heroImages.splice(index, 1);
    markDirty();
    renderHeroPanel();
  });
};

/* ================================================================
   VIDEOS PANEL
   ================================================================ */
function renderVideosPanel() {
  const container = document.getElementById('channels-container');
  if (!container) return;
  container.innerHTML = '';

  adminData.channels.forEach(ch => {
    container.appendChild(buildChannelCard(ch));
  });

  // Add-channel button
  const addChannelBtn = document.getElementById('btn-add-channel');
  if (addChannelBtn) {
    addChannelBtn.onclick = () => {
      const name = prompt('Enter channel name:');
      if (!name || !name.trim()) return;
      adminData.channels.push({
        id: generateId('ch'),
        name: name.trim(),
        videos: []
      });
      markDirty();
      renderVideosPanel();
    };
  }
}

function buildChannelCard(ch) {
  const card = document.createElement('div');
  card.className = 'channel-card open';
  card.id = `ch-card-${ch.id}`;

  card.innerHTML = `
    <div class="channel-head" data-collapse="${ch.id}">
      <div class="channel-name-row">
        <span class="channel-collapse-icon">▾</span>
        <span class="channel-name">${ch.name}</span>
        <span class="channel-count">${ch.videos.length} video${ch.videos.length !== 1 ? 's' : ''}</span>
      </div>
      <div class="channel-actions">
        <button class="btn-sm btn-outline btn-rename-ch" data-id="${ch.id}" title="Rename">✏️ Rename</button>
        <button class="btn-sm btn-danger btn-delete-ch" data-id="${ch.id}" title="Delete channel">🗑 Delete</button>
      </div>
    </div>
    <div class="channel-body">
      <div class="video-list" id="vlist-${ch.id}">
        ${buildVideoListHTML(ch)}
      </div>
      <div class="add-video-form" id="avf-${ch.id}">
        <h4>➕ Add Video</h4>
        <div class="add-video-row">
          <div class="a-form-group">
            <label class="a-label">YouTube URL or ID</label>
            <input class="a-input" id="vi-url-${ch.id}" placeholder="e.g. 11-char ID" autocomplete="off">
          </div>
          <div class="a-form-group">
            <label class="a-label">Title</label>
            <input class="a-input" id="vi-title-${ch.id}" placeholder="Video title" autocomplete="off">
          </div>
          <div class="a-form-group">
            <label class="a-label">Tools / Subtext</label>
            <input class="a-input" id="vi-subtext-${ch.id}" placeholder="e.g. Midjourney + Kling" autocomplete="off">
          </div>
          <button class="btn-sm btn-accent" id="vi-add-${ch.id}" style="margin-top:18px;flex-shrink:0">Add</button>
        </div>
      </div>
    </div>
  `;

  // Collapse toggle
  card.querySelector(`[data-collapse="${ch.id}"]`).addEventListener('click', e => {
    if (e.target.closest('.channel-actions')) return;
    card.classList.toggle('open');
  });

  // Rename
  card.querySelector('.btn-rename-ch').addEventListener('click', () => {
    const newName = prompt('New channel name:', ch.name);
    if (!newName || !newName.trim()) return;
    ch.name = newName.trim();
    markDirty();
    renderVideosPanel();
  });

  // Delete channel
  card.querySelector('.btn-delete-ch').addEventListener('click', () => {
    showConfirm(
      'Delete Channel',
      `Delete "${ch.name}" and all its ${ch.videos.length} video(s)? This cannot be undone.`,
      () => {
        adminData.channels = adminData.channels.filter(c => c.id !== ch.id);
        markDirty();
        renderVideosPanel();
      }
    );
  });

  // Add video
  card.querySelector(`#vi-add-${ch.id}`).addEventListener('click', () => {
    const urlInput   = card.querySelector(`#vi-url-${ch.id}`);
    const titleInput = card.querySelector(`#vi-title-${ch.id}`);
    const subtextInput = card.querySelector(`#vi-subtext-${ch.id}`);
    const yid = extractYoutubeId(urlInput.value);
    if (!yid) { showToast('⚠️ Invalid YouTube URL or ID.', 'error'); return; }
    const title = titleInput.value.trim() || `Video ${ch.videos.length + 1}`;
    const subtext = subtextInput.value.trim();
    ch.videos.push({ id: generateId('vid'), youtubeId: yid, title, subtext });
    urlInput.value = '';
    titleInput.value = '';
    subtextInput.value = '';
    markDirty();
    // Refresh video list only
    const vlist = card.querySelector(`#vlist-${ch.id}`);
    if (vlist) vlist.innerHTML = buildVideoListHTML(ch);
    bindVideoDeleteBtns(card, ch);
    card.querySelector('.channel-count').textContent = `${ch.videos.length} video${ch.videos.length !== 1 ? 's' : ''}`;
    showToast(`✅ "${title}" added to ${ch.name}.`, 'success');
  });

  // Bind delete on existing videos
  bindVideoDeleteBtns(card, ch);

  return card;
}

function buildVideoListHTML(ch) {
  if (!ch.videos.length) {
    return `<div style="padding:12px 0;font-size:13px;color:var(--text3)">No videos yet. Add one below.</div>`;
  }
  return ch.videos.map(v => `
    <div class="video-list-item" id="vitem-${v.id}">
      <img
        src="https://img.youtube.com/vi/${v.youtubeId}/default.jpg"
        alt="${v.title}" class="video-thumb-mini"
        onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
      >
      <div class="video-thumb-mini-placeholder" style="display:none">▶</div>
      <div class="video-list-info">
        <div class="video-list-title">${v.title}</div>
        <div class="video-list-id">${v.subtext || 'ID: ' + v.youtubeId}</div>
      </div>
      <div class="video-list-actions">
        <a href="https://youtube.com/watch?v=${v.youtubeId}" target="_blank" rel="noopener"
           class="btn-sm btn-outline" title="Preview on YouTube">👁 Preview</a>
        <button class="btn-sm btn-danger btn-del-vid" data-vid="${v.id}" data-chid="${ch.id}" title="Delete">🗑</button>
      </div>
    </div>
  `).join('');
}

function bindVideoDeleteBtns(card, ch) {
  card.querySelectorAll('.btn-del-vid').forEach(btn => {
    btn.onclick = () => {
      const vid   = btn.dataset.vid;
      const video = ch.videos.find(v => v.id === vid);
      if (!video) return;
      showConfirm('Delete Video', `Remove "${video.title}" from ${ch.name}?`, () => {
        ch.videos = ch.videos.filter(v => v.id !== vid);
        markDirty();
        const vlist = card.querySelector(`[id^="vlist-"]`);
        if (vlist) vlist.innerHTML = buildVideoListHTML(ch);
        bindVideoDeleteBtns(card, ch);
        card.querySelector('.channel-count').textContent = `${ch.videos.length} video${ch.videos.length !== 1 ? 's' : ''}`;
        showToast(`🗑 Video removed.`, 'info');
      });
    };
  });
}

/* ================================================================
   PRICING PANEL
   ================================================================ */
function renderPricingPanel() {
  const toggleEl = document.getElementById('pricing-toggle');
  const plansEl  = document.getElementById('pricing-plans-editor');
  if (!toggleEl || !plansEl) return;

  // Toggle
  toggleEl.checked = adminData.pricing.visible;
  updatePricingToggleLabel();
  toggleEl.addEventListener('change', () => {
    adminData.pricing.visible = toggleEl.checked;
    updatePricingToggleLabel();
    markDirty();
  });

  // Plans
  function renderPlans() {
    plansEl.innerHTML = adminData.pricing.plans.map((plan, idx) => `
      <div class="plan-edit-card">
        <div class="plan-edit-header">
          <div class="plan-edit-name">${plan.name}</div>
          ${plan.popular ? '<span class="popular-badge">⭐ Most Popular</span>' : ''}
        </div>
        <div class="a-form-row" style="margin-bottom:12px">
          <div class="a-form-group">
            <label class="a-label">Plan Name</label>
            <input class="a-input" value="${plan.name}"
              onchange="adminData.pricing.plans[${idx}].name=this.value;markDirty()">
          </div>
          <div class="a-form-group">
            <label class="a-label">Price (e.g. $999 or Custom)</label>
            <input class="a-input" value="${plan.price}"
              onchange="adminData.pricing.plans[${idx}].price=this.value;markDirty()">
          </div>
        </div>
        <div class="a-form-row" style="margin-bottom:12px">
          <div class="a-form-group">
            <label class="a-label">Period (e.g. / project)</label>
            <input class="a-input" value="${plan.period}"
              onchange="adminData.pricing.plans[${idx}].period=this.value;markDirty()">
          </div>
          <div class="a-form-group">
            <label class="a-label">CTA Button Text</label>
            <input class="a-input" value="${plan.cta}"
              onchange="adminData.pricing.plans[${idx}].cta=this.value;markDirty()">
          </div>
        </div>
        <label class="a-label">Features</label>
        <div class="features-list" id="flist-${plan.id}">
          ${plan.features.map((f, fi) => `
            <div class="feature-item">
              <input value="${f}"
                onchange="adminData.pricing.plans[${idx}].features[${fi}]=this.value;markDirty()">
              <button class="feature-remove" title="Remove"
                onclick="adminData.pricing.plans[${idx}].features.splice(${fi},1);markDirty();renderPricingPanel()">✕</button>
            </div>
          `).join('')}
        </div>
        <button class="add-feature-btn"
          onclick="adminData.pricing.plans[${idx}].features.push('New feature');markDirty();renderPricingPanel()">
          ➕ Add feature
        </button>
        <div style="margin-top:14px;display:flex;gap:8px;align-items:center">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--text2);cursor:pointer">
            <input type="checkbox" ${plan.popular ? 'checked' : ''}
              onchange="adminData.pricing.plans[${idx}].popular=this.checked;markDirty();renderPricingPanel()">
            Mark as "Most Popular"
          </label>
        </div>
      </div>
    `).join('');
  }

  renderPlans();
}

function updatePricingToggleLabel() {
  const el = document.getElementById('pricing-toggle-label');
  if (!el) return;
  const v = adminData.pricing.visible;
  el.textContent = v ? 'Pricing section is VISIBLE on public site' : 'Pricing section is HIDDEN on public site';
  el.style.color = v ? 'var(--success)' : 'var(--text3)';
}

/* ================================================================
   CONTACT PANEL
   ================================================================ */
function renderContactPanel() {
  // Email
  const emailInput = document.getElementById('contact-email-input');
  if (emailInput) {
    emailInput.value = adminData.contact.email;
    emailInput.addEventListener('input', () => {
      adminData.contact.email = emailInput.value;
      markDirty();
    });
  }

  // WhatsApp
  const waInput = document.getElementById('contact-wa-input');
  if (waInput) {
    waInput.value = adminData.contact.whatsapp;
    waInput.addEventListener('input', () => {
      adminData.contact.whatsapp = waInput.value;
      markDirty();
    });
  }

  renderSocialList();

  // Add social form
  const addSocialBtn = document.getElementById('btn-add-social');
  if (addSocialBtn) {
    addSocialBtn.addEventListener('click', () => {
      const platform  = document.getElementById('social-platform-input')?.value.trim();
      const url       = document.getElementById('social-url-input')?.value.trim();
      const icon      = document.getElementById('social-icon-select')?.value || 'link';
      if (!platform || !url) { showToast('⚠️ Platform and URL are required.', 'error'); return; }
      adminData.contact.socials.push({ id: generateId('soc'), platform, url, icon });
      document.getElementById('social-platform-input').value = '';
      document.getElementById('social-url-input').value = '';
      markDirty();
      renderSocialList();
      showToast(`✅ ${platform} added.`, 'success');
    });
  }
}

function renderSocialList() {
  const list = document.getElementById('social-list');
  if (!list) return;

  const icons = {
    instagram: '📸', youtube: '▶️', linkedin: '💼', twitter: '🐦',
    facebook: '📘', tiktok: '🎵', pinterest: '📌', discord: '💬', link: '🔗'
  };

  if (!adminData.contact.socials.length) {
    list.innerHTML = `<div style="font-size:13px;color:var(--text3);padding:12px 0">No social links added yet.</div>`;
    return;
  }

  list.innerHTML = adminData.contact.socials.map((s, i) => `
    <div class="social-item">
      <div class="social-icon-mini">${icons[s.icon] || '🔗'}</div>
      <div class="social-item-info">
        <div class="social-platform">${s.platform}</div>
        <div class="social-url">${s.url}</div>
      </div>
      <div class="social-item-actions">
        <button class="btn-sm btn-outline btn-edit-social" data-i="${i}" title="Edit">✏️</button>
        <button class="btn-sm btn-danger btn-del-social" data-i="${i}" title="Delete">🗑</button>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('.btn-edit-social').forEach(btn => {
    btn.addEventListener('click', () => {
      const i   = parseInt(btn.dataset.i);
      const s   = adminData.contact.socials[i];
      const url = prompt('Update URL:', s.url);
      if (url === null) return;
      adminData.contact.socials[i].url = url.trim();
      markDirty();
      renderSocialList();
    });
  });

  list.querySelectorAll('.btn-del-social').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = parseInt(btn.dataset.i);
      showConfirm('Remove Social Link',
        `Remove ${adminData.contact.socials[i].platform}?`,
        () => {
          adminData.contact.socials.splice(i, 1);
          markDirty();
          renderSocialList();
        }
      );
    });
  });
}

/* ================================================================
   SETTINGS PANEL
   ================================================================ */
function renderSettingsPanel() {
  const pwInput = document.getElementById('admin-pw-input');
  const pwSave  = document.getElementById('btn-save-pw');
  if (!pwInput || !pwSave) return;

  pwInput.placeholder = '••••••••';
  pwSave.addEventListener('click', () => {
    const val = pwInput.value.trim();
    if (val.length < 4) { showToast('⚠️ Password must be at least 4 characters.', 'error'); return; }
    adminData.settings.adminPassword = val;
    pwInput.value = '';
    markDirty();
    showToast('✅ Password updated. Publish to save.', 'success');
  });

  // Reset to defaults
  document.getElementById('btn-reset-defaults')?.addEventListener('click', () => {
    showConfirm('Reset to Defaults',
      'This will reset ALL content (videos, pricing, contact) to defaults. Your current changes will be lost.',
      () => {
        localStorage.removeItem(STORAGE_KEY);
        adminData = getData();
        renderVideosPanel();
        renderPricingPanel();
        renderContactPanel();
        renderSettingsPanel();
        showToast('♻️ Reset to defaults. Click Publish to apply.', 'info');
        markDirty();
      }
    );
  });
}

/* ================================================================
   TOAST SYSTEM
   ================================================================ */
let toastContainer;
function initToastSystem() {
  toastContainer = document.getElementById('toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    toastContainer.id = 'toast-container';
    document.body.appendChild(toastContainer);
  }
}

function showToast(message, type = 'info') {
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  t.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  toastContainer.appendChild(t);

  setTimeout(() => {
    t.classList.add('out');
    t.addEventListener('animationend', () => t.remove());
  }, 3500);
}

/* ================================================================
   CONFIRM MODAL
   ================================================================ */
let confirmCallback = null;
function initConfirmModal() {
  const overlay = document.getElementById('confirm-modal');
  const cancelBtn  = document.getElementById('confirm-cancel');
  const confirmBtn = document.getElementById('confirm-ok');
  if (!overlay) return;

  cancelBtn?.addEventListener('click', () => {
    overlay.classList.remove('open');
    confirmCallback = null;
  });

  confirmBtn?.addEventListener('click', () => {
    overlay.classList.remove('open');
    if (confirmCallback) confirmCallback();
    confirmCallback = null;
  });

  overlay.addEventListener('click', e => {
    if (e.target === overlay) { overlay.classList.remove('open'); confirmCallback = null; }
  });
}

function showConfirm(title, message, callback) {
  const overlay = document.getElementById('confirm-modal');
  const titleEl = document.getElementById('confirm-title');
  const msgEl   = document.getElementById('confirm-message');
  if (!overlay) { if (confirm(`${title}\n\n${message}`)) callback(); return; }

  if (titleEl) titleEl.textContent = title;
  if (msgEl)   msgEl.textContent = message;
  confirmCallback = callback;
  overlay.classList.add('open');
}

/* ── Warn on leave if dirty ─────────────────────────────────────── */
window.addEventListener('beforeunload', e => {
  if (isDirty) {
    e.preventDefault();
    e.returnValue = 'You have unpublished changes. Leave anyway?';
  }
});
