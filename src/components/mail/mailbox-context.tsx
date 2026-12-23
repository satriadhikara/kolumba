import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { JMAPKeywords } from '@/lib/jmap/types'
import {
  archiveEmailFn,
  deleteEmailFn,
  markAsReadFn,
  markAsUnreadFn,
  moveEmailFn,
  toggleStarFn,
} from '@/server/jmap'
import { useConfirmDialog } from '@/components/ui/confirm-dialog'
import type { EmailListItem, Mailbox } from '@/lib/jmap/types'

/** The parts of a message the actions need; list items and full emails fit */
export type MailItem = Pick<EmailListItem, 'id' | 'keywords' | 'mailboxIds'>
export type ReplyMode = 'reply' | 'all' | 'forward'

/** What the reader already sees, before the server has confirmed it */
interface Patch {
  leaving?: boolean
  keywords?: Record<string, boolean>
}

interface MailboxContextValue {
  mailboxes: Array<Mailbox>
  emails: Array<EmailListItem>
  total: number
  openId: string | undefined
  open: (id: string, reply?: ReplyMode) => void
  close: () => void
  /** Opens the message before (-1) or after (1) the open one */
  step: (by: -1 | 1) => void
  isLeaving: (id: string) => boolean
  isRead: (email: MailItem) => boolean
  isStarred: (email: MailItem) => boolean
  isInTrash: (email: MailItem) => boolean
  setRead: (email: MailItem, read: boolean) => Promise<void>
  setStarred: (email: MailItem, starred: boolean) => Promise<void>
  archive: (email: MailItem) => void
  remove: (email: MailItem) => void
  move: (email: MailItem, to: Mailbox) => void
}

const MailboxContext = createContext<MailboxContextValue | null>(null)

export function useMailbox(): MailboxContextValue {
  const value = useContext(MailboxContext)
  if (!value) throw new Error('useMailbox needs a MailboxProvider')
  return value
}

interface MailboxProviderProps {
  /** As it stands in the address; the inbox is `inbox` there */
  mailboxId: string
  /** The folder's ID on the server */
  currentMailboxId: string
  search: { q?: string; show?: number }
  mailboxes: Array<Mailbox>
  emails: Array<EmailListItem>
  total: number
  openId: string | undefined
  children: React.ReactNode
}

