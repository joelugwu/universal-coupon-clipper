# Universal Coupon Clipper - QA Test Plan

**Baseline:** v1.4.4  
**Release Candidate:** v1.4.5  
**Environment:** Microsoft Edge on Windows  
**Status:** Partial regression coverage  
**Last Updated:** December 30, 2026

## 1. Test Objectives

Verify that Universal Coupon Clipper reliably detects, activates, and tracks coupons on BJ's Wholesale Club and CVS ExtraCare while maintaining safe operation, accurate progress reporting, and proper cleanup.

### Scope

- Retailer detection and coupon identification
- CVS incremental scrolling and lazy loading
- BJ's active-tab recognition
- Coupon activation and UI confirmation
- Start, Pause, Resume, Stop, and Close controls
- Error detection and safe shutdown
- Tampermonkey installation and initialization

## 2. Test Execution Summary

| Category | Passed | Pending |
|---|---:|---:|
| BJ's | 7 | 2 |
| CVS | 3 | 3 |
| User interface | 4 | 3 |
| Deployment | 0 | 2 |
| **Total** | **14** | **10** |

Results include previously validated standalone scripts. Passing those tests does not establish that the universal engine has passed equivalent tests.

## 3. Detailed Test Cases

### BJ's Wholesale Club

| ID | Test case | Status |
|---|---|---|
| BJS-001 | Detect BJ's coupon page | PASS |
| BJS-002 | Identify Available tab | PASS |
| BJS-003 | Identify Clipped tab | PASS |
| BJS-004 | Read clipped coupon total | PASS |
| BJS-005 | Update panel dynamically when tabs change | PASS |
| BJS-006 | Clip coupons using original BJ's v2.1 script | PASS |
| BJS-007 | Operate with 500 ms delay | PASS |
| BJS-008 | Clip new coupons using universal engine | PENDING |
| BJS-009 | Stop safely when tab changes during active clipping | PENDING |

**v1.4.5 observation:** Live tab switching and Close button passed user testing.

### CVS ExtraCare

| ID | Test case | Status |
|---|---|---|
| CVS-001 | Detect CVS coupon page | PASS |
| CVS-002 | Activate coupons using original CVS v4 script | PASS |
| CVS-003 | Complete zero-coupon scanning | PASS |
| CVS-004 | Discover and count newly lazy-loaded coupons | PENDING |
| CVS-005 | Verify activation using universal engine | PENDING |
| CVS-006 | Stop on HTTP 403 error in universal engine | PENDING |

**v1.4.5 observation:** Incremental scrolling passed user testing. Complete discovery of newly available coupons remains unverified.

### User Interface and Controls

| ID | Test case | Status |
|---|---|---|
| UI-001 | Display floating control panel | PASS |
| UI-002 | Display correct zero-coupon status | PASS |
| UI-003 | Close panel without refreshing | PASS |
| UI-004 | Reinstall panel after closing | PASS |
| UI-005 | Pause and resume active clipping | PENDING |
| UI-006 | Stop active clipping | PENDING |
| UI-007 | Preserve adjustable delay during operation | PENDING |

### Deployment

| ID | Test case | Status |
|---|---|---|
| DEP-001 | Install through Tampermonkey | PENDING |
| DEP-002 | Automatically initialize on supported pages without clipping | PENDING |

## 4. Regression Test Procedures

### Priority 1: New-Coupon Activation

**Precondition:** New coupons are available.

1. Record the initial available coupon count.
2. Start the universal clipper.
3. Confirm each click produces the expected page change.
4. Compare attempted and UI-confirmed counts.
5. Verify the final count after refreshing the retailer page.
6. Record any timeout, duplicate click, or error.

**Expected:** Each successfully activated coupon is accounted for, with no unintended duplicate clicks.

### Priority 2: CVS Incremental Scrolling

1. Open the CVS ExtraCare offers page.
2. Start the universal clipper.
3. Confirm incremental scrolling occurs.
4. Observe whether additional coupons load.
5. Verify the scan stabilizes before clipping begins.
6. Compare discovered coupons against a manual full-page scan.
7. Verify safe stopping if virtualized content is detected.

**Expected:** Newly loaded coupons are discovered without falsely reporting a complete scan.

### Priority 3: BJ's Tab Switching

1. Open BJ's My Coupons.
2. Select Available.
3. Verify the panel displays Available.
4. Select Clipped.
5. Verify the panel changes automatically.
6. Confirm the clipped total updates.
7. Repeat during active clipping when coupons become available.

**Expected:** The panel follows the selected tab and stops initiating clicks when leaving Available.

### Priority 4: Pause, Resume, Stop, and Close

1. Start clipping with multiple available coupons.
2. Pause after several confirmations.
3. Verify no new clicks begin while paused.
4. Resume and verify progress continues.
5. Stop and verify no additional clicks begin.
6. Close the panel.
7. Confirm the panel disappears and observers are cleaned up.
8. Reinstall without refreshing.

**Expected:** Controls operate safely without duplicate automation loops.

### Priority 5: CVS Error Handling

1. Monitor normal coupon activation requests.
2. If an HTTP 403 or known page error occurs, verify the script detects it.
3. Confirm the clipper stops.
4. Verify request-monitoring functions are restored.
5. Confirm no automatic retries or refresh loops occur.

**Expected:** Errors cause a controlled stop without bypassing website protections.

Do not deliberately generate server errors against the live retailer service.

### Priority 6: Tampermonkey

1. Add a userscript metadata header.
2. Install the script in Tampermonkey.
3. Visit each supported retailer page.
4. Confirm the panel appears automatically.
5. Verify clipping does not start automatically.
6. Close the panel.
7. Reload and verify clean initialization.
8. Check for duplicate panels and stale observers.

**Expected:** Reliable automatic initialization with user-controlled clipping.

## 5. Release Exit Criteria

A stable release requires:

- All critical new-coupon activation tests passing
- Reliable CVS coupon discovery
- Correct UI-confirmation accounting
- No unintended duplicate clicks
- Reliable Pause, Resume, Stop, and Close behavior
- Safe error handling and cleanup
- No regressions against validated standalone behavior
- Successful Tampermonkey installation and initialization

## 6. Known Risks

- Retailer HTML or selector changes
- Delayed or virtualized coupon loading
- Network and server errors
- UI confirmation without server-side persistence
- Active-tab styling changes
- Browser navigation during automation
- Conflicts with other scripts that modify network functions

## 7. Test Evidence

For each future regression run, record:

- Version and Git commit
- Retailer and browser
- Test case ID
- Initial coupon count
- Attempted and UI-confirmed counts
- Final status
- Console errors, if any
- PASS or FAIL result

Store sanitized screenshots and logs in GitHub issues or pull requests. Never commit membership numbers, account identifiers, session tokens, or authentication information.

## 8. Current Release Decision

**v1.4.4:** Preserved passing baseline.

**v1.4.5:** Release candidate with BJ's live tab switching, Close button, and CVS incremental scrolling passing user testing.

**Release decision:** Continue regression testing. Do not promote v1.4.5 to stable until active clipping and error-handling tests are complete.