# Universal Coupon Clipper - QA Test Plan

**Baseline:** v1.4.4  
**Environment:** Microsoft Edge on Windows  
**Status:** Partial regression coverage

## Test Cases

| ID | Test case | Status |
|---|---|---|
| BJS-001 | Detect BJ's coupon page | PASS |
| BJS-002 | Identify Available tab | PASS |
| BJS-003 | Identify Clipped tab | PASS |
| BJS-004 | Read clipped coupon total | PASS |
| BJS-005 | Update panel when tabs change | PASS |
| BJS-006 | Clip coupons using original BJ's script | PASS |
| BJS-007 | Operate with 500 ms delay | PASS |
| BJS-008 | Clip newly available coupons using universal engine | PENDING |
| BJS-009 | Stop when tab changes during active clipping | PENDING |
| CVS-001 | Detect CVS coupon page | PASS |
| CVS-002 | Activate coupons using original CVS v4 | PASS |
| CVS-003 | Scan when zero coupons are available | PASS |
| CVS-004 | Discover new lazy-loaded coupons | PENDING |
| CVS-005 | Verify activation in universal engine | PENDING |
| CVS-006 | Stop on HTTP 403 error in universal engine | PENDING |
| UI-001 | Display floating control panel | PASS |
| UI-002 | Display zero-coupon status | PASS |
| UI-003 | Close panel without refreshing | PASS |
| UI-004 | Reinstall panel after closing | PASS |
| UI-005 | Pause and resume active clipping | PENDING |
| UI-006 | Stop active clipping | PENDING |
| UI-007 | Preserve delay settings during operation | PENDING |
| DEP-001 | Install through Tampermonkey | PENDING |
| DEP-002 | Automatically launch on supported pages | PENDING |

## Regression Priorities

### Priority 1: Coupon Activation

When new coupons become available:

1. Record the initial coupon count.
2. Start the universal clipper.
3. Confirm each click produces the expected page change.
4. Check attempted and confirmed counters.
5. Verify the final count after refreshing the retailer page.
6. Record any timeout or error.

### Priority 2: CVS Lazy Loading

1. Open CVS with new coupons available.
2. Start the clipper.
3. Confirm automatic scrolling.
4. Verify that additional offers load.
5. Confirm the scan completes before clipping begins.
6. Compare discovered offers with the manually loaded page.

### Priority 3: Controls

1. Start clipping.
2. Pause after several confirmations.
3. Verify no additional clicks occur while paused.
4. Resume and verify progress continues.
5. Stop and verify no new clicks are initiated.
6. Close the panel and confirm cleanup.

### Priority 4: Tampermonkey

1. Install the userscript.
2. Visit each supported retailer.
3. Verify automatic panel initialization.
4. Verify no automatic clipping.
5. Close and reopen the page.
6. Check for duplicate panels or stale monitoring.

## Exit Criteria

A stable release requires:

- All critical clipping tests passing.
- No unintended duplicate clicks.
- Correct progress reporting.
- Reliable pause, stop, and cleanup behavior.
- No known regressions from the original working retailer scripts.

## Known Risks

- Changes to retailer HTML selectors.
- Delayed or virtualized coupon loading.
- Network or server errors.
- UI changes that do not represent saved server-side state.
- Unexpected changes to active-tab styling.

## Test Evidence

Store future console reports, screenshots, and regression observations in GitHub issues or pull requests. Do not commit account numbers, authentication tokens, or personal information.