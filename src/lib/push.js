const STORAGE_PREFIX = 'hd_push_sub:'

export function pushError(code) {
  const err = new Error(code)
  err.code = code
  return err
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    window.isSecureContext !== false &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  const output = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i)
  return output
}

export function registerPushServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null)
  }
  return navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => null)
}

export async function getExistingPushSubscription() {
  if (!isPushSupported()) return null
  await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  const registration = await navigator.serviceWorker.ready
  return registration.pushManager.getSubscription()
}

export async function subscribeToBrowserPush(publicKey) {
  if (!isPushSupported()) throw pushError('unsupported')
  if (!publicKey) throw pushError('missing_key')
  if (Notification.permission === 'denied') throw pushError('denied')

  let permission = Notification.permission
  if (permission === 'default') {
    permission = await Notification.requestPermission()
  }
  if (permission !== 'granted') {
    throw pushError(permission === 'denied' ? 'denied' : 'permission')
  }

  await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  const registration = await navigator.serviceWorker.ready
  const existing = await registration.pushManager.getSubscription()
  if (existing) return existing

  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
  })
}

export async function unsubscribeFromBrowserPush() {
  const subscription = await getExistingPushSubscription()
  if (subscription) await subscription.unsubscribe()
  return subscription
}

export function serializePushSubscription(subscription) {
  const data = typeof subscription?.toJSON === 'function' ? subscription.toJSON() : null
  const endpoint = data?.endpoint || subscription?.endpoint
  const p256dh = data?.keys?.p256dh
  const auth = data?.keys?.auth
  if (!endpoint || !p256dh || !auth) throw pushError('invalid_subscription')
  return { endpoint, keys: { p256dh, auth } }
}

export function getServerSubscriptionId(endpoint) {
  if (!endpoint) return null
  try {
    return window.localStorage.getItem(`${STORAGE_PREFIX}${endpoint}`)
  } catch {
    return null
  }
}

export function setServerSubscriptionId(endpoint, id) {
  if (!endpoint || !id) return
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${endpoint}`, id)
  } catch {
    // localStorage unavailable — the subscription still works server-side.
  }
}

export function clearServerSubscriptionId(endpoint) {
  if (!endpoint) return
  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${endpoint}`)
  } catch {
    // ignore
  }
}
