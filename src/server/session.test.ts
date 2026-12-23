import { describe, expect, it } from 'bun:test'
import { toClientSession } from './session'
import type { SessionData } from './session'

describe('toClientSession', () => {
  const fullSession: SessionData = {
    jmapUrl: 'https://mail.example.com',
    jmapApiUrl: 'https://mail.example.com/jmap',
    uploadUrl: 'https://mail.example.com/upload/{accountId}/',
    downloadUrl:
      'https://mail.example.com/download/{accountId}/{blobId}/{name}?accept={type}',
    accountId: 'acc-123',
    accessToken: 'dXNlcjpleGFtcGxlLXBhc3N3b3Jk',
    username: 'user@example.com',
  }

  it('returns an object containing only username', () => {
    const clientSession = toClientSession(fullSession)

    expect(clientSession).toEqual({ username: 'user@example.com' })
    expect(Object.keys(clientSession)).toEqual(['username'])
  })

  it('excludes accessToken and all other server session fields', () => {
    const withExtra = {
      ...fullSession,
      extraSecret: 'should-not-leak',
    } as SessionData

    const clientSession = toClientSession(withExtra)

    expect('accessToken' in clientSession).toBe(false)
    expect('jmapUrl' in clientSession).toBe(false)
    expect('jmapApiUrl' in clientSession).toBe(false)
    expect('uploadUrl' in clientSession).toBe(false)
    expect('downloadUrl' in clientSession).toBe(false)
    expect('accountId' in clientSession).toBe(false)
    expect('extraSecret' in clientSession).toBe(false)
    expect(JSON.stringify(clientSession)).not.toContain(fullSession.accessToken)
  })
})
