/* Search across the four StudioZIO sites, matched in the visitor's browser.

   Served from this origin as a classic script because the site's CSP has no
   'unsafe-inline' -- the same reason gtag.js, consent.js and contact.js are
   files rather than inline blocks.

   There is no search server. The build writes one index file; this script
   downloads it once, on the first keystroke, and does the matching locally.
   That is why the CSP's connect-src can stay 'self', and why no query a
   visitor types ever leaves their machine. */
(function () {
  'use strict';

  var input = document.getElementById('search-query');
  var status = document.getElementById('search-status');
  var results = document.getElementById('search-results');
  if (!input || !status || !results) return;

  var INDEX_URL = '/assets/search-index.json';
  var MINIMUM = 2;
  var LIMIT = 24;
  var SNIPPET = 180;

  var index = null;
  var loading = null;
  var lastReported = '';

  function safeUrl(raw) {
    try {
      var parsed = new URL(String(raw || ''), window.location.origin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
    } catch (e) { /* reject malformed or non-http(s) URLs */ }
    return '#';
  }

  /* Case and accent folded once per page, on both sides of the comparison, so
     that "notarised" finds a heading that shouts NOTARISED and a Turkish
     keyboard's dotted capital does not miss a match. */
  function fold(value) {
    var text = String(value).toLowerCase();
    if (text.normalize) text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return text;
  }

  function terms(query) {
    return fold(query).split(/[^a-z0-9]+/).filter(function (term) {
      return term.length > 0;
    });
  }

  function load() {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    loading = fetch(INDEX_URL, { credentials: 'omit' })
      .then(function (response) {
        if (!response.ok) throw new Error('index ' + response.status);
        return response.json();
      })
      .then(function (data) {
        index = data;
        index.pages.forEach(function (page) {
          page._title = fold(page.title);
          page._headings = fold((page.headings || []).join(' '));
          page._description = fold(page.description || '');
          page._text = fold(page.text || '');
        });
        return index;
      });
    return loading;
  }

  /* Weighted by where a word sits rather than how often it appears. A term in
     the title is what the page is about; the same term once in the body is
     usually an aside. Every term has to appear somewhere on the page, so a
     two-word query narrows instead of widening. */
  function score(page, wanted) {
    var total = 0;
    for (var i = 0; i < wanted.length; i += 1) {
      var term = wanted[i];
      var hit = 0;
      if (page._title.indexOf(term) !== -1) hit += 10;
      if (page._headings.indexOf(term) !== -1) hit += 4;
      if (page._description.indexOf(term) !== -1) hit += 3;
      if (page._text.indexOf(term) !== -1) hit += 1;
      if (hit === 0) return 0;
      total += hit;
    }
    return total;
  }

  function appendSnippet(target, page, wanted) {
    var source = page.text || page.description || '';
    var folded = page._text || '';
    var at = -1;
    for (var i = 0; i < wanted.length && at === -1; i += 1) {
      at = folded.indexOf(wanted[i]);
    }
    if (at === -1) {
      target.textContent = source.slice(0, SNIPPET) + (source.length > SNIPPET ? '\u2026' : '');
      return;
    }

    var start = Math.max(0, at - Math.round(SNIPPET / 3));
    var end = Math.min(source.length, start + SNIPPET);
    if (start > 0) start = source.indexOf(' ', start) + 1 || start;
    var piece = source.slice(start, end);

    if (start > 0) target.appendChild(document.createTextNode('\u2026'));

    var pattern = wanted
      .map(function (term) { return term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); })
      .filter(Boolean);
    if (pattern.length === 0) {
      target.appendChild(document.createTextNode(piece));
    } else {
      var re = new RegExp('(' + pattern.join('|') + ')', 'gi');
      var parts = piece.split(re);
      for (var p = 0; p < parts.length; p += 1) {
        if (!parts[p]) continue;
        if (p % 2 === 1) {
          var mark = document.createElement('strong');
          mark.textContent = parts[p];
          target.appendChild(mark);
        } else {
          target.appendChild(document.createTextNode(parts[p]));
        }
      }
    }

    if (end < source.length) target.appendChild(document.createTextNode('\u2026'));
  }

  /* Every page's <title> ends in the property it belongs to, which the chip
     underneath already says. Dropping that tail leaves the part that tells
     the pages apart -- but only when it really is the tail, so the home
     page's own "StudioZIO \u2014 ..." keeps its whole line. */
  function displayTitle(title) {
    return String(title).replace(/\s*\u2014\s*StudioZIO[^\u2014]*$/, '').trim() || title;
  }

  /* The whole result is the link, not the three words of its title. Built with
     DOM nodes rather than HTML strings so untrusted text can never parse as markup. */
  function card(page, wanted, idx) {
    var link = document.createElement('a');
    link.className = 'panel module-card search-hit';
    link.href = safeUrl(page.url);
    link.id = 'search-hit-' + idx;
    link.setAttribute('data-hit', String(idx));

    var heading = document.createElement('h3');
    heading.textContent = displayTitle(page.title);
    link.appendChild(heading);

    var excerpt = document.createElement('p');
    appendSnippet(excerpt, page, wanted);
    link.appendChild(excerpt);

    var row = document.createElement('div');
    row.className = 'chip-row';
    var chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = String(page.siteLabel || '');
    row.appendChild(chip);
    link.appendChild(row);

    return link;
  }

  /* GA4's own event name for site search, with its own parameter name, so the
     queries land in the standard report instead of a custom one nobody opens.
     Fired once a query settles, not on every keystroke, and never for the
     half-typed words on the way there. */
  var reportTimer = null;
  function report(query) {
    window.clearTimeout(reportTimer);
    reportTimer = window.setTimeout(function () {
      if (query === lastReported) return;
      lastReported = query;
      if (typeof window.gtag !== 'function') return;
      window.gtag('event', 'search', { search_term: query });
    }, 600);
  }

  /* Arrow keys move through the results and Enter opens the one in hand, so a
     visitor who knows where they are going never has to reach for the mouse:
     type two letters, press down twice, press Enter. The highlight is the
     same border the cards take on hover, so the keyboard and the pointer show
     the same state. */
  var current = -1;

  function hits() {
    return results.querySelectorAll('.search-hit');
  }

  function select(idx) {
    var all = hits();
    if (all.length === 0) { current = -1; input.removeAttribute('aria-activedescendant'); return; }
    current = Math.max(0, Math.min(idx, all.length - 1));
    for (var i = 0; i < all.length; i += 1) {
      all[i].setAttribute('aria-selected', i === current ? 'true' : 'false');
    }
    input.setAttribute('aria-activedescendant', all[current].id);
    all[current].scrollIntoView({ block: 'nearest' });
  }

  function move(step) {
    var all = hits();
    if (all.length === 0) return;
    select(current < 0 ? (step > 0 ? 0 : all.length - 1) : (current + step + all.length) % all.length);
  }

  function open() {
    var all = hits();
    if (all.length === 0 || current < 0) return false;
    var dest = safeUrl(all[current].getAttribute('href'));
    if (dest === '#') return false;
    window.location.href = dest;
    return true;
  }

  function render(query) {
    var wanted = terms(query);
    if (wanted.length === 0 || query.trim().length < MINIMUM) {
      results.replaceChildren();
      status.textContent = '';
      select(0);
      return;
    }

    load().then(function (data) {
      var matches = [];
      data.pages.forEach(function (page) {
        var value = score(page, wanted);
        if (value > 0) matches.push({ page: page, value: value });
      });
      matches.sort(function (a, b) {
        return b.value - a.value || a.page.title.localeCompare(b.page.title);
      });

      if (matches.length === 0) {
        results.replaceChildren();
        var supportLink = document.createElement('a');
        supportLink.href = '/contact/';
        supportLink.textContent = 'Support';
        status.replaceChildren(
          document.createTextNode('Nothing matches \u201c' + query.trim() + '\u201d. '),
          supportLink,
          document.createTextNode(' can answer it directly.')
        );
        return;
      }

      var shown = matches.slice(0, LIMIT);
      var frag = document.createDocumentFragment();
      for (var i = 0; i < shown.length; i += 1) {
        frag.appendChild(card(shown[i].page, wanted, i));
      }
      results.replaceChildren(frag);
      select(0);
      status.textContent = matches.length === 1
        ? '1 page matches.'
        : matches.length + ' pages match' + (matches.length > LIMIT ? ', showing the closest ' + LIMIT + '.' : '.');
      report(query.trim());
    }).catch(function () {
      results.replaceChildren();
      status.textContent = 'The search index did not load. Reloading the page usually fixes it.';
    });
  }

  var timer = null;
  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      var query = input.value;
      render(query);
      /* The query travels in the address bar so a search can be linked to,
         and replaceState keeps the back button pointing at the page the
         visitor arrived from rather than at every word they typed. */
      var url = query.trim()
        ? window.location.pathname + '?q=' + encodeURIComponent(query.trim())
        : window.location.pathname;
      window.history.replaceState(null, '', url);
    }, 50);
  }

  input.addEventListener('input', schedule);

  function keys(event) {
    if (event.key === 'ArrowDown') { event.preventDefault(); move(1); return; }
    if (event.key === 'ArrowUp') { event.preventDefault(); move(-1); return; }
    if (event.key === 'Enter') { if (open()) event.preventDefault(); return; }
    if (event.key === 'Escape' && event.target.value) {
      event.preventDefault();
      event.target.value = '';
      if (event.target !== input) input.value = '';
      schedule();
    }
  }

  input.addEventListener('keydown', keys);

  /* The header carries the same box on every page, including this one. Here
     it drives the list rather than navigating: the two stay in step, so a
     visitor who kept typing where they started is not answered by a page
     reload. */
  var headerFields = document.querySelectorAll('.header-search-field');
  Array.prototype.forEach.call(headerFields, function (field) {
    field.addEventListener('input', function () {
      input.value = field.value;
      schedule();
    });
    field.addEventListener('keydown', keys);
  });

  var initial = new URLSearchParams(window.location.search).get('q');
  if (initial) {
    input.value = initial;
    render(initial);
  }
  input.focus({ preventScroll: true });
}());
