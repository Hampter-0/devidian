// Shows push messages while the app is closed, and a page of its own when there is no connection.
const CACHE = "offline-1";
const OFFLINE = "/offline.html";

// Safari takes the permission back when a push message shows nothing.
const maySkip = /Chrome|Firefox/.test(navigator.userAgent);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE)));
  self.skipWaiting();
});

async function removeOldCaches() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
}

self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all([removeOldCaches(), self.clients.claim()]));
});

async function openPage(request) {
  try {
    return await fetch(request);
  } catch {
    return caches.match(OFFLINE);
  }
}

self.addEventListener("fetch", (event) => {
  const { pathname } = new URL(event.request.url);
  if (event.request.mode === "navigate" && !pathname.startsWith("/api/")) {
    event.respondWith(openPage(event.request));
  }
});

const windows = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

async function show({ title, body, path, tag }) {
  // Who is looking at the app sees it there.
  const looking = (await windows()).some((client) => client.focused);
  if (looking && maySkip && tag !== "test") {
    return;
  }
  await self.registration.showNotification(title, {
    body,
    tag,
    renotify: true,
    icon: "/icon-192.png",
    badge: "/badge-96.png",
    data: { path },
  });
}

self.addEventListener("push", (event) => {
  if (event.data) {
    event.waitUntil(show(event.data.json()));
  }
});

async function open(path) {
  const [client] = await windows();
  if (!client) {
    await self.clients.openWindow(path);
    return;
  }
  await client.focus();
  client.postMessage({ type: "open", path });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(open(event.notification.data.path));
});
