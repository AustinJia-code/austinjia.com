// Copy Email to Clipboard
document.getElementById('copy-email').addEventListener('click', function () {
  const email = 'email.austin.jia@gmail.com';
  const notification = document.getElementById('copy-notification');

  navigator.clipboard.writeText(email)
    .then(() => {
      // Show notification
      notification.classList.add('show');
      setTimeout(() => {
        notification.classList.remove('show');
      }, 2000); // Hide after 2 seconds
    })
    .catch((err) => {
      console.error('Failed to copy email: ', err);
    });
});