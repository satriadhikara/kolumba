import { Skeleton } from '@/components/ui/skeleton'

const rows = Array.from({ length: 8 }, (_, index) => index)

/** Holds the place of the folder rail, at the width it will have */
export function RailPending() {
  return (
    <div className="hidden w-60 shrink-0 bg-sidebar px-3 pt-20 xl:block">
      <Skeleton className="mb-4 h-10 w-full" />
      {rows.slice(0, 6).map((row) => (
        <Skeleton key={row} className="my-5 ml-3 h-4 w-28" />
      ))}
    </div>
  )
}

export function ListPending() {
  return (
    <div
      aria-label="Loading messages"
      role="status"
      className="w-full shrink-0 px-7 pt-6 md:w-80 lg:w-96"
    >
      <Skeleton className="mb-6 h-6 w-28" />
      <Skeleton className="mb-8 h-10 w-full" />
      {rows.map((row) => (
        <div key={row} className="mb-6 space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-3.5 w-4/5" />
        </div>
      ))}
    </div>
  )
}

export function MessagePending() {
  return (
    <div
      aria-label="Loading message"
      role="status"
      className="max-w-[46rem] px-5 pt-20 md:px-6 lg:px-9"
    >
      <Skeleton className="mb-6 h-8 w-3/4" />
      <Skeleton className="mb-2 h-4 w-64" />
      <Skeleton className="mb-10 h-4 w-40" />
      <div className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  )
}

export function ComposePending() {
  return (
    <div
      aria-label="Loading"
      role="status"
      className="max-w-[52rem] flex-1 space-y-2 px-5 pt-20 md:px-6 lg:px-9"
    >
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="mt-4 h-72 w-full" />
    </div>
  )
}
