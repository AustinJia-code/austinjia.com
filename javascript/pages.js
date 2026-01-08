document.addEventListener("DOMContentLoaded", function () {
  const content = document.getElementById("content");
  const tocList = document.getElementById("toc-list");
  const tocLinks = document.querySelectorAll(".toc-link");
  const tocTitle = document.getElementById("menu-button");
  const tocSubtitle = document.getElementById("menu-button2");
  const toc = document.querySelector(".toc");
  let carouselActive = false;
  let currentPage = null; // Track the current active page
  let lastHoveredPage = "default"; // Track the last hovered page
  let isHovering = false; // Track if currently hovering over a TOC item
  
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
    'timeseries-db': 'TSDB.md',
    'milk-regression': 'MLK.md',
    'depth-map': 'DEP.md',
    'ragrank': 'RAG.md',
    'pupper-arm': 'RBT.md',
    'pathing': 'BEZ.md',
    'raytracer': 'RAY.md',
    'fpv-rc-car': 'RC.md',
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