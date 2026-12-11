const offlinePage = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Workout Log offline</title>
<style>
  body { margin: 0; background: #faf8f4; color: #171715; font: 1rem/1.5 system-ui, sans-serif; }
  main { max-width: 28rem; margin: 12vh auto; padding: 0 1.25rem; }
  h1 { font-family: Georgia, serif; }
  a { color: #174c31; }
</style>
<main>
  <h1>Workout Log is offline</h1>
  <p>Reconnect to your workout server to view or save workouts.</p>
  <a href="/">Try again</a>
</main>
</html>`;

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.mode !== 'navigate' || url.origin !== self.location.origin || url.pathname !== '/') return;

  event.respondWith(fetch(request).catch(() => new Response(offlinePage, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  })));
});
