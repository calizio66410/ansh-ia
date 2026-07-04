## 2025-05-15 - [Critical Rendering Path & LCP Optimization]
**Learning:** In a single-file HTML application, the browser's preload scanner is heavily dependent on the order and method of asset declaration. Replacing CSS `@import` with `<link>` tags and explicitly preloading the hero image significantly reduces the waterfall depth. Additionally, for local verification using Playwright, the `file://` protocol restricts certain JavaScript behaviors and resource loading; serving the file via a local HTTP server (e.g., `python3 -m http.server`) is mandatory for accurate frontend verification.
**Action:** Always prioritize `<link>` over `@import` for fonts and use `fetchpriority="high"` on LCP elements. Ensure verification scripts use a local server rather than direct file access.

## 2025-05-15 - [Efficient State Management in Vanilla JS]
**Learning:** For high-performance vanilla JS applications, recreating the DOM using `innerHTML` on every interaction is a significant bottleneck. Implementing a simple memoization layer (`ARTICLE_CACHE`) and using `requestIdleCallback` to warm this cache during browser idle time allows for near-instant category switching without the overhead of a framework. Additionally, `content-visibility: auto` combined with `contain-intrinsic-size` effectively virtualizes off-screen content, reducing the initial layout work.
**Action:** Use memoization for frequently re-rendered HTML strings and defer non-critical rendering work with `requestIdleCallback`. Apply `content-visibility` to large, below-the-fold sections.

## 2026-06-25 - [LCP & Animation Compositor Optimization]
**Learning:** Background images declared in CSS are discovered late by the browser's preload scanner. Explicitly preloading them in the HTML head with `fetchpriority="high"` can reduce LCP by hundreds of milliseconds. Furthermore, animating `box-shadow` is a common performance pitfall as it triggers costly repaints on every frame; offloading the "glow" effect to a pseudo-element animating only `opacity` and `transform` keeps the work on the compositor thread for 60fps smoothness.
**Action:** Always preload CSS-defined LCP background images and use the "pseudo-element transform" pattern for glowing animations.

## 2026-06-27 - [JavaScript Component Pre-rendering]
**Learning:** For vanilla JS applications with dynamic filtering, re-generating HTML strings for components (like cards) on every render is a hidden bottleneck. Pre-calculating these strings during initialization and storing them on the data objects allows for O(1) retrieval and O(n) join operations, drastically reducing scripting overhead during UI transitions.
**Action:** Pre-render static component HTML once and store it as a property on the source data.

## 2026-06-27 - [Compositor-Thread Animation Promotion]
**Learning:** Continuous CSS animations (pulse, spin) can sometimes trigger main-thread work if the browser hasn't promoted the element to its own layer. Adding `will-change: transform` explicitly tells the browser to handle these animations on the GPU compositor thread, ensuring they remain smooth even during heavy DOM manipulations.
**Action:** Use `will-change: transform` for long-running decorative animations.

## 2026-06-28 - [Reader View Pre-calculation & DOM Caching]
**Learning:** Even with a small number of articles, the cumulative cost of date formatting, tag joining, and DOM lookups during article transitions can be felt as a slight delay. Moving the full reader view HTML generation to the initialization phase and caching the target section DOM element reduces transition time to near-instant (~25ms scripting). Additionally, reusing the same JSON-LD script tag instead of recreating it minimizes DOM churn and prevents unnecessary memory allocations for metadata updates.
**Action:** Pre-calculate all major UI views during idle time or initialization and use DOM element caching for frequent UI transitions.

## 2026-06-29 - [Single-Pass Initialization]
**Learning:** Consolidating multiple O(N) array traversals (caching, formatting, category mapping) into a single initialization pass significantly reduces scripting time on load for data-heavy single-file apps.
**Action:** Always combine article property pre-calculation and category cache population into one `forEach` loop during DOMContentLoaded.

## 2026-07-03 - [Lazy Initialization of UI Components]
**Learning:** In applications with many content-heavy views (like an article reader), pre-calculating the full HTML and JSON-LD for all items during initialization causes significant DOMContentLoaded delays and memory overhead. For 20 articles, deferring this generation until the user interaction reduces initialization scripting time by ~40% while maintaining instant-feeling navigation.
**Action:** Only pre-calculate what is immediately visible (e.g., cards); defer heavy HTML and metadata generation to the interaction handler.
