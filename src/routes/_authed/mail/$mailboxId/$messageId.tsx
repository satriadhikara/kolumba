import { createFileRoute } from '@tanstack/react-router'
import { getEmailFn } from '@/server/jmap'
import { MessageView } from '@/components/mail/message-view'
import { MessagePending } from '@/components/mail/pending'
import { ErrorView } from '@/components/error-view'
import type { ReplyMode } from '@/components/mail/mailbox-context'
import type { ErrorComponentProps } from '@tanstack/react-router'

const replyModes: ReadonlyArray<unknown> = ['reply', 'all', 'forward']

export const Route = createFileRoute('/_authed/mail/$mailboxId/$messageId')({
  // In the address, so Back closes the reply
  validateSearch: (search: Record<string, unknown>): { reply?: ReplyMode } => ({
    reply: replyModes.includes(search.reply)
      ? (search.reply as ReplyMode)
      : undefined,
  }),
  loader: async ({ params }) => {
    const email = await getEmailFn({ data: { emailId: params.messageId } })
    if (!email) {
      throw new Error('this message no longer exists')
    }
    return { email }
  },
  pendingComponent: MessagePending,
  errorComponent: MessageError,
  component: MessageRoute,
})

function MessageRoute() {
  const { email } = Route.useLoaderData()
  const { reply } = Route.useSearch()

  return <MessageView email={email} reply={reply} />
}

function MessageError({ error, reset }: ErrorComponentProps) {
  return <ErrorView error={error} reset={reset} />
}
