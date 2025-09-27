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




  // Function to update active tab highlighting
  function updateActiveTab(file) {
    // Remove active class from all links
    tocLinks.forEach(link => link.classList.remove("active"));
    
    // Find and activate the correct tab
    const activeLink = document.querySelector(`[data-md-file="${file}"]`);
    if (activeLink) {
      activeLink.classList.add("active");
    }
  }

  // Function to create the default content area
  function createDefaultContent() {
    content.innerHTML = `
      <div id="default-content" class="default-content">
        
      </div>
    `;

    // Add class to TOC for initial page styling
    toc.classList.add("initial-page");
    
    // Remove active class from all links when showing default content
    tocLinks.forEach(link => link.classList.remove("active"));
  }

  // Function to reset to the default content
  async function resetToDefault(forceReload = false) {
    if (currentPage === "default" && !forceReload) return; // Don't fade if already on the default page
    currentPage = "default";
    lastHoveredPage = "default";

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
  async function loadProject(file, forceReload = false) {
    if (currentPage === file && !forceReload) return; // Don't fade if the same page is loaded
    currentPage = file;
    lastHoveredPage = file;

    // Update active tab immediately to prevent mismatch
    updateActiveTab(file);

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
        
        // Ensure active tab is properly synchronized
        updateActiveTab(file);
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

  // Add hover functionality to TOC links
  function addHoverEffects() {
    tocLinks.forEach(link => {
      const file = link.getAttribute("data-md-file");
      
      // Add hover event listeners
      link.addEventListener('mouseenter', async () => {
        isHovering = true;
        // Clear any existing global timeout
        if (window.globalHoverTimeout) {
          clearTimeout(window.globalHoverTimeout);
          window.globalHoverTimeout = null;
        }
        
        // Clear any existing debounce timeout
        if (debounceTimeout) {
          clearTimeout(debounceTimeout);
        }
        
        // Update active tab highlighting immediately
        updateActiveTab(file);
        
        // Start loading immediately for better responsiveness
        // But still debounce to prevent excessive requests
        debounceTimeout = setTimeout(async () => {
          // Double-check we're still hovering over this link
          if (isHovering && link.classList.contains("active")) {
            await loadProject(file);
          }
        }, 10); // Very short debounce delay for responsiveness
      });
      
      link.addEventListener('mouseleave', async () => {
        isHovering = false;
        
        // Clear any pending debounce timeout
        if (debounceTimeout) {
          clearTimeout(debounceTimeout);
          debounceTimeout = null;
        }
        
        // Add a delay before returning to last hovered page
        window.globalHoverTimeout = setTimeout(async () => {
          // Only return to last hovered if not hovering over any TOC item
          if (!isHovering) {
            // If we're currently showing this tab's content, keep it highlighted
            if (currentPage === file) {
              // Keep the current tab highlighted since content is loaded
              return;
            }
            
            // Otherwise return to the last hovered page
            if (lastHoveredPage === "default") {
              await resetToDefault();
            } else {
              // Only reload if we're not already showing the last hovered page
              if (currentPage !== lastHoveredPage) {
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
        
        // Clear any pending debounce timeout
        if (debounceTimeout) {
          clearTimeout(debounceTimeout);
          debounceTimeout = null;
        }
        
        // Add a delay before returning to last hovered page
        window.globalHoverTimeout = setTimeout(async () => {
          // If we're currently showing content that matches a tab, keep it highlighted
          if (currentPage && currentPage !== "default") {
            const currentLink = document.querySelector(`[data-md-file="${currentPage}"]`);
            if (currentLink && currentLink.classList.contains("active")) {
              // Keep current tab highlighted since content is loaded
              return;
            }
          }
          
          if (lastHoveredPage === "default") {
            await resetToDefault();
          } else {
            // Only reload if we're not already showing the last hovered page
            if (currentPage !== lastHoveredPage) {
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
    
    lastHoveredPage = "default";
    resetToDefault();
  });

  // Add hover effects
  addHoverEffects();

  // Load the default content by default
  resetToDefault();
});