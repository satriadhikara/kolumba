import { useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

interface ErrorViewProps {
  error: unknown
  reset?: () => void
}

export function ErrorView({ error, reset }: ErrorViewProps) {
  const router = useRouter()

  const handleRetry = () => {
    reset?.()
    router.invalidate()
  }

  const reason = error instanceof Error ? error.message : ''

  return (
    <div role="alert" className="h-full max-w-xl px-5 pt-20 md:px-6 lg:px-9">
      <h1 className="text-2xl leading-tight font-semibold">
        This page did not load
      </h1>
      <p className="mt-2 text-[0.9375rem] wrap-anywhere text-muted-foreground">
        {reason
          ? `The server answered: ${reason}`
          : 'The cause is unknown. Loading it again often helps.'}
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button size="lg" onClick={handleRetry}>
          Load again
        </Button>
        <Button
          variant="ghost"
          size="lg"
          onClick={() =>
            router.navigate({
              to: '/mail/$mailboxId',
              params: { mailboxId: 'inbox' },
            })
          }
        >
          Go to inbox
        </Button>
      </div>
    </div>
  )
}
