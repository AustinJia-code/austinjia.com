document.addEventListener("DOMContentLoaded", function () {
  const content = document.getElementById("content");
  const tocLinks = document.querySelectorAll(".toc-link");
  const tocTitle = document.getElementById("menu-button");
  const tocSubtitle = document.getElementById("menu-button2");
  const toc = document.querySelector(".toc");
  const tocScroll = document.querySelector(".toc ul");
  const loadingBar = document.getElementById("loading-bar");

  let currentPage = null;

  // === TOC SCROLL: one entry per wheel tick ===
  if (tocScroll) {
    let targetIdx = null;
    let resetTimer = null;

    function itemScrollTop(item) {
      return item.getBoundingClientRect().top - tocScroll.getBoundingClientRect().top + tocScroll.scrollTop;
    }

    function scrollByOneEntry(direction) {
      const items = Array.from(tocScroll.querySelectorAll('li'));
      if (items.length === 0) return;

      let currentIdx;
      if (targetIdx !== null) {
        currentIdx = targetIdx;
      } else {
        const scrollTop = tocScroll.scrollTop;
        currentIdx = 0;
        let minDist = Infinity;
        items.forEach((item, i) => {
          const dist = Math.abs(itemScrollTop(item) - scrollTop);
          if (dist < minDist) { minDist = dist; currentIdx = i; }
        });
      }

      const nextIdx = Math.max(0, Math.min(items.length - 1, currentIdx + direction));
      if (nextIdx === currentIdx) return;

      targetIdx = nextIdx;
      tocScroll.scrollTo({ top: itemScrollTop(items[nextIdx]), behavior: 'smooth' });

      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => { targetIdx = null; }, 400);
    }

    let trackpadAccum = 0;
    tocScroll.addEventListener('wheel', (e) => {
      e.preventDefault();
      const isTrackpad = Math.abs(e.deltaY) < 50 || e.deltaY % 1 !== 0;
      if (isTrackpad) {
        trackpadAccum += e.deltaY;
        if (Math.abs(trackpadAccum) >= 50) {
          scrollByOneEntry(trackpadAccum > 0 ? 1 : -1);
          trackpadAccum = 0;
        }
      } else {
        trackpadAccum = 0;
        scrollByOneEntry(e.deltaY > 0 ? 1 : -1);
      }
    }, { passive: false });



    // === CUSTOM SCROLLBAR ===
    const scrollbar = document.createElement('div');
    scrollbar.className = 'toc-scrollbar';
    const thumb = document.createElement('div');
    thumb.className = 'toc-scrollbar-thumb';
    scrollbar.appendChild(thumb);
    toc.appendChild(scrollbar);

    function updateScrollbar() {
      const tocRect = toc.getBoundingClientRect();
      const listRect = tocScroll.getBoundingClientRect();
      scrollbar.style.top = (listRect.top - tocRect.top) + 'px';
      scrollbar.style.height = listRect.height + 'px';

      const ratio = tocScroll.clientHeight / tocScroll.scrollHeight;
      scrollbar.style.opacity = ratio >= 1 ? '0' : '1';
      if (ratio >= 1) return;

      const trackH = scrollbar.clientHeight;
      const thumbH = Math.max(ratio * trackH, 24);
      const thumbTop = (tocScroll.scrollTop / (tocScroll.scrollHeight - tocScroll.clientHeight)) * (trackH - thumbH);
      thumb.style.height = thumbH + 'px';
      thumb.style.top = thumbTop + 'px';
    }

    tocScroll.addEventListener('scroll', updateScrollbar, { passive: true });
    window.addEventListener('resize', updateScrollbar);
    requestAnimationFrame(updateScrollbar);

    let dragStartY, dragStartScrollTop;
    thumb.addEventListener('mousedown', (e) => {
      dragStartY = e.clientY;
      dragStartScrollTop = tocScroll.scrollTop;
      e.preventDefault();
      document.addEventListener('mousemove', onDrag);
      document.addEventListener('mouseup', onDragEnd);
    });

    function onDrag(e) {
      const dy = e.clientY - dragStartY;
      const trackH = scrollbar.clientHeight;
      const thumbH = thumb.offsetHeight;
      const scrollRange = tocScroll.scrollHeight - tocScroll.clientHeight;
      tocScroll.scrollTop = dragStartScrollTop + (dy / (trackH - thumbH)) * scrollRange;
    }

    function onDragEnd() {
      document.removeEventListener('mousemove', onDrag);
      document.removeEventListener('mouseup', onDragEnd);
    }
  }

  // === MARKED CONFIG ===
  if (typeof marked !== 'undefined') {
    marked.setOptions({
      highlight: function(code, lang) {
        if (lang) {
          lang = lang.toLowerCase();
          if (lang === 'c++' || lang === 'cpp' || lang === 'cxx') lang = 'cpp';
        }
        return code;
      },
      langPrefix: 'language-'
    });
  }

  // === CONTENT ENHANCEMENT ===
  function enhanceContent(element) {
    if (typeof Prism !== 'undefined') {
      element.querySelectorAll('pre code[class*="language-"], code[class*="language-"]').forEach(block => {
        const langClass = block.className.split(' ').find(cls => cls.startsWith('language-'));
        if (langClass) {
          const lang = langClass.replace('language-', '').toLowerCase();
          if (lang === 'c++' || lang === 'cxx' || lang === 'cpp') {
            block.className = block.className.replace(langClass, 'language-cpp');
          }
        }
        Prism.highlightElement(block);
      });
    }

    if (typeof renderMathInElement !== 'undefined') {
      renderMathInElement(element, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false }
        ],
        throwOnError: false
      });
    }
  }

  // === LIGHTBOX (delegated — set up once, works for all content loads) ===
  function initializeLightbox() {
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('image-modal-img');
    const modalCaption = document.getElementById('image-modal-caption');
    const closeBtn = document.querySelector('.image-modal-close');

    if (!modal || !modalImg) return;

    function closeModal() {
      modal.classList.remove('show');
      setTimeout(() => {
        if (!modal.classList.contains('show')) {
          modal.style.display = 'none';
          document.body.style.overflow = '';
        }
      }, 300);
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('show')) closeModal();
    });

    // Single delegated handler on the content container
    content.addEventListener('click', function(e) {
      const img = e.target.closest('img');
      if (!img || img.closest('pre') || img.closest('code')) return;

      modal.style.display = 'flex';
      void modal.offsetWidth;
      setTimeout(() => modal.classList.add('show'), 10);

      modalImg.src = img.src;
      modalImg.alt = img.alt || '';

      const caption = img.alt || img.title || '';
      modalCaption.textContent = caption;
      modalCaption.style.display = caption ? 'block' : 'none';
      document.body.style.overflow = 'hidden';
    });
  }

  // === BOTTOM BLUR ===
  function updateBottomBlur() {
    const atBottom = content.scrollHeight - content.scrollTop - content.clientHeight < 10;
    content.classList.toggle('at-bottom', atBottom);
  }

  content.addEventListener('scroll', updateBottomBlur, { passive: true });

  // === PERFORMANCE STATE ===
  const contentCache = new Map();
  const scrollPositions = new Map();
  let currentController = null;
  let loadingSequence = 0;
  let displayedContent = "default";

  // === HASH MAPPING ===
  const hashToFile = {
    'sdf': 'SDF.md',
    'compiler': 'BITC.md',
    'pacer': 'NET.md',
    'vio': 'VIO.md',
    'n-body': 'GPU.md',
    'timeseries-db': 'TSDB.md',
    'yield-regression': 'MLK.md',
    'depth-map': 'DEP.md',
    'rag-rank': 'RAG.md',
    'pupper-arm': 'RBT.md',
    'pathing': 'BEZ.md',
    'raytracer': 'RAY.md',
    'burta': 'CALC.md',
    'rc-fpv': 'RC.md',
    'ftc-robotics': 'FTC.md',
    'about': 'ABT.md'
  };

  const fileToHash = {};
  Object.keys(hashToFile).forEach(hash => { fileToHash[hashToFile[hash]] = hash; });

  // === LOADING BAR ===
  function showLoading() { if (loadingBar) loadingBar.classList.add('loading'); }
  function hideLoading() { if (loadingBar) loadingBar.classList.remove('loading'); }

  // === SCROLL RESTORATION ===
  function saveScrollPosition() {
    if (currentPage && currentPage !== 'default') {
      scrollPositions.set(currentPage, content.scrollTop);
    }
  }

  // === ACTIVE TAB ===
  function syncHighlightingWithContent() {
    tocLinks.forEach(link => link.classList.remove("active"));
    if (displayedContent !== "default") {
      const activeLink = document.querySelector(`[data-md-file="${displayedContent}"]`);
      if (activeLink) activeLink.classList.add("active");
    }
  }

  // === DEFAULT CONTENT ===
  function modelViewerAttrs(m) {
    return [
      `src="${m.src}"`,
      'camera-controls',
      'auto-rotate',
      'interaction-prompt="none"',
      'disable-pan',
      'disable-zoom',
      m.toneMapping      && `tone-mapping="${m.toneMapping}"`,
      m.exposure         && `exposure="${m.exposure}"`,
      m.shadowIntensity  && `shadow-intensity="${m.shadowIntensity}"`,
      m.shadowSoftness   && `shadow-softness="${m.shadowSoftness}"`,
      m.environmentImage && `environment-image="${m.environmentImage}"`,
      m.cameraOrbit      && `camera-orbit="${m.cameraOrbit}"`,
      m.fieldOfView      && `field-of-view="${m.fieldOfView}"`,
      m.cameraTarget     && `camera-target="${m.cameraTarget}"`,
      m.orientation      && `orientation="${m.orientation}"`,
    ].filter(Boolean).join(' ');
  }

  function applyModelToViewer(viewer, m) {
    viewer.src = m.src;
    const set = (attr, val) => val ? viewer.setAttribute(attr, val) : viewer.removeAttribute(attr);
    set('tone-mapping',       m.toneMapping);
    set('exposure',           m.exposure);
    set('shadow-intensity',   m.shadowIntensity);
    set('shadow-softness',    m.shadowSoftness);
    set('environment-image',  m.environmentImage);
    set('camera-orbit',       m.cameraOrbit);
    set('field-of-view',      m.fieldOfView);
    set('camera-target',      m.cameraTarget);
    set('orientation',        m.orientation);
  }

  function createDefaultContent() {
    const models = (CONFIG && CONFIG.homeModels) || [];
    let innerHtml = '';

    if (models.length > 0) {
      const model = models[Math.floor(Math.random() * models.length)];
      innerHtml = `
        <div class="home-model-viewer-container">
          <model-viewer id="home-model-viewer" ${modelViewerAttrs(model)}>
            <div class="progress-bar hide" slot="progress-bar">
              <div class="update-bar"></div>
            </div>
          </model-viewer>
        </div>`;
    }

    content.innerHTML = `<div id="default-content" class="default-content">${innerHtml}</div>`;
    content.classList.add('has-model-viewer');

    displayedContent = "default";
    toc.classList.add("initial-page");
    syncHighlightingWithContent();
  }

  async function resetToDefault(forceReload = false, updateHash = true) {
    if (currentPage === "default" && !forceReload) return;
    saveScrollPosition();
    currentPage = "default";

    if (updateHash && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }

    if (forceReload || content.innerHTML.trim() === '') {
      content.style.opacity = '0';
      await new Promise(resolve => setTimeout(resolve, 100));
      createDefaultContent();
      content.scrollTo(0, 0);
      updateBottomBlur();
      content.style.opacity = '1';
    } else {
      createDefaultContent();
      content.scrollTo(0, 0);
      updateBottomBlur();
    }

    toc.classList.add("initial-page");
  }

  // === LOAD PROJECT ===
  async function loadProject(file, forceReload = false, updateHash = true) {
    if (currentPage === file && !forceReload) return;
    saveScrollPosition();
    currentPage = file;

    if (updateHash && fileToHash[file]) {
      const hash = fileToHash[file];
      if (window.location.hash !== '#' + hash) {
        window.history.replaceState(null, '', '#' + hash);
      }
    } else if (updateHash && file === "default") {
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }

    if (currentController) currentController.abort();

    // Cache hit — no network, no loading bar needed
    if (!forceReload && contentCache.has(file)) {
      const cachedContent = contentCache.get(file);
      const shouldFade = content.innerHTML.trim() === '';

      if (shouldFade) {
        content.style.opacity = '0';
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      content.innerHTML = cachedContent;
      content.classList.remove('has-model-viewer');
      enhanceContent(content);
      content.scrollTo(0, scrollPositions.get(file) || 0);
      updateBottomBlur();
      toc.classList.remove("initial-page");
      displayedContent = file;
      syncHighlightingWithContent();

      if (shouldFade) content.style.opacity = '1';
      return;
    }

    const shouldFade = forceReload || content.innerHTML.trim() === '';
    if (shouldFade) {
      content.style.opacity = '0';
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    currentController = new AbortController();
    const currentSequence = ++loadingSequence;

    showLoading();

    try {
      const response = await fetch('/md/' + file, { signal: currentController.signal });

      if (currentSequence !== loadingSequence) return;

      const text = await response.text();
      let processedContent;

      if (file.endsWith('.md')) {
        processedContent = `<section class="section">${marked.parse(text)}</section>`;
      } else if (file.endsWith('.html')) {
        processedContent = text;
        content.querySelectorAll("script").forEach(oldScript => {
          const newScript = document.createElement("script");
          newScript.textContent = oldScript.textContent;
          document.body.appendChild(newScript);
          oldScript.remove();
        });
      } else {
        processedContent = `<p>Unsupported file type: ${file}</p>`;
      }

      contentCache.set(file, processedContent);

      if (currentSequence === loadingSequence) {
        content.innerHTML = processedContent;
        content.classList.remove('has-model-viewer');
        enhanceContent(content);
        content.scrollTo(0, scrollPositions.get(file) || 0);
        updateBottomBlur();
        if (shouldFade) content.style.opacity = '1';
        toc.classList.remove("initial-page");
        displayedContent = file;
        syncHighlightingWithContent();
      }
    } catch (error) {
      if (!currentController.signal.aborted && currentSequence === loadingSequence) {
        console.error(`Error loading ${file}:`, error);
        content.innerHTML = `<p>Error loading ${file}</p>`;
        if (shouldFade) content.style.opacity = '1';
      }
    } finally {
      if (currentSequence === loadingSequence) {
        currentController = null;
        hideLoading();
      }
    }
  }

  // === HASH CHANGE ===
  function handleHashChange() {
    const hash = window.location.hash.substring(1);
    if (hash && hashToFile[hash]) {
      loadProject(hashToFile[hash], false, false);
    } else if (!hash) {
      resetToDefault(false, false);
    }
  }

  // === CLICK HANDLERS ===
  function addClickHandlers() {
    tocLinks.forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        window.location.hash = link.getAttribute('href').substring(1);
      });
    });

  }


  // === HOVER EFFECTS ===
  function addHoverEffects() {
    tocLinks.forEach(link => {
      link.addEventListener('mouseenter', () => {
        const file = link.getAttribute('data-md-file');
        if (file) loadProject(file);
      });
    });
  }

  // === HOME BUTTON ===
  function handleHomeClick() {
    resetToDefault();
  }
  tocTitle.addEventListener("click", handleHomeClick);
  tocSubtitle.addEventListener("click", handleHomeClick);

  // === INIT ===
  initializeLightbox();
  addClickHandlers();
  addHoverEffects();
  window.addEventListener('hashchange', handleHashChange);

  if (window.location.hash) {
    handleHashChange();
  } else {
    resetToDefault();
  }
});