document.addEventListener("DOMContentLoaded", function () {
  // Function to detect if the user is on a mobile device
  function isMobileDevice() {
    return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  }

  if (isMobileDevice()) {
    // Hide the main projects screen
    const projectsScreen = document.getElementById("projects-screen");
    if (projectsScreen) {
      projectsScreen.style.display = "none";
    }

    // Hide social links and theme toggle on mobile
    const socialLinks = document.querySelector(".social-links");
    if (socialLinks) {
      socialLinks.style.display = "none";
    }

    const themeToggle = document.getElementById("theme-toggle-container");
    if (themeToggle) {
      themeToggle.style.display = "none";
    }

    // Create mobile-friendly content
    const mobileContent = document.createElement("div");
    mobileContent.id = "mobile-content";
    mobileContent.innerHTML = `
      <div class="mobile-container">
        <h1 class="mobile-title">Austin Jia</h1>
        <h2 class="mobile-subtitle">CS & Robotics Student at UT</h2>
        <div class="mobile-social">
          <a href="mailto:email.austin.jia@gmail.com" class="mobile-link">
            Email
          </a>
          <a href="https://github.com/AustinJia-code" class="mobile-link" target="_blank">
            GitHub
          </a>
        </div>
        <p class="mobile-message">Please visit on desktop for more information</p>
      </div>
    `;
    
    document.body.appendChild(mobileContent);
  }
});
