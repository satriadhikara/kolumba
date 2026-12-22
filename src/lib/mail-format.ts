import { useHydrated } from '@tanstack/react-router'
import type { Email, EmailAddress } from '@/lib/jmap/types'

/**
 * The server does not know the reader's time zone. The first render uses UTC
 * on both sides so it matches; the browser's own zone takes over after that.
 */
export function useTimeZone(): string | undefined {
  return useHydrated() ? undefined : 'UTC'
}

const LOCALE = 'en-US'

function dayKey(date: Date, timeZone?: string): string {
  // en-CA formats as YYYY-MM-DD, which also sorts and parses
  return date.toLocaleDateString('en-CA', { timeZone })
}

function daysBetween(earlier: Date, later: Date, timeZone?: string): number {
  const from = Date.parse(dayKey(earlier, timeZone))
  const to = Date.parse(dayKey(later, timeZone))
  return Math.round((to - from) / 86_400_000)
}

/** Heading for a run of messages in the list */
export function dateGroup(iso: string, timeZone?: string): string {
  const date = new Date(iso)
  const now = new Date()
  const days = daysBetween(date, now, timeZone)

  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return 'Past week'
  const sameYear =
    dayKey(date, timeZone).slice(0, 4) === dayKey(now, timeZone).slice(0, 4)
  return date.toLocaleDateString(LOCALE, {
    month: 'long',
    year: sameYear ? undefined : 'numeric',
    timeZone,
  })
}

/** Short date for a list row */
export function shortDate(iso: string, timeZone?: string): string {
  const date = new Date(iso)
  const days = daysBetween(date, new Date(), timeZone)

  if (days <= 1) {
    return date.toLocaleTimeString(LOCALE, {
      hour: 'numeric',
      minute: '2-digit',
      timeZone,
    })
  }
  return date.toLocaleDateString(LOCALE, {
    weekday: days < 7 ? 'short' : undefined,
    month: days < 7 ? undefined : 'short',
    day: days < 7 ? undefined : 'numeric',
    timeZone,
  })
}

/** Full date for an open message */
export function fullDate(iso: string, timeZone?: string): string {
  return new Date(iso).toLocaleString(LOCALE, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  })
}

export function fileSize(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`
  return `${(bytes / 1_000_000).toFixed(1)} MB`
}

export function displayName(address: EmailAddress | undefined): string {
  return address?.name || address?.email || 'Unknown sender'
}

export function subjectOf(email: Pick<Email, 'subject'>): string {
  return email.subject?.trim() || 'No subject'
}
