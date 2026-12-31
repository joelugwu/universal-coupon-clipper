(async () => {
  const CONFIG = {
    selector: "span.send-to-card-action-text",
    endpoint: "/RETAGPV3/ExtraCare/V5/createSingleCoupon",
    errorText: "We're currently fixing an issue with this deal or reward",
    cooldownMs: 750,
    pollMs: 150,
    timeoutMs: 8000
  };

  if (window.cvsClipperV4?.running) {
    console.warn("CVS Auto-Clipper is already running.");
    return;
  }

  const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

  const originalFetch = window.fetch;
  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;

  const state = {
    running: true,
    stopped: false,
    serverError: false,
    attempted: 0,
    confirmed: 0,
    reason: "Completed"
  };

  window.cvsClipperV4 = {
    get running() {
      return state.running;
    },
    stop() {
      state.stopped = true;
      console.warn("Stop requested.");
    }
  };

  const getCoupons = () =>
    [...document.querySelectorAll(CONFIG.selector)]
      .filter(el =>
        el.textContent.trim().toLowerCase() === "send to card"
      );

  const hasError = () =>
    document.body.innerText.includes(CONFIG.errorText);

  const isActivated = el =>
    !el.isConnected ||
    el.textContent.trim().toLowerCase() === "on card";

  // Monitor CVS's normal requests without modifying responses.
  window.fetch = function (...args) {
    const url = String(args[0]?.url || args[0] || "");

    return originalFetch.apply(this, args).then(response => {
      if (url.includes(CONFIG.endpoint) && response.status === 403) {
        state.serverError = true;
      }
      return response;
    });
  };

  XMLHttpRequest.prototype.open = function (method, url, ...args) {
    this._cvsClipperRequest =
      String(url).includes(CONFIG.endpoint);

    return originalOpen.call(this, method, url, ...args);
  };

  XMLHttpRequest.prototype.send = function (...args) {
    if (this._cvsClipperRequest) {
      this.addEventListener("loadend", () => {
        if (this.status === 403) state.serverError = true;
      }, { once: true });
    }

    return originalSend.apply(this, args);
  };

  try {
    const coupons = getCoupons();
    const total = coupons.length;

    console.log(`CVS Auto-Clipper v4: ${total} coupons found.`);

    if (!total) return;

    if (!confirm(
      `CVS Auto-Clipper v4\n\n` +
      `${total} coupons remaining.\n\nActivate now?`
    )) {
      state.reason = "Cancelled";
      return;
    }

    if (hasError()) {
      state.reason = "CVS error already visible";
      return;
    }

    for (const coupon of coupons) {
      if (state.stopped) {
        state.reason = "Stopped by user";
        break;
      }

      if (state.serverError || hasError()) {
        state.reason = "CVS server/page error";
        break;
      }

      if (!coupon.isConnected ||
          coupon.textContent.trim().toLowerCase() !== "send to card") {
        continue;
      }

      coupon.scrollIntoView({ block: "center" });
      coupon.click();
      state.attempted++;

      const start = performance.now();
      let success = false;

      while (performance.now() - start < CONFIG.timeoutMs) {
        if (state.stopped || state.serverError || hasError()) break;

        if (isActivated(coupon)) {
          success = true;
          break;
        }

        await sleep(CONFIG.pollMs);
      }

      if (state.stopped) {
        state.reason = "Stopped by user";
        break;
      }

      if (state.serverError || hasError()) {
        state.reason = "CVS server/page error";
        break;
      }

      if (!success) {
        state.reason = "Coupon confirmation timeout";
        console.warn("Coupon did not confirm within 8 seconds.");
        break;
      }

      state.confirmed++;

      console.log(
        `${state.confirmed}/${total} UI confirmations | ` +
        `${getCoupons().length} remaining`
      );

      await sleep(CONFIG.cooldownMs);
    }
  } catch (error) {
    state.reason = "Script error";
    console.error(error);
  } finally {
    state.running = false;
    window.fetch = originalFetch;
    XMLHttpRequest.prototype.open = originalOpen;
    XMLHttpRequest.prototype.send = originalSend;

    console.log("===== CVS AUTO-CLIPPER V4 REPORT =====");
    console.log(`Clicks attempted: ${state.attempted}`);
    console.log(`UI confirmations: ${state.confirmed}`);
    console.log(`Remaining visible: ${getCoupons().length}`);
    console.log(`HTTP 403 detected: ${state.serverError}`);
    console.log(`Stopped because: ${state.reason}`);
    console.log("======================================");
  }
})();