import { SHORTCUTS } from '@/hooks/use-keyboard-shortcuts'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'

export function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-input px-1.5 font-sans text-sm leading-none">
      {children}
    </kbd>
  )
}

interface ShortcutsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <div className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {SHORTCUTS.map(({ group, keys }) => (
            <section key={group}>
              <h3 className="mb-2 text-sm text-muted-foreground">{group}</h3>
              <dl className="space-y-1.5">
                {keys.map(({ key, description }) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-4 text-[0.9375rem]"
                  >
                    <dt>{description}</dt>
                    <dd>
                      <Key>{key}</Key>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <div className="mt-6 flex justify-end">
          <DialogClose render={<Button variant="outline" size="lg" />}>
            Close
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}
