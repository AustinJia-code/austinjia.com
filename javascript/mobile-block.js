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
        <p class="mobile-message">SWE Intern @ Nuro</p>
      </div>
    `;
        document.body.appendChild(mobileContent);
    }
});