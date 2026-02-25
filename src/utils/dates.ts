// Date formatting helpers

export function formatDate(isoString: string | null): string {
  if (!isoString) return ''

  try {
    const date = new Date(isoString)
    return date.toLocaleDateString()
  } catch {
    return isoString
  }
}

export function formatDateTime(isoString: string | null): string {
  if (!isoString) return ''

  try {
    const date = new Date(isoString)
    return date.toLocaleString()
  } catch {
    return isoString
  }
}

export function now(): string {
  return new Date().toISOString()
}
