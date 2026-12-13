// Google Analytics and Microsoft Clarity for docs.hotloop.io, read by astro.config.mjs and put in every page head, in every language.
// Built to Eric's plan "Cookie notice and country detection plan, Dec 13 2026": consent defaults at page start (granted for everyone, denied for the EU,
// the UK and Switzerland), the stored choice applied right after, Google Analytics on every page, Clarity at idle on Accept or on a positive out-of-region
// lookup (https://hotloop.io/_geo, our nginx with the GeoLite2 country database), never after a Decline. When that call fails, the browser time zone is
// checked against an exact list of the region's zones. The bar, the cookie icon and the Cookie settings panel are src/components/CookieBanner.astro.
(function () {
  var KEY = "hl-cookie-consent", AT = KEY + '-at', GEO_KEY = 'ck-geo', GA_ID = "G-SSMX2FKNJE", CLARITY_ID = "zjwibbr2ia", GEO_URL = "https://hotloop.io/_geo";
  var REGION = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH"];
  var TZ = ["Europe/Vienna", "Europe/Brussels", "Europe/Sofia", "Europe/Zurich", "Europe/Busingen", "Europe/Prague", "Europe/Berlin", "Europe/Copenhagen", "Europe/Tallinn", "Europe/Madrid", "Europe/Helsinki", "Europe/Paris", "Europe/London", "Europe/Belfast", "Europe/Athens", "Europe/Zagreb", "Europe/Budapest", "Europe/Dublin", "Europe/Rome", "Europe/Vaduz", "Europe/Vilnius", "Europe/Luxembourg", "Europe/Riga", "Europe/Malta", "Europe/Amsterdam", "Europe/Oslo", "Europe/Warsaw", "Europe/Lisbon", "Europe/Bucharest", "Europe/Stockholm", "Europe/Ljubljana", "Europe/Bratislava", "Europe/Nicosia", "Asia/Nicosia", "Asia/Famagusta", "Africa/Ceuta", "Atlantic/Canary", "Atlantic/Reykjavik", "Atlantic/Madeira", "Atlantic/Azores"];
  var SIX_MONTHS = 183 * 24 * 3600 * 1000;
  function rd(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function wr(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* nothing to persist to */ } }
  function rm(k) { try { localStorage.removeItem(k); } catch (e) { /* nothing to remove */ } }

  // 1. Consent defaults, at page start, before the config: granted for everyone, denied for the EU, the UK and Switzerland
  // (Google applies the region list with its own address lookup, apart from ours). A stored choice is applied right after.
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500, region: REGION });

  function choice() { var v = rd(KEY); return v === 'accepted' || v === 'declined' ? v : null; }
  // An answer given before this notice carries no date: it keeps its answer, and its six months start now.
  function stamp() { var t = Number(rd(AT)); if (!t && choice()) { wr(AT, String(Date.now())); t = Number(rd(AT)); } return t || 0; }
  function stale() { var t = stamp(); return !!t && Date.now() - t > SIX_MONTHS; }
  var held = !!choice() && stale();
  if (choice() && !held) gtag('consent', 'update', { analytics_storage: choice() === 'accepted' ? 'granted' : 'denied' });
  gtag('js', new Date());
  if (GA_ID) {
    var g = document.createElement('script');
    g.async = true;
    g.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(g);
    gtag('config', GA_ID, { anonymize_ip: true });
  }
  // docs.hotloop.io has no form; its contact path is the footer mail link. A click on any mailto link is told to Google Analytics and
  // Clarity as contact_click. Clarity gets it only where it is allowed to run.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="mailto:"]') : null;
    if (!a) return;
    try {
      gtag('event', 'contact_click', { link_url: a.getAttribute('href') });
      if (typeof window.clarity === 'function') window.clarity('event', 'contact_click');
    } catch (err) { /* analytics must never break the page */ }
  });
  // 2. Microsoft Clarity: at idle when the stored choice is accepted, or when nothing is stored and the lookup returned a
  // country outside the region. A stored decline keeps it off.
  var G = null; // { c: country code, r: 1 inside the region, 0 outside }, once the lookup has answered
  function outside() { return !!G && G.r === 0; }
  function clarityOk() { var c = choice(); return c === 'accepted' || (!c && outside()); }
  function grantClarity() { if (typeof window.clarity === 'function') window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' }); }
  function loadClarity() {
    if (window.__ckClarity || !CLARITY_ID) return;
    window.__ckClarity = true;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CLARITY_ID);
    grantClarity();
  }
  function clarityNow() { if (clarityOk()) loadClarity(); }
  function clarityIdle() {
    var start = function () { ('requestIdleCallback' in window) ? requestIdleCallback(clarityNow, { timeout: 4000 }) : setTimeout(clarityNow, 2500); };
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
  }
  window.__hlClarityNow = clarityNow;
  // Clarity's and Google's own first-party cookies, removed on Decline in case they ran earlier on this browser.
  function eraseCookies() {
    var names = ['_clck', '_clsk', '_ga', '_gid', '_gat', 'CLID', 'MUID'];
    document.cookie.split(';').forEach(function (c) { var n = c.split('=')[0].trim(); if (/^_ga_/.test(n)) names.push(n); });
    var host = location.hostname, base = host.replace(/^www\./, '');
    names.forEach(function (n) {
      ['', '; domain=' + host, '; domain=.' + base].forEach(function (d) { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d; });
    });
  }

  // 3. The country lookup. The pages are static and cached, so /_geo answers fresh on every call. Asked only when no choice
  // is stored (or the stored one is over six months old), with a 1,500 ms limit, and kept in sessionStorage for the visit.
  function tzInside() {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
    return TZ.indexOf(tz) !== -1;
  }
  function lookup(cb) {
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(GEO_KEY)); } catch (e) { cached = null; }
    if (cached && (cached.r === 0 || cached.r === 1)) { cb(cached); return; }
    var done = false, timer = null, ctl = window.AbortController ? new AbortController() : null;
    function fin(res) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (!res || (res.r !== 0 && res.r !== 1)) res = TZ.length ? { c: '', r: tzInside() ? 1 : 0 } : { c: '', r: 1 };
      else { try { sessionStorage.setItem(GEO_KEY, JSON.stringify(res)); } catch (e) { /* kept for this page only */ } }
      cb(res);
    }
    timer = setTimeout(function () { if (ctl) ctl.abort(); fin(null); }, 1500);
    if (!window.fetch) { fin(null); return; }
    fetch(GEO_URL, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function (r) { return r.json(); }).then(fin, function () { fin(null); });
  }

  // 4. The visitor's choice: saved with its date, sent to Google, and Decline turns Clarity off and erases the cookies.
  var ui = null;
  function save(v) {
    wr(KEY, v); wr(AT, String(Date.now()));
    gtag('consent', 'update', { analytics_storage: v === 'accepted' ? 'granted' : 'denied' });
    if (v === 'accepted') { if (window.__ckClarity) grantClarity(); else loadClarity(); }
    else {
      eraseCookies();
      if (typeof window.clarity === 'function') window.clarity('consent', false);
    }

    if (ui) ui.saved();
  }

  // 5. The bar, the cookie icon and the Cookie settings panel (markup in CookieBanner).
  var barWanted = false, decided = !!choice() && !held, dialogOpen = false, lastFocus = null, watcher = null;
  function $(s, r) { return (r || document).querySelector(s); }
  function bind() {
    var root = $('[data-ck]');
    if (!root) { ui = null; return; }
    var bar = $('[data-ck-bar]', root), more = $('[data-ck-more]', root), moreBtn = $('[data-ck-more-btn]', root), icon = $('[data-ck-icon]', root);
    var dlg = $('[data-ck-dialog]', root), sw = $('[data-ck-switch]', root), swTxt = $('[data-ck-switchtxt]', root), live = $('[data-ck-live]', root), savedMsg = $('[data-ck-saved]', root);
    var barOn = false;
    function reserve() {
      var h = barOn ? bar.offsetHeight : 0;
      document.body.style.paddingBottom = h ? h + 'px' : '';
      // For a page whose layout wrapper holds the height (Docusaurus), the same room as a variable the site's CSS can use.
      if (h) document.documentElement.style.setProperty('--ck-h', h + 'px'); else document.documentElement.style.removeProperty('--ck-h');
    }
    function showBar(on) {
      if (on === barOn) return;
      barOn = on;
      if (on) {
        bar.hidden = false;
        void bar.offsetWidth;
        bar.classList.add('ck-in');
        if ('ResizeObserver' in window) { watcher = watcher || new ResizeObserver(reserve); watcher.observe(bar); }
      } else {
        bar.classList.remove('ck-in');
        if (watcher) watcher.disconnect();
        var quick = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (quick) bar.hidden = true; else setTimeout(function () { if (!barOn) bar.hidden = true; }, 150);
      }
      reserve();
    }
    function render() {
      showBar(barWanted && decided && !dialogOpen);
      icon.hidden = !(decided && !(barWanted && !dialogOpen));
    }
    function setSwitch(on) { sw.setAttribute('aria-checked', String(on)); swTxt.textContent = on ? root.dataset.on : root.dataset.off; }
    function desired() { var c = choice(); return c ? c === 'accepted' : outside(); }
    function expand(open) { more.hidden = !open; moreBtn.setAttribute('aria-expanded', String(open)); reserve(); }
    function openDialog(from) {
      lastFocus = from || document.activeElement;
      setSwitch(desired());
      savedMsg.hidden = true;
      dialogOpen = true;
      dlg.hidden = false;
      render();
      $('#ck-title', root).focus();
    }
    function closeDialog() {
      dialogOpen = false;
      dlg.hidden = true;
      render();
      var back = (!icon.hidden ? icon : lastFocus) || icon;
      if (back && back.focus) back.focus();
    }
    function done() {
      live.textContent = '';
      setTimeout(function () { live.textContent = root.dataset.live; }, 50);
    }
    ui = {
      saved: function () {
        barWanted = false; decided = true;
        if (dialogOpen) {
          savedMsg.hidden = false;
          setTimeout(function () { if (dialogOpen) closeDialog(); }, 600);
        } else {
          render();
          // back to the page: the bar's buttons are gone, so focus goes to the document itself
          document.body.setAttribute('tabindex', '-1'); document.body.focus({ preventScroll: true }); document.body.removeAttribute('tabindex');
        }
        done();
      },
      refresh: function () { render(); },
    };
    if (!root.dataset.bound) {
      root.dataset.bound = '1';
      $('[data-ck-accept]', root).addEventListener('click', function () { save('accepted'); });
      $('[data-ck-decline]', root).addEventListener('click', function () { save('declined'); });
      $('[data-ck-accept-all]', root).addEventListener('click', function () { save('accepted'); });
      $('[data-ck-decline-all]', root).addEventListener('click', function () { save('declined'); });
      $('[data-ck-save]', root).addEventListener('click', function () { save(sw.getAttribute('aria-checked') === 'true' ? 'accepted' : 'declined'); });
      sw.addEventListener('click', function () { setSwitch(sw.getAttribute('aria-checked') !== 'true'); });
      moreBtn.addEventListener('click', function () { expand(more.hidden); });
      $('[data-ck-open-settings]', root).addEventListener('click', function (e) { e.preventDefault(); openDialog(moreBtn); });
      icon.addEventListener('click', function () { openDialog(icon); });
      $('[data-ck-close]', root).addEventListener('click', closeDialog);
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); closeDialog(); return; }
        if (e.key !== 'Tab') return;
        var f = Array.prototype.slice.call(dlg.querySelectorAll('h2, button')).filter(function (x) { return !x.hidden && x.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === $('#ck-title', root))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
      bar.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !more.hidden) expand(false); });
    }
    ui.open = openDialog;
    render();
  }

  // Start: a stored choice under six months old is final and needs no lookup. Anything else asks where the visitor is.
  function afterLookup(g) {
    G = g;
    if (held) {
      if (outside()) gtag('consent', 'update', { analytics_storage: choice() === 'accepted' ? 'granted' : 'denied' });
      else { rm(KEY); rm(AT); }
    }
    barWanted = !choice() && !outside();
    decided = true;
    if (clarityOk()) clarityIdle();
    if (ui) ui.refresh();
  }
  if (choice() && !held) { if (clarityOk()) clarityIdle(); } else lookup(afterLookup);
  // The Cookie settings link in a footer, on any framework: one listener on the document, so a page that is swapped in still works.
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-cookie-settings]') : null;
    if (!b || !ui || !ui.open) return;
    e.preventDefault();
    ui.open(b);
  });
  function ready() { bind(); }
  window.__ckBind = ready;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  document.addEventListener('astro:page-load', ready);
})();
