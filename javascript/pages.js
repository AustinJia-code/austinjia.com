document.addEventListener("DOMContentLoaded", function () {
  const content = document.getElementById("content");
  const tocList = document.getElementById("toc-list");
  const tocLinks = document.querySelectorAll(".toc-link");
  const tocTitle = document.getElementById("menu-button");
  const tocSubtitle = document.getElementById("menu-button2");
  const toc = document.querySelector(".toc");
  let carouselActive = false;
  let currentPage = null; // Track the current active page

  // Function to fade out content
  async function fadeOutContent() {
    content.classList.add("fade-out");
    await new Promise((resolve) => {
      setTimeout(resolve, 200); // Wait for the fade-out transition to complete (0.2 seconds)
    });
  }

  // Function to fade in content
  async function fadeInContent() {
    content.classList.remove("fade-out"); // Remove fade-out class before fading in
    content.classList.add("fade-in");
    await new Promise((resolve) => {
      setTimeout(resolve, 200); // Wait for the fade-in transition to complete (0.2 seconds)
    });
    content.classList.remove("fade-in"); // Remove fade-in class after transition
  }

  // Function to create the carousel
  function createCarousel() {
    content.innerHTML = `
      <div id="vertical-carousel" class="carousel-container">
        <div class="carousel-track">
          <div class="carousel-item" data-md-file="LAUTIE.md">
            <img src="/images/Lautie.png" alt="Image 1" class="carousel-image">
            <span class="overlay-text">Lautie Carnival Clone</span>
          </div>
          <div class="carousel-item" data-md-file="RAY.md">
            <img src="/images/RAY/refract-alias.bmp" alt="Image 2">
            <span class="overlay-text">Raytracer</br>Refraction Demo</span>
          </div>
          <div class="carousel-item" data-md-file="RC.md">
            <img src="/images/RC/Master_V2_Square.png" alt="Image 3">
            <span class="overlay-text">FPV RC Car</span>
          </div>
          <div class="carousel-item" data-md-file="5DP.md">
            <img src="/images/5DPSquare.png" alt="Image 4">
            <span class="overlay-text">5DOF 3D Printer</br>Concept</span>
          </div>
          <div class="carousel-item" data-md-file="FTC.md">
            <img src="/images/Goose-Render-Square.jpg" alt="Image 5">
            <span class="overlay-text">FTC Robotics</br>Team 14361, Power Play</span>
          </div>
          <div class="carousel-item" data-md-file="BEZ.md">
            <img src="/images/BEZ/RecursiveSamplingPretty.png" alt="Image 6">
            <span class="overlay-text">Pathing</span>
          </div>
          <div class="carousel-item" data-md-file="PID.md">
            <img src="/images/adaptive.png" alt="Image 7" class="carousel-image">
            <span class="overlay-text">Adaptive PID</br>Resistance Map</span>
          </div>
          <div class="carousel-item" data-md-file="CURTA.md">
            <img src="/images/Burta-Render-Square.png" alt="Image 8">
            <span class="overlay-text">Binary Mechanical Calculator </br>Inspired by The Curta</span>
          </div>
          <!-- Add more carousel items as needed -->
        </div>
      </div>
    `;

    // Add event listeners to carousel items
    const carouselItems = document.querySelectorAll('.carousel-item');
    carouselItems.forEach(item => {
      item.addEventListener('click', async () => {
        const mdFile = item.getAttribute('data-md-file');
        const correspondingLink = document.querySelector(`.toc-link[data-md-file="${mdFile}"]`);

        if (correspondingLink) {
          // Remove active class from all links
          tocLinks.forEach(link => link.classList.remove("active"));

          // Add active class to the corresponding link
          correspondingLink.classList.add("active");

          // Load the selected project
          await loadProject(mdFile);
        } else {
          // If no corresponding link is found, shake the image
          const image = item.querySelector('img');
          image.classList.add('shake');

          // Remove the shake class after the animation ends
          image.addEventListener('animationend', () => {
            image.classList.remove('shake');
          }, { once: true });
        }
      });
    });

    // Add class to TOC for initial page styling
    toc.classList.add("initial-page");

    const track = document.querySelector(".carousel-track");
    const carousel = document.getElementById("vertical-carousel");

    // Clone items to ensure seamless looping
    function cloneItems() {
      const items = document.querySelectorAll(".carousel-item");
      items.forEach(item => {
        const clone = item.cloneNode(true);
        // Add the same click event listener to the cloned item
        clone.addEventListener('click', async () => {
          const mdFile = clone.getAttribute('data-md-file');
          const correspondingLink = document.querySelector(`.toc-link[data-md-file="${mdFile}"]`);

          if (correspondingLink) {
            // Remove active class from all links
            tocLinks.forEach(link => link.classList.remove("active"));
            // Add active class to the corresponding link
            correspondingLink.classList.add("active");
            // Load the selected project
            await loadProject(mdFile);
          } else {
            // If no corresponding link is found, shake the image
            const image = clone.querySelector('img');
            image.classList.add('shake');
            // Remove the shake class after the animation ends
            image.addEventListener('animationend', () => {
              image.classList.remove('shake');
            }, { once: true });
          }
        });
        track.appendChild(clone);
      });
    }

    // Initial clone to ensure seamless looping
    cloneItems();

    let scrollAmount = 0;
    let isScrolling = true;

    function autoScroll() {
      if (!isScrolling) return;

      scrollAmount += 1; // Adjust scroll speed
      track.style.transform = `translateY(-${scrollAmount}px)`;

      // Check if the first item is out of view
      const firstItem = track.firstElementChild;
      const firstItemRect = firstItem.getBoundingClientRect();
      const carouselRect = carousel.getBoundingClientRect();

      if (firstItemRect.bottom < carouselRect.top) {
        // Pause scrolling temporarily
        isScrolling = false;

        // Move the first item to the end of the track
        track.appendChild(firstItem);

        // Adjust scrollAmount to account for the moved item
        scrollAmount -= firstItem.clientHeight;

        // Smoothly reset the transform
        track.style.transition = "none";
        track.style.transform = `translateY(-2rem)`;

        // Re-enable transitions and resume scrolling
        requestAnimationFrame(() => {
          track.style.transition = "transform 0.3s linear";
          isScrolling = true;
        });
      }

      requestAnimationFrame(autoScroll);
    }

    requestAnimationFrame(autoScroll);
  }

  // Function to reset to the vertical carousel
  async function resetToCarousel() {
    if (currentPage === "carousel") return; // Don't fade if already on the carousel
    currentPage = "carousel";

    await fadeOutContent(); // Fade out current content
    createCarousel(); // Load the carousel
    content.scrollTo(0, 0); // Scroll the main content area to the top
    await fadeInContent(); // Fade in the new content

    tocLinks.forEach(link => link.classList.remove("active"));
    toc.classList.add("initial-page"); // Add class for initial page styling
  }

  // Function to load Markdown content
  async function loadProject(file) {
    if (currentPage === file) return; // Don't fade if the same page is clicked
    currentPage = file;

    await fadeOutContent(); // Fade out current content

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
    await fadeInContent(); // Fade in the new content

    // Remove class from TOC when Markdown page is loaded
    toc.classList.remove("initial-page");
  }

  // Add click event listeners to TOC links
  tocLinks.forEach(link => {
    link.addEventListener("click", async (event) => {
      event.preventDefault(); // Prevent default anchor behavior

      // Remove active class from all links
      tocLinks.forEach(link => link.classList.remove("active"));

      // Add active class to the clicked link
      link.classList.add("active");

      // Load the selected project
      const file = link.getAttribute("data-md-file");
      await loadProject(file);
    });
  });

  // Add click event listener to TOC title to reset to the carousel
  tocTitle.addEventListener("click", resetToCarousel);
  tocSubtitle.addEventListener("click", resetToCarousel);

  // Load the vertical carousel by default
  resetToCarousel();
});