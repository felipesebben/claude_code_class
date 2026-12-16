import { useEffect, useRef, type ReactNode } from 'react'
import ui from './ui.module.css'

const APP_NAME = 'Quiz Claude Code'

/**
 * The page's h1. On mount it sets the document title and moves focus to the heading, so
 * screen reader and keyboard users land at the top of the new page after navigation.
 */
export function PageTitle({
  children,
  documentTitle,
  focusOnMount = true,
}: {
  children: ReactNode
  documentTitle: string
  focusOnMount?: boolean
}) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    document.title = documentTitle === APP_NAME ? APP_NAME : `${documentTitle} · ${APP_NAME}`
    if (focusOnMount) ref.current?.focus()
  }, [documentTitle, focusOnMount])
  return (
    <h1 ref={ref} tabIndex={-1} className={ui.title}>
      {children}
    </h1>
  )
}
