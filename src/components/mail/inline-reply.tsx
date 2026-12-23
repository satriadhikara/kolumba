import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getIdentitiesFn } from '@/server/jmap'
import { Compose } from './compose'
import type { ReplyMode } from './mailbox-context'
import type { Email, Identity } from '@/lib/jmap/types'

const composeMode = {
  reply: 'reply',
  all: 'replyAll',
  forward: 'forward',
} as const

interface InlineReplyProps {
  email: Email
  mode: ReplyMode
  onClose: () => void
}

/** The reply opens under the message, so what you answer stays in view */
export function InlineReply({ email, mode, onClose }: InlineReplyProps) {
  const panel = useRef<HTMLDivElement>(null)
  const [identities, setIdentities] = useState<Array<Identity> | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    setFailed(false)
    getIdentitiesFn().then(setIdentities, () => setFailed(true))
  }, [])

  useEffect(load, [load])

  // The panel opens below long messages; bring it up once it has its height
  useEffect(() => {
    if (identities) panel.current?.scrollIntoView({ block: 'nearest' })
  }, [identities])

  return (
    <div
      ref={panel}
      className="mt-10 scroll-my-4 rounded-xl bg-background max-md:-mx-2"
    >
      {failed ? (
        <div className="p-5">
          <p className="mb-3">Your sending addresses did not load.</p>
          <div className="flex gap-2">
            <Button size="lg" onClick={load}>
              Load addresses again
            </Button>
            <Button size="lg" variant="ghost" onClick={onClose}>
              Close reply
            </Button>
          </div>
        </div>
      ) : identities ? (
        <Compose
          layout="inline"
          identities={identities}
          originalEmail={email}
          mode={composeMode[mode]}
          onClose={onClose}
        />
      ) : (
        <div className="space-y-4 p-5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}
    </div>
  )
}
