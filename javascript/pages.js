document.addEventListener("DOMContentLoaded", function () {
    // Phones show the mobile page instead, so don't download models there
    if (/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;

    const content = document.getElementById("content");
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
            'rotation-per-second="-10%"',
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
            m.cameraOrbit && orbitLimits(m.cameraOrbit),
        ].filter(Boolean).join(' ');
    }

    const models = (typeof CONFIG !== "undefined" && CONFIG.homeModels) || [];

    if (models.length === 0) {
        content.innerHTML = '<div id="default-content" class="default-content"></div>';
        return;
    }

    const prefetched = new Set();
    function prefetch(i) {
        const { src } = models[i];
        if (prefetched.has(src) || navigator.connection?.saveData) return;
        prefetched.add(src);

        return fetch(src)
    }

    async function prefetchAll() {
        for (let n = 1; n < models.length; n++) {
            await prefetch((idx + n) % models.length);
        }
    }

    content.innerHTML = `
    <div id="default-content" class="default-content">
      <div id="model-stage" class="home-model-viewer-container"></div>
      <div id="model-caption" class="model-caption"></div>
    </div>`;

    const stage = document.getElementById("model-stage");
    const caption = document.getElementById("model-caption");
    const FADE_MS = 400;   // cross-fade time for the model when switching
    let idx = 0;
    function saveIndex() {
        try { localStorage.setItem("homeModelIndex", String(idx)); } catch (e) { }
    }

    const forced = parseInt(new URLSearchParams(location.search).get("model"), 10);
    if (forced >= 0 && forced < models.length) {
        idx = forced;   // ?model=N pins a model
    } else {
        try {
            const last = parseInt(localStorage.getItem("homeModelIndex"), 10);
            idx = Number.isNaN(last) ? 0 : (last + 1) % models.length;
            saveIndex();
        } catch (e) {
            idx = Math.floor(Math.random() * models.length);
        }
    }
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
        textEl.appendChild(layer);  // overlays the old layer

        const newW = layer.offsetWidth;
        void labelEl.offsetWidth;   // flush so the width transition runs
        labelEl.style.width = newW + "px";

        const oldLen = old ? old.querySelectorAll(".ch").length : 0;
        const newLen = layer.querySelectorAll(".ch").length;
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
            labelEl.style.width = "";   // release so later font loads can't clip
        }, total);
    }

    caption.addEventListener("click", (e) => {
        const dot = e.target.closest(".caption-dot");
        if (!dot) return;
        const i = parseInt(dot.dataset.i, 10);
        if (i !== idx) swapTo(i);
    });

    caption.addEventListener("pointerover", (e) => {
        const dot = e.target.closest(".caption-dot");
        if (dot) prefetch(parseInt(dot.dataset.i, 10));
    });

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
        // v.style.transition = `opacity ${FADE_MS}ms ease`;
        const show = () => {
            if (viewer !== v) return;   // superseded by a newer swap
            requestAnimationFrame(() => requestAnimationFrame(() => {
                v.style.opacity = "1";
                if (!reduceMotion) {
                    v.animate([{ opacity: 0 }, { opacity: 1 }],
                    { duration: FADE_MS, easing: "ease" });
                }
            }));
        };
        v.addEventListener("load", show, { once: true });
        v.addEventListener("error", show, { once: true });

        // Prefetch all models, change to prefetch specific if size grows.
        v.addEventListener("load", prefetchAll, { once: true });
    }

    let swapping = false;
    function swapTo(i) {
        if (swapping) return;
        swapping = true;
        idx = i;
        prefetch(i);    // download while the old model fades out
        saveIndex();    // so a reload continues from here
        setDots(idx);   // the active dot moves now
        setLabel(models[idx], true);    // label crossfades; the rest of the caption stays put
        if (viewer) {
            viewer.style.transition = `opacity ${FADE_MS}ms ease`;
            viewer.style.opacity = "0";
        }
        setTimeout(() => {
            mount(models[idx]);
            swapping = false;
        }, FADE_MS);
    }

    setDots(idx);
    setLabel(models[idx], false);
    mount(models[idx]);
});