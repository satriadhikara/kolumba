import { HugeiconsIcon } from '@hugeicons/react'
import type { IconSvgElement } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface IconButtonProps extends React.ComponentProps<typeof Button> {
  icon: IconSvgElement
  /** Names the button for screen readers and shows on hover */
  label: string
  /** Keyboard shortcut, added to the hover text */
  shortcut?: string
  iconClassName?: string
}

/** An icon-only button that always has a name. Grows to 44px on touch. */
export function IconButton({
  icon,
  label,
  shortcut,
  className,
  iconClassName,
  ...props
}: IconButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={shortcut ? `${label} (${shortcut})` : label}
      className={cn('pointer-coarse:size-11', className)}
      {...props}
    >
      <HugeiconsIcon
        icon={icon}
        strokeWidth={1.75}
        className={cn('size-[1.125rem]', iconClassName)}
      />
    </Button>
  )
}
