import { createFileRoute } from '@tanstack/react-router'
import { useMailbox } from '@/components/mail/mailbox-context'
import { mailboxParam } from '@/components/mail/mailbox-list'
import { Key } from '@/components/mail/shortcuts-dialog'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/_authed/mail/$mailboxId/')({
  component: NoMessageOpen,
})

function NoMessageOpen() {
  const { mailboxId } = Route.useParams()
  const { q } = Route.useSearch()
  const { mailboxes, emails, isRead, open } = useMailbox()
  if (emails.length === 0) return null

  const mailbox = mailboxes.find((m) => mailboxParam(m) === mailboxId)
  const isOutgoing = mailbox?.role === 'sent' || mailbox?.role === 'drafts'
  const unread = emails.filter((email) => !isRead(email))
  const newest = unread[0]
  // The list may hold only part of the folder; the server knows the rest
  const count = q ? unread.length : (mailbox?.unreadEmails ?? unread.length)

  return (
    <div className="flex h-full flex-col px-6 pt-[4.75rem] pb-6 lg:px-9">
      <p className="text-[1.625rem] leading-[1.2] font-semibold lg:text-[1.875rem]">
        {isOutgoing || (q && count === 0)
          ? 'Choose a message to read'
          : count === 0
            ? 'Everything here is read'
            : count === 1
              ? '1 unread message'
              : `${count} unread messages`}
      </p>
      {newest && (
        <Button
          size="lg"
          className="mt-5 self-start"
          onClick={() => open(newest.id)}
        >
          Open the newest
        </Button>
      )}
      <p className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[0.9375rem] text-muted-foreground pointer-coarse:hidden">
        <Key>j</Key> and <Key>k</Key> step through messages.
        <Key>?</Key> shows all shortcuts.
      </p>
    </div>
  )
}
