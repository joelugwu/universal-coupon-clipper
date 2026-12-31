
(() => {
  "use strict";

  if (window.UniversalCouponClipper) {
    console.warn("[UCC] Already installed. Close or refresh first.");
    return;
  }

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const host = location.hostname.toLowerCase();
  const isCVS = host === "cvs.com" || host.endsWith(".cvs.com");
  const isBJS = host === "bjs.com" || host.endsWith(".bjs.com");

  if (!isCVS && !isBJS) {
    console.warn("[UCC] Unsupported retailer:", host);
    return;
  }

  const config = isCVS ? {
    name: "CVS",
    selector: "span.send-to-card-action-text",
    delay: 750,
    poll: 150,
    timeout: 8000,
    endpoint: "/RETAGPV3/ExtraCare/V5/createSingleCoupon",
    errorText: "We're currently fixing an issue with this deal or reward"
  } : {
    name: "BJ's",
    selector: 'button[name="clipToCard"][data-testid="coupon-btn"]',
    delay: 500,
    poll: 200,
    timeout: 5000
  };

  const state = {
    running: false,
    paused: false,
    stopped: false,
    closing: false,
    destroyed: false,
    serverError: false,
    initial: 0,
    attempts: 0,
    confirmed: 0,
    status: "Ready",
    phase: "idle",
    lastTab: "",
    lastViewCount: -1
  };

  function getCoupons() {
    return [...document.querySelectorAll(config.selector)]
      .filter(el => {
        const text = el.textContent.trim().toLowerCase();

        if (isCVS) {
          return text === "send to card";
        }

        return text === "clip" &&
          !el.disabled &&
          el.getAttribute("aria-disabled") !== "true" &&
          el.getClientRects().length > 0;
      });
  }

  function bjsTabs() {
    if (!isBJS) return { active: "", clipped: null };

    const links = [...document.querySelectorAll("a")];

    const available = links.find(el =>
      el.textContent.trim() === "Available"
    );

    const clippedTab = links.find(el =>
      /^Clipped\s*\([\d,]+\)$/i.test(el.textContent.trim())
    );

    const match = clippedTab?.textContent.match(
      /Clipped\s*\(([\d,]+)\)/i
    );

    const clipped = match
      ? Number(match[1].replace(/,/g, ""))
      : null;

    const activeColor = el =>
      !!el &&
      getComputedStyle(el).color === "rgb(255, 255, 255)";

    const active = activeColor(available)
      ? "Available"
      : activeColor(clippedTab)
      ? "Clipped"
      : "Unknown";

    return { active, clipped };
  }

  function hasError() {
    return isCVS &&
      document.body.innerText.includes(config.errorText);
  }

  // CVS request monitoring.
  let restoreMonitor = () => {};
  let monitorInstalled = false;

  function installMonitor() {
    if (!isCVS) return;

    const originalFetch = window.fetch;
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;

    const wrappedFetch = function (...args) {
      const url = String(args[0]?.url || args[0] || "");

      return originalFetch.apply(this, args).then(response => {
        if (url.includes(config.endpoint) && response.status === 403) {
          state.serverError = true;
        }
        return response;
      });
    };

    const wrappedOpen = function(method, url, ...args) {
      this._uccCouponRequest = String(url).includes(config.endpoint);
      return originalOpen.call(this, method, url, ...args);
    };

    const wrappedSend = function(...args) {
      if (this._uccCouponRequest) {
        this.addEventListener("loadend", () => {
          if (this.status === 403) state.serverError = true;
        }, { once: true });
      }
      return originalSend.apply(this, args);
    };

    window.fetch = wrappedFetch;
    XMLHttpRequest.prototype.open = wrappedOpen;
    XMLHttpRequest.prototype.send = wrappedSend;
    restoreMonitor = () => {
      if (window.fetch === wrappedFetch) window.fetch = originalFetch;
      if (XMLHttpRequest.prototype.open === wrappedOpen) XMLHttpRequest.prototype.open = originalOpen;
      if (XMLHttpRequest.prototype.send === wrappedSend) XMLHttpRequest.prototype.send = originalSend;
      monitorInstalled = false;
      restoreMonitor = () => {};
    };
  }

  // Floating control panel.
  const panel = document.createElement("div");
  panel.id = "universal-coupon-clipper";

  panel.style.cssText = `
    position:fixed;
    top:20px;
    right:20px;
    width:310px;
    box-sizing:border-box;
    z-index:2147483647;
    padding:18px;
    border-radius:12px;
    background:#14253c;
    color:white;
    box-shadow:0 8px 30px #0006;
    font:14px Arial,sans-serif;
  `;

  panel.innerHTML = `
    <div style="display:flex;align-items:flex-start;
      justify-content:space-between;gap:12px">
      <div style="font-size:18px;font-weight:bold">
        Universal Coupon Clipper v1.4.5
      </div>
      <button id="ucc-close" type="button"
        aria-label="Close Coupon Clipper"
        title="Close Coupon Clipper"
        style="background:transparent;border:0;color:white;
        font-size:24px;cursor:pointer;line-height:24px;
        flex:none;padding:0 2px">×</button>
    </div>

    <div id="ucc-site" style="margin:8px 0;color:#aee8c5"></div>
    <div id="ucc-tab" style="margin-bottom:6px;color:#bac9dc"></div>
    <div id="ucc-status">Ready</div>

    <div style="line-height:1.8;margin-top:12px">
      <div>Initial: <b id="ucc-initial">0</b></div>
      <div>Attempts: <b id="ucc-attempts">0</b></div>
      <div>UI confirmed: <b id="ucc-confirmed">0</b></div>
      <div>Remaining: <b id="ucc-remaining">0</b></div>
      <div id="ucc-clipped-row">
        BJ's clipped total: <b id="ucc-clipped">--</b>
      </div>
    </div>

    <div style="height:12px;background:#40536b;
      border-radius:8px;overflow:hidden;margin:12px 0">
      <div id="ucc-bar" style="height:100%;width:0%;
        background:#47d18c;transition:width .2s"></div>
    </div>

    <div id="ucc-percent" style="text-align:center">0%</div>

    <label style="display:block;margin:12px 0">
      Delay between clicks (ms)
      <input id="ucc-delay" type="number"
        min="500" max="10000" step="50"
        style="width:100%;box-sizing:border-box;padding:6px">
    </label>

    <div style="display:flex;gap:6px">
      <button id="ucc-start">Start</button>
      <button id="ucc-pause">Pause</button>
      <button id="ucc-stop">Stop</button>
    </div>

    <div style="font-size:11px;color:#bac9dc;margin-top:12px">
      BJ's tabs update automatically. CVS scans before clipping.
      Close stops automation and removes the panel.
    </div>
  `;

  document.body.appendChild(panel);
  const $ = id => panel.querySelector("#" + id);

  ["ucc-start", "ucc-pause", "ucc-stop"].forEach(id => {
    $(id).style.cssText = `
      flex:1;padding:9px 4px;border:0;border-radius:6px;
      background:#e8eef7;color:#14253c;
      cursor:pointer;font-weight:bold;
    `;
  });

  $("ucc-site").textContent = "Detected: " + config.name;
  $("ucc-delay").value = config.delay;

  if (!isBJS) $("ucc-clipped-row").style.display = "none";

  function idleStatus() {
    if (isBJS) {
      const tab = bjsTabs().active;
      if (tab === "Clipped") return "Viewing clipped coupons";
      if (tab !== "Available") return "Select BJ's Available tab";
      return getCoupons().length === 0
        ? "All caught up! No coupons to clip."
        : "Ready to clip";
    }

    return getCoupons().length === 0
      ? "Ready - scan for coupons"
      : "Ready";
  }

  function update() {
    if (state.destroyed) return;

    const remaining = getCoupons().length;
    const tabs = bjsTabs();
    const pct = state.initial > 0
      ? Math.min(100, state.confirmed / state.initial * 100)
      : 0;

    $("ucc-tab").textContent = isBJS
      ? "BJ's tab: " + tabs.active
      : "";

    if (isBJS) {
      $("ucc-clipped").textContent =
        tabs.clipped === null ? "--" : tabs.clipped;
    }

    $("ucc-status").textContent = state.status;
    $("ucc-initial").textContent = state.initial;
    $("ucc-attempts").textContent = state.attempts;
    $("ucc-confirmed").textContent = state.confirmed;
    $("ucc-remaining").textContent = remaining;
    $("ucc-percent").textContent = pct.toFixed(1) + "%";
    $("ucc-bar").style.width = pct + "%";
    $("ucc-pause").textContent = state.paused ? "Resume" : "Pause";
  }

  function readDelay() {
    const n = Number($("ucc-delay").value);
    return Number.isFinite(n) && n >= 500 && n <= 10000
      ? n : null;
  }

  // Live BJ's observer and cleanup.
  let tabObserver = null;
  let observedTabs = null;
  let updateTimer = null;
  let clickContainer = null;

  function findBjsTabContainer() {
    const links = [...document.querySelectorAll("a")];
    const available = links.find(el =>
      el.textContent.trim() === "Available"
    );
    const clipped = links.find(el =>
      /^Clipped\s*\([\d,]+\)$/i.test(el.textContent.trim())
    );

    if (!available || !clipped) return null;

    let parent = available.parentElement;
    while (parent && !parent.contains(clipped)) {
      parent = parent.parentElement;
    }
    return parent;
  }

  function syncBjsView() {
    if (!isBJS || state.destroyed || state.closing) return;

    const tabs = bjsTabs();
    const changed = tabs.active !== state.lastTab;

    if (changed) {
      console.log(
        "[UCC] BJ's tab changed:",
        state.lastTab || "(initial)", "->", tabs.active
      );

      state.lastTab = tabs.active;

      if (state.running && tabs.active !== "Available") {
        state.stopped = true;
        state.paused = false;
        state.status = "BJ's tab changed - stopped";
      } else if (!state.running) {
        state.status = idleStatus();
        state.initial = getCoupons().length;
        state.attempts = 0;
        state.confirmed = 0;
      }
    } else if (!state.running) {
      state.status = idleStatus();
      state.initial = getCoupons().length;
    }

    update();
  }

  function scheduleBjsSync() {
    if (state.destroyed || state.closing) return;

    if (updateTimer !== null) clearTimeout(updateTimer);

    updateTimer = setTimeout(() => {
      updateTimer = null;
      if (state.destroyed || state.closing) return;
      syncBjsView();
      attachBjsObserver();
    }, 120);
  }

  function onBjsTabClick() {
    scheduleBjsSync();
  }

  function attachBjsObserver() {
    if (!isBJS || state.destroyed || state.closing) return;

    const container = findBjsTabContainer();
    if (!container || container === observedTabs) return;

    if (tabObserver) tabObserver.disconnect();

    if (clickContainer) {
      clickContainer.removeEventListener("click", onBjsTabClick);
    }

    observedTabs = container;
    clickContainer = container;

    tabObserver = new MutationObserver(scheduleBjsSync);
    tabObserver.observe(container, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style", "aria-selected"]
    });

    clickContainer.addEventListener("click", onBjsTabClick);
    console.log("[UCC] BJ's tab observer attached.");
  }

  function cleanupObservers() {
    if (tabObserver) {
      tabObserver.disconnect();
      tabObserver = null;
    }

    if (clickContainer) {
      clickContainer.removeEventListener("click", onBjsTabClick);
      clickContainer = null;
    }

    if (updateTimer !== null) {
      clearTimeout(updateTimer);
      updateTimer = null;
    }

    observedTabs = null;
  }

  async function waitIfPaused() {
    while (state.paused && !state.stopped) {
      state.status = "Paused";
      update();
      await sleep(200);
    }
  }

  // CVS lazy-loading scan.
  async function scanCVS() {
    state.phase = "scanning";
    const started = performance.now();
    const originalY = window.scrollY;
    const root = document.scrollingElement || document.documentElement;
    const seen = new Set();
    let stable = 0;
    let lastHeight = -1;
    let lastPosition = -1;
    let lastSeen = -1;
    const collect = () => {
      // Keep DOM references for this scan only. A removed coupon is
      // still counted as discovered, even if the list is virtualized.
      for (const el of getCoupons()) seen.add(el);
    };
    try {
      window.scrollTo(0, 0);
      await sleep(350);
      while (!state.stopped && performance.now() - started < 90000) {
        await waitIfPaused();
        if (state.stopped) return false;
        if (hasError()) {
          state.status = "Site error - scan stopped";
          return false;
        }
        collect();
        state.status = "Scanning CVS... " + seen.size + " discovered";
        update();
        const step = Math.max(300, Math.floor(window.innerHeight * 0.75));
        const next = Math.min(root.scrollHeight, window.scrollY + step);
        window.scrollTo(0, next);
        await sleep(650);
        collect();
        const height = root.scrollHeight;
        const position = window.scrollY;
        const bottom = position + window.innerHeight >= height - 12;
        if (bottom && height === lastHeight &&
            position === lastPosition && seen.size === lastSeen) {
          stable++;
        } else {
          stable = 0;
        }
        lastHeight = height;
        lastPosition = position;
        lastSeen = seen.size;
        if (stable >= 4) {
          // Do not claim completeness if virtualized items vanished:
          // the clipping engine only handles currently mounted items.
          if (seen.size > getCoupons().length) {
            state.status = "Virtualized coupons detected - inspect manually";
            console.warn("[UCC] Scan saw coupons no longer in DOM; stopping safely.");
            return false;
          }
          console.log("[UCC] CVS scan complete:", seen.size);
          return true;
        }
      }
      if (!state.stopped) {
        state.status = "Scan timeout - stopped";
        console.warn("[UCC] CVS scan did not stabilize.");
      }
      return false;
    } finally {
      if (!state.destroyed) window.scrollTo(0, originalY);
    }
  }

  async function run() {
    if (state.running || state.destroyed || state.closing) return;

    state.running = true;
    state.stopped = false;
    state.serverError = false;
    state.status = "Preparing";
    update();

    try {
      if (isCVS) {
        if (!await scanCVS() || state.stopped) return;
      }

      if (isBJS && bjsTabs().active !== "Available") {
        state.status = "Select BJ's Available tab before clipping";
        return;
      }

      state.initial = getCoupons().length;
      state.attempts = 0;
      state.confirmed = 0;

      if (!state.initial) {
        state.status = "All caught up! No coupons to clip.";
        return;
      }

      if (hasError()) {
        state.status = "Site error - stopped";
        return;
      }

      state.phase = "clipping";
      state.status = "Running";
      update();
      installMonitor();

      while (!state.stopped) {
        await waitIfPaused();
        if (state.stopped) break;

        if (isBJS && bjsTabs().active !== "Available") {
          state.status = "BJ's tab changed - stopped";
          break;
        }

        if (state.serverError || hasError()) {
          state.status = "Site error - stopped";
          break;
        }

        const coupons = getCoupons();
        if (!coupons.length) {
          state.status = "Complete";
          break;
        }

        const delay = readDelay();
        if (delay === null) {
          state.status = "Invalid delay - stopped";
          break;
        }

        const coupon = coupons[0];
        const before = coupons.length;

        coupon.scrollIntoView({ block: "center" });
        if (state.stopped || state.paused) continue;
        if (isBJS && bjsTabs().active !== "Available") {
          state.status = "BJ's tab changed - stopped";
          break;
        }
        if (!coupon.isConnected) continue;

        coupon.click();
        state.attempts++;
        state.status = "Verifying attempt " + state.attempts;
        update();

        let elapsed = 0;
        let success = false;

        while (elapsed < config.timeout && !state.stopped) {
          if (state.serverError || hasError()) break;

          success = isCVS
            ? (!coupon.isConnected ||
               coupon.textContent.trim().toLowerCase() === "on card")
            : getCoupons().length < before;

          if (success) break;

          await sleep(config.poll);
          elapsed += config.poll;
        }

        if (state.stopped) break;

        if (state.serverError || hasError()) {
          state.status = "Site error - stopped";
          break;
        }

        if (!success) {
          state.status = "Confirmation timeout - stopped";
          console.warn("[UCC] Coupon confirmation timeout.");
          break;
        }

        state.confirmed += isCVS
          ? 1
          : Math.max(0, before - getCoupons().length);

        state.status = "Running";
        update();

        console.log(
          "[UCC]", config.name,
          "Attempts:", state.attempts,
          "Confirmed:", state.confirmed,
          "Remaining:", getCoupons().length
        );

        let waited = 0;
        while (waited < delay && !state.stopped) {
          await waitIfPaused();
          if (state.stopped) break;
          await sleep(100);
          waited += 100;
        }
      }
    } catch (error) {
      state.status = "Script error - stopped";
      console.error("[UCC]", error);
    } finally {
      restoreMonitor();
      state.running = false;
      state.phase = "idle";

      if (state.stopped && !state.closing) {
        state.status = "Stopped";
      }

      update();

      console.log("===== UCC v1.4.5 REPORT =====");
      console.log("Retailer:", config.name);
      console.log("Attempts:", state.attempts);
      console.log("UI confirmations:", state.confirmed);
      console.log("Remaining:", getCoupons().length);
      console.log("HTTP 403:", state.serverError);
      console.log("Status:", state.status);
      console.log("=============================");
    }
  }

  // Stop and remove all resources without refreshing.
  async function destroy() {
    if (state.destroyed || state.closing) return;

    state.closing = true;
    state.stopped = true;
    state.paused = false;
    state.status = "Closing";
    update();

    cleanupObservers();

    // Wait for the current operation to exit.
    while (state.running) {
      await sleep(100);
    }

    restoreMonitor();
    panel.remove();

    state.destroyed = true;
    delete window.UniversalCouponClipper;

    console.log("[UCC] Closed and cleaned up successfully.");
  }

  $("ucc-start").onclick = () => {
    if (state.running) {
      if (state.paused) {
        state.paused = false;
        state.status = "Running";
        update();
      }
      return;
    }

    if (readDelay() === null) {
      alert("Enter a delay between 500 and 10000 ms.");
      return;
    }

    state.paused = false;
    state.stopped = false;
    run();
  };

  $("ucc-pause").onclick = () => {
    if (!state.running) return;
    state.paused = !state.paused;
    state.status = state.paused ? "Pausing" : "Running";
    update();
  };

  $("ucc-stop").onclick = () => {
    state.stopped = true;
    state.paused = false;
    state.status = state.running ? "Stopping" : "Stopped";
    update();
  };

  $("ucc-close").onclick = destroy;

  window.UniversalCouponClipper = {
    state,
    panel,
    count: () => getCoupons().length,
    tabs: () => bjsTabs(),
    stop: () => {
      state.stopped = true;
      state.paused = false;
    },
    refresh: () => {
      if (!state.running) syncBjsView();
    },
    destroy
  };

  state.initial = getCoupons().length;
  state.lastTab = isBJS ? bjsTabs().active : "";
  state.status = idleStatus();

  update();
  if (isBJS) attachBjsObserver();

  console.log(
    "[UCC] v1.4.4 ready:",
    config.name,
    "| Delay:", config.delay,
    "| Available:", state.initial
  );
})();