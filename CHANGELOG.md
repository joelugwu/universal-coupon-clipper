# Changelog

All notable changes to Universal Coupon Clipper are documented here.

## [1.4.4] - 2026-12-30

### Added
- Integrated Close button.
- Cleanup of BJ's tab observers and pending update timers.
- Safe shutdown before removing the floating control panel.
- Ability to reinstall the panel without refreshing the page.

### Validated
- Close button functionality.
- Panel cleanup and reinstallation.
- BJ's 500 ms default delay retained.

## [1.4.3] - 2026-12-30

### Added
- Automatic BJ's tab-change detection.
- MutationObserver-based interface monitoring.
- Live updates of coupon counts and status messages.

### Validated
- Available-to-Clipped tab switching.
- Clipped-to-Available tab switching.
- Automatic panel status updates.

## [1.4.2] - 2026-12-30

### Changed
- BJ's default delay reduced from 1,500 ms to 500 ms based on successful testing.
- CVS default remains 750 ms.

## [1.4.1] - 2026-12-30

### Fixed
- BJ's active-tab detection using verified computed text colors.
- Recognition of Available and Clipped tabs.

## [1.4.0] - 2026-12-30

### Added
- BJ's tab-aware interface.
- Clipped coupon total display.
- Protection against clipping from the wrong tab.

## [1.3.0] - 2026-12-30

### Added
- CVS automatic scrolling to discover lazy-loaded coupons.
- Scan stabilization checks.
- Maximum scan duration.
- Scan, Count, Clip, Verify workflow.

### Validated
- CVS zero-coupon scenario.

## [1.2.0] - 2026-12-30

### Changed
- Restored the proven CVS v4 selector.
- Restored CVS activation confirmation logic.
- Restored HTTP 403 detection.
- Preserved BJ's count-based verification.

## [1.1.0] - 2026-12-30

### Fixed
- Zero-coupon progress display.
- Added "All caught up!" status.

## [1.0.0] - 2026-12-30

### Added
- Initial universal coupon clipping engine.
- BJ's and CVS adapters.
- Shared floating control panel.
- Start, Pause, Resume, and Stop controls.
- Progress tracking and adjustable delays.

## Original Implementations

### CVS Auto-Clipper v4
- Verified Send to Card selector.
- HTTP 403 monitoring.
- Per-coupon activation verification.
- Timeout and cooldown handling.

### BJ's Auto Coupon Clipper v2.1
- Verified clipToCard button selector.
- Sequential clipping.
- Progress tracking.
- Pause, Resume, and Stop.
- Stall detection.