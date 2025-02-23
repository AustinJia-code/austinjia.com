// Switch to Projects Screen
document.getElementById('view-projects').addEventListener('click', function () {
  // Remove the scroll lock
  document.body.classList.remove('welcome-screen-visible');

  // Hide welcome Screen
  document.getElementById('welcome-screen').style.display = 'none';
  // Show Projects Screen with fade-in animation
  const projectsScreen = document.getElementById('projects-screen');
  projectsScreen.style.display = 'block';
  setTimeout(() => {
    projectsScreen.classList.add('visible');
  }, 10); // Small delay to trigger the transition

  // Animate TOC Text
  const tocTitle = document.querySelector('.toc-title');
  const tocSubtitle = document.querySelector('.toc-subtitle');
  tocTitle.style.transform = 'translateY(0)';
  tocTitle.style.opacity = '1';
  tocSubtitle.style.transform = 'translateY(0)';
  tocSubtitle.style.opacity = '1';
});