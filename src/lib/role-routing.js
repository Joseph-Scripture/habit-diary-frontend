const GUEST_PATHS = ['/login', '/register', '/forgot-password', '/reset-password']

export function isAdmin(user) {
  return user?.role === 'admin'
}

export function roleHomePath(user) {
  return isAdmin(user) ? '/admin' : '/'
}

function isAdminPath(pathname) {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

function isGuestPath(pathname) {
  return GUEST_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

/**
 * Pick the landing route after authentication. Admins and regular users have
 * separate workspaces; a deep link is only honoured when it belongs to the
 * signed-in user's role.
 */
export function resolvePostLoginPath(user, fromPathname) {
  const fallback = roleHomePath(user)
  if (typeof fromPathname !== 'string' || !fromPathname.startsWith('/') || fromPathname.startsWith('//')) {
    return fallback
  }
  if (isGuestPath(fromPathname)) return fallback
  if (isAdmin(user)) return isAdminPath(fromPathname) ? fromPathname : fallback
  return isAdminPath(fromPathname) ? fallback : fromPathname
}

export function canAccessPath(user, pathname) {
  if (!user) return false
  if (isAdmin(user)) return isAdminPath(pathname)
  return !isAdminPath(pathname)
}
