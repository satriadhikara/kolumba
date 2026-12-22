import { useEffect, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Archive03Icon,
  Attachment01Icon,
  Delete02Icon,
  Mail01Icon,
  MailOpen01Icon,
  StarIcon,
} from '@hugeicons/core-free-icons'
import { useMailbox } from './mailbox-context'
import type { EmailListItem } from '@/lib/jmap/types'
import { IconButton } from '@/components/ui/icon-button'
import {
  displayName,
  shortDate,
  subjectOf,
  useTimeZone,
} from '@/lib/mail-format'
import { cn } from '@/lib/utils'

interface MessageListItemProps {
  email: EmailListItem
  mailboxId: string
  search: { q?: string; show?: number }
}

export function MessageListItem({
  email,
  mailboxId,
  search,
}: MessageListItemProps) {
  const mailbox = useMailbox()
  const timeZone = useTimeZone()
  const row = useRef<HTMLDivElement>(null)

  const isOpen = mailbox.openId === email.id
  const isRead = mailbox.isRead(email)
  const isStarred = mailbox.isStarred(email)
  const isLeaving = mailbox.isLeaving(email.id)
  const inTrash = mailbox.isInTrash(email)

  const folders = mailbox.mailboxes.filter((m) => email.mailboxIds[m.id])
  // Your own name on every row says nothing; the recipient does
  const isOutgoing = folders.some(
    (m) => m.role === 'sent' || m.role === 'drafts',
  )
  const person = isOutgoing
    ? email.to?.length
      ? `To ${email.to.map(displayName).join(', ')}`
      : 'No recipient yet'
    : displayName(email.from?.[0])

  // Keep the open row on screen while stepping with j and k
  useEffect(() => {
    if (isOpen) row.current?.scrollIntoView({ block: 'nearest' })
  }, [isOpen])

  return (
    <li
      className="row-collapse"
      data-leaving={isLeaving || undefined}
      inert={isLeaving}
    >
      <div
        ref={row}
        className={cn(
          'group/row relative scroll-my-3 [--row:var(--background)]',
          isOpen
            ? 'z-10 [--pane:var(--card)] [--row:var(--card)] md:pane-tab max-md:mr-3 max-md:rounded-[0.625rem] max-md:bg-card'
            : 'mr-3 rounded-[0.625rem] hover:bg-(--row) hover:[--row:color-mix(in_oklch,var(--foreground)_5%,var(--background))]',
        )}
      >
        <Link
          to="/mail/$mailboxId/$messageId"
          params={{ mailboxId, messageId: email.id }}
          search={search}
          className={cn(
            'block rounded-[0.625rem] py-2.5 pl-7 outline-offset-[-2px]',
            isOpen ? 'pr-7' : 'pr-4',
          )}
        >
          {!isRead && (
            <span className="absolute top-[1.125rem] left-2.5 size-2 rounded-full bg-signal">
              <span className="sr-only">Unread</span>
            </span>
          )}

          <span className="flex items-baseline gap-3">
            <span
              className={cn(
                'flex-1 truncate text-[0.9375rem]',
                isRead ? 'font-medium' : 'font-bold',
              )}
            >
              {person}
            </span>
            {isStarred && (
              <HugeiconsIcon
                icon={StarIcon}
                className="size-3.5 shrink-0 self-center fill-current text-star"
                aria-label="Starred"
              />
            )}
            <time
              dateTime={email.receivedAt}
              className="shrink-0 text-[0.8125rem] text-muted-foreground tabular-nums"
            >
              {shortDate(email.receivedAt, timeZone)}
            </time>
          </span>

          <span className="mt-0.5 flex items-center gap-2 text-[0.9375rem]">
            <span
              className={cn(
                'flex-1 truncate',
                isRead ? 'text-foreground/85' : 'font-semibold',
              )}
            >
              {subjectOf(email)}
            </span>
            {email.hasAttachment && (
              <HugeiconsIcon
                icon={Attachment01Icon}
                strokeWidth={1.75}
                className="size-4 shrink-0 text-muted-foreground"
                aria-label="Has attachments"
              />
            )}
          </span>

          <span className="mt-0.5 flex gap-3 text-sm text-muted-foreground">
            <span className="flex-1 truncate">{email.preview}</span>
            {search.q && folders[0] && (
              <span className="shrink-0">in {folders[0].name}</span>
            )}
          </span>
        </Link>

        <div
          className={cn(
            'absolute top-1 hidden rounded-lg bg-(--row) pl-1 group-focus-within/row:flex group-hover/row:flex pointer-coarse:hidden!',
            isOpen ? 'right-4' : 'right-1.5',
          )}
        >
          <IconButton
            size="icon-sm"
            icon={StarIcon}
            label={isStarred ? 'Remove star' : 'Add star'}
            onClick={() => mailbox.setStarred(email, !isStarred)}
            iconClassName={cn('size-4', isStarred && 'fill-current text-star')}
          />
          <IconButton
            size="icon-sm"
            icon={isRead ? Mail01Icon : MailOpen01Icon}
            label={isRead ? 'Mark as unread' : 'Mark as read'}
            onClick={() => mailbox.setRead(email, !isRead)}
            iconClassName="size-4"
          />
          {!folders.some((m) => m.role === 'archive') && (
            <IconButton
              size="icon-sm"
              icon={Archive03Icon}
              label="Archive"
              onClick={() => mailbox.archive(email)}
              iconClassName="size-4"
            />
          )}
          <IconButton
            size="icon-sm"
            icon={Delete02Icon}
            label={inTrash ? 'Delete for good' : 'Delete'}
            onClick={() => mailbox.remove(email)}
            iconClassName="size-4"
          />
        </div>
      </div>
    </li>
  )
}
