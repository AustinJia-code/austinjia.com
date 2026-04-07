document.addEventListener("DOMContentLoaded", function () {
  function isMobileDevice() {
    return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  }

  if (isMobileDevice()) {
    const projectsScreen = document.getElementById("projects-screen");
    if (projectsScreen) projectsScreen.style.display = "none";

    const socialLinks = document.querySelector(".social-links");
    if (socialLinks) socialLinks.style.display = "none";

    const themeToggle = document.getElementById("theme-toggle-container");
    if (themeToggle) themeToggle.style.display = "none";

    const mobileContent = document.createElement("div");
    mobileContent.id = "mobile-content";
    mobileContent.innerHTML = `
      <div class="mobile-container">
        <h1 class="mobile-title">Austin Jia</h1>
        <h2 class="mobile-subtitle">CS & Robotics Student at UT</h2>
        <div class="mobile-social">
          <button id="mobile-copy-email" class="mobile-link">Email</button>
          <a href="https://github.com/AustinJia-code" class="mobile-link" target="_blank">GitHub</a>
        </div>
        <p class="mobile-message">Please visit on desktop for more information</p>
      </div>
    `;
    document.body.appendChild(mobileContent);

    document.getElementById('mobile-copy-email').addEventListener('click', function () {
      navigator.clipboard.writeText(CONFIG.email).then(() => {
        this.textContent = 'Copied!';
        setTimeout(() => { this.textContent = 'Email'; }, 2000);
      });
    });
  }
});
