import { Link, useNavigate } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  KeyboardIcon,
  Logout01Icon,
  Moon02Icon,
  QuillWrite01Icon,
  Sun03Icon,
  UnfoldMoreIcon,
} from '@hugeicons/core-free-icons'
import { toast } from 'sonner'
import { MailboxList } from './mailbox-list'
import type { Mailbox } from '@/lib/jmap/types'
import { logoutFn } from '@/server/auth'
import { setTheme, useTheme } from '@/hooks/use-theme'
import { Brand } from '@/components/brand'
import { buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

interface FolderPaneProps {
  mailboxes: Array<Mailbox>
  username: string
  placement: 'rail' | 'drawer'
  onNavigate?: () => void
  onShowShortcuts: () => void
}

/** Brand, new message, folders and account. A column or a drawer. */
export function FolderPane({
  mailboxes,
  username,
  placement,
  onNavigate,
  onShowShortcuts,
}: FolderPaneProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-6">
        <Link
          to="/mail/$mailboxId"
          params={{ mailboxId: 'inbox' }}
          onClick={onNavigate}
          aria-label="Kolumba, go to inbox"
          className="rounded-md"
        >
          <Brand />
        </Link>
      </div>

      <div className="px-3 pt-1 pb-3">
        <Link
          to="/mail/compose"
          onClick={onNavigate}
          className={cn(
            buttonVariants({ size: 'lg' }),
            'w-full justify-start gap-3 px-3 has-data-[icon=inline-start]:pl-3',
          )}
        >
          <HugeiconsIcon
            icon={QuillWrite01Icon}
            strokeWidth={1.75}
            data-icon="inline-start"
            className="size-[1.125rem]"
          />
          New message
        </Link>
      </div>

      <MailboxList
        mailboxes={mailboxes}
        placement={placement}
        onNavigate={onNavigate}
      />

      <AccountMenu username={username} onShowShortcuts={onShowShortcuts} />
    </div>
  )
}

function AccountMenu({
  username,
  onShowShortcuts,
}: Pick<FolderPaneProps, 'username' | 'onShowShortcuts'>) {
  const theme = useTheme()
  const navigate = useNavigate()

  const signOut = async () => {
    try {
      await logoutFn()
      await navigate({ to: '/login' })
    } catch {
      toast.error('Could not sign out. Try again.')
    }
  }

  return (
    <div className="shrink-0 p-3">
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Account, ${username}`}
          className="flex h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm outline-offset-[-2px] hover:bg-sidebar-accent aria-expanded:bg-sidebar-accent"
        >
          <span className="flex-1 truncate" title={username}>
            {username}
          </span>
          <HugeiconsIcon
            icon={UnfoldMoreIcon}
            strokeWidth={1.75}
            className="size-4 shrink-0"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" className="min-w-52">
          <DropdownMenuItem
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            <HugeiconsIcon
              icon={theme === 'dark' ? Sun03Icon : Moon02Icon}
              strokeWidth={1.75}
            />
            {theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onShowShortcuts}>
            <HugeiconsIcon icon={KeyboardIcon} strokeWidth={1.75} />
            Keyboard shortcuts
          </DropdownMenuItem>
          <DropdownMenuItem onClick={signOut}>
            <HugeiconsIcon icon={Logout01Icon} strokeWidth={1.75} />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
