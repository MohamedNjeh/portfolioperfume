/* ==========================================================================
   MOHAMED NJEH — FRAGRANCE AI VISUAL PORTFOLIO APPLICATION
   ========================================================================== */

(function () {
  const DATA = window.PORTFOLIO_DATA;
  const state = {
    lang: localStorage.getItem('mj_perfume_lang') || 'en',
    route: 'about',
    workFilter: 'all',
    projectSlug: null,
    initialSlideIdx: 0,
    briefOpen: false,
    briefBrandName: '',
    briefDeliverableId: DATA.briefDeliverables[0].id,
    briefMessage: '',
    projectX: 0,
    projectTargetX: 0,
    activeSlideIdx: 0
  };

  const els = {
    loader: document.getElementById('loader'),
    cursor: document.getElementById('cursorArrow'),
    etiquetteRole: document.getElementById('etiquetteRole'),
    closeX: document.getElementById('closeX'),
    navFixed: document.getElementById('navFixed'),
    navLeft: document.getElementById('navLeft'),
    navCenter: document.getElementById('navCenter'),
    navAbout: document.getElementById('navAbout'),
    navWork: document.getElementById('navWork'),
    navContact: document.getElementById('navContact'),
    langToggle: document.getElementById('langToggle'),
    langDotText: document.getElementById('langDotText'),
    viewAbout: document.getElementById('viewAbout'),
    aboutContent: document.getElementById('aboutContent'),
    viewWork: document.getElementById('viewWork'),
    workContent: document.getElementById('workContent'),
    viewProject: document.getElementById('viewProject'),
    projectStage: document.getElementById('projectStage'),
    projectTrack: document.getElementById('projectTrack'),
    briefOverlay: document.getElementById('briefOverlay'),
    briefDrawer: document.getElementById('briefDrawer'),
    briefContent: document.getElementById('briefContent')
  };

  const t = (obj) => (typeof obj === 'string' ? obj : (obj[state.lang] || obj.en));
  const ui = () => DATA.ui[state.lang];

  // ========================================================================
  // INITIAL LOADER
  // ========================================================================
  function initLoader() {
    els.loader.classList.add('is-active');
    setTimeout(() => {
      els.loader.classList.add('is-done');
      setTimeout(() => {
        els.loader.classList.remove('is-active');
      }, 550);
    }, 1350);
  }

  // ========================================================================
  // CUSTOM DIAGONAL ARROW CURSOR
  // ========================================================================
  function initCursor() {
    if (window.matchMedia('(hover: none)').matches) return;
    window.addEventListener('mousemove', (e) => {
      els.cursor.style.left = e.clientX + 'px';
      els.cursor.style.top = e.clientY + 'px';
      const hoverTarget = e.target.closest('[data-cursor="arrow"]');
      if (hoverTarget && !state.briefOpen && !e.target.closest('video')) {
        els.cursor.classList.add('visible');
      } else {
        els.cursor.classList.remove('visible');
      }
    });
    document.addEventListener('mouseleave', () => {
      els.cursor.classList.remove('visible');
    });
  }

  // ========================================================================
  // HORIZONTAL SMOOTH TRACK CONTROLLER (GALLERY LIGHTBOX)
  // ========================================================================
  let projectMaxScroll = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartScroll = 0;
  let dragMoved = 0;

  const isNativeTouchScroll = () => window.innerWidth <= 820;

  function updateTrackBounds() {
    if (state.route === 'project' && els.projectTrack) {
      projectMaxScroll = Math.max(0, els.projectTrack.scrollWidth - window.innerWidth);
      state.projectTargetX = Math.min(Math.max(0, state.projectTargetX), projectMaxScroll);
    }
  }

  function animateTracks() {
    if (state.route === 'project' && els.projectTrack && !isNativeTouchScroll()) {
      state.projectX += (state.projectTargetX - state.projectX) * 0.14;
      els.projectTrack.style.transform = `translate3d(${-state.projectX}px, 0, 0)`;
      syncProjectSlideIndicator();
    }
    requestAnimationFrame(animateTracks);
  }

  function pauseAllVideos() {
    if (!els.projectTrack) return;
    els.projectTrack.querySelectorAll('video').forEach((v) => {
      if (!v.paused) v.pause();
    });
  }

  function initHorizontalInteractions() {
    window.addEventListener('resize', updateTrackBounds);

    if (els.projectStage) {
      els.projectStage.addEventListener('scroll', () => {
        if (state.route === 'project' && isNativeTouchScroll()) {
          state.projectX = els.projectStage.scrollLeft;
          syncProjectSlideIndicator();
        }
      }, { passive: true });
    }

    window.addEventListener('wheel', (e) => {
      if (state.briefOpen || state.route !== 'project' || isNativeTouchScroll()) return;
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      updateTrackBounds();
      state.projectTargetX = Math.min(Math.max(0, state.projectTargetX + delta * 1.15), projectMaxScroll);
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      if (state.briefOpen || state.route !== 'project' || isNativeTouchScroll()) return;
      if (e.target.closest('button, a, input, textarea, video')) return;
      if (!e.target.closest('#viewProject')) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartScroll = state.projectTargetX;
      dragMoved = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      dragMoved = Math.max(dragMoved, Math.abs(dx));
      updateTrackBounds();
      state.projectTargetX = Math.min(Math.max(0, dragStartScroll - dx * 1.25), projectMaxScroll);
    });

    window.addEventListener('pointerup', () => {
      isDragging = false;
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.briefOpen) {
          closeBriefDrawer();
        } else if (state.route === 'project') {
          pauseAllVideos();
          navigate('#/work');
        }
      }
      if (state.route === 'project' && !state.briefOpen) {
        const client = getCurrentClient();
        if (!client) return;
        if (e.key === 'ArrowRight') {
          goToProjectSlide(Math.min(client.items.length - 1, state.activeSlideIdx + 1));
        } else if (e.key === 'ArrowLeft') {
          goToProjectSlide(Math.max(0, state.activeSlideIdx - 1));
        }
      }
    });
  }

  // ========================================================================
  // CHROME & BOTTOM NAV
  // ========================================================================
  function renderChrome() {
    const labels = ui();
    els.etiquetteRole.textContent = t(DATA.profile.role);
    els.navAbout.querySelector('.nav-text').textContent = labels.navAbout;
    els.navWork.querySelector('.nav-text').textContent = labels.navWork;
    els.navContact.querySelector('.nav-text').textContent = labels.navContact;

    els.langToggle.setAttribute('data-lang', state.lang);
    els.langDotText.textContent = state.lang === 'en' ? 'FR' : 'EN';

    els.navAbout.classList.toggle('is-active', state.route === 'about');
    els.navWork.classList.toggle('is-active', state.route === 'work');
    document.body.classList.toggle('is-about', state.route === 'about');
    els.closeX.classList.toggle('visible', state.route === 'project');
    els.navFixed.classList.toggle('has-filters', state.route === 'work');
    els.navFixed.classList.toggle('is-project', state.route === 'project');

    renderBottomLeftAndCenter();
  }

  function renderBottomLeftAndCenter() {
    const labels = ui();
    els.navLeft.innerHTML = '';
    els.navCenter.innerHTML = '';

    if (state.route === 'about') {
      const btn = document.createElement('button');
      btn.className = 'subtle-brief-trigger';
      btn.innerHTML = `<span class="pulse-dot"></span><span>${labels.aboutTrigger}</span>`;
      btn.addEventListener('click', () => openBriefDrawer());
      els.navLeft.appendChild(btn);
    } else if (state.route === 'work') {
      const wrap = document.createElement('div');
      wrap.className = 'archive-filters';

      const allBtn = document.createElement('button');
      allBtn.className = 'filter-btn' + (state.workFilter === 'all' ? ' is-active' : '');
      allBtn.textContent = labels.workFilterAll;
      allBtn.addEventListener('click', () => {
        state.workFilter = 'all';
        renderBottomLeftAndCenter();
        renderWork();
      });
      wrap.appendChild(allBtn);

      DATA.clientsWork.forEach((client) => {
        const btn = document.createElement('button');
        btn.className = 'filter-btn' + (state.workFilter === client.slug ? ' is-active' : '');
        btn.textContent = client.name;
        btn.addEventListener('click', () => {
          state.workFilter = client.slug;
          renderBottomLeftAndCenter();
          renderWork();
        });
        wrap.appendChild(btn);
      });

      els.navLeft.appendChild(wrap);
    } else if (state.route === 'project') {
      const client = getCurrentClient();
      if (!client) return;

      const titleEl = document.createElement('div');
      titleEl.className = 'project-bar-title';
      titleEl.innerHTML = `<strong>${client.name}</strong>`;
      els.navLeft.appendChild(titleEl);

      const idxWrap = document.createElement('div');
      idxWrap.className = 'slide-indices';
      idxWrap.id = 'slideIndices';
      idxWrap.innerHTML = `
        <button type="button" class="slide-nav-btn" id="slidePrevBtn" aria-label="Previous">←</button>
        <span class="slide-counter" id="slideCounter">${String(state.activeSlideIdx + 1).padStart(2, '0')} / ${String(client.items.length).padStart(2, '0')}</span>
        <button type="button" class="slide-nav-btn" id="slideNextBtn" aria-label="Next">→</button>
      `;
      els.navCenter.appendChild(idxWrap);

      document.getElementById('slidePrevBtn').addEventListener('click', () => {
        goToProjectSlide(Math.max(0, state.activeSlideIdx - 1));
      });
      document.getElementById('slideNextBtn').addEventListener('click', () => {
        goToProjectSlide(Math.min(client.items.length - 1, state.activeSlideIdx + 1));
      });

      const extLink = document.createElement('a');
      extLink.className = 'infos-btn';
      extLink.href = client.externalUrl;
      extLink.target = '_blank';
      extLink.rel = 'noopener noreferrer';
      extLink.innerHTML = `<span>↗ ${labels.viewProfileBtn}</span>`;
      els.navCenter.appendChild(extLink);
    }
  }

  // ========================================================================
  // 1. ABOUT LANDING PAGE (FIRST PAGE)
  // ========================================================================
  function renderAbout() {
    const labels = ui();
    const p = DATA.profile;

    els.aboutContent.innerHTML = `
      <div class="about-top-grid">
        <div class="about-portrait-wrap">
          <img src="${p.portrait}" alt="${p.name}">
        </div>
        <div class="about-bio-col">
          ${labels.aboutParagraphs.map((para) => `<p class="about-bio-p">${para}</p>`).join('')}

          <div class="about-cta-row">
            <a href="#/work" class="about-cta-solid">
              <span>${labels.viewWorkBtn}</span>
              <span>→</span>
            </a>
            <button type="button" class="about-brief-inline" id="aboutBriefBtn">
              <span>${labels.sendBriefBtn}</span>
              <span>→</span>
            </button>
            <a href="https://wa.me/${p.whatsappNumber}" target="_blank" rel="noopener noreferrer" class="about-brief-inline">
              <span>${labels.contactDirectBtn} · WHATSAPP</span>
              <span>↗</span>
            </a>
          </div>

          <div class="about-partners-block">
            <h3 class="about-roster-heading">${labels.partnersHeading}</h3>
            <div class="partners-logo-grid">
              ${DATA.partners.map((partner) => {
                const tagHtml = partner.tag ? `<span class="partner-sub-tag">${partner.tag}</span>` : '';
                const inner = `<img src="${partner.logo}" alt="${partner.name}" class="partner-logo-img partner-logo-${partner.id}">${tagHtml}`;
                if (partner.workSlug) {
                  return `<a href="#/work/${partner.workSlug}" class="partner-logo-card" title="${partner.name}">${inner}</a>`;
                }
                return `<a href="${partner.externalUrl}" target="_blank" rel="noopener noreferrer" class="partner-logo-card" title="${partner.name}">${inner}</a>`;
              }).join('')}
            </div>
          </div>

          <div class="about-direct-block">
            <h3 class="about-roster-heading">${labels.directContactHeading}</h3>
            <div class="about-links-stack">
              <a href="https://wa.me/${p.whatsappNumber}" target="_blank" rel="noopener noreferrer" class="about-icon-link">
                <span class="about-icon-box">WA</span>
                <span>WHATSAPP (${p.whatsappDisplay})</span>
              </a>
              <a href="mailto:${p.email}" class="about-icon-link">
                <span class="about-icon-box">@</span>
                <span>${p.email.toUpperCase()}</span>
              </a>
              <a href="${p.instagramUrl}" target="_blank" rel="noopener noreferrer" class="about-icon-link">
                <span class="about-icon-box">IG</span>
                <span>${p.instagramHandle.toUpperCase()}</span>
              </a>
              <a href="${p.linkedinUrl}" target="_blank" rel="noopener noreferrer" class="about-icon-link">
                <span class="about-icon-box">IN</span>
                <span>LINKEDIN</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    `;

    const btn = document.getElementById('aboutBriefBtn');
    if (btn) btn.addEventListener('click', () => openBriefDrawer());
  }

  // ========================================================================
  // 2. CLEAN WORK VIEW (GROUPED BY CLIENT, NO POST DESCRIPTIONS)
  // ========================================================================
  function renderWork() {
    const labels = ui();
    const visibleClients = state.workFilter === 'all'
      ? DATA.clientsWork
      : DATA.clientsWork.filter((c) => c.slug === state.workFilter);

    els.workContent.innerHTML = `
      <header class="work-header">
        <div class="work-eyebrow">${labels.workEyebrow}</div>
        <div class="work-header-row">
          <p class="work-subtitle">${labels.workSubtitle}</p>
          <div class="work-inline-filters">
            <button type="button" class="work-filter-pill ${state.workFilter === 'all' ? 'is-active' : ''}" data-work-filter="all">${labels.workFilterAll}</button>
            ${DATA.clientsWork.map((c) => `
              <button type="button" class="work-filter-pill ${state.workFilter === c.slug ? 'is-active' : ''}" data-work-filter="${c.slug}">${c.name}</button>
            `).join('')}
          </div>
        </div>
      </header>

      <div class="work-clients-stack">
        ${visibleClients.map((client) => `
          <section class="work-client-section" aria-label="${client.name}">
            <div class="work-client-header">
              <div class="work-client-brand">
                <img src="${client.logo}" alt="${client.name}" class="work-client-logo work-logo-${client.slug}">
                ${client.tag ? `<span class="work-client-subtag">${client.tag}</span>` : ''}
                <span class="work-client-count">${client.items.length}</span>
              </div>
              <a href="${client.externalUrl}" target="_blank" rel="noopener noreferrer" class="work-client-ext">
                <span>↗ ${labels.viewProfileBtn}</span>
              </a>
            </div>
            <div class="work-client-grid">
              ${client.items.map((item, idx) => {
                const thumbSrc = item.type === 'video' ? item.poster : item.src;
                const badge = item.type === 'video'
                  ? `<span class="work-play-badge" aria-label="Video"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M4.5 3.2v9.6L12.5 8 4.5 3.2z"/></svg></span>`
                  : (item.type === 'carousel'
                    ? `<span class="work-play-badge" aria-label="Carousel"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4.5" width="8.5" height="8.5"/><path d="M6 2.5h7.5V10"/></svg></span>`
                    : '');
                return `
                  <article class="work-card" data-cursor="arrow" data-client="${client.slug}" data-idx="${idx}">
                    <div class="work-thumb" data-ratio="${item.ratio}">
                      <img src="${thumbSrc}" alt="${client.name} ${idx + 1}" loading="lazy" decoding="async">
                      ${badge}
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `).join('')}
      </div>
    `;

    els.workContent.querySelectorAll('[data-work-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.workFilter = btn.getAttribute('data-work-filter');
        renderBottomLeftAndCenter();
        renderWork();
      });
    });

    els.workContent.querySelectorAll('.work-card').forEach((card) => {
      card.addEventListener('click', () => {
        const slug = card.getAttribute('data-client');
        const idx = Number(card.getAttribute('data-idx')) || 0;
        navigate(`#/project/${slug}/${idx}`);
      });
    });
  }

  // ========================================================================
  // 3. CLEAN FULL-SCREEN GALLERY & IN-SITE VIDEO PLAYER
  // ========================================================================
  function getCurrentClient() {
    return DATA.clientsWork.find((c) => c.slug === state.projectSlug) || DATA.clientsWork[0];
  }

  function renderProject() {
    const client = getCurrentClient();
    state.projectX = 0;
    state.projectTargetX = 0;
    if (els.projectStage) els.projectStage.scrollLeft = 0;
    state.activeSlideIdx = state.initialSlideIdx || 0;

    els.projectTrack.innerHTML = '';

    client.items.forEach((item, idx) => {
      const frame = document.createElement('div');
      frame.className = 'project-frame is-portrait' + (item.type === 'video' ? ' is-video' : '');
      frame.setAttribute('data-slide-idx', String(idx));

      if (item.type === 'video') {
        const video = document.createElement('video');
        video.src = item.src;
        if (item.poster) video.poster = item.poster;
        video.controls = true;
        video.playsInline = true;
        video.preload = 'metadata';
        video.loop = true;
        frame.appendChild(video);
      } else {
        frame.setAttribute('data-cursor', 'arrow');
        frame.innerHTML = `<img src="${item.src}" alt="${client.name} ${idx + 1}" loading="eager">`;
        frame.addEventListener('click', () => {
          if (dragMoved > 8) return;
          const nextIdx = (idx + 1) % client.items.length;
          goToProjectSlide(nextIdx);
        });
      }

      els.projectTrack.appendChild(frame);
    });

    requestAnimationFrame(() => {
      updateTrackBounds();
      renderBottomLeftAndCenter();
      if (state.initialSlideIdx > 0) {
        goToProjectSlide(state.initialSlideIdx, true);
      }
      const activeFrame = els.projectTrack.querySelector(`[data-slide-idx="${state.activeSlideIdx}"]`);
      if (activeFrame) {
        const vid = activeFrame.querySelector('video');
        if (vid) vid.play().catch(() => {});
      }
    });
  }

  function goToProjectSlide(idx, instant) {
    const frames = els.projectTrack.querySelectorAll('.project-frame');
    const target = frames[idx];
    if (!target) return;
    pauseAllVideos();
    updateTrackBounds();
    const targetLeft = target.offsetLeft - (window.innerWidth * 0.16);
    const clamped = Math.min(Math.max(0, targetLeft), projectMaxScroll);
    if (isNativeTouchScroll() && els.projectStage) {
      els.projectStage.scrollTo({ left: clamped, behavior: instant ? 'auto' : 'smooth' });
      state.projectX = clamped;
    } else {
      state.projectTargetX = clamped;
      if (instant) state.projectX = clamped;
    }
    state.activeSlideIdx = idx;
    updateSlideIndicesUI();
    if (!instant) {
      const vid = target.querySelector('video');
      if (vid) vid.play().catch(() => {});
    }
  }

  function syncProjectSlideIndicator() {
    const frames = els.projectTrack.querySelectorAll('.project-frame');
    if (!frames.length) return;
    const center = state.projectX + window.innerWidth * 0.45;
    let closest = 0;
    let bestDist = Infinity;
    frames.forEach((f, idx) => {
      const fCenter = f.offsetLeft + f.offsetWidth / 2;
      const dist = Math.abs(fCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        closest = idx;
      }
    });
    if (closest !== state.activeSlideIdx) {
      state.activeSlideIdx = closest;
      updateSlideIndicesUI();
    }
  }

  function updateSlideIndicesUI() {
    const counter = document.getElementById('slideCounter');
    const client = getCurrentClient();
    if (!counter || !client) return;
    counter.textContent = `${String(state.activeSlideIdx + 1).padStart(2, '0')} / ${String(client.items.length).padStart(2, '0')}`;
  }

  // ========================================================================
  // 4. SIMPLE CAMPAIGN BRIEF DRAWER
  // ========================================================================
  function openBriefDrawer() {
    state.briefOpen = true;
    renderBriefDrawer();
    els.briefOverlay.classList.add('is-open');
    els.briefDrawer.classList.add('is-open');
  }

  function closeBriefDrawer() {
    state.briefOpen = false;
    els.briefOverlay.classList.remove('is-open');
    els.briefDrawer.classList.remove('is-open');
  }

  function buildBriefText() {
    const labels = ui();
    const delivObj = DATA.briefDeliverables.find((d) => d.id === state.briefDeliverableId) || DATA.briefDeliverables[0];
    const brand = state.briefBrandName.trim() || (state.lang === 'fr' ? 'Ma marque de parfum' : 'My perfume brand');
    const msg = state.briefMessage.trim();

    if (state.lang === 'fr') {
      let text = `Bonjour Mohamed — brief de ${brand}.\nLivrables : ${t(delivObj.label)}\nEssai gratuit inclus : ${labels.briefTrialItems}`;
      if (msg) text += `\nMessage : ${msg}`;
      return text;
    }
    let text = `Hi Mohamed — brief from ${brand}.\nDeliverables: ${t(delivObj.label)}\nFree trial included: ${labels.briefTrialItems}`;
    if (msg) text += `\nMessage: ${msg}`;
    return text;
  }

  function getBriefUrls() {
    const p = DATA.profile;
    const msg = buildBriefText();
    const subjText = `Fragrance Brief — ${state.briefBrandName.trim() || 'New Brand'}`;
    const subj = encodeURIComponent(subjText);
    const body = encodeURIComponent(msg);
    return {
      msg,
      waUrl: `https://wa.me/${p.whatsappNumber}?text=${body}`,
      gmailUrl: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(p.email)}&su=${subj}&body=${body}`,
      mailUrl: `mailto:${p.email}?subject=${subj}&body=${body}`
    };
  }

  function syncBriefLinks() {
    const { msg, waUrl, gmailUrl, mailUrl } = getBriefUrls();
    const box = document.getElementById('briefSummaryBox');
    const waLink = document.getElementById('briefWaLink');
    const gmailLink = document.getElementById('briefGmailLink');
    const mailLink = document.getElementById('briefMailLink');
    if (box) box.innerHTML = msg.replace(/\n/g, '<br>');
    if (waLink) waLink.href = waUrl;
    if (gmailLink) gmailLink.href = gmailUrl;
    if (mailLink) mailLink.href = mailUrl;
  }

  function renderBriefDrawer() {
    const labels = ui();
    const p = DATA.profile;
    const { msg: briefMessage, waUrl, gmailUrl, mailUrl } = getBriefUrls();

    els.briefContent.innerHTML = `
      <div class="brief-header">
        <div>
          <div class="brief-eyebrow">${labels.briefEyebrow}</div>
          <h2 class="brief-title">${labels.briefTitle}</h2>
        </div>
        <button type="button" class="brief-close-btn" id="briefCloseBtn">${labels.closeLabel}</button>
      </div>

      <div class="brief-body-simple">
        <div class="brief-col">
          <div class="brief-field">
            <label class="brief-step-label" for="briefBrandInput">${labels.briefStepBrand}</label>
            <input type="text" class="brief-input" id="briefBrandInput" placeholder="${labels.brandPlaceholder}" value="${state.briefBrandName.replace(/"/g, '&quot;')}">
          </div>

          <div class="brief-field">
            <div class="brief-step-label">${labels.briefStepDeliverables}</div>
            <div class="brief-pills">
              ${DATA.briefDeliverables.map((d) => `
                <button type="button" class="brief-pill ${d.id === state.briefDeliverableId ? 'is-selected' : ''}" data-deliv="${d.id}">
                  ${t(d.label)}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="brief-trial-box">
            <div class="brief-trial-badge">${labels.briefTrialBadge}</div>
            <div class="brief-trial-items">${labels.briefTrialItems}</div>
            <p class="brief-trial-terms">${labels.briefTrialTerms}</p>
          </div>

          <div class="brief-field">
            <label class="brief-step-label" for="briefMsgInput">${labels.briefStepMessage}</label>
            <textarea class="brief-textarea" id="briefMsgInput" rows="3" placeholder="${labels.messagePlaceholder}">${state.briefMessage.replace(/</g, '&lt;')}</textarea>
          </div>
        </div>

        <div class="brief-col">
          <div class="brief-step-label">${labels.briefStepSend}</div>
          <div class="brief-summary-box" id="briefSummaryBox">${briefMessage.replace(/\n/g, '<br>')}</div>
          <div class="brief-cta-stack">
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="brief-cta-primary" id="briefWaLink">
              <span>${labels.sendWa}</span>
              <span>→</span>
            </a>
            <a href="${gmailUrl}" target="_blank" rel="noopener noreferrer" class="brief-cta-secondary" id="briefGmailLink">
              <span>${labels.sendGmail}</span>
              <span>↗</span>
            </a>
            <a href="${mailUrl}" class="brief-cta-secondary" id="briefMailLink">
              <span>${labels.sendEmail}</span>
              <span>↗</span>
            </a>
            <button type="button" class="brief-cta-secondary" id="briefCopyBtn">
              <span id="briefCopyLabel">${labels.copyBrief}</span>
              <span>+</span>
            </button>
          </div>

          <div class="brief-fallback-box">
            <div class="brief-fallback-note">${labels.briefFallbackTitle}</div>
            <div class="brief-fallback-row">
              <span>${labels.briefFallbackEmailLabel}</span>
              <a href="mailto:${p.email}">${p.email}</a>
            </div>
            <div class="brief-fallback-row">
              <span>${labels.briefFallbackPhoneLabel}</span>
              <a href="tel:+${p.whatsappNumber}">${p.whatsappDisplay}</a>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('briefCloseBtn').addEventListener('click', closeBriefDrawer);

    els.briefContent.querySelectorAll('[data-deliv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.briefDeliverableId = btn.getAttribute('data-deliv');
        renderBriefDrawer();
      });
    });

    document.getElementById('briefBrandInput').addEventListener('input', (e) => {
      state.briefBrandName = e.target.value;
      syncBriefLinks();
    });

    document.getElementById('briefMsgInput').addEventListener('input', (e) => {
      state.briefMessage = e.target.value;
      syncBriefLinks();
    });

    document.getElementById('briefMailLink').addEventListener('click', () => {
      const msg = buildBriefText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg);
      }
    });

    document.getElementById('briefCopyBtn').addEventListener('click', () => {
      const msg = buildBriefText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg);
      }
      const lbl = document.getElementById('briefCopyLabel');
      lbl.textContent = labels.copiedBrief;
      setTimeout(() => {
        lbl.textContent = labels.copyBrief;
      }, 1800);
    });
  }

  // ========================================================================
  // ROUTING
  // ========================================================================
  function navigate(hash) {
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      handleRoute();
    }
  }

  function handleRoute() {
    pauseAllVideos();
    const hash = window.location.hash || '#/';
    const clean = hash.replace(/^#\/?/, '');

    if (clean === '' || clean === '/' || clean === 'about') {
      state.route = 'about';
      state.projectSlug = null;
    } else if (clean === 'work' || clean === 'archives') {
      state.route = 'work';
      state.projectSlug = null;
    } else if (clean.startsWith('work/')) {
      state.route = 'work';
      state.workFilter = clean.replace('work/', '') || 'all';
      state.projectSlug = null;
    } else if (clean === 'contact') {
      state.route = 'about';
      state.projectSlug = null;
      openBriefDrawer();
    } else if (clean.startsWith('project/')) {
      state.route = 'project';
      const parts = clean.replace('project/', '').split('/');
      state.projectSlug = parts[0];
      state.initialSlideIdx = Number(parts[1]) || 0;
    } else {
      state.route = 'about';
    }

    els.viewAbout.classList.toggle('is-active', state.route === 'about');
    els.viewWork.classList.toggle('is-active', state.route === 'work');
    els.viewProject.classList.toggle('is-active', state.route === 'project');

    if (state.route === 'about' || state.route === 'work') {
      window.scrollTo(0, 0);
    }

    renderChrome();

    if (state.route === 'about') renderAbout();
    if (state.route === 'work') renderWork();
    if (state.route === 'project') renderProject();
  }

  // ========================================================================
  // BOOTSTRAP
  // ========================================================================
  function init() {
    initLoader();
    initCursor();
    initHorizontalInteractions();

    els.langToggle.addEventListener('click', () => {
      state.lang = state.lang === 'en' ? 'fr' : 'en';
      localStorage.setItem('mj_perfume_lang', state.lang);
      renderChrome();
      if (state.route === 'about') renderAbout();
      if (state.route === 'work') renderWork();
      if (state.route === 'project') renderProject();
      if (state.briefOpen) renderBriefDrawer();
    });

    els.navContact.addEventListener('click', (e) => {
      e.preventDefault();
      openBriefDrawer();
    });

    els.briefOverlay.addEventListener('click', closeBriefDrawer);

    els.closeX.addEventListener('click', () => {
      pauseAllVideos();
      navigate('#/work');
    });

    window.addEventListener('hashchange', handleRoute);

    handleRoute();
    requestAnimationFrame(animateTracks);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
