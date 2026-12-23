/**
 * Session Management
 * Handles secure HTTP-only cookie sessions for JMAP authentication
 */

import { appendResponseHeader, getRequest } from '@tanstack/react-start/server'
import { H3Event, useSession } from 'h3'

/**
 * Session data stored in HTTP-only cookie
 * Credentials never reach the browser
 */
export type SessionData = {
  /** The base JMAP server URL (e.g., https://mail.example.com) */
  jmapUrl: string
  /** The JMAP API endpoint from session discovery */
  jmapApiUrl: string
  /** The upload URL for blob uploads */
  uploadUrl: string
  /** The download URL for blob downloads */
  downloadUrl: string
  /** The primary mail account ID */
  accountId: string
  /** Base64 encoded credentials for Basic auth */
  accessToken: string
  /** Username for display purposes */
  username: string
}

/**
 * Minimal session shape safe to expose to the browser
 */
export type ClientSession = Pick<SessionData, 'username'>

/**
 * Project server session data to the browser-safe ClientSession shape
 */
export function toClientSession(session: SessionData): ClientSession {
  return { username: session.username }
}

const SESSION_SECRET = process.env.SESSION_SECRET

if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  console.warn(
    'Warning: SESSION_SECRET should be at least 32 characters for security',
  )
}

/** One h3 event per request, so repeated reads unseal the cookie only once */
const requestEvents = new WeakMap<Request, H3Event>()

/**
 * Get the application session
 * Session data is stored in an encrypted HTTP-only cookie
 *
 * TanStack Start has no session helper of its own, so h3 seals the cookie and
 * every Set-Cookie it writes is copied to the Start response.
 */
export async function useAppSession() {
  const request = getRequest()
  const event = requestEvents.get(request) ?? new H3Event(request)
  requestEvents.set(request, event)

  const sendCookies = () => {
    const cookies = event.res.headers.getSetCookie()
    if (cookies.length > 0) appendResponseHeader('set-cookie', cookies)
  }

  const session = await useSession<SessionData>(event, {
    name: 'kolumba-session',
    password: SESSION_SECRET || 'development-secret-change-in-production!!',
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60, // 7 days
    },
  })
  sendCookies()

  return {
    data: session.data,
    update: async (data: SessionData) => {
      await session.update(data)
      sendCookies()
    },
    clear: async () => {
      await session.clear()
      sendCookies()
    },
  }
}

/**
 * Check if session has valid authentication data
 */
export function isSessionValid(
  data: Partial<SessionData>,
): data is SessionData {
  return !!(
    data.jmapUrl &&
    data.jmapApiUrl &&
    data.uploadUrl &&
    data.downloadUrl &&
    data.accountId &&
    data.accessToken &&
    data.username
  )
}
