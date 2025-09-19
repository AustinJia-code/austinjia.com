document.addEventListener("DOMContentLoaded", function () {
  const themeToggle = document.getElementById("theme-toggle");
  const root = document.documentElement;
  const body = document.body;

  // Check for saved theme in localStorage
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme) {
    root.setAttribute("data-theme", savedTheme);
    body.setAttribute("data-theme", savedTheme);
    if (savedTheme === "light") {
      root.classList.add("light-theme");
      body.classList.add("light-theme");
      themeToggle.checked = true; // Set the toggle to light mode
    } else {
      root.classList.remove("light-theme");
      body.classList.remove("light-theme");
    }
  }

  // Toggle theme on switch click
  themeToggle.addEventListener("change", () => {
    const newTheme = themeToggle.checked ? "light" : "dark";
    
    // Update data attributes
    root.setAttribute("data-theme", newTheme);
    body.setAttribute("data-theme", newTheme);
    
    // Update CSS classes
    if (newTheme === "light") {
      root.classList.add("light-theme");
      body.classList.add("light-theme");
    } else {
      root.classList.remove("light-theme");
      body.classList.remove("light-theme");
    }
    
    localStorage.setItem("theme", newTheme); // Save theme preference
  });
});