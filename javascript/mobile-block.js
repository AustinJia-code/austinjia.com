document.addEventListener("DOMContentLoaded", function () {
  const viewProjectsButton = document.getElementById("view-projects");

  // Function to detect if the user is on a mobile device
  function isMobileDevice() {
    return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  }

  if (isMobileDevice()) {
    viewProjectsButton.style.display = "none";
    viewProjectsButton.disabled = true;  // Disable the button
    viewProjectsButton.style.opacity = "0.5";  // Make it look disabled
    viewProjectsButton.style.pointerEvents = "none"; // Prevent clicks
  } else {
    viewProjectsButton.removeAttribute("disabled");
    viewProjectsButton.removeAttribute("hidden");
    viewProjectsButton.disabled = false;
  }
});
