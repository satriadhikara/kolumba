import {
  Link,
  Outlet,
  createFileRoute,
  useParams,
} from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { Menu01Icon, QuillWrite01Icon } from '@hugeicons/core-free-icons'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { getEmailsFn, getMailboxesFn, searchEmailsFn } from '@/server/jmap'
import { MailboxProvider, useMailbox } from '@/components/mail/mailbox-context'
import { MessageList, PAGE_SIZE } from '@/components/mail/message-list'
import { ListPending } from '@/components/mail/pending'
import { Search } from '@/components/mail/search'
import { useShell } from '@/components/mail/shell-context'
import { ErrorView } from '@/components/error-view'
import { buttonVariants } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts'
import { cn } from '@/lib/utils'

type MailboxSearch = {
  /** Search text; the list then shows matches from every folder */
  q?: string
  /** How many messages the list holds; grows with "Show older" */
  show?: number
}

export const Route = createFileRoute('/_authed/mail/$mailboxId')({
  validateSearch: (search: Record<string, unknown>): MailboxSearch => {
    const q = search.q === undefined ? '' : String(search.q).trim()
    const show = Number(search.show)
    return {
      q: q || undefined,
      show: Number.isInteger(show) && show > PAGE_SIZE ? show : undefined,
    }
  },
  loaderDeps: ({ search: { q, show } }) => ({ q, show }),
  loader: async ({ params, deps: { q, show } }) => {
    const mailboxes = await getMailboxesFn()
    const mailbox = mailboxes.find((m) =>
      params.mailboxId === 'inbox'
        ? m.role === 'inbox'
        : m.id === params.mailboxId,
    )
    const mailboxId = mailbox?.id ?? params.mailboxId
    const limit = show ?? PAGE_SIZE

    const { emails, total } = q
      ? await searchEmailsFn({ data: { query: q, limit } })
      : await getEmailsFn({ data: { mailboxId, limit } })

    return { mailboxes, mailbox, mailboxId, emails, total }
  },
  pendingComponent: MailboxPending,
  errorComponent: MailboxError,
  component: MailboxRoute,
})

function MailboxRoute() {
  const data = Route.useLoaderData()
  const params = Route.useParams()
  const search = Route.useSearch()
  const { messageId } = useParams({ strict: false })

  return (
    <MailboxProvider
      mailboxId={params.mailboxId}
      currentMailboxId={data.mailboxId}
      search={search}
      mailboxes={data.mailboxes}
      emails={data.emails}
      total={data.total}
      openId={messageId}
    >
      <Shortcuts />
      {/* On a phone the list and the message are one screen each */}
      <section
        aria-label="Messages"
        className={cn(
          '@container w-full shrink-0 flex-col md:flex md:w-80 lg:w-96',
          messageId ? 'hidden' : 'flex',
        )}
      >
        <ListHeader
          name={data.mailbox?.name ?? 'Folder'}
          mailboxId={params.mailboxId}
          query={search.q}
        />
        <MessageList
          mailboxId={params.mailboxId}
          mailboxName={data.mailbox?.name ?? 'This folder'}
          search={search}
        />
      </section>
      <section
        aria-label="Open message"
        className={cn(
          'min-w-0 flex-1 bg-card text-card-foreground md:block',
          !messageId && 'hidden',
        )}
      >
        <Outlet />
      </section>
    </MailboxProvider>
  )
}

function ListHeader({
  name,
  mailboxId,
  query,
}: {
  name: string
  mailboxId: string
  query: string | undefined
}) {
  const { total } = useMailbox()
  const { openFolders } = useShell()
  const unit = query
    ? total === 1
      ? 'match'
      : 'matches'
    : total === 1
      ? 'message'
      : 'messages'

  return (
    <header className="shrink-0 pr-3 pb-1 pl-3">
      <div className="flex h-16 items-center gap-1">
        <IconButton
          icon={Menu01Icon}
          label="Show folders"
          onClick={openFolders}
          className="hover:bg-foreground/6 xl:hidden"
        />
        <h1 className="truncate text-[1.375rem] font-semibold max-xl:pl-1 xl:pl-7">
          {query ? 'Search' : name}
        </h1>
        <span className="ml-auto pr-4 text-sm whitespace-nowrap text-muted-foreground tabular-nums max-xl:pr-2 @max-[16rem]:hidden">
          {total} {unit}
        </span>
        <Link
          to="/mail/compose"
          aria-label="New message"
          title="New message (c)"
          className={cn(
            buttonVariants({ size: 'icon' }),
            'xl:hidden pointer-coarse:size-11',
          )}
        >
          <HugeiconsIcon
            icon={QuillWrite01Icon}
            strokeWidth={1.75}
            className="size-[1.125rem]"
          />
        </Link>
      </div>
      <Search mailboxId={mailboxId} query={query} />
    </header>
  )
}

/** Keys that act on the list or on the open message */
function Shortcuts() {
  const mailbox = useMailbox()
  const { emails, openId } = mailbox
  const openEmail = emails.find((email) => email.id === openId)
  const canReply =
    openEmail && !mailbox.isInTrash(openEmail) && !openEmail.keywords['$draft']

  useKeyboardShortcuts({
    j: () => mailbox.step(1),
    k: () => mailbox.step(-1),
    ...(openId && { Escape: mailbox.close }),
    ...(canReply && {
      r: () => mailbox.open(openEmail.id, 'reply'),
      a: () => mailbox.open(openEmail.id, 'all'),
      f: () => mailbox.open(openEmail.id, 'forward'),
    }),
    ...(openEmail && {
      e: () => mailbox.archive(openEmail),
      '#': () => mailbox.remove(openEmail),
      s: () => mailbox.setStarred(openEmail, !mailbox.isStarred(openEmail)),
      u: () => mailbox.setRead(openEmail, !mailbox.isRead(openEmail)),
    }),
  })

  return null
}

function MailboxPending() {
  return (
    <>
      <ListPending />
      <div className="hidden flex-1 bg-card md:block" />
    </>
  )
}

function MailboxError({ error, reset }: ErrorComponentProps) {
  return (
    <div className="flex-1 bg-card">
      <ErrorView error={error} reset={reset} />
    </div>
  )
}
