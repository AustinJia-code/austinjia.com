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




  // Function to create the default content area
  function createDefaultContent() {
    content.innerHTML = `
      <div id="default-content" class="default-content">
        
      </div>
    `;

    // Add class to TOC for initial page styling
    toc.classList.add("initial-page");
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

    tocLinks.forEach(link => link.classList.remove("active"));
    toc.classList.add("initial-page"); // Add class for initial page styling
  }

  // Function to load Markdown content
  async function loadProject(file, forceReload = false) {
    if (currentPage === file && !forceReload) return; // Don't fade if the same page is loaded
    currentPage = file;
    lastHoveredPage = file;

    // Only fade if we're actually changing content
    const shouldFade = forceReload || content.innerHTML.trim() === '';
    
    if (shouldFade) {
      // Start fading out
      content.style.opacity = '0';
      
      // Wait for fade out to complete
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    try {
      carouselActive = false;
      const response = await fetch('/md/' + file); // Adjust the path as needed
      const text = await response.text();

      // Check file extension
      if (file.endsWith('.md')) {
        // Parse Markdown
        const html = marked.parse(text);
        content.innerHTML = `<section class="section">${html}</section>`;
      } else if (file.endsWith('.html')) {
        content.innerHTML = text;

        // Execute any <script> tags inside the loaded HTML
        content.querySelectorAll("script").forEach((oldScript) => {
          const newScript = document.createElement("script");
          newScript.textContent = oldScript.textContent;
          document.body.appendChild(newScript);
          oldScript.remove();
        });
      } else {
        console.error(`Unsupported file type: ${file}`);
        content.innerHTML = `<p>Unsupported file type: ${file}</p>`;
      }
    } catch (error) {
      console.error(`Error loading ${file}:`, error);
      content.innerHTML = `<p>Error loading ${file}</p>`;
    }
    
    content.scrollTo(0, 0); // Scroll the main content area to the top
    
    if (shouldFade) {
      // Fade in the new content
      content.style.opacity = '1';
    }

    // Remove class from TOC when Markdown page is loaded
    toc.classList.remove("initial-page");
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
        
        // Remove active class from all links
        tocLinks.forEach(link => link.classList.remove("active"));
        // Add active class to the hovered link
        link.classList.add("active");
        
        // Load the markdown content on hover
        await loadProject(file);
      });
      
      link.addEventListener('mouseleave', async () => {
        isHovering = false;
        // Add a delay before returning to last hovered page
        window.globalHoverTimeout = setTimeout(async () => {
          // Only return to last hovered if not hovering over any TOC item
          if (!isHovering) {
            if (lastHoveredPage === "default") {
              await resetToDefault();
            } else {
              // Only reload if we're not already showing the last hovered page
              if (currentPage !== lastHoveredPage) {
                await loadProject(lastHoveredPage);
              }
            }
          }
        }, 200);
      });
    });
    
    // Also handle hovering over the TOC container itself
    const tocContainer = document.querySelector('.toc');
    if (tocContainer) {
      tocContainer.addEventListener('mouseleave', async () => {
        isHovering = false;
        // Add a delay before returning to last hovered page
        window.globalHoverTimeout = setTimeout(async () => {
          if (lastHoveredPage === "default") {
            await resetToDefault();
          } else {
            // Only reload if we're not already showing the last hovered page
            if (currentPage !== lastHoveredPage) {
              await loadProject(lastHoveredPage);
            }
          }
        }, 200);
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
    
    lastHoveredPage = "default";
    resetToDefault();
  });
  tocSubtitle.addEventListener("click", () => {
    // Clear any pending hover timeout
    if (window.globalHoverTimeout) {
      clearTimeout(window.globalHoverTimeout);
      window.globalHoverTimeout = null;
    }
    
    lastHoveredPage = "default";
    resetToDefault();
  });

  // Add hover effects
  addHoverEffects();

  // Load the default content by default
  resetToDefault();
});