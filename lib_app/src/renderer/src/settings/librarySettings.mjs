// Start with an empty library profile; saved values are kept on this device.
export const defaults = {
  libraryName: '',
  contactEmail: '',
  phoneNumber: '',
  operatingHours: '',
  loanDuration: 14,
  maxBooks: 5,
  dailyFine: 0.5,
  gracePeriod: 3,
  allowRenewals: true,
  overdueReminders: true,
  dueReminders: true,
  immediateAlerts: true,
  weeklyDigest: true
}
export const storageKey = 'bookshelf.library-settings.v1'

export function validateSettings(value) {
  if (!value.libraryName.trim()) return 'Enter a library name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.contactEmail)) return 'Enter a valid contact email.'
  for (const [key, min, max] of [
    ['loanDuration', 1, 365],
    ['maxBooks', 1, 100],
    ['gracePeriod', 0, 30]
  ]) {
    if (
      !Number.isInteger(Number(value[key])) ||
      Number(value[key]) < min ||
      Number(value[key]) > max ||
      value[key] === ''
    )
      return 'Check the loan duration, book limit, and grace period.'
  }
  if (
    value.dailyFine === '' ||
    !Number.isFinite(Number(value.dailyFine)) ||
    Number(value.dailyFine) < 0 ||
    Number(value.dailyFine) > 1000
  )
    return 'Enter a daily fine between 0 and 1,000.'
  return ''
}

export function loadSettings(storage) {
  const raw = storage.getItem(storageKey)
  if (!raw) return { ...defaults }
  const saved = JSON.parse(raw)
  if (!saved || typeof saved !== 'object' || Array.isArray(saved))
    throw new Error('Invalid settings')
  const value = { ...defaults }
  for (const key of Object.keys(defaults)) {
    if (Object.hasOwn(saved, key)) {
      if (typeof saved[key] !== typeof defaults[key]) throw new Error('Invalid setting type')
      value[key] = saved[key]
    }
  }
  if (validateSettings(value)) throw new Error('Invalid settings')
  return value
}

export function saveSettings(storage, value) {
  const error = validateSettings(value)
  if (error) throw new Error(error)
  const normalized = { ...value }
  for (const key of ['loanDuration', 'maxBooks', 'dailyFine', 'gracePeriod'])
    normalized[key] = Number(value[key])
  storage.setItem(storageKey, JSON.stringify(normalized))
  return normalized
}
