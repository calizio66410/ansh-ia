## 2024-06-12 - [Critical Rendering Path in Single-File Portfolio]
**Learning:** In single-file applications like this portfolio, the Critical Rendering Path is highly sensitive to CSS `@import` statements. These imports cause the browser to halt parsing the main stylesheet, discover the new URL, and start a new network request, significantly delaying the First Contentful Paint (FCP). Moving these to `<link rel="stylesheet">` in the HTML head allows the browser to discover and fetch fonts in parallel with the main style block. Additionally, pre-loading the hero image (LCP candidate) with `fetchpriority="high"` ensures it's prioritized over other assets.

**Action:** Always prefer `<link>` over `@import` for external fonts and styles in the head. Use `preconnect` for font CDNs and `preload` with `fetchpriority` for the Largest Contentful Paint candidate to optimize the visual loading experience.

## 2024-06-12 - [Optimizing Render Blocking with content-visibility]
**Learning:** For long, single-page portfolios, `content-visibility: auto` is an extremely powerful tool to reduce initial rendering work. By allowing the browser to skip the rendering work for off-screen sections (including layout and painting) until they are near the viewport, we can drastically reduce First Contentful Paint (FCP) and Largest Contentful Paint (LCP) if they occur in the initial viewport. Using `contain-intrinsic-size` is crucial to prevent layout shifts as sections enter the viewport. In this project, it reduced rendering metrics from 444ms to 180ms.

**Action:** Identify main page sections that are not visible on initial load and apply `content-visibility: auto`. Always pair with `contain-intrinsic-size` (or `auto <height>`) to provide a placeholder size and maintain scrollbar stability.

## 2024-06-20 - [Deferring Non-Critical Computation with requestIdleCallback]
**Learning:** In applications with complex dynamic content (like this 20-article blog), pre-generating and caching HTML for all possible views on `DOMContentLoaded` can block the main thread and delay interactivity. By using `requestIdleCallback`, we can defer the generation of hidden category views until the browser is idle, ensuring the "All" view is interactive immediately. Pairing this with a simple object-based cache (`ARTICLE_CACHE`) and Event Delegation significantly reduces per-click latency.

**Action:** Use `requestIdleCallback` to populate non-critical caches or perform background data processing after the initial render. Always provide a `setTimeout` fallback for browsers that don't support it.
