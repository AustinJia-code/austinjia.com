document.addEventListener("DOMContentLoaded", function () {
  const content = document.getElementById("content");
  const toc = document.querySelector(".toc");

  function modelViewerAttrs(m) {
    return [
      `src="${m.src}"`,
      'camera-controls',
      'auto-rotate',
      'rotation-per-second="-40%"',
      'interaction-prompt="none"',
      'disable-pan',
      'disable-zoom',
      m.toneMapping      && `tone-mapping="${m.toneMapping}"`,
      m.exposure         && `exposure="${m.exposure}"`,
      m.shadowIntensity  && `shadow-intensity="${m.shadowIntensity}"`,
      m.shadowSoftness   && `shadow-softness="${m.shadowSoftness}"`,
      m.environmentImage && `environment-image="${m.environmentImage}"`,
      m.cameraOrbit      && `camera-orbit="${m.cameraOrbit}"`,
      m.fieldOfView      && `field-of-view="${m.fieldOfView}"`,
      m.cameraTarget     && `camera-target="${m.cameraTarget}"`,
      m.orientation      && `orientation="${m.orientation}"`,
    ].filter(Boolean).join(' ');
  }

  const models = (typeof CONFIG !== "undefined" && CONFIG.homeModels) || [];
  let innerHtml = '';

  if (models.length > 0) {
    // Cycle through models in order, one step per page load.
    // localStorage (not a cookie) remembers where this browser left off.
    let idx = 0;
    try {
      const last = parseInt(localStorage.getItem("homeModelIndex"), 10);
      idx = Number.isNaN(last) ? 0 : (last + 1) % models.length;
      localStorage.setItem("homeModelIndex", String(idx));
    } catch (e) {
      idx = Math.floor(Math.random() * models.length); // storage blocked: fall back to random
    }
    const model = models[idx];
    innerHtml = `
      <div class="home-model-viewer-container">
        <model-viewer id="home-model-viewer" ${modelViewerAttrs(model)}>
          <div class="progress-bar hide" slot="progress-bar">
            <div class="update-bar"></div>
          </div>
        </model-viewer>
      </div>`;
  }

  content.innerHTML = `<div id="default-content" class="default-content">${innerHtml}</div>`;
  content.classList.add('has-model-viewer');
  toc.classList.add('initial-page');
});