import { useId, useRef, useState } from 'react'
import { useBlocker, useRouter } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { SentIcon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'
import { RichTextEditor } from './rich-text-editor'
import type { Email, Identity } from '@/lib/jmap/types'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { displayName } from '@/lib/mail-format'
import { cn } from '@/lib/utils'
import { sendEmailFn } from '@/server/jmap'

export type ComposeMode = 'new' | 'reply' | 'replyAll' | 'forward'

interface ComposeProps {
  identities: Array<Identity>
  originalEmail: Email | null
  mode: ComposeMode
  /** `inline` sits under the message it answers; `page` fills the pane */
  layout?: 'page' | 'inline'
  onClose: () => void
}

interface Draft {
  to: string
  cc: string
  bcc: string
  subject: string
  body: string
}

function prefixed(prefix: 'Re' | 'Fwd', subject: string | null): string {
  const text = subject ?? ''
  return text.toLowerCase().startsWith(`${prefix.toLowerCase()}:`)
    ? text
    : `${prefix}: ${text}`
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function quote(email: Email): string {
  const partId = email.textBody?.[0]?.partId
  const text =
    (partId && email.bodyValues?.[partId]?.value) || email.preview || ''
  const date = new Date(email.receivedAt).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const from = email.from?.[0]?.email || 'Unknown'
  const lines = escapeHtml(text).replace(/\n/g, '<br>')

  return `<p></p><p></p><blockquote><p>On ${date}, ${escapeHtml(from)} wrote:</p><p>${lines}</p></blockquote>`
}

function startDraft(
  mode: ComposeMode,
  original: Email | null,
  identities: Array<Identity>,
): Draft {
  const empty: Draft = { to: '', cc: '', bcc: '', subject: '', body: '' }
  if (!original || mode === 'new') return empty

  const body = quote(original)
  if (mode === 'forward') {
    return { ...empty, subject: prefixed('Fwd', original.subject), body }
  }

  const mine = new Set(identities.map((i) => i.email.toLowerCase()))
  const isMine = (email: string) => mine.has(email.toLowerCase())
  const emails = (addresses: Email['to']) =>
    (addresses ?? []).map((address) => address.email)

  // Answering your own message continues it with the same people
  const sender = original.replyTo?.[0]?.email ?? original.from?.[0]?.email ?? ''
  const to = isMine(sender) ? emails(original.to) : [sender]
  const others =
    mode === 'replyAll'
      ? [...emails(original.to), ...emails(original.cc)].filter(
          (email) => !isMine(email) && !to.includes(email),
        )
      : []

  return {
    ...empty,
    to: to.join(', '),
    cc: [...new Set(others)].join(', '),
    subject: prefixed('Re', original.subject),
    body,
  }
}

function splitAddresses(input: string): Array<string> {
  return input
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean)
}

export function Compose({
  identities,
  originalEmail,
  mode,
  layout = 'page',
  onClose,
}: ComposeProps) {
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const [initial] = useState(() => startDraft(mode, originalEmail, identities))
  const [draft, setDraft] = useState(initial)
  const [identityId, setIdentityId] = useState(identities[0]?.id ?? '')
  const [showCopies, setShowCopies] = useState(initial.cc !== '')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const bodyEdited = useRef(false)
  const isDone = useRef(false)
  const isDirty = () =>
    !isDone.current &&
    (bodyEdited.current ||
      (['to', 'cc', 'bcc', 'subject'] as const).some(
        (field) => draft[field] !== initial[field],
      ))

  const blocker = useBlocker({
    shouldBlockFn: isDirty,
    enableBeforeUnload: isDirty,
    withResolver: true,
  })

  const set = (field: keyof Draft) => (value: string) =>
    setDraft((current) => ({ ...current, [field]: value }))

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (isSending) return
    setError(null)

    const to = splitAddresses(draft.to)
    const cc = splitAddresses(draft.cc)
    const bcc = splitAddresses(draft.bcc)
    if (to.length === 0) {
      setError('Add at least one address under To.')
      return
    }
    const wrong = [...to, ...cc, ...bcc].find((a) => !/^\S+@\S+$/.test(a))
    if (wrong) {
      setError(`“${wrong}” is not an email address. Correct it, then send.`)
      return
    }

    const isAnswer = mode === 'reply' || mode === 'replyAll'
    const toAddress = (email: string) => ({ email })
    setIsSending(true)
    try {
      await sendEmailFn({
        data: {
          identityId,
          to: to.map(toAddress),
          cc: cc.map(toAddress),
          bcc: bcc.map(toAddress),
          subject: draft.subject,
          htmlBody: draft.body,
          inReplyTo: isAnswer ? originalEmail?.messageId?.[0] : undefined,
          references: isAnswer
            ? (originalEmail?.references ??
              originalEmail?.messageId ??
              undefined)
            : undefined,
        },
      })
      isDone.current = true
      toast('Message sent')
      onClose()
      void router.invalidate()
    } catch (err) {
      const reason = err instanceof Error && err.message
      setError(
        reason
          ? `The message was not sent: ${reason}. Your text is still here.`
          : 'The message was not sent. Your text is still here.',
      )
    } finally {
      setIsSending(false)
    }
  }

  const isInline = layout === 'inline'
  const title = {
    new: 'New message',
    reply: `Reply to ${displayName(originalEmail?.from?.[0])}`,
    replyAll: 'Reply to all',
    forward: 'Forward message',
  }[mode]

  return (
    <>
      <form
        ref={form}
        onSubmit={handleSubmit}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault()
            form.current?.requestSubmit()
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            onClose()
          }
        }}
        className={cn(
          'flex min-h-0 flex-col',
          isInline ? 'p-4 md:p-5' : 'h-full max-w-[52rem] px-5 md:px-6 lg:px-9',
        )}
      >
        <h1
          className={cn(
            'font-semibold wrap-anywhere',
            isInline
              ? 'mb-3 text-lg'
              : 'flex h-16 shrink-0 items-center text-[1.375rem] max-xl:pl-12',
          )}
        >
          {title}
        </h1>

        <div className="shrink-0 space-y-1.5">
          {identities.length > 1 && (
            <Field label="From">
              {(id) => (
                <select
                  id={id}
                  value={identityId}
                  onChange={(event) => setIdentityId(event.target.value)}
                  className={fieldClass(isInline)}
                >
                  {identities.map((identity) => (
                    <option key={identity.id} value={identity.id}>
                      {identity.name
                        ? `${identity.name} <${identity.email}>`
                        : identity.email}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          )}

          <Field label="To">
            {(id) => (
              <div className="relative">
                <input
                  id={id}
                  type="text"
                  inputMode="email"
                  autoComplete="off"
                  autoFocus={mode === 'new' || mode === 'forward'}
                  value={draft.to}
                  onChange={(event) => set('to')(event.target.value)}
                  className={cn(fieldClass(isInline), !showCopies && 'pr-22')}
                />
                {!showCopies && (
                  <button
                    type="button"
                    onClick={() => setShowCopies(true)}
                    className="absolute inset-y-1 right-1 rounded-md px-3 text-sm text-muted-foreground hover:bg-foreground/6 hover:text-foreground"
                  >
                    Cc, Bcc
                  </button>
                )}
              </div>
            )}
          </Field>

          {showCopies && (
            <>
              <Field label="Cc">
                {(id) => (
                  <input
                    id={id}
                    type="text"
                    inputMode="email"
                    autoComplete="off"
                    autoFocus={initial.cc === ''}
                    value={draft.cc}
                    onChange={(event) => set('cc')(event.target.value)}
                    className={fieldClass(isInline)}
                  />
                )}
              </Field>
              <Field label="Bcc">
                {(id) => (
                  <input
                    id={id}
                    type="text"
                    inputMode="email"
                    autoComplete="off"
                    value={draft.bcc}
                    onChange={(event) => set('bcc')(event.target.value)}
                    className={fieldClass(isInline)}
                  />
                )}
              </Field>
            </>
          )}

          <Field label="Subject">
            {(id) => (
              <input
                id={id}
                type="text"
                value={draft.subject}
                onChange={(event) => set('subject')(event.target.value)}
                className={fieldClass(isInline)}
              />
            )}
          </Field>
        </div>

        <RichTextEditor
          initialValue={initial.body}
          onChange={(html) => {
            bodyEdited.current = true
            set('body')(html)
          }}
          autoFocus={mode === 'reply' || mode === 'replyAll'}
          className={cn(isInline ? 'mt-3' : 'mt-3 flex-1')}
          contentClassName={
            isInline
              ? 'min-h-40 max-h-[50vh] bg-card'
              : 'min-h-40 rounded-none px-0 py-2 focus-within:ring-0'
          }
          status={
            error && (
              <p
                role="alert"
                className="px-1 text-[0.9375rem] text-destructive"
              >
                {error}
              </p>
            )
          }
          actions={
            <>
              <Button type="submit" size="lg" disabled={isSending}>
                <HugeiconsIcon
                  icon={SentIcon}
                  strokeWidth={1.75}
                  data-icon="inline-start"
                  className="size-[1.125rem]"
                />
                {isSending ? 'Sending' : 'Send'}
              </Button>
              <Button type="button" variant="ghost" size="lg" onClick={onClose}>
                Discard
              </Button>
            </>
          }
        />
      </form>
      <ConfirmDialog
        open={blocker.status === 'blocked'}
        onOpenChange={(open) => {
          if (!open) blocker.reset?.()
        }}
        title="Discard this message?"
        description="You have not sent it, and no draft is saved."
        confirmText="Discard message"
        cancelText="Keep writing"
        variant="destructive"
        onConfirm={() => {
          isDone.current = true
          blocker.proceed?.()
        }}
      />
    </>
  )
}

function fieldClass(isInline: boolean) {
  return cn(
    'h-10 w-full rounded-lg px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-[0.9375rem] pointer-coarse:h-11',
    isInline ? 'bg-card' : 'bg-background',
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: (id: string) => React.ReactNode
}) {
  const id = useId()
  return (
    <div className="grid grid-cols-[4.25rem_minmax(0,1fr)] items-center">
      <label htmlFor={id} className="text-[0.9375rem] text-muted-foreground">
        {label}
      </label>
      {children(id)}
    </div>
  )
}
