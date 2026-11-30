document.addEventListener("DOMContentLoaded", function () {
  const content = document.getElementById("content");
  const toc = document.querySelector(".toc");

    // Allow the configured radius, plus a wide range either side of it
    function orbitLimits(orbit) {
        const r = (orbit.split(/\s+/)[2] || '').match(/^([\d.]+)(.*)$/);
        if (!r) return '';
        const n = parseFloat(r[1]), unit = r[2];
        return `min-camera-orbit="auto auto ${n / 10}${unit}" max-camera-orbit="auto auto ${n * 10}${unit}"`;
    }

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
        m.cameraOrbit      && orbitLimits(m.cameraOrbit),
        ].filter(Boolean).join(' ');
    }

  const models = (typeof CONFIG !== "undefined" && CONFIG.homeModels) || [];
  let innerHtml = '';

  if (models.length > 0) {
    // Cycle through models in order, one step per page load.
    // localStorage (not a cookie) remembers where this browser left off.
    let idx = 0;
    const forced = parseInt(new URLSearchParams(location.search).get("model"), 10);
    if (forced >= 0 && forced < models.length) {
      idx = forced;   // ?model=N pins a model, handy while tuning
    } else {
      try {
        const last = parseInt(localStorage.getItem("homeModelIndex"), 10);
        idx = Number.isNaN(last) ? 0 : (last + 1) % models.length;
        localStorage.setItem("homeModelIndex", String(idx));
      } catch (e) {
        idx = Math.floor(Math.random() * models.length);
      }
    }
    const model = models[idx];
    innerHtml = `
      <div class="home-model-viewer-container">
        <model-viewer id="home-model-viewer" ${modelViewerAttrs(model)}>
          <div class="progress-bar hide" slot="progress-bar">
            <div class="update-bar"></div>
          </div>
        </model-viewer>
      </div>
      ${model.label ? `<p class="model-caption"><b><i>Model</i></b><span class="caption-sep">/</span><span class="caption-label"><i>${
        model.link
            ? `<a href="${model.link}" target="_blank" rel="noopener">${model.label}</a>`
            : model.label
        }</i></span></p>` : ''}
      `;
  }

  content.innerHTML = `<div id="default-content" class="default-content">${innerHtml}</div>`;
  content.classList.add('has-model-viewer');
  toc.classList.add('initial-page');
});