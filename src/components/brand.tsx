import { cn } from '@/lib/utils'

/** Three flight feathers of a folded wing. Kolumba is named after the dove. */
export function WingMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn('size-6 shrink-0', className)}
    >
      <path
        fill="currentColor"
        d="M10.5 3H31C31 8 27.5 11.25 22.5 11.25H2C2 6.5 5.5 3 10.5 3ZM2 13.75H25C25 18.5 21.7 21.5 17 21.5H4.2C2.8 19.3 2 16.7 2 13.75ZM6 24H18.5C18.5 27.6 16 29.75 12.75 29.25C10 28.6 7.6 26.6 6 24Z"
      />
    </svg>
  )
}

export function Brand({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-xl leading-none font-semibold',
        className,
      )}
    >
      <WingMark />
      Kolumba
    </span>
  )
}
