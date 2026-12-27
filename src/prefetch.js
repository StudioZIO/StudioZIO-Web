/* Instant same-origin page prefetching on hover, touch, or keyboard focus.
   Respects Save-Data and slow connections; never prefetches downloads,
   external hosts, or non-HTML assets. Same-origin file for strict CSP. */
(function () {
  'use strict';

  var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')) {
    return;
  }

  var MAX = 16;
  var seen = new Set([window.location.origin + window.location.pathname]);
  var hoverTimer = 0;

  var SKIP_EXT = /\.(?:pkg|exe|zip|pdf|xml|json|png|webp|svg|wav|m4a|opus|woff2|css|js)$/i;

  function eligibleUrl(anchor) {
    if (!anchor || !anchor.href) return null;
    if (anchor.hasAttribute('download')) return null;
    if (anchor.target && anchor.target !== '_self') return null;
    var url;
    try { url = new URL(anchor.href, window.location.href); } catch (e) { return null; }
    if (url.origin !== window.location.origin) return null;
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (url.pathname.indexOf('/assets/') === 0 || url.pathname.indexOf('/api/') === 0) return null;
    if (SKIP_EXT.test(url.pathname)) return null;
    if (url.search && (url.search.indexOf('_dbg=') !== -1 || url.search.indexOf('_int=') !== -1)) return null;
    var clean = url.origin + url.pathname;
    if (seen.has(clean)) return null;
    return clean;
  }

  function prefetch(url) {
    if (!url || seen.has(url) || seen.size > MAX) return;
    seen.add(url);
    var link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = url;
    document.head.appendChild(link);
  }

  function linkFrom(event) {
    return event.target && event.target.closest ? event.target.closest('a[href]') : null;
  }

  document.addEventListener('pointerover', function (event) {
    if (event.pointerType === 'touch') return;
    var url = eligibleUrl(linkFrom(event));
    if (!url) return;
    window.clearTimeout(hoverTimer);
    hoverTimer = window.setTimeout(function () { prefetch(url); }, 45);
  }, { passive: true });

  document.addEventListener('pointerout', function (event) {
    if (hoverTimer && linkFrom(event)) {
      window.clearTimeout(hoverTimer);
      hoverTimer = 0;
    }
  }, { passive: true });

  document.addEventListener('pointerdown', function (event) {
    if (event.button > 0) return;
    var url = eligibleUrl(linkFrom(event));
    if (url) prefetch(url);
  }, { passive: true });

  document.addEventListener('focusin', function (event) {
    var el = event.target;
    if (el && el.classList && el.classList.contains('header-search-field')) {
      prefetch(window.location.origin + '/search/');
      return;
    }
    var url = eligibleUrl(linkFrom(event));
    if (url) prefetch(url);
  }, { passive: true });
})();
