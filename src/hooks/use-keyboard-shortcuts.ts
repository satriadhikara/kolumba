import { useEffect, useRef } from 'react'

export type ShortcutHandlers = Partial<Record<string, () => void>>

/**
 * Runs a handler for a single key press, e.g. `{ j: next, '#': remove }`.
 *
 * Keys are left alone while the reader types, while a dialog or menu is open,
 * and when a modifier is held, so Cmd+C still copies.
 */
export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  const latest = useRef(handlers)
  useEffect(() => {
    latest.current = handlers
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (
        event.target instanceof Element &&
        event.target.closest(
          'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="alertdialog"], [role="menu"]',
        )
      ) {
        return
      }
      const handler = latest.current[event.key]
      if (!handler) return
      event.preventDefault()
      handler()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])
}

/** Listed in the shortcuts dialog, grouped by what they act on */
export const SHORTCUTS: Array<{
  group: string
  keys: Array<{ key: string; description: string }>
}> = [
  {
    group: 'Move around',
    keys: [
      { key: 'j', description: 'Next message' },
      { key: 'k', description: 'Previous message' },
      { key: '/', description: 'Search' },
      { key: 'Esc', description: 'Back to the list' },
    ],
  },
  {
    group: 'Write',
    keys: [
      { key: 'c', description: 'New message' },
      { key: 'r', description: 'Reply' },
      { key: 'a', description: 'Reply to all' },
      { key: 'f', description: 'Forward' },
    ],
  },
  {
    group: 'File the open message',
    keys: [
      { key: 'e', description: 'Archive' },
      { key: '#', description: 'Delete' },
      { key: 's', description: 'Add or remove star' },
      { key: 'u', description: 'Mark as read or unread' },
    ],
  },
]
