import { useEffect, useMemo, useRef, useState } from 'react'
import { useHydrated } from '@tanstack/react-router'
import figtreeLatin from '@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2?url'
import type { Email, EmailBodyPart } from '@/lib/jmap/types'
import { useTheme } from '@/hooks/use-theme'

function readBody(email: Email): { html: string | null; text: string | null } {
  const valueOf = (part: EmailBodyPart | undefined) =>
    (part?.partId && email.bodyValues?.[part.partId]?.value) || null

  // A plain message lists its text part under htmlBody too (RFC 8621, 4.1.4)
  const html = email.htmlBody?.find((part) => part.type === 'text/html')
  return { html: valueOf(html), text: valueOf(email.textBody?.[0]) }
}

/** Mail that sets its own colours expects white paper behind it */
function setsOwnColours(html: string): boolean {
  return /bgcolor\s*=|background(-color)?\s*:|[;"'\s]color\s*[:=]/i.test(html)
}

function frameDocument(html: string, onPaper: boolean): string {
  const tokens = getComputedStyle(document.documentElement)
  const token = (name: string) => tokens.getPropertyValue(name).trim()
  const ink = onPaper ? '#1d232b' : token('--foreground')
  const quiet = onPaper ? '#5b6470' : token('--muted-foreground')
  const line = onPaper ? '#d3d9df' : token('--border')
  const fill = onPaper ? '#eef1f4' : token('--muted')
  const link = onPaper ? '#23588c' : token('--link')

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<base target="_blank">
<style>
  @font-face {
    font-family: 'Figtree Variable';
    font-weight: 300 900;
    font-display: swap;
    src: url(${figtreeLatin}) format('woff2');
  }
  html { overflow-y: hidden; }
  body {
    display: flow-root;
    margin: 0;
    font: 400 16px/1.6 'Figtree Variable', system-ui, sans-serif;
    color: ${ink};
    overflow-wrap: break-word;
  }
  body > :first-child, body > :first-child > :first-child { margin-top: 0; }
  img { max-width: 100%; height: auto; }
  a { color: ${link}; text-underline-offset: 0.18em; }
  h1, h2, h3, h4 { line-height: 1.3; font-weight: 600; }
  h3 { font-size: 1.0625rem; margin: 1.6em 0 0.5em; }
  blockquote {
    margin: 1.25em 0;
    padding-left: 1em;
    border-left: 2px solid ${line};
    color: ${quiet};
  }
  pre { padding: 1em; border-radius: 8px; background: ${fill}; overflow-x: auto; line-height: 1.5; }
  code { font-size: 0.875em; }
  :not(pre) > code { padding: 0.1em 0.35em; border-radius: 4px; background: ${fill}; }
</style>
</head>
<body>${html}</body>
</html>`
}

/** Hands keys pressed inside the message to the page, so j and k keep going */
function forwardKeys(frame: Document) {
  frame.addEventListener('keydown', (event) => {
    const { key, metaKey, ctrlKey, altKey, shiftKey } = event
    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        metaKey,
        ctrlKey,
        altKey,
        shiftKey,
      }),
    )
  })
}

function HtmlBody({ html }: { html: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const observer = useRef<ResizeObserver>(null)
  const theme = useTheme()
  const [height, setHeight] = useState(0)

  const ownColours = useMemo(() => setsOwnColours(html), [html])
  const onPaper = theme === 'light' || ownColours
  const source = useMemo(() => frameDocument(html, onPaper), [html, onPaper])

  useEffect(() => () => observer.current?.disconnect(), [])

  const handleLoad = () => {
    const doc = frame.current?.contentDocument
    if (!doc) return
    observer.current?.disconnect()
    observer.current = new ResizeObserver(() => {
      setHeight(Math.ceil(doc.body.getBoundingClientRect().height))
    })
    observer.current.observe(doc.body)
    forwardKeys(doc)
  }

  return (
    <div
      className={
        theme === 'dark' && ownColours ? 'rounded-lg bg-white p-5' : undefined
      }
    >
      {/* No scripts. Links open in a tab of their own, outside the sandbox. */}
      <iframe
        ref={frame}
        srcDoc={source}
        onLoad={handleLoad}
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        title="Message"
        style={{ height, colorScheme: 'normal' }}
        className="block w-full border-0"
      />
    </div>
  )
}

export function MessageBody({ email }: { email: Email }) {
  const { html, text } = readBody(email)
  // The frame reads the theme from the page, so it waits for the browser
  const hydrated = useHydrated()

  if (html) return hydrated ? <HtmlBody key={email.id} html={html} /> : null
  if (text) {
    return (
      <p className="text-base leading-[1.6] wrap-anywhere whitespace-pre-wrap">
        {text}
      </p>
    )
  }
  return <p className="text-muted-foreground">This message has no text.</p>
}
