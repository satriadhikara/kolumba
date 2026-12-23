import { useEffect, useRef } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Archive03Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowUp01Icon,
  Attachment01Icon,
  Delete02Icon,
  FolderInputIcon,
  LinkBackwardIcon,
  LinkForwardIcon,
  Mail01Icon,
  MailOpen01Icon,
  MailReplyAll01Icon,
  MoreHorizontalIcon,
  StarIcon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { IconButton } from '@/components/ui/icon-button'
import {
  displayName,
  fileSize,
  fullDate,
  subjectOf,
  useTimeZone,
} from '@/lib/mail-format'
import { cn } from '@/lib/utils'
import { mailboxIcon, sortMailboxes } from './mailbox-list'
import { useMailbox } from './mailbox-context'
import { MessageBody } from './message-body'
import { InlineReply } from './inline-reply'
import type { IconSvgElement } from '@hugeicons/react'
import type { ReplyMode } from './mailbox-context'
import type { Email, EmailAddress } from '@/lib/jmap/types'

const people = (addresses: Array<EmailAddress> | null) =>
  addresses?.map(displayName).join(', ')

interface MessageViewProps {
  email: Email
  reply: ReplyMode | undefined
}

export function MessageView({ email, reply }: MessageViewProps) {
  const mailbox = useMailbox()
  const timeZone = useTimeZone()
  const scroller = useRef<HTMLDivElement>(null)

  // Opening a message reads it. Only on opening, so "mark as unread" sticks.
  const { isRead, setRead } = mailbox
  const marked = useRef<string>(undefined)
  useEffect(() => {
    if (marked.current === email.id) return
    marked.current = email.id
    scroller.current?.scrollTo(0, 0)
    if (!isRead(email)) void setRead(email, true)
  }, [email, isRead, setRead])

  const isDraft = email.keywords['$draft'] === true
  const canReply = !isDraft && !mailbox.isInTrash(email)
  const sender = email.from?.[0]
  const attachments = email.attachments ?? []
  const everyone = [...(email.to ?? []), ...(email.cc ?? [])]

  return (
    <article className="@container flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-1 px-2 md:px-6 lg:px-9">
        <IconButton
          icon={ArrowLeft01Icon}
          label="Back to the list"
          shortcut="Esc"
          onClick={mailbox.close}
          className="md:hidden"
        />
        <div className="flex items-center gap-1 max-md:hidden">
          {canReply && (
            <>
              <Button
                onClick={() => mailbox.open(email.id, 'reply')}
                title="Reply (r)"
                className="mr-1 h-9 gap-2 px-3 text-[0.9375rem] pointer-coarse:h-11"
              >
                <HugeiconsIcon
                  icon={LinkBackwardIcon}
                  strokeWidth={1.75}
                  className="size-[1.125rem]"
                />
                Reply
              </Button>
              {everyone.length > 1 && (
                <ReplyTool
                  icon={MailReplyAll01Icon}
                  label="Reply to all"
                  shortcut="a"
                  onClick={() => mailbox.open(email.id, 'all')}
                />
              )}
              <ReplyTool
                icon={LinkForwardIcon}
                label="Forward"
                shortcut="f"
                onClick={() => mailbox.open(email.id, 'forward')}
              />
              <span className="hidden w-3 @[36rem]:block" />
            </>
          )}
          <FilingTools email={email} />
          <FlagTools email={email} />
          <MoreMenu
            email={email}
            canReply={canReply}
            hasOthers={everyone.length > 1}
            className="@[36rem]:hidden"
          />
        </div>
        <Position id={email.id} />
      </div>

      <div ref={scroller} className="flex-1 overflow-y-auto">
        <div className="max-w-[46rem] px-5 pt-4 pb-16 md:px-6 lg:px-9">
          <h1 className="text-[1.625rem] leading-[1.2] font-semibold text-balance wrap-anywhere lg:text-[1.875rem]">
            {subjectOf(email)}
          </h1>

          <header className="mt-5 mb-8 text-[0.9375rem]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5">
              <p className="min-w-0 wrap-anywhere">
                <span className="font-semibold">{displayName(sender)}</span>
                {sender?.name && (
                  <span className="ml-2 text-muted-foreground">
                    {sender.email}
                  </span>
                )}
              </p>
              <time
                dateTime={email.receivedAt}
                className="text-muted-foreground"
              >
                {fullDate(email.receivedAt, timeZone)}
              </time>
            </div>
            {everyone.length > 0 && (
              <p className="mt-0.5 text-muted-foreground wrap-anywhere">
                To {people(email.to) || 'undisclosed recipients'}
                {email.cc?.length ? `, copy to ${people(email.cc)}` : ''}
              </p>
            )}
          </header>

          <MessageBody email={email} />

          {attachments.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-2 text-[0.9375rem] font-semibold">
                {attachments.length === 1
                  ? '1 attachment'
                  : `${attachments.length} attachments`}
              </h2>
              <ul className="space-y-1.5">
                {attachments.map((file, index) => (
                  <li
                    key={file.blobId ?? index}
                    className="flex items-baseline gap-2.5 text-[0.9375rem]"
                  >
                    <HugeiconsIcon
                      icon={Attachment01Icon}
                      strokeWidth={1.75}
                      className="size-4 shrink-0 self-center text-muted-foreground"
                    />
                    <span className="min-w-0 wrap-anywhere">
                      {file.name || `Attachment ${index + 1}`}
                    </span>
                    {file.size !== undefined && file.size > 0 && (
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        {fileSize(file.size)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {reply && canReply && (
            <InlineReply
              key={`${email.id}:${reply}`}
              email={email}
              mode={reply}
              onClose={() => mailbox.open(email.id)}
            />
          )}
        </div>
      </div>

      {!reply && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 bg-background px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
          {canReply && (
            <Button
              onClick={() => mailbox.open(email.id, 'reply')}
              className="h-11 gap-2 px-4 text-base"
            >
              <HugeiconsIcon
                icon={LinkBackwardIcon}
                strokeWidth={1.75}
                className="size-5"
              />
              Reply
            </Button>
          )}
          <div className="ml-auto flex">
            <FilingTools email={email} />
            <MoreMenu
              email={email}
              canReply={canReply}
              hasOthers={everyone.length > 1}
            />
          </div>
        </div>
      )}
    </article>
  )
}

/** Spelled out while the pane has room, an icon when it does not */
function ReplyTool({
  icon,
  label,
  shortcut,
  onClick,
}: {
  icon: IconSvgElement
  label: string
  shortcut: string
  onClick: () => void
}) {
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      aria-label={label}
      title={`${label} (${shortcut})`}
      className="hidden h-9 gap-2 px-[0.5625rem] text-[0.9375rem] pointer-coarse:h-11 pointer-coarse:px-3 @[36rem]:inline-flex @[46rem]:px-2.5"
    >
      <HugeiconsIcon
        icon={icon}
        strokeWidth={1.75}
        className="size-[1.125rem]"
      />
      <span className="hidden @[46rem]:inline">{label}</span>
    </Button>
  )
}

/** Where this message sits in the list, and the way to its neighbours */
function Position({ id }: { id: string }) {
  const { emails, total, step } = useMailbox()
  const index = emails.findIndex((e) => e.id === id)
  if (index < 0) return null

  return (
    <div className="ml-auto flex items-center">
      <span className="mr-2 text-sm whitespace-nowrap text-muted-foreground tabular-nums max-xl:hidden max-md:inline @max-[16rem]:hidden">
        {index + 1} of {total}
      </span>
      <IconButton
        icon={ArrowUp01Icon}
        label="Previous message"
        shortcut="k"
        disabled={index === 0}
        onClick={() => step(-1)}
      />
      <IconButton
        icon={ArrowDown01Icon}
        label="Next message"
        shortcut="j"
        disabled={index === emails.length - 1}
        onClick={() => step(1)}
      />
    </div>
  )
}

function FilingTools({ email }: { email: Email }) {
  const { mailboxes, archive, move, remove, isInTrash } = useMailbox()
  const { standard, own } = sortMailboxes(mailboxes)
  // Mail is not moved into Sent or Drafts by hand
  const targets = [...standard, ...own].filter(
    (m) =>
      !email.mailboxIds[m.id] &&
      m.role !== 'sent' &&
      m.role !== 'drafts' &&
      m.role !== 'trash',
  )
  const isArchived = mailboxes.some(
    (m) => m.role === 'archive' && email.mailboxIds[m.id],
  )

  return (
    <>
      {!isArchived && (
        <IconButton
          icon={Archive03Icon}
          label="Archive"
          shortcut="e"
          onClick={() => archive(email)}
        />
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<IconButton icon={FolderInputIcon} label="Move to folder" />}
        />
        <DropdownMenuContent className="w-56">
          {targets.map((target) => (
            <DropdownMenuItem
              key={target.id}
              onClick={() => move(email, target)}
            >
              <HugeiconsIcon icon={mailboxIcon(target)} strokeWidth={1.75} />
              <span className="truncate">{target.name}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <IconButton
        icon={Delete02Icon}
        label={isInTrash(email) ? 'Delete for good' : 'Delete'}
        shortcut="#"
        onClick={() => remove(email)}
      />
    </>
  )
}

function FlagTools({ email }: { email: Email }) {
  const { isRead, isStarred, setRead, setStarred } = useMailbox()
  const read = isRead(email)
  const starred = isStarred(email)

  return (
    <div className="ml-3 hidden items-center gap-1 @[36rem]:flex">
      <IconButton
        icon={StarIcon}
        label={starred ? 'Remove star' : 'Add star'}
        shortcut="s"
        aria-pressed={starred}
        onClick={() => setStarred(email, !starred)}
        iconClassName={cn(starred && 'fill-current text-star')}
      />
      <IconButton
        icon={read ? Mail01Icon : MailOpen01Icon}
        label={read ? 'Mark as unread' : 'Mark as read'}
        shortcut="u"
        onClick={() => setRead(email, !read)}
      />
    </div>
  )
}

/** The tools a narrow pane has no room for */
function MoreMenu({
  email,
  canReply,
  hasOthers,
  className,
}: {
  email: Email
  canReply: boolean
  hasOthers: boolean
  className?: string
}) {
  const { open, isRead, isStarred, setRead, setStarred } = useMailbox()
  const read = isRead(email)
  const starred = isStarred(email)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <IconButton
            icon={MoreHorizontalIcon}
            label="More actions"
            className={className}
          />
        }
      />
      <DropdownMenuContent align="end" className="w-56">
        {canReply && hasOthers && (
          <DropdownMenuItem onClick={() => open(email.id, 'all')}>
            <HugeiconsIcon icon={MailReplyAll01Icon} strokeWidth={1.75} />
            Reply to all
          </DropdownMenuItem>
        )}
        {canReply && (
          <DropdownMenuItem onClick={() => open(email.id, 'forward')}>
            <HugeiconsIcon icon={LinkForwardIcon} strokeWidth={1.75} />
            Forward
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => setStarred(email, !starred)}>
          <HugeiconsIcon
            icon={StarIcon}
            strokeWidth={1.75}
            className={cn(starred && 'fill-current text-star')}
          />
          {starred ? 'Remove star' : 'Add star'}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setRead(email, !read)}>
          <HugeiconsIcon
            icon={read ? Mail01Icon : MailOpen01Icon}
            strokeWidth={1.75}
          />
          {read ? 'Mark as unread' : 'Mark as read'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
