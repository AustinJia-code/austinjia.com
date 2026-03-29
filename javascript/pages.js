document.addEventListener("DOMContentLoaded", function () {
  const content = document.getElementById("content");
  const tocList = document.getElementById("toc-list");
  const tocLinks = document.querySelectorAll(".toc-link");
  const tocTitle = document.getElementById("menu-button");
  const tocSubtitle = document.getElementById("menu-button2");
  const toc = document.querySelector(".toc");
  const tocScroll = document.querySelector(".toc ul");
  let carouselActive = false;
  let currentPage = null; // Track the current active page
  let lastHoveredPage = "default"; // Track the last hovered page
  let isHovering = false; // Track if currently hovering over a TOC item

  // TOC fade: only fade when there is more content to scroll.
  function updateTocFade() {
    if (!tocScroll) return;
    // If there's no overflow, no fades.
    const maxScroll = tocScroll.scrollHeight - tocScroll.clientHeight;
    if (maxScroll <= 1) {
      tocScroll.style.setProperty('--toc-fade-top-opacity', '0');
      tocScroll.style.setProperty('--toc-fade-bottom-opacity', '0');
      document.documentElement.style.setProperty('--toc-scrollbar-shift', '0px');
      return;
    }

    const top = tocScroll.scrollTop;
    const atTop = top <= 1;
    const atBottom = top >= (maxScroll - 1);

    // Fade only when there is more content in that direction.
    tocScroll.style.setProperty('--toc-fade-top-opacity', atTop ? '0' : '1');
    tocScroll.style.setProperty('--toc-fade-bottom-opacity', atBottom ? '0' : '1');

    // Keep git/email icons aligned with the TOC text when Edge shows scrollbar UI.
    // (Scrollbar-on-left via RTL can shift the content column when overflow starts.)
    document.documentElement.style.setProperty('--toc-scrollbar-shift', '12px');
  }
  
  // Configure marked.js to add language classes to code blocks
  if (typeof marked !== 'undefined') {
    marked.setOptions({
      highlight: function(code, lang) {
        // Normalize language names for Prism
        if (lang) {
          lang = lang.toLowerCase();
          // Handle C++ variations
          if (lang === 'c++' || lang === 'cpp' || lang === 'cxx') {
            lang = 'cpp';
          }
        }
        // Return unhighlighted code - Prism will handle highlighting
        // But we need to preserve the language class
        return code;
      },
      langPrefix: 'language-'
    });
  }

  // Keep TOC fades in sync with scroll position/viewport
  if (tocScroll) {
    tocScroll.addEventListener('scroll', updateTocFade, { passive: true });
    window.addEventListener('resize', updateTocFade);
    // Initialize after first layout
    requestAnimationFrame(updateTocFade);
  }
  
  // Function to apply syntax highlighting and LaTeX rendering
  function enhanceContent(element) {
    // Apply Prism syntax highlighting
    if (typeof Prism !== 'undefined') {
      // Find all code blocks and highlight them
      const codeBlocks = element.querySelectorAll('pre code[class*="language-"], code[class*="language-"]');
      codeBlocks.forEach(block => {
        // Normalize language class for C++
        const classList = block.className.split(' ');
        const langClass = classList.find(cls => cls.startsWith('language-'));
        if (langClass) {
          let lang = langClass.replace('language-', '').toLowerCase();
          // Normalize C++ language names
          if (lang === 'c++' || lang === 'cxx' || lang === 'cpp') {
            block.className = block.className.replace(langClass, 'language-cpp');
          }
        }
        Prism.highlightElement(block);
      });
    }
    
    // Render LaTeX with KaTeX
    if (typeof renderMathInElement !== 'undefined') {
      renderMathInElement(element, {
        delimiters: [
          {left: '$$', right: '$$', display: true},
          {left: '$', right: '$', display: false},
          {left: '\\[', right: '\\]', display: true},
          {left: '\\(', right: '\\)', display: false}
        ],
        throwOnError: false
      });
    }
    
    // Add click handlers to images for lightbox
    addImageLightbox(element);
  }
  
  // Initialize lightbox modal handlers (only once)
  let lightboxInitialized = false;
  function initializeLightbox() {
    if (lightboxInitialized) return;
    lightboxInitialized = true;
    
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('image-modal-img');
    const modalCaption = document.getElementById('image-modal-caption');
    const closeBtn = document.querySelector('.image-modal-close');
    
    if (!modal || !modalImg) return;
    
    // Close modal function with smooth animation
    function closeModal() {
      modal.classList.remove('show');
      // Wait for animation to complete before hiding
      setTimeout(() => {
        if (!modal.classList.contains('show')) {
          modal.style.display = 'none';
          document.body.style.overflow = '';
        }
      }, 300); // Match CSS transition duration
    }
    
    // Close button handler
    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }
    
    // Close on background click
    modal.addEventListener('click', function(e) {
      if (e.target === modal) {
        closeModal();
      }
    });
    
    // Close on Escape key
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && modal.classList.contains('show')) {
        closeModal();
      }
    });
  }
  
  // Function to add lightbox functionality to images
  function addImageLightbox(element) {
    // Initialize lightbox handlers if not already done
    initializeLightbox();
    
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('image-modal-img');
    const modalCaption = document.getElementById('image-modal-caption');
    
    if (!modal || !modalImg) return;
    
    // Get all images in the element (excluding those in code blocks)
    const images = element.querySelectorAll('img:not(pre img):not(code img)');
    
    images.forEach(img => {
      // Skip if already has lightbox handler
      if (img.dataset.lightboxAdded) return;
      img.dataset.lightboxAdded = 'true';
      
      img.addEventListener('click', function() {
        // Show modal first
        modal.style.display = 'flex';
        // Force reflow to ensure display change is applied
        void modal.offsetWidth;
        // Then add show class for animation
        setTimeout(() => {
          modal.classList.add('show');
        }, 10);
        
        modalImg.src = this.src;
        modalImg.alt = this.alt || '';
        
        // Set caption from alt text or nearby text
        const caption = this.alt || this.title || '';
        if (caption) {
          modalCaption.textContent = caption;
          modalCaption.style.display = 'block';
        } else {
          modalCaption.style.display = 'none';
        }
        
        // Prevent body scroll when modal is open
        document.body.style.overflow = 'hidden';
      });
    });
  }
  
  // Performance optimizations
  let contentCache = new Map(); // Cache for loaded content
  let currentController = null; // AbortController for current request
  let loadingSequence = 0; // Track loading sequence to ignore stale requests
  let debounceTimeout = null; // Debounce timer
  
  // Content synchronization
  let displayedContent = "default"; // Track what content is actually displayed (not just requested)
  let hoveredContent = null; // Track what's being hovered (temporary state)
  
  // Hash to file mapping
  const hashToFile = {
    'sdf': 'SDF.md',
    'compiler': 'BITC.md',
    'pacer': 'NET.md',
    'dead-reckoning': 'VIO.md',
    'n-body': 'GPU.md',
    'timeseries-db': 'TSDB.md',
    'milk-regression': 'MLK.md',
    'depth-map': 'DEP.md',
    'ragrank': 'RAG.md',
    'pupper-arm': 'RBT.md',
    'pathing': 'BEZ.md',
    'raytracer': 'RAY.md',
    'fpv-rc-car': 'RC.md',
    'burta': 'CALC.md',
    'ftc-robotics': 'FTC.md',
    'education': 'EDU.md'
  };
  
  // File to hash mapping (reverse lookup)
  const fileToHash = {};
  Object.keys(hashToFile).forEach(hash => {
    fileToHash[hashToFile[hash]] = hash;
  });




  // Function to update active tab highlighting based on displayed content
  function updateActiveTab(file) {
    // Remove active class from all links
    tocLinks.forEach(link => link.classList.remove("active"));
    
    // Find and activate the correct tab based on what's actually displayed
    const activeLink = document.querySelector(`[data-md-file="${file}"]`);
    if (activeLink) {
      activeLink.classList.add("active");
    }
  }

  // Function to sync CSS highlighting with actual displayed content
  function syncHighlightingWithContent() {
    // Remove active class from all links
    tocLinks.forEach(link => link.classList.remove("active"));
    
    // Highlight the tab that matches the actually displayed content
    if (displayedContent !== "default") {
      const activeLink = document.querySelector(`[data-md-file="${displayedContent}"]`);
      if (activeLink) {
        activeLink.classList.add("active");
      }
    }
    // If displayedContent is "default", no tab should be active
  }

  // Function to create the default content area
  function createDefaultContent() {
    content.innerHTML = `
      <div id="default-content" class="default-content">
        
      </div>
    `;

    // Update displayed content tracking
    displayedContent = "default";
    hoveredContent = null;

    // Add class to TOC for initial page styling
    toc.classList.add("initial-page");
    
    // Sync highlighting with actual displayed content
    syncHighlightingWithContent();
  }

  // Function to reset to the default content
  async function resetToDefault(forceReload = false, updateHash = true) {
    if (currentPage === "default" && !forceReload) return; // Don't fade if already on the default page
    currentPage = "default";
    lastHoveredPage = "default";
    
    // Clear hash for default page
    if (updateHash && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }

    // Only fade if we're actually changing content
    if (forceReload || content.innerHTML.trim() === '') {
      // Start fading out
      content.style.opacity = '0';
      
      // Wait for fade out to complete
      await new Promise(resolve => setTimeout(resolve, 100));
      
      createDefaultContent(); // Load the default content
      content.scrollTo(0, 0); // Scroll the main content area to the top
      
      // Fade in the new content
      content.style.opacity = '1';
    } else {
      // Just update the content without fading
      createDefaultContent();
      content.scrollTo(0, 0);
    }

    // Clear active tab highlighting (handled in createDefaultContent)
    toc.classList.add("initial-page"); // Add class for initial page styling
  }

  // Function to load Markdown content with optimizations
  async function loadProject(file, forceReload = false, updateHash = true) {
    if (currentPage === file && !forceReload) return; // Don't fade if the same page is loaded
    currentPage = file;
    lastHoveredPage = file;
    
    // Update URL hash if requested
    if (updateHash && fileToHash[file]) {
      const hash = fileToHash[file];
      if (window.location.hash !== '#' + hash) {
        window.history.replaceState(null, '', '#' + hash);
      }
    } else if (updateHash && file === "default") {
      // Clear hash for default page
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }

    // Cancel any existing request
    if (currentController) {
      currentController.abort();
    }

    // Check cache first (unless force reload)
    if (!forceReload && contentCache.has(file)) {
      const cachedContent = contentCache.get(file);
      const shouldFade = content.innerHTML.trim() === '';
      
      if (shouldFade) {
        content.style.opacity = '0';
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      content.innerHTML = cachedContent;
      
      // Apply syntax highlighting and LaTeX rendering
      enhanceContent(content);
      
      content.scrollTo(0, 0);
      toc.classList.remove("initial-page");
      
      // Update displayed content tracking
      displayedContent = file;
      hoveredContent = null;
      
      // Sync highlighting with actual displayed content
      syncHighlightingWithContent();
      
      if (shouldFade) {
        content.style.opacity = '1';
      }
      return;
    }

    // Only fade if we're actually changing content
    const shouldFade = forceReload || content.innerHTML.trim() === '';
    
    if (shouldFade) {
      // Start fading out
      content.style.opacity = '0';
      
      // Wait for fade out to complete
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // Create new abort controller for this request
    currentController = new AbortController();
    const currentSequence = ++loadingSequence; // Increment sequence number

    try {
      carouselActive = false;
      const response = await fetch('/md/' + file, {
        signal: currentController.signal
      });
      
      // Check if this is still the most recent request
      if (currentSequence !== loadingSequence) {
        return; // Ignore stale requests
      }
      
      const text = await response.text();
      let processedContent;

      // Check file extension
      if (file.endsWith('.md')) {
        // Parse Markdown
        const html = marked.parse(text);
        processedContent = `<section class="section">${html}</section>`;
      } else if (file.endsWith('.html')) {
        processedContent = text;

        // Execute any <script> tags inside the loaded HTML
        content.querySelectorAll("script").forEach((oldScript) => {
          const newScript = document.createElement("script");
          newScript.textContent = oldScript.textContent;
          document.body.appendChild(newScript);
          oldScript.remove();
        });
      } else {
        console.error(`Unsupported file type: ${file}`);
        processedContent = `<p>Unsupported file type: ${file}</p>`;
      }

      // Cache the processed content
      contentCache.set(file, processedContent);
      
      // Double-check this is still the most recent request before updating DOM
      if (currentSequence === loadingSequence) {
        content.innerHTML = processedContent;
        
        // Apply syntax highlighting and LaTeX rendering
        enhanceContent(content);
        
        content.scrollTo(0, 0); // Scroll the main content area to the top
        
        if (shouldFade) {
          // Fade in the new content
          content.style.opacity = '1';
        }

        // Remove class from TOC when Markdown page is loaded
        toc.classList.remove("initial-page");
        
        // Update displayed content tracking
        displayedContent = file;
        hoveredContent = null;
        
        // Sync highlighting with actual displayed content
        syncHighlightingWithContent();
      }
    } catch (error) {
      // Only show error if this wasn't an aborted request
      if (!currentController.signal.aborted && currentSequence === loadingSequence) {
        console.error(`Error loading ${file}:`, error);
        content.innerHTML = `<p>Error loading ${file}</p>`;
        
        if (shouldFade) {
          content.style.opacity = '1';
        }
      }
    } finally {
      // Clean up controller if this was the current request
      if (currentSequence === loadingSequence) {
        currentController = null;
      }
    }
  }

  // Function to handle hash changes
  function handleHashChange() {
    const hash = window.location.hash.substring(1); // Remove the #
    if (hash && hashToFile[hash]) {
      const file = hashToFile[hash];
      loadProject(file, false, false); // Don't update hash since we're responding to hash change
    } else if (!hash) {
      resetToDefault(false, false); // Don't update hash since we're responding to hash change
    }
  }
  
  // Add click handlers to TOC links to update hash
  function addClickHandlers() {
    tocLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const hash = link.getAttribute('href').substring(1); // Remove the #
        window.location.hash = hash;
        // handleHashChange will be called by hashchange event
      });
    });
  }
  
  // Add hover functionality to TOC links
  function addHoverEffects() {
    tocLinks.forEach(link => {
      const file = link.getAttribute("data-md-file");
      
      // Add hover event listeners
      link.addEventListener('mouseenter', async () => {
        isHovering = true;
        hoveredContent = file;
        
        // Clear any existing global timeout
        if (window.globalHoverTimeout) {
          clearTimeout(window.globalHoverTimeout);
          window.globalHoverTimeout = null;
        }
        
        // Clear any existing debounce timeout
        if (debounceTimeout) {
          clearTimeout(debounceTimeout);
        }
        
        // Show temporary hover highlighting (don't affect displayed content highlighting)
        link.classList.add("active");
        
        // Start loading immediately for better responsiveness
        // But still debounce to prevent excessive requests
        debounceTimeout = setTimeout(async () => {
          // Double-check we're still hovering over this link
          if (isHovering && hoveredContent === file) {
            await loadProject(file);
          }
        }, 10); // Very short debounce delay for responsiveness
      });
      
      link.addEventListener('mouseleave', async () => {
        isHovering = false;
        hoveredContent = null;
        
        // Clear any pending debounce timeout
        if (debounceTimeout) {
          clearTimeout(debounceTimeout);
          debounceTimeout = null;
        }
        
        // Immediately restore highlighting to match displayed content
        syncHighlightingWithContent();
        
        // Add a delay before returning to last hovered page
        window.globalHoverTimeout = setTimeout(async () => {
          // Only return to last hovered if not hovering over any TOC item
          if (!isHovering) {
            // If we're currently showing this tab's content, keep it highlighted
            if (displayedContent === file) {
              // Keep the current tab highlighted since content is loaded
              return;
            }
            
            // Otherwise return to the last hovered page
            if (lastHoveredPage === "default") {
              await resetToDefault();
            } else {
              // Only reload if we're not already showing the last hovered page
              if (displayedContent !== lastHoveredPage) {
                await loadProject(lastHoveredPage);
              }
            }
          }
        }, 150); // Slightly reduced delay for better responsiveness
      });
    });
    
    // Also handle hovering over the TOC container itself
    const tocContainer = document.querySelector('.toc');
    if (tocContainer) {
      tocContainer.addEventListener('mouseleave', async () => {
        isHovering = false;
        hoveredContent = null;
        
        // Clear any pending debounce timeout
        if (debounceTimeout) {
          clearTimeout(debounceTimeout);
          debounceTimeout = null;
        }
        
        // Immediately restore highlighting to match displayed content
        syncHighlightingWithContent();
        
        // Add a delay before returning to last hovered page
        window.globalHoverTimeout = setTimeout(async () => {
          // If we're currently showing content that matches a tab, keep it highlighted
          if (displayedContent && displayedContent !== "default") {
            // Keep current tab highlighted since content is loaded
            return;
          }
          
          if (lastHoveredPage === "default") {
            await resetToDefault();
          } else {
            // Only reload if we're not already showing the last hovered page
            if (displayedContent !== lastHoveredPage) {
              await loadProject(lastHoveredPage);
            }
          }
        }, 150); // Consistent delay
      });
    }
  }

  // Add click event listener to TOC title to reset to the default content
  tocTitle.addEventListener("click", () => {
    // Clear any pending hover timeout
    if (window.globalHoverTimeout) {
      clearTimeout(window.globalHoverTimeout);
      window.globalHoverTimeout = null;
    }
    
    // Clear any pending debounce timeout
    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
      debounceTimeout = null;
    }
    
    // Clear hover state
    isHovering = false;
    hoveredContent = null;
    
    lastHoveredPage = "default";
    resetToDefault();
  });
  tocSubtitle.addEventListener("click", () => {
    // Clear any pending hover timeout
    if (window.globalHoverTimeout) {
      clearTimeout(window.globalHoverTimeout);
      window.globalHoverTimeout = null;
    }
    
    // Clear any pending debounce timeout
    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
      debounceTimeout = null;
    }
    
    // Clear hover state
    isHovering = false;
    hoveredContent = null;
    
    lastHoveredPage = "default";
    resetToDefault();
  });

  // Add click handlers for hash navigation
  addClickHandlers();
  
  // Add hover effects
  addHoverEffects();
  
  // Listen for hash changes
  window.addEventListener('hashchange', handleHashChange);
  
  // Check initial hash on page load
  if (window.location.hash) {
    handleHashChange();
  } else {
    // Load the default content if no hash
    resetToDefault();
  }
});