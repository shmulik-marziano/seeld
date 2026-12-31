'use strict';
(() => {
  // Keep the top-level document alive. A normal navigation leaves native fullscreen.
  const route = '/letters/2026';
  const shelf = document.querySelector('main');
  let opening = false;
  function expand() {
    const root = document.documentElement;
    try {
      const pending = root.requestFullscreen
        ? root.requestFullscreen({ navigationUI: 'hide' })
        : root.webkitRequestFullscreen?.();
      pending?.catch(() => {}); // The reader also fills the available viewport.
    } catch {}
  }
  async function openIssue(event) {
    const link = event.target.closest('a[href]');
    if (!link || link.origin !== location.origin || link.pathname !== route ||
        link.target || link.download || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (opening) return;
    opening = true;
    expand();
    shelf.setAttribute('aria-busy', 'true');
    const destination = link.href;
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), 9000);
    try {
      const res = await fetch(route, { signal: timeout.signal, redirect: 'error' });
      if (!res.ok) throw Error('Issue unavailable');
      const issue = new DOMParser().parseFromString(await res.text(), 'text/html');
      if (!issue.getElementById('leaves')?.content.childElementCount ||
          !issue.querySelector('script[src="/letters/2026/reader.js"]')) throw Error('Invalid issue');
      // Only activate the known reader script, never arbitrary fetched scripts.
      issue.querySelectorAll('script').forEach(script => script.remove());
      const styles = [...issue.querySelectorAll('link[rel=stylesheet]')];
      const ready = styles.map(style => new Promise((resolve, reject) => {
        style.onload = resolve;
        style.onerror = reject;
        timeout.signal.addEventListener('abort', reject, { once: true });
        style.media = 'not all';
        document.head.append(style);
      }));
      await Promise.all(ready);
      shelf.removeEventListener('click', openIssue);
      history.pushState(null, '', destination);
      window.addEventListener('popstate', () => {
        if (location.pathname !== route) location.reload();
      });
      document.documentElement.classList.add('immersive');
      document.documentElement.dataset.fromArchive = 'true';
      document.head.replaceChildren(...issue.head.children, ...styles);
      for (const style of styles) style.media = 'all';
      document.body.replaceWith(issue.body);
      window.scrollTo(0, 0);
      const script = document.createElement('script');
      script.src = route + '/reader.js';
      script.onerror = () => location.reload();
      document.head.append(script);
    } catch {
      if (location.pathname === route) location.reload();
      else location.assign(destination);
    } finally {
      clearTimeout(timer);
    }
  }
  shelf.addEventListener('click', openIssue);
})();
