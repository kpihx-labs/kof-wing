/* ============================================================================
   pi-ui - Lavoisier Conservation π Page Transition Primitive (opt-in)
   "Nothing is lost, nothing is created, everything transforms."

   1. First arrival / reload: handled by pi-field.js (particles emerge from
      the 4 screen corners like a puzzle to form the page's opening emblem).
   2. Same-origin navigation (/ <-> /kpihx):
      - Foreground fades smoothly (220ms), revealing the EXACT π particles
        already playing in the background at full clarity.
      - Those SAME particles morph continuously into the destination page's
        first emblem (e.g. "KπX" for /kpihx, "KπX-Labs" for /).
      - Destination HTML is fetched in parallel and swapped into <header>,
        <main>, <footer> WITHOUT destroying <canvas id="pi-canvas">.
      - Once the emblem settles (~1150ms), the new page fades in cleanly over
        the living canvas and continues with the destination's cycle list!
   3. External navigation (data-pi-transition on target="_blank" or cross-origin):
      - Foreground fades, existing π particles morph into the target name
        (e.g. "TechSkills", "Fluid"), then opens the destination cleanly.
   ============================================================================ */

export function initPiTransitions({
  setSpec,
  resumeSpec,
  setCycle,
  morphMs = 1150,
  fadeTargets = "main, .k-header, .k-footer, .k-shell",
  canvasSelector = ".k-pi-canvas",
  onAfterSwap,
  pageNavigation = true,
} = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let busy = false;
  let activeRun = 0;

  if (!document.getElementById("pi-transition-style")) {
    const style = document.createElement("style");
    style.id = "pi-transition-style";
    const selList = fadeTargets
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const leavingSel = selList.map((s) => `.pi-transition-leaving ${s}`).join(", ");
    const enteringSel = selList.map((s) => `.pi-transition-entering ${s}`).join(", ");
    const baseSel = selList.join(", ");
    style.textContent = `
      ${baseSel} {
        transition:
          opacity 0.42s cubic-bezier(0.4, 0, 0.2, 1),
          filter 0.42s cubic-bezier(0.4, 0, 0.2, 1);
        will-change: opacity, filter;
      }
      ${leavingSel} {
        opacity: 0 !important;
        filter: blur(10px);
        pointer-events: none !important;
      }
      ${enteringSel} {
        opacity: 0 !important;
        filter: blur(10px);
        transition: none !important;
      }
      .pi-transition-settled ${selList.join(", .pi-transition-settled ")} {
        transition:
          opacity 0.46s cubic-bezier(0.4, 0, 0.2, 1),
          filter 0.46s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .pi-transition-leaving ${canvasSelector} {
        z-index: 60 !important;
        --k-pi-alpha: 0.58 !important;
        transition: opacity 0.4s ease !important;
      }
      [data-theme="light"].pi-transition-leaving ${canvasSelector} {
        --k-pi-alpha: 0.68 !important;
      }
    `;
    document.head.appendChild(style);
  }

  function isSameOrigin(href) {
    try {
      const url = new URL(href, window.location.href);
      return url.origin === window.location.origin;
    } catch {
      return false;
    }
  }

  async function navigateSameOrigin(href, spec, pushHistory = true) {
    if (reduced || busy) {
      window.location.href = href;
      return;
    }
    busy = true;
    const htmlEl = document.documentElement;

    // 1. Fetch destination HTML in parallel with the π morph
    const fetchPromise = fetch(href, { headers: { "X-Pi-Transition": "1" } })
      .then((res) => (res.ok ? res.text() : null))
      .catch(() => null);

    // 2. Fade foreground smoothly to reveal the EXACT π particles already on screen
    htmlEl.classList.add("pi-transition-leaving");

    // 3. After foreground clears (200ms), morph those SAME particles into destination's first emblem
    await new Promise((r) => window.setTimeout(r, 200));
    if (spec && typeof setSpec === "function") {
      try { setSpec(spec); } catch {}
    }

    // 4. Wait for the π morph to assemble & hold briefly, while fetch finishes
    const [htmlText] = await Promise.all([
      fetchPromise,
      new Promise((r) => window.setTimeout(r, Math.max(700, morphMs))),
    ]);

    if (!htmlText) {
      window.location.href = href;
      return;
    }

    const doc = new DOMParser().parseFromString(htmlText, "text/html");
    const newMain = doc.querySelector("main");
    const curMain = document.querySelector("main");
    const newHeader = doc.querySelector("header.k-header");
    const curHeader = document.querySelector("header.k-header");
    const newFooter = doc.querySelector("footer.k-footer");
    const curFooter = document.querySelector("footer.k-footer");
    const newDrawer = doc.querySelector("#k-drawer");
    const curDrawer = document.querySelector("#k-drawer");
    const newCanvas = doc.querySelector(canvasSelector);

    if (!newMain || !curMain) {
      window.location.href = href;
      return;
    }

    // 5. Swap DOM WITHOUT touching <canvas id="pi-canvas"> (zero interruption!)
    document.title = doc.title || document.title;
    if (newHeader && curHeader) curHeader.replaceWith(newHeader);
    curMain.replaceWith(newMain);
    if (newFooter && curFooter) curFooter.replaceWith(newFooter);
    if (newDrawer && curDrawer) curDrawer.replaceWith(newDrawer);

    if (pushHistory) {
      try { history.pushState({ piUrl: href, piSpec: spec }, "", href); } catch {}
    }
    window.scrollTo({ top: 0, behavior: "instant" });

    // Hand off the living π particles to the destination page's cycle list
    if (newCanvas && typeof setCycle === "function") {
      const nextCycle = newCanvas.getAttribute("data-pi-cycle") || "";
      const nextDefault = newCanvas.getAttribute("data-pi-default") || spec || "";
      try { setCycle(nextCycle, nextDefault); } catch {}
    }

    if (typeof onAfterSwap === "function") {
      try { onAfterSwap(doc); } catch {}
    }

    // 6. Materialize new page smoothly out of the π mist (same total duration, zero abrupt push)
    htmlEl.classList.add("pi-transition-entering");
    htmlEl.classList.remove("pi-transition-leaving");
    // Force layout flush so the initial entering state (opacity:0, blur:8px) is painted before animating in
    void htmlEl.offsetWidth;
    requestAnimationFrame(() => {
      htmlEl.classList.add("pi-transition-settled");
      htmlEl.classList.remove("pi-transition-entering");
      window.setTimeout(() => {
        htmlEl.classList.remove("pi-transition-settled");
        if (typeof resumeSpec === "function") {
          try { resumeSpec(); } catch {}
        }
        busy = false;
      }, 540);
    });
  }

  function trigger(spec, onComplete) {
    if (reduced || busy) {
      onComplete?.();
      return;
    }
    busy = true;
    const runId = ++activeRun;
    const htmlEl = document.documentElement;
    htmlEl.classList.add("pi-transition-leaving");
    window.setTimeout(() => {
      if (runId !== activeRun) return;
      if (spec && typeof setSpec === "function") {
        try { setSpec(spec); } catch {}
      }
    }, 180);
    window.setTimeout(() => {
      if (runId !== activeRun) return;
      onComplete?.();
      window.setTimeout(() => {
        if (runId !== activeRun) return;
        htmlEl.classList.remove("pi-transition-leaving");
        if (typeof resumeSpec === "function") {
          try { resumeSpec(); } catch {}
        }
        busy = false;
      }, 280);
    }, Math.max(700, morphMs));
  }

  /**
   * In-page view / tab switch using the exact same Lavoisier Conservation π transition:
   * 1. Foreground dissolves isotropically 360° (opacity + blur), bringing the live π canvas forward.
   * 2. Existing π particles morph continuously into the target view's first emblem (`spec`).
   * 3. `onSwap()` swaps the active panel & updates the canvas cycle (`setCycle`) without touching <canvas>.
   * 4. New view materializes isotropically 360° out of the π mist and continues its own cycle.
   */
  async function switchView({ spec, nextCycle, nextDefault, onSwap } = {}) {
    if (reduced) {
      onSwap?.();
      if (nextCycle && typeof setCycle === "function") {
        try { setCycle(nextCycle, nextDefault || spec || ""); } catch {}
      }
      if (spec && typeof setSpec === "function") {
        try { setSpec(spec); } catch {}
      }
      if (typeof resumeSpec === "function") {
        try { resumeSpec(); } catch {}
      }
      return;
    }

    const runId = ++activeRun;
    busy = true;
    const htmlEl = document.documentElement;
    htmlEl.classList.remove("pi-transition-entering", "pi-transition-settled");
    htmlEl.classList.add("pi-transition-leaving");

    await new Promise((r) => window.setTimeout(r, 200));
    if (runId !== activeRun) return;

    if (spec && typeof setSpec === "function") {
      try { setSpec(spec); } catch {}
    }

    await new Promise((r) => window.setTimeout(r, Math.max(700, morphMs)));
    if (runId !== activeRun) return;

    try {
      onSwap?.();
      if (nextCycle && typeof setCycle === "function") {
        setCycle(nextCycle, nextDefault || spec || "");
      }
    } catch {}

    htmlEl.classList.add("pi-transition-entering");
    htmlEl.classList.remove("pi-transition-leaving");
    void htmlEl.offsetWidth;
    requestAnimationFrame(() => {
      if (runId !== activeRun) return;
      htmlEl.classList.add("pi-transition-settled");
      htmlEl.classList.remove("pi-transition-entering");
      window.setTimeout(() => {
        if (runId !== activeRun) return;
        htmlEl.classList.remove("pi-transition-settled");
        if (typeof resumeSpec === "function") {
          try { resumeSpec(); } catch {}
        }
        busy = false;
      }, 540);
    });
  }

  document.addEventListener("click", (e) => {
    if (!pageNavigation || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const el = e.target.closest("[data-pi-transition]");
    if (!el) return;
    const href = el.getAttribute("href");
    if (!href || href.startsWith("#")) return;
    const spec = el.getAttribute("data-pi-transition") || el.getAttribute("data-pi") || "";
    const target = el.getAttribute("target");
    e.preventDefault();

    if (target !== "_blank" && isSameOrigin(href)) {
      void navigateSameOrigin(href, spec, true);
    } else {
      trigger(spec, () => {
        if (target === "_blank") {
          window.open(href, "_blank", "noopener,noreferrer");
        } else {
          window.location.href = href;
        }
      });
    }
  });

  window.addEventListener("popstate", () => {
    if (!pageNavigation) return;
    const path = window.location.pathname;
    const spec = path.includes("kpihx") ? "text:KπX" : "text:KπX-Labs";
    void navigateSameOrigin(window.location.href, spec, false);
  });

  return { trigger, navigate: navigateSameOrigin, switchView };
}
