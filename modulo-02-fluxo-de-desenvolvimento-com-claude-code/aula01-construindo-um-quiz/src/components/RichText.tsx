import { Fragment } from 'react'

/**
 * Renders text with `backtick` spans as <code> elements (PRD 9.4, item 10), without
 * dangerouslySetInnerHTML (PRD 10.6). An unpaired backtick is kept as plain text.
 */
export function RichText({ text }: { text: string }) {
  const parts = text.split('`')
  if (parts.length % 2 === 0) return <>{text}</>
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? <code key={i}>{part}</code> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  )
}
