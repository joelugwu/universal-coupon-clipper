# Universal Coupon Clipper

A browser-based coupon automation tool for BJ's Wholesale Club and CVS, featuring smart detection, progress tracking, error handling, and a floating control panel.

## Current Version

**v1.4.4 — Testing Baseline**

Universal Coupon Clipper combines retailer-specific coupon activation logic into one reusable JavaScript tool.

The project is currently being tested in Microsoft Edge's Developer Tools Console. Tampermonkey integration is planned.

## Features

- Automatic retailer detection
- Floating control panel
- Start, Pause, Resume, Stop, and Close controls
- Live progress tracking
- Adjustable delay between clicks
- Coupon activation verification
- Automatic stopping on errors or stalled operations
- Safe cleanup without refreshing the page

### BJ's Wholesale Club

- Detects available coupon buttons
- Recognizes Available and Clipped tabs
- Updates the panel automatically when switching tabs
- Displays the clipped coupon total
- Uses a tested 500 ms default delay
- Stops if the active tab changes during clipping

### CVS ExtraCare

- Detects Send to Card offers
- Scrolls to discover additional lazy-loaded coupons
- Verifies activation through page changes
- Monitors the coupon activation endpoint for HTTP 403 responses
- Uses a 750 ms default delay
- Stops on confirmation timeout or detected errors

## Installation for Testing

1. Open the BJ's My Coupons page or CVS ExtraCare offers page.
2. Sign in to your account.
3. Open Microsoft Edge Developer Tools using F12.
4. Select Console.
5. Paste the complete contents of `universal-coupon-clipper.user.js`.
6. Press Enter.
7. Use the floating control panel to start the process.

Clipping does not begin automatically.

## Default Settings

| Setting | BJ's | CVS |
|---|---|---|
| Delay | 500 ms | 750 ms |
| Poll interval | 200 ms | 150 ms |
| Confirmation timeout | 5,000 ms | 8,000 ms |
| Pre-clipping scan | Not required | Automatic scrolling |

## Testing Status

### Passed

- BJ's original coupon clipping
- BJ's 500 ms delay
- BJ's active-tab detection
- Live tab switching
- Clipped coupon count display
- Close button
- Panel removal and reinstallation
- CVS original v4 clipping
- CVS zero-coupon scanning

### Pending

- New-coupon clipping through the universal engine
- CVS lazy-loading with new coupons
- Pause, Resume, and Stop during active clipping
- Tampermonkey installation and automatic launch

## Limitations

- Coupon confirmations are based on observed page changes, not independent server-side persistence verification.
- Retailer HTML changes may require selector updates.
- CVS scanning has a timeout and cannot guarantee every offer is loaded.
- Current testing is limited to BJ's and CVS.
- No automatic retry or page refresh is performed after errors.

## Project Structure

```text
universal-coupon-clipper/
├── universal-coupon-clipper.user.js
├── README.md
├── CHANGELOG.md
├── docs/
│   └── test-plan.md
└── archive/
    ├── cvs-clipper-v4.js
    └── bjs-clipper-v2.1.js
```

## Roadmap

1. Complete universal clipping regression tests.
2. Validate CVS lazy-loading with new coupons.
3. Package the script for Tampermonkey.
4. Test automatic initialization and cleanup.
5. Prepare a stable release.

## Disclaimer

This is an independent personal automation project and is not affiliated with, endorsed by, or maintained by BJ's Wholesale Club or CVS.

Use only with accounts you are authorized to access and in accordance with the applicable websites' terms and policies.
