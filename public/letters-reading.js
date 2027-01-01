// Reading measurement for the annual letters (/letters/<issue>). Counts, never identities.
//
// This file is NOT part of the letter and the letter's own files never mention it: scripts/letters-reading.mjs adds the
// tag to the built pages, so replacing public/letters/** wholesale neither drops nor conflicts with the measurement.
// It only listens. It never changes the letter, and any failure here is swallowed.
//
// What leaves the browser: a random number that lives in memory only (gone when the page closes), the issue, the kind of
// device (phone / tablet / computer), page numbers, active seconds, and which links inside the letter were pressed.
// No cookie, no stored identifier, no name, no address. A visitor who chose "essential only" in the site's cookie notice
// sends nothing.
//
// Leaving a device out of the count: open /letters/2026?count=off on it once (?count=on brings it back).
(() => {
  'use strict';
  try {
    const HOSTS = ['seeld.co.il', 'www.seeld.co.il'];
    const ENDPOINT = 'https://qxhpolktdfgcbxtfxgov.supabase.co/functions/v1/letter-read';
    const OFF_KEY = 'seeld-letters-count';
    const IDLE_MS = 120000;     // the clock stops after two minutes without a touch, a key or a scroll
    const FIRST_SEND_S = 2;     // a page that was on screen for less than this is not an opening
    const EVERY_S = 20;         // while reading, report at most this often (plus page turns and leaving)
    const MAX_SENDS = 300;

    if (!HOSTS.includes(location.hostname) || navigator.webdriver) return;

    const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };

    const choice = new URLSearchParams(location.search).get('count');
    if (choice === 'off' || choice === 'on') {
      let saved = true;
      try {
        if (choice === 'off') localStorage.setItem(OFF_KEY, 'off'); else localStorage.removeItem(OFF_KEY);
      } catch { saved = false; }
      // Take the switch out of the address, so a copied link never carries it to a reader.
      const url = new URL(location.href);
      url.searchParams.delete('count');
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      const note = document.createElement('div');
      note.setAttribute('role', 'status');
      note.dir = 'rtl';
      note.textContent = !saved ? 'הדפדפן לא מאפשר לשמור את הבחירה, והמכשיר ימשיך להיספר.'
        : choice === 'off' ? 'המכשיר הזה לא ייספר במדידת הקריאה.' : 'המכשיר הזה חזר להיספר במדידת הקריאה.';
      note.style.cssText = 'position:fixed;inset-inline:16px;top:72px;margin:auto;max-width:360px;padding:14px 18px;' +
        'z-index:2147483647;background:#0b111a;color:#fff;font:16px/1.5 sans-serif;text-align:center;border-radius:10px';
      document.body.append(note);
      setTimeout(() => note.remove(), 6000);
    }
    if (stored(OFF_KEY) === 'off' || stored('cookie-consent') === 'declined') return;

    const issueOf = () => /^\/letters\/([a-z0-9-]{1,40})\/?$/.exec(location.pathname)?.[1] ?? null;
    const landedOnLetter = issueOf() !== null;
    let read = null;

    function randomId() {
      if (crypto.randomUUID) return crypto.randomUUID();
      const b = crypto.getRandomValues(new Uint8Array(16));
      b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
      return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('');
    }
    function device() {
      const ua = navigator.userAgent;
      if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Android/.test(ua) && !/Mobile/.test(ua))) return 'tablet';
      return /Mobi|iPhone|Android/.test(ua) ? 'phone' : 'computer';
    }
    /** Page numbers on screen now (one, or two on a wide screen), read from the letter's table of contents. */
    function shown() {
      return [...document.querySelectorAll('[data-goto][aria-current="page"]')]
        .map((el) => Number(el.dataset.goto) + 1).filter((n) => Number.isInteger(n) && n > 0 && n <= 200);
    }

    function start(issue) {
      const nav = performance.getEntriesByType?.('navigation')[0]?.type;
      read = {
        visit: randomId(), letter: issue, device: device(),
        // the same person refreshing or coming back with the Back button: an opening, but not another visit
        again: landedOnLetter && (nav === 'reload' || nav === 'back_forward'),
        first: 0, max: 0, seen: new Set(), turns: 0, seconds: 0, touched: false, clicks: {},
      };
      let now = [], sends = 0, sentAt = 0, sentBody = '', lastInput = performance.now(), lastTick = performance.now(), soon = 0;

      const send = () => {
        clearTimeout(soon); soon = 0;
        if (read.seconds < FIRST_SEND_S || sends >= MAX_SENDS) return;
        const body = JSON.stringify({
          visit: read.visit, letter: read.letter, device: read.device, again: read.again,
          pages: Math.min(200, document.querySelectorAll('[data-goto]').length),
          first: read.first, max: read.max, seen: read.seen.size, turns: read.turns,
          seconds: Math.round(read.seconds), touched: read.touched, clicks: read.clicks,
        });
        if (body === sentBody) return;
        sentBody = body; sentAt = read.seconds; sends++;
        // no-cors + text/plain: no preflight, so it also leaves while the page closes. credentials omit: no cookie travels.
        fetch(ENDPOINT, { method: 'POST', body, mode: 'no-cors', credentials: 'omit', keepalive: true, cache: 'no-store' }).catch(() => {});
      };
      const sendSoon = () => { if (!soon) soon = setTimeout(send, 1500); };

      const look = () => {
        const pages = shown();
        if (!pages.length || pages.join() === now.join()) return;
        // Rotating the phone regroups the same pages; only a set with nothing in common is a turned page.
        if (now.length && !pages.some((n) => now.includes(n))) read.turns++;
        now = pages;
        if (!read.first) read.first = pages[0];
        for (const n of pages) read.seen.add(n);
        read.max = Math.max(read.max, ...pages);
        if (read.turns) sendSoon();
      };
      read.look = look;
      look();

      const input = (e) => {
        if (!e.isTrusted) return;
        lastInput = performance.now();
        if (e.type !== 'pointermove' && e.type !== 'scroll') read.touched = true;
      };
      for (const type of ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown', 'scroll']) {
        addEventListener(type, input, { capture: true, passive: true });
      }

      setInterval(() => {
        const t = performance.now(), step = Math.min(2, (t - lastTick) / 1000);
        lastTick = t;
        if (document.visibilityState !== 'visible' || t - lastInput > IDLE_MS) return;
        read.seconds += step;
        if (!sends ? read.seconds >= FIRST_SEND_S : read.seconds - sentAt >= EVERY_S) send();
      }, 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') send(); else lastInput = performance.now();
      });
      addEventListener('pagehide', send);

      document.addEventListener('click', (e) => {
        const el = e.target instanceof Element ? e.target.closest('a[href],#share') : null;
        if (!el) return;
        // Wait for the letter's own handlers: a click that ended a swipe is cancelled there and opened nothing.
        setTimeout(() => {
          const key = el.id === 'share' ? 'share' : e.defaultPrevented ? null : linkKey(el);
          if (!key || (!(key in read.clicks) && Object.keys(read.clicks).length >= 40)) return;
          read.clicks[key] = Math.min(99, (read.clicks[key] ?? 0) + 1);
          sendSoon();
        }, 0);
      }, true);
    }

    function linkKey(a) {
      let url;
      try { url = new URL(a.href); } catch { return null; }
      if (url.protocol === 'tel:') return 'tel:' + url.pathname.replace(/[^\d]/g, '').slice(0, 15);
      if (url.protocol === 'mailto:') return 'mailto';
      if (!/^https?:$/.test(url.protocol)) return null;
      if (/\.pdf$/i.test(url.pathname)) return 'pdf';
      if (!HOSTS.includes(url.hostname)) return url.hostname.slice(0, 80);
      if (url.pathname === location.pathname) return null;
      return (url.pathname + url.search + url.hash).toLowerCase().replace(/[^a-z0-9:/?=&#._-]/g, '').slice(0, 80);
    }

    // The letter marks the current page in its table of contents. The same signal says that the archive page
    // (/letters) has just opened the letter in place, where no script tag of the letter page survives.
    const check = () => {
      if (read) { read.look(); return; }
      const issue = issueOf();
      if (issue && shown().length) start(issue);
    };
    new MutationObserver(() => { try { check(); } catch { /* never disturb the letter */ } })
      .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    check();
    // If a future edition drops that table of contents, openings and time are still counted.
    setTimeout(() => { try { if (!read && issueOf()) start(issueOf()); } catch { /* same */ } }, 3000);
  } catch { /* the measurement must never break the letter */ }
})();