export function MailboxProvider({
  mailboxId,
  currentMailboxId,
  search,
  mailboxes,
  emails,
  total,
  openId,
  children,
}: MailboxProviderProps) {
  const router = useRouter()
  const navigate = useNavigate()
  const { confirm, confirmDialog } = useConfirmDialog()
  const [patches, setPatches] = useState<Record<string, Patch>>({})
  // Writes to one message run one after another, in the order they were asked
  const queue = useRef(new Map<string, Promise<unknown>>())

  const { q, show } = search

  const open = useCallback(
    (id: string, reply?: ReplyMode) => {
      navigate({
        to: '/mail/$mailboxId/$messageId',
        params: { mailboxId, messageId: id },
        search: { q, show, reply },
      })
    },
    [navigate, mailboxId, q, show],
  )

  const close = useCallback(() => {
    navigate({
      to: '/mail/$mailboxId',
      params: { mailboxId },
      search: { q, show },
    })
  }, [navigate, mailboxId, q, show])

  /** Shows `patch` at once, runs `write`, then reloads. Rolls back on error. */
  const run = useCallback(
    async (
      email: MailItem,
      patch: Patch,
      write: () => Promise<unknown>,
      failure: string,
    ): Promise<boolean> => {
      setPatches((all) => ({
        ...all,
        [email.id]: {
          leaving: patch.leaving ?? all[email.id]?.leaving,
          keywords: { ...all[email.id]?.keywords, ...patch.keywords },
        },
      }))
      const previous = queue.current.get(email.id)
      const current = (async () => {
        await previous?.catch(() => {})
        await write()
        await router.invalidate()
      })()
      queue.current.set(email.id, current)
      try {
        await current
        return true
      } catch {
        toast.error(failure)
        return false
      } finally {
        // A later change to this message is still on screen; it clears both
        if (queue.current.get(email.id) === current) {
          queue.current.delete(email.id)
          setPatches(({ [email.id]: _, ...rest }) => rest)
        }
      }
    },
    [router],
  )

  const value = useMemo<MailboxContextValue>(() => {
    const trashId = mailboxes.find((m) => m.role === 'trash')?.id
    const isLeaving = (id: string) => patches[id]?.leaving === true
    const hasKeyword = (email: MailItem, name: string) =>
      patches[email.id]?.keywords?.[name] ?? email.keywords[name] === true
    const isInTrash = (email: MailItem) =>
      trashId !== undefined && email.mailboxIds[trashId] === true

    const neighbour = (id: string, by: -1 | 1) => {
      const start = emails.findIndex((e) => e.id === id)
      if (start < 0) return undefined
      for (let i = start + by; i >= 0 && i < emails.length; i += by) {
        const candidate = emails[i]
        if (candidate && !isLeaving(candidate.id)) return candidate
      }
      return undefined
    }

    /** Leaves the message: to the next one, else the previous, else the list */
    const leave = (id: string) => {
      if (openId !== id) return
      const next = neighbour(id, 1) ?? neighbour(id, -1)
      // On a phone the list is a screen of its own; go back to it
      if (next && window.matchMedia('(min-width: 768px)').matches) {
        open(next.id)
      } else {
        close()
      }
    }

    /** Files a message elsewhere and offers the way back */
    const file = async (
      email: MailItem,
      write: () => Promise<unknown>,
      done: string,
      failure: string,
    ) => {
      const from =
        email.mailboxIds[currentMailboxId] === true
          ? currentMailboxId
          : Object.keys(email.mailboxIds)[0]
      leave(email.id)
      const filed = await run(email, { leaving: true }, write, failure)
      if (!filed) return
      toast(done, {
        action: from
          ? {
              label: 'Undo',
              onClick: async () => {
                try {
                  await moveEmailFn({
                    data: { emailId: email.id, toMailboxId: from },
                  })
                  await router.invalidate()
                } catch {
                  toast.error('Could not move the message back')
                }
              },
            }
          : undefined,
      })
    }

    return {
      mailboxes,
      emails,
      total,
      openId,
      open,
      close,
      step: (by) => {
        const target = openId
          ? neighbour(openId, by)
          : emails.find((e) => !isLeaving(e.id))
        if (target) open(target.id)
      },
      isLeaving,
      isRead: (email) => hasKeyword(email, JMAPKeywords.SEEN),
      isStarred: (email) => hasKeyword(email, JMAPKeywords.FLAGGED),
      isInTrash,
      setRead: async (email, read) => {
        const write = read ? markAsReadFn : markAsUnreadFn
        await run(
          email,
          { keywords: { [JMAPKeywords.SEEN]: read } },
          () => write({ data: { emailId: email.id } }),
          read
            ? 'Could not mark the message as read'
            : 'Could not mark the message as unread',
        )
      },
      setStarred: async (email, starred) => {
        await run(
          email,
          { keywords: { [JMAPKeywords.FLAGGED]: starred } },
          () => toggleStarFn({ data: { emailId: email.id, starred } }),
          starred ? 'Could not star the message' : 'Could not remove the star',
        )
      },
      archive: (email) =>
        void file(
          email,
          () => archiveEmailFn({ data: { emailId: email.id } }),
          'Message archived',
          'Could not archive the message',
        ),
      move: (email, to) =>
        void file(
          email,
          () =>
            moveEmailFn({ data: { emailId: email.id, toMailboxId: to.id } }),
          `Message moved to ${to.name}`,
          `Could not move the message to ${to.name}`,
        ),
      remove: (email) => {
        if (!isInTrash(email)) {
          void file(
            email,
            () => deleteEmailFn({ data: { emailId: email.id } }),
            'Message moved to trash',
            'Could not delete the message',
          )
          return
        }
        confirm({
          title: 'Delete this message for good?',
          description: 'It leaves the server and cannot be recovered.',
          confirmText: 'Delete message',
          cancelText: 'Keep message',
          variant: 'destructive',
          onConfirm: () => {
            leave(email.id)
            void run(
              email,
              { leaving: true },
              () =>
                deleteEmailFn({ data: { emailId: email.id, permanent: true } }),
              'Could not delete the message',
            )
          },
        })
      },
    }
  }, [
    currentMailboxId,
    mailboxes,
    emails,
    total,
    openId,
    open,
    close,
    patches,
    run,
    router,
    confirm,
  ])

  return (
    <MailboxContext.Provider value={value}>
      {children}
      {confirmDialog}
    </MailboxContext.Provider>
  )
}
