import { Link } from '@tanstack/react-router'
import { buttonVariants } from '@/components/ui/button'
import { dateGroup, useTimeZone } from '@/lib/mail-format'
import { cn } from '@/lib/utils'
import { useMailbox } from './mailbox-context'
import { MessageListItem } from './message-list-item'
import type { EmailListItem } from '@/lib/jmap/types'

export const PAGE_SIZE = 50

interface MessageListProps {
  mailboxId: string
  mailboxName: string
  search: { q?: string; show?: number }
}

function groupByDate(emails: Array<EmailListItem>, timeZone?: string) {
  const groups: Array<{ name: string; emails: Array<EmailListItem> }> = []
  for (const email of emails) {
    const name = dateGroup(email.receivedAt, timeZone)
    const last = groups.at(-1)
    if (last?.name === name) last.emails.push(email)
    else groups.push({ name, emails: [email] })
  }
  return groups
}

export function MessageList({
  mailboxId,
  mailboxName,
  search,
}: MessageListProps) {
  const { emails, total, isLeaving } = useMailbox()
  const timeZone = useTimeZone()

  if (emails.length === 0) {
    return (
      <div className="flex-1 px-7 pt-6">
        <p className="text-lg font-semibold">
          {search.q ? 'No messages found' : `${mailboxName} is empty`}
        </p>
        {search.q && (
          <p className="mt-1 text-[0.9375rem] text-muted-foreground">
            Nothing in any folder matches “{search.q}”. Try a name, an address
            or one word from the subject.
          </p>
        )}
      </div>
    )
  }

  const remaining = total - emails.length

  return (
    <div className="scrollbar-start flex-1 overflow-y-auto">
      <div className="pb-6 pl-3">
        {groupByDate(emails, timeZone).map((group) => (
          <section
            key={group.emails[0]?.id}
            hidden={group.emails.every((e) => isLeaving(e.id))}
          >
            <h2 className="pt-4 pb-1.5 pl-7 text-sm text-muted-foreground">
              {group.name}
            </h2>
            <ul>
              {group.emails.map((email) => (
                <MessageListItem
                  key={email.id}
                  email={email}
                  mailboxId={mailboxId}
                  search={search}
                />
              ))}
            </ul>
          </section>
        ))}

        {remaining > 0 && (
          <Link
            to="."
            search={(prev) => ({
              ...prev,
              show: (search.show ?? PAGE_SIZE) + PAGE_SIZE,
            })}
            resetScroll={false}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'mt-4 ml-7',
            )}
          >
            Show {Math.min(remaining, PAGE_SIZE)} older messages
          </Link>
        )}
      </div>
    </div>
  )
}
