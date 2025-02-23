document.addEventListener("DOMContentLoaded", function () {
  const content = document.getElementById("content");
  const tocList = document.getElementById("toc-list");
  const tocLinks = document.querySelectorAll(".toc-link");

  // Function to fetch and display content (Markdown or HTML)
  async function loadProject(file) {
    try {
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

  // Load the first project by default
  if (tocLinks.length > 0) {
    tocLinks[0].click();
  }

  // Enable the button once all content is loaded
  viewProjectsButton.disabled = false;
  viewProjectsButton.style.opacity = "1";

  // Run on scroll and page load
  window.addEventListener("scroll", updateActiveLink);
  updateActiveLink(); // Run immediately to highlight the correct section on load
});