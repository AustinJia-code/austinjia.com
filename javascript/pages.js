document.addEventListener("DOMContentLoaded", function () {
  const content = document.getElementById("content");
  const toc = document.querySelector(".toc");

  function modelViewerAttrs(m) {
    return [
      `src="${m.src}"`,
      'camera-controls',
      'auto-rotate',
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
    const model = models[Math.floor(Math.random() * models.length)];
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