import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Menu01Icon } from '@hugeicons/core-free-icons'
import type { ErrorComponentProps } from '@tanstack/react-router'
import type { ComposeMode } from '@/components/mail/compose'
import type { Email } from '@/lib/jmap/types'
import { getEmailFn, getIdentitiesFn } from '@/server/jmap'
import { Compose } from '@/components/mail/compose'
import { ComposePending } from '@/components/mail/pending'
import { useShell } from '@/components/mail/shell-context'
import { IconButton } from '@/components/ui/icon-button'
import { ErrorView } from '@/components/error-view'

type ComposeSearch = {
  replyTo?: string
  replyAll?: boolean
  forward?: string
}

export const Route = createFileRoute('/_authed/mail/compose')({
  validateSearch: (search: Record<string, unknown>): ComposeSearch => ({
    replyTo: search.replyTo as string | undefined,
    replyAll:
      search.replyAll === true || search.replyAll === 'true' || undefined,
    forward: search.forward as string | undefined,
  }),

  loaderDeps: ({ search }: { search: ComposeSearch }) => search,

  loader: async ({ deps }: { deps: ComposeSearch }) => {
    const identities = await getIdentitiesFn()

    let originalEmail: Email | null = null

    if (deps.replyTo) {
      originalEmail = await getEmailFn({ data: { emailId: deps.replyTo } })
    } else if (deps.forward) {
      originalEmail = await getEmailFn({ data: { emailId: deps.forward } })
    }

    return {
      identities,
      originalEmail,
      mode: deps.replyTo
        ? deps.replyAll
          ? 'replyAll'
          : 'reply'
        : deps.forward
          ? 'forward'
          : 'new',
    }
  },
  pendingComponent: ComposeRoutePending,
  errorComponent: ComposeError,
  component: ComposeRoute,
})

function ComposeRoute() {
  const navigate = useNavigate()
  const { identities, originalEmail, mode } = Route.useLoaderData()
  const { openFolders } = useShell()

  return (
    <div className="relative min-w-0 flex-1 overflow-y-auto bg-card text-card-foreground">
      <IconButton
        icon={Menu01Icon}
        label="Show folders"
        onClick={openFolders}
        className="absolute top-3.5 left-3 pointer-coarse:top-2.5 xl:hidden"
      />
      <Compose
        key={`${mode}:${originalEmail?.id ?? ''}`}
        identities={identities}
        originalEmail={originalEmail}
        mode={mode as ComposeMode}
        onClose={() =>
          navigate({ to: '/mail/$mailboxId', params: { mailboxId: 'inbox' } })
        }
      />
    </div>
  )
}

function ComposeRoutePending() {
  return (
    <div className="flex-1 bg-card">
      <ComposePending />
    </div>
  )
}

function ComposeError({ error, reset }: ErrorComponentProps) {
  return (
    <div className="flex-1 bg-card">
      <ErrorView error={error} reset={reset} />
    </div>
  )
}
