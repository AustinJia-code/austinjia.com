document.addEventListener("DOMContentLoaded", () => {
    if (!/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;

    document.body.classList.add("mobile-blocked");

    const content = document.createElement("div");
    content.id = "mobile-content";
    content.className = "mobile-content";
    content.innerHTML = `
        <div class="mobile-container">
            <h1 class="mobile-title">Austin Jia</h1>
            <p class="mobile-message">Incoming SWE @ SpaceX</p>
        </div>
    `;

    document.body.appendChild(content);
});
