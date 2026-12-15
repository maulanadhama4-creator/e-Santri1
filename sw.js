/* Service worker e-Santri: menampilkan notifikasi di Android/PWA dan membuka aplikasi saat diketuk */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "e-Santri", {
    body: d.body || "",
    tag: "es-nt",
    renotify: true,
    vibrate: [200, 100, 200],
    data: { t: d.tautan || "" }
  }));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var t = (e.notification.data && e.notification.data.t) || "";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if ("focus" in list[i]) { list[i].postMessage({ nt: t }); return list[i].focus(); }
    }
    return self.clients.openWindow("./");
  }));
});
