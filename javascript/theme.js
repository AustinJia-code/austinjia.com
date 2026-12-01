document.addEventListener("DOMContentLoaded", function () {
    const themeToggle = document.getElementById("theme-toggle");
    const root = document.documentElement;
    const body = document.body;

    // Get saved theme or default to light
    const savedTheme = localStorage.getItem("theme");
    const currentTheme = savedTheme || "light";

    // Apply theme
    applyTheme(currentTheme);

    // The toggle switch UI has been removed (light mode only for now),
    // but the theme machinery below is left intact so dark mode can be
    // re-enabled later just by adding the checkbox back into the HTML.
    if (themeToggle) {
        // Update toggle state
        themeToggle.checked = currentTheme === "light";

        // Handle toggle change
        themeToggle.addEventListener("change", () => {
            const newTheme = themeToggle.checked ? "light" : "dark";
            applyTheme(newTheme);
            localStorage.setItem("theme", newTheme);
        });
    }

    // Helper function to apply theme styles
    function applyTheme(theme) {
        root.setAttribute("data-theme", theme);
        body.setAttribute("data-theme", theme);

        if (theme === "light") {
            root.classList.add("light-theme");
            body.classList.add("light-theme");
            // Update favicon for light mode
            const favicon = document.getElementById("favicon");
            if (favicon) {
                favicon.href = "favicon-light.png";
            }
            // Update Prism theme for light mode
            const prismDarkTheme = document.getElementById("prism-dark-theme");
            if (prismDarkTheme) {
                prismDarkTheme.media = "not all";
            }
        } else {
            root.classList.remove("light-theme");
            body.classList.remove("light-theme");
            // Update favicon for dark mode
            const favicon = document.getElementById("favicon");
            if (favicon) {
                favicon.href = "favicon-dark.png";
            }
            // Update Prism theme for dark mode
            const prismDarkTheme = document.getElementById("prism-dark-theme");
            if (prismDarkTheme) {
                prismDarkTheme.media = "all";
            }
        }
    }
});