import { useMemo, useState } from 'react'
import { Outlet, createFileRoute, useNavigate } from '@tanstack/react-router'
import { getMailboxesFn } from '@/server/jmap'
import { FolderPane } from '@/components/mail/folder-pane'
import { ListPending, RailPending } from '@/components/mail/pending'
import { ShellContext } from '@/components/mail/shell-context'
import { ShortcutsDialog } from '@/components/mail/shortcuts-dialog'
import { ErrorView } from '@/components/error-view'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts'
import type { ErrorComponentProps } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/mail')({
  loader: async () => {
    const mailboxes = await getMailboxesFn()
    return { mailboxes }
  },
  pendingComponent: MailLayoutPending,
  errorComponent: MailLayoutError,
  component: MailLayout,
})

function MailLayout() {
  const { mailboxes } = Route.useLoaderData()
  const { session } = Route.useRouteContext()
  const navigate = useNavigate()
  const [showFolders, setShowFolders] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)

  useKeyboardShortcuts({
    c: () => navigate({ to: '/mail/compose' }),
    '?': () => setShowShortcuts(true),
  })

  const shell = useMemo(() => ({ openFolders: () => setShowFolders(true) }), [])

  const folderPane = {
    mailboxes,
    username: session.username,
  }

  return (
    <ShellContext.Provider value={shell}>
      <div className="flex h-dvh">
        <aside className="hidden w-60 shrink-0 bg-sidebar text-sidebar-foreground xl:block">
          <FolderPane
            {...folderPane}
            placement="rail"
            onShowShortcuts={() => setShowShortcuts(true)}
          />
        </aside>
        <main className="flex min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <Dialog open={showFolders} onOpenChange={setShowFolders}>
        <DialogContent side="left">
          <DialogTitle className="sr-only">Folders</DialogTitle>
          <FolderPane
            {...folderPane}
            placement="drawer"
            onNavigate={() => setShowFolders(false)}
            onShowShortcuts={() => {
              setShowFolders(false)
              setShowShortcuts(true)
            }}
          />
        </DialogContent>
      </Dialog>

      <ShortcutsDialog open={showShortcuts} onOpenChange={setShowShortcuts} />
    </ShellContext.Provider>
  )
}

function MailLayoutPending() {
  return (
    <div className="flex h-dvh">
      <RailPending />
      <ListPending />
      <div className="hidden flex-1 bg-card md:block" />
    </div>
  )
}

function MailLayoutError({ error, reset }: ErrorComponentProps) {
  return (
    <div className="h-dvh bg-card">
      <ErrorView error={error} reset={reset} />
    </div>
  )
}
