/**
 * Authentication Server Functions
 * Handles login, logout, and session retrieval
 */

import { createServerFn } from '@tanstack/react-start'
import { redirect } from '@tanstack/react-router'
import { mockSession } from './mock-data'
import { isSessionValid, toClientSession, useAppSession } from './session'
import type { ClientSession } from './session'
import { JMAPClientError, discoverJMAPSession } from '@/lib/jmap/client'

const BYPASS_AUTH = process.env.BYPASS_AUTH === 'true'

/**
 * Login to JMAP server
 * Validates credentials by fetching JMAP session, then stores session data
 */
export const loginFn = createServerFn({ method: 'POST' })
  .inputValidator((data: { username: string; password: string }) => data)
  .handler(async ({ data }) => {
    if (BYPASS_AUTH) return { success: true }

    const { username, password } = data

    const jmapUrl = process.env.JMAP_URL
    if (!jmapUrl) {
      return { error: 'JMAP_URL environment variable is not configured' }
    }

    // Create Basic auth token
    const accessToken = btoa(`${username}:${password}`)

    try {
      // Discover JMAP session (validates credentials)
      const { session, apiUrl, accountId } = await discoverJMAPSession(
        jmapUrl,
        accessToken,
      )

      // Store session data in secure cookie
      const appSession = await useAppSession()
      await appSession.update({
        jmapUrl,
        jmapApiUrl: apiUrl,
        uploadUrl: session.uploadUrl,
        downloadUrl: session.downloadUrl,
        accountId,
        accessToken,
        username: session.username || username,
      })

      return { success: true }
    } catch (error) {
      if (error instanceof JMAPClientError) {
        if (error.type === 'unauthorized') {
          return { error: 'Invalid username or password' }
        }
        return { error: error.description || error.type }
      }

      console.error('Login error:', error)
      return { error: 'Failed to connect to mail server' }
    }
  })

/**
 * Logout - clear session
 */
export const logoutFn = createServerFn({ method: 'POST' }).handler(async () => {
  const session = await useAppSession()
  await session.clear()
  return { success: true }
})

/**
 * Get current session data safe for the browser
 * Returns null if not authenticated
 */
export const getSessionFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ClientSession | null> => {
    if (BYPASS_AUTH) return toClientSession(mockSession)

    const session = await useAppSession()

    if (!isSessionValid(session.data)) {
      return null
    }

    return toClientSession(session.data)
  },
)

/**
 * Check if user is authenticated
 * Used in route beforeLoad to protect routes
 */
export const requireAuthFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<ClientSession> => {
    if (BYPASS_AUTH) return toClientSession(mockSession)

    const session = await useAppSession()

    if (!isSessionValid(session.data)) {
      throw redirect({ to: '/login' })
    }

    return toClientSession(session.data)
  },
)
