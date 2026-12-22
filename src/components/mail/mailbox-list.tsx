import { Link, useParams } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Archive03Icon,
  Delete02Icon,
  Folder01Icon,
  InboxIcon,
  PencilEdit02Icon,
  SentIcon,
  SpamIcon,
  StarIcon,
} from '@hugeicons/core-free-icons'
import type { Mailbox } from '@/lib/jmap/types'
import { cn } from '@/lib/utils'

const roleIcons: Record<string, typeof InboxIcon> = {
  inbox: InboxIcon,
  sent: SentIcon,
  drafts: PencilEdit02Icon,
  trash: Delete02Icon,
  junk: SpamIcon,
  archive: Archive03Icon,
  flagged: StarIcon,
}

const roleOrder: Array<string> = [
  'inbox',
  'drafts',
  'sent',
  'archive',
  'junk',
  'trash',
]

export function mailboxIcon(mailbox: Mailbox) {
  return (mailbox.role && roleIcons[mailbox.role]) || Folder01Icon
}

/** The inbox has a readable address; other folders use their ID */
export function mailboxParam(mailbox: Mailbox): string {
  return mailbox.role === 'inbox' ? 'inbox' : mailbox.id
}

/** Standard folders in a fixed order, then the reader's own, A to Z */
export function sortMailboxes(mailboxes: Array<Mailbox>) {
  const rank = (m: Mailbox) => (m.role ? roleOrder.indexOf(m.role) : -1)
  return {
    standard: mailboxes
      .filter((m) => rank(m) >= 0)
      .sort((a, b) => rank(a) - rank(b)),
    own: mailboxes
      .filter((m) => rank(m) < 0)
      .sort((a, b) => a.name.localeCompare(b.name)),
  }
}

interface MailboxListProps {
  mailboxes: Array<Mailbox>
  /** `drawer` has no pane beside it, so its selection does not join one */
  placement: 'rail' | 'drawer'
  onNavigate?: () => void
}

export function MailboxList({
  mailboxes,
  placement,
  onNavigate,
}: MailboxListProps) {
  const { mailboxId } = useParams({ strict: false })
  const { standard, own } = sortMailboxes(mailboxes)

  const renderMailbox = (mailbox: Mailbox) => {
    const isActive =
      mailboxId === mailbox.id || mailboxId === mailboxParam(mailbox)

    return (
      <li key={mailbox.id}>
        <Link
          to="/mail/$mailboxId"
          params={{ mailboxId: mailboxParam(mailbox) }}
          onClick={onNavigate}
          aria-current={isActive ? 'page' : undefined}
          className={cn(
            'flex h-10 items-center gap-3 pr-4 pl-3 text-[0.9375rem] outline-offset-[-2px] pointer-coarse:h-12',
            isActive
              ? 'font-semibold [--pane:var(--background)]'
              : 'text-sidebar-foreground/90 hover:bg-sidebar-accent',
            placement === 'rail'
              ? isActive
                ? 'pane-tab'
                : 'mr-2.5 rounded-[0.625rem] pr-1.5'
              : cn(
                  'mr-3 rounded-[0.625rem]',
                  isActive && 'bg-background text-foreground',
                ),
          )}
        >
          <HugeiconsIcon
            icon={mailboxIcon(mailbox)}
            strokeWidth={isActive ? 2 : 1.75}
            className="size-[1.125rem] shrink-0"
          />
          <span className="flex-1 truncate">{mailbox.name}</span>
          {mailbox.unreadEmails > 0 && (
            <span className="text-sm font-semibold tabular-nums">
              {mailbox.unreadEmails}
              <span className="sr-only"> unread</span>
            </span>
          )}
        </Link>
      </li>
    )
  }

  return (
    <nav aria-label="Folders" className="flex-1 overflow-y-auto py-2.5 pl-3">
      <ul>{standard.map(renderMailbox)}</ul>
      {own.length > 0 && (
        <>
          <h2 className="mt-6 mb-1.5 pl-3 text-sm text-sidebar-muted">
            Your folders
          </h2>
          <ul>{own.map(renderMailbox)}</ul>
        </>
      )}
    </nav>
  )
}
