/* FTA · fixed size on phones: block pinch-zoom (iOS Safari ignores user-scalable). No visual change. */
(function () {
  'use strict';
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  /* no touchmove listener: a non-passive one makes every scroll wait for the main thread. Pinch-zoom is blocked with CSS touch-action instead. */
})();

/* sidebar header shows the real full logo (emblem + FINAL TOUCH + tagline); the built-in one is only the 256px emblem. Re-applied whenever the app resets the image. */
(function () {
  'use strict';
  const FULL = 'brand/logo-full.png';
  const fix = i => { if (!i.src.endsWith(FULL)) i.src = FULL; };
  let n = 0;
  const t = setInterval(() => {
    const i = document.querySelector('#side .brand .logo img');
    if (i) { clearInterval(t); fix(i); new MutationObserver(() => fix(i)).observe(i, { attributes: true, attributeFilter: ['src'] }); }
    else if (++n > 240) clearInterval(t);
  }, 250);
})();
