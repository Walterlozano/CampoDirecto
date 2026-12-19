// Service worker de CampoDirecto: muestra los avisos de pedidos y abre la página correcta al tocarlos.
// También atiende el evento "push", para cuando un servidor envíe avisos con la app cerrada.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

self.addEventListener('push', (evento) => {
  let datos = {};
  try {
    datos = evento.data ? evento.data.json() : {};
  } catch {
    datos = { cuerpo: evento.data ? evento.data.text() : '' };
  }
  evento.waitUntil(
    self.registration.showNotification(datos.titulo || 'CampoDirecto', {
      body: datos.cuerpo || '',
      icon: '/favicon.svg',
      tag: datos.etiqueta,
      data: { url: datos.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  // Solo rutas internas: un aviso nunca lleva a otro sitio.
  const pedida = evento.notification.data && evento.notification.data.url;
  const url = new URL(typeof pedida === 'string' && pedida.startsWith('/') ? pedida : '/', self.location.origin).href;
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      const abierta = ventanas.find((v) => v.url.startsWith(self.location.origin));
      if (abierta) return abierta.navigate(url).then((v) => (v || abierta).focus());
      return self.clients.openWindow(url);
    }),
  );
});
