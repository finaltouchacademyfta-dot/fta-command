/* FTA · fixed size on phones: block pinch-zoom (iOS Safari ignores user-scalable). No visual change. */
(function () {
  'use strict';
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
  /* no touchmove listener: a non-passive one makes every scroll wait for the main thread. Pinch-zoom is blocked with CSS touch-action instead. */
})();
