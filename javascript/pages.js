document.addEventListener("DOMContentLoaded", function () {
  const content = document.getElementById("content");
  const tocLinks = document.querySelectorAll(".toc-link");
  const tocTitle = document.getElementById("menu-button");
  const tocSubtitle = document.getElementById("menu-button2");
  const toc = document.querySelector(".toc");
  const tocScroll = document.querySelector(".toc ul");
  const loadingBar = document.getElementById("loading-bar");

  let currentPage = null;

  // === TOC FADE ===
  function updateTocFade() {
    if (!tocScroll) return;
    const maxScroll = tocScroll.scrollHeight - tocScroll.clientHeight;
    if (maxScroll <= 1) {
      tocScroll.style.setProperty('--toc-fade-top-opacity', '0');
      tocScroll.style.setProperty('--toc-fade-bottom-opacity', '0');
      document.documentElement.style.setProperty('--toc-scrollbar-shift', '0px');
      return;
    }
    const top = tocScroll.scrollTop;
    tocScroll.style.setProperty('--toc-fade-top-opacity', top <= 1 ? '0' : '1');
    tocScroll.style.setProperty('--toc-fade-bottom-opacity', top >= maxScroll - 1 ? '0' : '1');
    document.documentElement.style.setProperty('--toc-scrollbar-shift', '12px');
  }

  if (tocScroll) {
    tocScroll.addEventListener('scroll', updateTocFade, { passive: true });
    window.addEventListener('resize', updateTocFade);
    requestAnimationFrame(updateTocFade);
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
    'education': 'EDU.md'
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
  function createDefaultContent() {
    content.innerHTML = `<div id="default-content" class="default-content"></div>`;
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
      content.style.opacity = '1';
    } else {
      createDefaultContent();
      content.scrollTo(0, 0);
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
      enhanceContent(content);
      content.scrollTo(0, scrollPositions.get(file) || 0);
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
        enhanceContent(content);
        content.scrollTo(0, scrollPositions.get(file) || 0);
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
