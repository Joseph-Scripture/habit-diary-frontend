export function describeDevice(userAgent, fallbackLabel = 'Unknown device') {
  const ua = typeof userAgent === 'string' ? userAgent : ''
  let icon = 'fa-desktop'
  if (/iPad|Tablet/i.test(ua)) icon = 'fa-tablet-screen-button'
  else if (/Mobi|Android|iPhone|iPod/i.test(ua)) icon = 'fa-mobile-screen-button'

  let browser = ''
  if (/Edg\//i.test(ua)) browser = 'Edge'
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera'
  else if (/CriOS|Chrome\//i.test(ua)) browser = 'Chrome'
  else if (/FxiOS|Firefox\//i.test(ua)) browser = 'Firefox'
  else if (/Safari\//i.test(ua)) browser = 'Safari'

  let os = ''
  if (/Android/i.test(ua)) os = 'Android'
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS'
  else if (/Windows/i.test(ua)) os = 'Windows'
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS'
  else if (/CrOS/i.test(ua)) os = 'ChromeOS'
  else if (/Linux/i.test(ua)) os = 'Linux'

  const label = [browser, os].filter(Boolean).join(' · ')
  return { icon, label: label || fallbackLabel }
}
