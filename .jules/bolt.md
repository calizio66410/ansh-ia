## 2025-05-15 - [Critical Rendering Path & LCP Optimization]
**Learning:** In a single-file HTML application, the browser's preload scanner is heavily dependent on the order and method of asset declaration. Replacing CSS `@import` with `<link>` tags and explicitly preloading the hero image significantly reduces the waterfall depth. Additionally, for local verification using Playwright, the `file://` protocol restricts certain JavaScript behaviors and resource loading; serving the file via a local HTTP server (e.g., `python3 -m http.server`) is mandatory for accurate frontend verification.
**Action:** Always prioritize `<link>` over `@import` for fonts and use `fetchpriority="high"` on LCP elements. Ensure verification scripts use a local server rather than direct file access.

## 2026-07-07 - [Single-Pass Initialization & HTML Memoization]
**Learning:** In applications with frequent DOM updates (like category filtering), shifting string interpolation and date formatting from interaction-time to load-time via pre-calculated HTML fragments ("cardHTML") drastically reduces main-thread blocking during view swaps. Combined with DOM reference caching, this transforms O(N) rendering logic into O(1) string assignment.
**Action:** Cache top-level DOM elements and pre-calculate reusable component fragments during DOMContentLoaded to ensure near-instantaneous UI transitions.
