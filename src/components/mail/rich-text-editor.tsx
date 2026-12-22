import { useEffect, useState } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Typography from '@tiptap/extension-typography'
import {
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  Link01Icon,
  QuoteDownIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon,
} from '@hugeicons/core-free-icons'
import type { Editor } from '@tiptap/react'
import type { IconSvgElement } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface RichTextEditorProps {
  /** The text to start from; the editor owns it afterwards */
  initialValue: string
  onChange: (html: string) => void
  placeholder?: string
  autoFocus?: boolean
  /** Buttons at the start of the bar under the text, such as Send */
  actions?: React.ReactNode
  /** Shown between the text and the bar */
  status?: React.ReactNode
  className?: string
  contentClassName?: string
}

export function RichTextEditor({
  initialValue,
  onChange,
  placeholder = 'Write your message',
  autoFocus = false,
  actions,
  status,
  className,
  contentClassName,
}: RichTextEditorProps) {
  const [showLink, setShowLink] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false },
      }),
      Typography,
      Placeholder.configure({ placeholder }),
    ],
    content: initialValue,
    immediatelyRender: false,
    editorProps: {
      attributes: { 'aria-label': 'Message', role: 'textbox' },
      // Sends the message (see Compose) instead of breaking the line
      handleKeyDown: (_, event) =>
        event.key === 'Enter' && (event.metaKey || event.ctrlKey),
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
  })

  // Not on touch screens, where the keyboard would cover the message
  useEffect(() => {
    if (!editor || !autoFocus) return
    if (window.matchMedia('(pointer: coarse)').matches) return
    editor.commands.focus('start', { scrollIntoView: false })
  }, [editor, autoFocus])

  return (
    <div className={cn('editor flex min-h-0 flex-col', className)}>
      <div
        className={cn(
          'flex-1 cursor-text overflow-y-auto rounded-lg p-4 text-base focus-within:ring-2 focus-within:ring-ring',
          contentClassName,
        )}
        onClick={(event) => {
          // The empty space below the text belongs to the text
          if (event.target === event.currentTarget) editor?.commands.focus()
        }}
      >
        <EditorContent editor={editor} className="h-full" />
      </div>

      {status && <div className="mt-3">{status}</div>}

      {editor && showLink && (
        <LinkField editor={editor} onClose={() => setShowLink(false)} />
      )}

      <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 py-3">
        <div className="flex items-center gap-1">{actions}</div>
        {editor && (
          <FormatTools editor={editor} onAddLink={() => setShowLink(true)} />
        )}
      </div>
    </div>
  )
}

function FormatTools({
  editor,
  onAddLink,
}: {
  editor: Editor
  onAddLink: () => void
}) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive('bold'),
      italic: current.isActive('italic'),
      underline: current.isActive('underline'),
      strike: current.isActive('strike'),
      link: current.isActive('link'),
      bulletList: current.isActive('bulletList'),
      orderedList: current.isActive('orderedList'),
      blockquote: current.isActive('blockquote'),
      heading: ([1, 2, 3] as const).find((level) =>
        current.isActive('heading', { level }),
      ),
    }),
  })
  const run = () => {
    // On phones Tiptap's focus command throws unless the text has focus first
    if (!editor.isFocused) editor.view.dom.focus()
    return editor.chain().focus()
  }

  const tools: Array<{
    icon: IconSvgElement
    label: string
    isActive: boolean
    onClick: () => void
  }> = [
    {
      icon: TextBoldIcon,
      label: 'Bold',
      isActive: active.bold,
      onClick: () => run().toggleBold().run(),
    },
    {
      icon: TextItalicIcon,
      label: 'Italic',
      isActive: active.italic,
      onClick: () => run().toggleItalic().run(),
    },
    {
      icon: TextUnderlineIcon,
      label: 'Underline',
      isActive: active.underline,
      onClick: () => run().toggleUnderline().run(),
    },
    {
      icon: TextStrikethroughIcon,
      label: 'Strikethrough',
      isActive: active.strike,
      onClick: () => run().toggleStrike().run(),
    },
    {
      icon: Link01Icon,
      label: active.link ? 'Remove link' : 'Add link',
      isActive: active.link,
      onClick: () => (active.link ? run().unsetLink().run() : onAddLink()),
    },
    {
      icon: LeftToRightListBulletIcon,
      label: 'Bulleted list',
      isActive: active.bulletList,
      onClick: () => run().toggleBulletList().run(),
    },
    {
      icon: LeftToRightListNumberIcon,
      label: 'Numbered list',
      isActive: active.orderedList,
      onClick: () => run().toggleOrderedList().run(),
    },
    {
      icon: QuoteDownIcon,
      label: 'Quote',
      isActive: active.blockquote,
      onClick: () => run().toggleBlockquote().run(),
    },
  ]

  return (
    <div
      role="group"
      aria-label="Text format"
      // Keeps the selection while a button is pressed
      onMouseDown={(event) => {
        if (!(event.target instanceof HTMLSelectElement)) event.preventDefault()
      }}
      className="flex items-center max-md:-mx-1 max-md:max-w-full max-md:overflow-x-auto"
    >
      <select
        aria-label="Text style"
        value={active.heading ?? 0}
        onChange={(event) => {
          const level = Number(event.target.value)
          if (level === 0) run().setParagraph().run()
          else
            run()
              .setHeading({ level: level as 1 | 2 | 3 })
              .run()
        }}
        className="mr-1 h-9 rounded-lg bg-transparent px-2 text-sm outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11"
      >
        <option value={0}>Plain text</option>
        <option value={1}>Large heading</option>
        <option value={2}>Heading</option>
        <option value={3}>Small heading</option>
      </select>
      {tools.map((tool) => (
        <IconButton
          key={tool.icon === Link01Icon ? 'link' : tool.label}
          type="button"
          icon={tool.icon}
          label={tool.label}
          aria-pressed={tool.isActive}
          onClick={tool.onClick}
          className={cn(
            'hover:bg-foreground/6',
            tool.isActive ? 'bg-foreground/10' : 'text-muted-foreground',
          )}
        />
      ))}
    </div>
  )
}

function LinkField({
  editor,
  onClose,
}: {
  editor: Editor
  onClose: () => void
}) {
  const [url, setUrl] = useState('')

  const close = () => {
    onClose()
    editor.commands.focus()
  }

  const save = () => {
    const address = url.trim()
    if (!address) return
    const href = /^[a-z][a-z\d+.-]*:/i.test(address)
      ? address
      : `https://${address}`
    const chain = editor.chain().focus()
    // With nothing selected, the address itself becomes the linked text
    if (editor.state.selection.empty) {
      chain
        .insertContent({
          type: 'text',
          text: address,
          marks: [{ type: 'link', attrs: { href } }],
        })
        .run()
    } else {
      chain.extendMarkRange('link').setLink({ href }).run()
    }
    onClose()
  }

  return (
    <div className="mt-3 flex items-center gap-1.5">
      <Input
        type="text"
        inputMode="url"
        aria-label="Link address"
        placeholder="example.com"
        value={url}
        autoFocus
        onChange={(event) => setUrl(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.metaKey && !event.ctrlKey) {
            event.preventDefault()
            save()
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            close()
          }
        }}
      />
      <Button type="button" size="lg" variant="outline" onClick={save}>
        Add link
      </Button>
      <Button type="button" size="lg" variant="ghost" onClick={close}>
        Cancel
      </Button>
    </div>
  )
}
