const copyEmailBtn = document.getElementById('copy-email');
if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', function () {
        const notification = document.getElementById('copy-notification');
        navigator.clipboard.writeText(CONFIG.email)
            .then(() => {
                notification.classList.add('show');
                setTimeout(() => notification.classList.remove('show'), 2000);
            })
            .catch(err => console.error('Failed to copy email: ', err));
    });
}