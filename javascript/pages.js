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
            m.toneMapping && `tone-mapping="${m.toneMapping}"`,
            m.exposure && `exposure="${m.exposure}"`,
            m.shadowIntensity && `shadow-intensity="${m.shadowIntensity}"`,
            m.shadowSoftness && `shadow-softness="${m.shadowSoftness}"`,
            m.environmentImage && `environment-image="${m.environmentImage}"`,
            m.cameraOrbit && `camera-orbit="${m.cameraOrbit}"`,
            m.fieldOfView && `field-of-view="${m.fieldOfView}"`,
            m.cameraTarget && `camera-target="${m.cameraTarget}"`,
            m.orientation && `orientation="${m.orientation}"`,
            m.cameraOrbit && orbitLimits(m.cameraOrbit),
        ].filter(Boolean).join(' ');
    }

    const models = (typeof CONFIG !== "undefined" && CONFIG.homeModels) || [];

    content.classList.add('has-model-viewer');
    toc.classList.add('initial-page');

    if (models.length === 0) {
        content.innerHTML = '<div id="default-content" class="default-content"></div>';
        return;
    }

    content.innerHTML = `
    <div id="default-content" class="default-content">
      <div id="model-stage" class="home-model-viewer-container"></div>
      <div id="model-caption" class="model-caption"></div>
    </div>`;

    const stage = document.getElementById("model-stage");
    const caption = document.getElementById("model-caption");
    const FADE_MS = 400;   // cross-fade time for the model when switching

    // ---------------------------------------------------------------- which model

    // Cycle through models in order, one step per page load.
    // localStorage (not a cookie) remembers where this browser left off.
    let idx = 0;
    function saveIndex() {
        try { localStorage.setItem("homeModelIndex", String(idx)); } catch (e) { }
    }

    const forced = parseInt(new URLSearchParams(location.search).get("model"), 10);
    if (forced >= 0 && forced < models.length) {
        idx = forced;   // ?model=N pins a model, handy while tuning
    } else {
        try {
            const last = parseInt(localStorage.getItem("homeModelIndex"), 10);
            idx = Number.isNaN(last) ? 0 : (last + 1) % models.length;
            saveIndex();
        } catch (e) {
            idx = Math.floor(Math.random() * models.length);
        }
    }

    // ---------------------------------------------------------------- caption

    // The caption is built once and never torn down. On a swap, the label morphs:
    // each old letter blurs out while each new letter blurs in (slightly staggered,
    // overlapping, so there is never an empty gap), and the caption eases to the
    // new width. The dots change state in place.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

    function labelHtml(m) {
        if (!m.label) return '';
        const letters = [...m.label]
            .map((c, i) => `<span class="ch" style="--i:${i}">${esc(c)}</span>`)
            .join('');
        return m.link
            ? `<a href="${m.link}" target="_blank" rel="noopener">${letters}</a>`
            : letters;
    }

    const dotsHtml = models.length > 1
        ? `<div class="caption-dots">` + models.map((mm, i) =>
            `<button type="button" class="caption-dot" data-i="${i}"` +
            ` aria-label="Show ${mm.label || 'model ' + (i + 1)}" title="${mm.label || ''}"><i></i></button>`
        ).join('') + `</div>`
        : '';

    caption.innerHTML =
        `<div class="caption-line"><b><i>Model</i></b>` +
        `<span class="caption-sep">/</span>` +
        `<span class="caption-label"><i><span class="caption-label-text"></span></i></span></div>` +
        dotsHtml;

    const labelEl = caption.querySelector(".caption-label");
    const textEl = caption.querySelector(".caption-label-text");
    const dotEls = caption.querySelectorAll(".caption-dot");

    function setDots(i) {
        dotEls.forEach((d, n) => {
            d.classList.toggle("on", n === i);
            if (n === i) d.setAttribute("aria-current", "true");
            else d.removeAttribute("aria-current");
        });
    }

    let cleanupTimer = 0;
    function setLabel(m, animate) {
        const layer = document.createElement("span");
        layer.className = "lbl";
        layer.innerHTML = labelHtml(m);

        if (!animate || reduceMotion) {
            clearTimeout(cleanupTimer);
            labelEl.style.width = "";
            textEl.replaceChildren(layer);
            return;
        }

        // Finish any swap that's still in progress
        clearTimeout(cleanupTimer);
        textEl.querySelectorAll(".lbl.out").forEach((n) => n.remove());

        const old = textEl.querySelector(".lbl");
        labelEl.style.width = labelEl.offsetWidth + "px";   // pin the current width
        if (old) {
            old.classList.remove("in");
            old.classList.add("out");
            old.setAttribute("aria-hidden", "true");
        }
        layer.classList.add("in");
        textEl.appendChild(layer);                           // overlays the old layer

        const newW = layer.offsetWidth;
        void labelEl.offsetWidth;                            // flush so the width transition runs
        labelEl.style.width = newW + "px";

        const oldLen = old ? old.querySelectorAll(".ch").length : 0;
        const newLen = layer.querySelectorAll(".ch").length;
        // Timings live in CSS (--out-ms etc. on .model-caption); read them so the
        // cleanup below always waits for the animation to finish
        const cs = getComputedStyle(caption);
        const num = (n) => parseFloat(cs.getPropertyValue(n)) || 0;
        const total = Math.max(
            num("--out-ms") + oldLen * num("--out-step"),
            num("--in-delay") + newLen * num("--in-step") + num("--in-ms"),
            500
        ) + 60;
        cleanupTimer = setTimeout(() => {
            if (old) old.remove();
            layer.classList.remove("in");
            labelEl.style.width = "";                          // release so later font loads can't clip
        }, total);
    }

    caption.addEventListener("click", (e) => {
        const dot = e.target.closest(".caption-dot");
        if (!dot) return;
        const i = parseInt(dot.dataset.i, 10);
        if (i !== idx) swapTo(i);
    });

    // ---------------------------------------------------------------- mount / swap

    let viewer = null;

    function mount(model) {
        stage.innerHTML = `
      <model-viewer id="home-model-viewer" ${modelViewerAttrs(model)}>
        <div class="progress-bar hide" slot="progress-bar">
          <div class="update-bar"></div>
        </div>
      </model-viewer>`;

        const v = viewer = document.getElementById("home-model-viewer");
        v.style.opacity = "0";
        v.style.transition = `opacity ${FADE_MS}ms ease`;

        // Fade in only once the file has loaded (or failed), so you never see a blank frame
        const show = () => {
            if (viewer !== v) return;   // superseded by a newer swap
            requestAnimationFrame(() => { v.style.opacity = "1"; });
        };
        v.addEventListener("load", show, { once: true });
        v.addEventListener("error", show, { once: true });
    }

    let swapping = false;
    function swapTo(i) {
        if (swapping) return;
        swapping = true;
        idx = i;
        saveIndex();                  // so a reload continues from here
        setDots(idx);                 // the active dot moves now
        setLabel(models[idx], true);  // label crossfades; the rest of the caption stays put
        if (viewer) viewer.style.opacity = "0";
        setTimeout(() => {
            mount(models[idx]);
            swapping = false;
        }, FADE_MS);
    }

    setDots(idx);
    setLabel(models[idx], false);
    mount(models[idx]);
});