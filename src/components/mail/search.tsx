import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { IconButton } from '@/components/ui/icon-button'
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts'

interface SearchProps {
  mailboxId: string
  /** The search on screen, if there is one */
  query: string | undefined
}

/** The query lives in the address, so results survive a reload and Back */
export function Search({ mailboxId, query = '' }: SearchProps) {
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(query)

  useEffect(() => setText(query), [query])
  useKeyboardShortcuts({ '/': () => input.current?.select() })

  const search = (q: string) =>
    navigate({
      to: '/mail/$mailboxId',
      params: { mailboxId },
      search: { q: q.trim() || undefined },
    })

  const clear = () => {
    setText('')
    if (query) search('')
    input.current?.focus()
  }

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        search(text)
      }}
      className="relative"
    >
      <HugeiconsIcon
        icon={Search01Icon}
        strokeWidth={1.75}
        className="pointer-events-none absolute top-1/2 left-3 size-[1.125rem] -translate-y-1/2 text-muted-foreground"
      />
      <input
        ref={input}
        type="text"
        enterKeyHint="search"
        aria-label="Search all folders"
        placeholder="Search all folders"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          if (text) clear()
          else event.currentTarget.blur()
        }}
        className="h-10 w-full rounded-lg bg-foreground/7 pr-10 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring md:text-[0.9375rem] pointer-coarse:h-11"
      />
      {text && (
        <IconButton
          icon={Cancel01Icon}
          label="Clear search"
          onClick={clear}
          className="absolute top-1/2 right-0.5 -translate-y-1/2 pointer-coarse:right-0"
          iconClassName="size-4"
        />
      )}
    </form>
  )
}
