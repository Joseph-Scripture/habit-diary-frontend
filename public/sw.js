/* Habit Diary web push service worker (browser Web Push only). */

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  let payload = {}
  if (event.data) {
    try {
      payload = event.data.json()
    } catch {
      payload = { body: event.data.text() }
    }
  }

  const title = typeof payload.title === 'string' && payload.title ? payload.title : 'Habit Diary'
  const options = {
    body: typeof payload.body === 'string' ? payload.body : '',
    icon: '/favicon.svg',
    data: {
      url: typeof payload.url === 'string' && payload.url.startsWith('/') ? payload.url : '/',
    },
  }
  if (typeof payload.tag === 'string' && payload.tag) options.tag = payload.tag

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const rawUrl = event.notification.data?.url || '/'
  const targetUrl = new URL(rawUrl, self.location.origin).href

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const sameOrigin = windowClients.find((client) => {
        try {
          return new URL(client.url).origin === self.location.origin
        } catch {
          return false
        }
      })
      if (sameOrigin) {
        try {
          if ('navigate' in sameOrigin) await sameOrigin.navigate(targetUrl)
        } catch {
          // Focusing the existing window is still useful if navigation fails.
        }
        return sameOrigin.focus()
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl)
      return undefined
    })(),
  )
})
