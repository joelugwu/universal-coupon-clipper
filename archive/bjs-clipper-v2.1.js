(() => {
  "use strict";

  const SELECTOR =
    'button[name="clipToCard"][data-testid="coupon-btn"]';

  if (window.BJsClipper) {
    console.warn(
      "An existing clipper is installed. Stop it and refresh " +
      "the page before installing v2.1."
    );
    return;
  }

  const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

  const available = () =>
    [...document.querySelectorAll(SELECTOR)].filter(button =>
      button.textContent.trim().toUpperCase() === "CLIP" &&
      !button.disabled &&
      button.getAttribute("aria-disabled") !== "true" &&
      button.getClientRects().length > 0
    );

  const state = {
    busy: false,
    paused: false,
    stopped: false,
    initial: available().length,
    attempts: 0,
    confirmed: 0,
    delay: 1500,
    status: "Ready"
  };

  const panel = document.createElement("div");
  panel.id = "bjs-clipper-v21";

  panel.style.cssText = `
    position:fixed;
    top:20px;
    right:20px;
    z-index:2147483647;
    width:310px;
    padding:18px;
    background:#14253c;
    color:white;
    border:1px solid #4b6485;
    border-radius:12px;
    box-shadow:0 8px 30px #0006;
    font:14px Arial,sans-serif;
  `;

  panel.innerHTML = `
    <div style="font-size:18px;font-weight:bold;margin-bottom:12px">
      BJ's Coupon Clipper v2.1
    </div>

    <div id="bjs-status">Ready</div>

    <div style="margin-top:12px;line-height:1.8">
      <div>Initial: <b id="bjs-initial">0</b></div>
      <div>Attempts: <b id="bjs-attempts">0</b></div>
      <div>Confirmed: <b id="bjs-confirmed">0</b></div>
      <div>Remaining: <b id="bjs-remaining">0</b></div>
    </div>

    <div style="
      background:#40536b;
      height:12px;
      border-radius:6px;
      margin:14px 0;
      overflow:hidden">
      <div id="bjs-bar" style="
        background:#47d18c;
        height:100%;
        width:0%;
        transition:width .2s">
      </div>
    </div>

    <div id="bjs-percent" style="text-align:center">0%</div>

    <label style="display:block;margin:12px 0">
      Delay between clicks (milliseconds)
      <input id="bjs-delay"
        type="number"
        min="500"
        max="10000"
        step="100"
        value="1500"
        style="
          width:100%;
          padding:6px;
          box-sizing:border-box">
    </label>

    <div style="display:flex;gap:6px">
      <button id="bjs-start">Start</button>
      <button id="bjs-pause">Pause</button>
      <button id="bjs-stop">Stop</button>
    </div>

    <div style="
      font-size:11px;
      color:#bac9dc;
      margin-top:12px">
      Confirmed means the available button count decreased.
      Verify saved coupons on BJ's after completion.
    </div>
  `;

  document.body.appendChild(panel);

  const $ = id => panel.querySelector("#" + id);

  panel.querySelectorAll("button").forEach(button => {
    button.style.cssText = `
      flex:1;
      padding:9px 4px;
      border:0;
      border-radius:6px;
      background:#e8eef7;
      color:#14253c;
      cursor:pointer;
      font-weight:bold;
    `;
  });

  function update() {
    const remaining = available().length;

    const progress = state.initial
      ? Math.min(100, state.confirmed / state.initial * 100)
      : 100;

    $("bjs-status").textContent = state.status;
    $("bjs-initial").textContent = state.initial;
    $("bjs-attempts").textContent = state.attempts;
    $("bjs-confirmed").textContent = state.confirmed;
    $("bjs-remaining").textContent = remaining;
    $("bjs-percent").textContent =
      progress.toFixed(1) + "%";
    $("bjs-bar").style.width = progress + "%";

    $("bjs-pause").textContent =
      state.paused ? "Resume" : "Pause";
  }

  function readDelay() {
    const value = Number($("bjs-delay").value);

    if (!Number.isFinite(value) ||
        value < 500 || value > 10000) {
      return null;
    }

    return value;
  }

  async function run() {
    if (state.busy) return;

    state.busy = true;
    state.stopped = false;
    state.paused = false;
    state.status = "Running";
    update();

    try {
      while (!state.stopped) {
        if (state.paused) {
          state.status = "Paused";
          update();
          await sleep(200);
          continue;
        }

        const buttons = available();

        if (buttons.length === 0) {
          state.status = "Complete";
          break;
        }

        const delay = readDelay();

        if (delay === null) {
          state.status = "Invalid delay - stopped";
          break;
        }

        state.delay = delay;

        const button = buttons[0];
        const previousCount = buttons.length;

        button.scrollIntoView({
          block: "center"
        });

        if (state.stopped || state.paused) continue;

        button.click();
        state.attempts++;
        state.status =
          "Verifying attempt " + state.attempts;
        update();

        let elapsed = 0;
        let progressed = false;

        while (elapsed < 5000 && !state.stopped) {
          await sleep(200);
          elapsed += 200;

          if (available().length < previousCount) {
            progressed = true;
            break;
          }
        }

        if (state.stopped) break;

        if (!progressed) {
          state.status = "Stalled - stopped";
          console.warn(
            "[BJ's] No progress after attempt",
            state.attempts
          );
          break;
        }

        const remaining = available().length;
        const reduction = previousCount - remaining;

        state.confirmed += reduction;

        console.log(
          "[BJ's] Attempt:", state.attempts,
          "| Reduced by:", reduction,
          "| Remaining:", remaining
        );

        state.status = "Running";
        update();

        let waited = 0;

        while (waited < state.delay && !state.stopped) {
          if (state.paused) {
            await sleep(200);
            continue;
          }

          await sleep(100);
          waited += 100;
        }
      }

    } catch (error) {
      state.status = "Error - stopped";
      console.error("[BJ's] Error:", error);

    } finally {
      state.busy = false;

      if (state.stopped) {
        state.status = "Stopped";
      }

      update();

      console.log("[BJ's] Session summary:", {
        attempts: state.attempts,
        confirmed: state.confirmed,
        remaining: available().length,
        status: state.status
      });
    }
  }

  $("bjs-start").onclick = () => {
    if (state.busy) {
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

    state.initial = available().length;
    state.attempts = 0;
    state.confirmed = 0;
    state.stopped = false;
    state.paused = false;

    run();
  };

  $("bjs-pause").onclick = () => {
    if (!state.busy) return;

    state.paused = !state.paused;
    state.status = state.paused ? "Pausing" : "Running";
    update();
  };

  $("bjs-stop").onclick = () => {
    state.stopped = true;
    state.paused = false;
    state.status = "Stopping";
    update();
  };

  window.BJsClipper = {
    panel,
    state,

    stop() {
      state.stopped = true;
      state.paused = false;
    },

    count() {
      return available().length;
    }
  };

  update();

  console.log(
    "[BJ's] v2.1 ready. Available coupons:",
    state.initial
  );
})();