document.addEventListener("DOMContentLoaded", async function () {
  const content = document.getElementById("content");
  const tocList = document.getElementById("toc-list");

  // List of Markdown files
  const mdFiles = ["Home.md", "FTC.md", "section2.md", "section3.md"];
  const mdTitles = ["Home", "FTC Robotics", "Section 2", "Section 3"];

  async function fetchMarkdown(mdFile) {
    try {
      const response = await fetch('/md/' + mdFile);
      const text = await response.text();
      return marked.parse(text);
    } catch (error) {
      console.error(`Error loading ${mdFile}:`, error);
      return `<p>Error loading ${mdFile}</p>`;
    }
  }

  // Fetch all files concurrently
  const markdownPromises = mdFiles.map(fetchMarkdown);
  const markdownContents = await Promise.all(markdownPromises);

  // Append content in order
  markdownContents.forEach((html, index) => {
    // Add content to page
    let section = document.createElement("section");
    section.id = mdTitles[index].replace(/\s+/g, "-").toLowerCase(); // Ensure IDs are lowercase
    section.className = "section";
    section.innerHTML = html;
    content.appendChild(section);

    // Add to Table of Contents (ToC)
    let tocItem = document.createElement("li");
    let tocLink = document.createElement("a");
    tocLink.href = `#${section.id}`;
    tocLink.textContent = mdTitles[index];
    tocLink.classList.add("toc-link"); // Add a class for ToC links
    tocItem.appendChild(tocLink);
    tocList.appendChild(tocItem);
  });

  // Highlight the closest section to the top of the viewport
  const sections = document.querySelectorAll(".section");
  const tocLinks = document.querySelectorAll(".toc-link");

  function updateActiveLink() {
    let closestSectionId = null;
    let closestDistance = Infinity;

    // Calculate the center of the viewport
    const viewportCenter = window.innerHeight / 2;

    // Find the section closest to the center of the viewport
    sections.forEach(section => {
      const rect = section.getBoundingClientRect();
      const sectionCenter = rect.top + (rect.height / 2); // Center of the section
      const distance = Math.abs(sectionCenter - viewportCenter); // Distance from viewport center

      // Update the closest section
      if (distance < closestDistance) {
        closestDistance = distance;
        closestSectionId = section.id;
      }
    });

    // Remove active class from all links
    tocLinks.forEach(link => {
      link.classList.remove("active");
      if (link.dataset.originalText) {
        link.textContent = link.dataset.originalText; // Revert to original text
      }
    });

    // Highlight the closest section's link
    if (closestSectionId) {
      const activeLink = document.querySelector(`.toc a[href="#${closestSectionId}"]`);
      if (activeLink) {
        activeLink.classList.add("active");
      }
    }
  }

  // Run on scroll and page load
  window.addEventListener("scroll", updateActiveLink);
  updateActiveLink(); // Run immediately to highlight the correct section on load
});