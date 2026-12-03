const CACHE_APP = "sudofit-shell-v1";
const CACHE_ASSETS = "sudofit-webp-cdn-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_APP).then((cache) => cache.addAll(["/manifest.webmanifest"])),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Cache-first para animaciones WebP en jsDelivr y pass-through para APIs privadas
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (
    url.hostname === "cdn.jsdelivr.net" &&
    url.pathname.includes("/sudofit-assets")
  ) {
    event.respondWith(
      caches.open(CACHE_ASSETS).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const networkResponse = await fetch(event.request);
        if (networkResponse.ok) {
          cache.put(event.request, networkResponse.clone());
        }
        return networkResponse;
      }),
    );
  }
});

self.addEventListener("message", (event) => {
  const payload = event.data;
  if (!payload || payload.type !== "SHOW_ALARM_NOTIFICATION") {
    return;
  }

  const options = {
    body: payload.options?.body || "Hora de levantarte 5 min y tomar agua",
    icon: payload.options?.icon || "/icon-192.png",
    tag: payload.options?.tag || "sudofit-pausa-activa",
    requireInteraction: true,
    renotify: true,
    vibrate: payload.options?.vibrate || [320, 120, 320, 120, 480],
    actions: [
      { action: "sumar_agua", title: "+250 ml agua" },
      { action: "pausa_completada", title: "Pausa completada" },
      { action: "posponer_10m", title: "Posponer 10 min" },
    ],
    data: payload.options?.data || {},
  };

  event.waitUntil(
    self.registration.showNotification(
      payload.title || "SudoFit — Pausa Activa",
      options,
    ),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const action = event.action || "abrir_app";

  event.waitUntil(
    (async () => {
      if (action === "sumar_agua") {
        await fetch("/api/private/nutricion/hidratacion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ tipo_recipiente: "vaso" }),
        }).catch(() => null);
        return;
      }

      if (action === "pausa_completada") {
        await fetch("/api/private/nutricion/actividad", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ incremento_pausas_activas: 1 }),
        }).catch(() => null);
        return;
      }

      if (action === "posponer_10m") {
        setTimeout(() => {
          self.registration.showNotification("SudoFit — Recordatorio Pospuesto", {
            body: "Tu pausa activa pospuesta de 10 minutos esta lista.",
            icon: "/icon-192.png",
            tag: "sudofit-pausa-pospuesta",
          });
        }, 10 * 60 * 1000);
        return;
      }

      const clientsList = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of clientsList) {
        if ("focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow("/dashboard");
      }
    })(),
  );
});
