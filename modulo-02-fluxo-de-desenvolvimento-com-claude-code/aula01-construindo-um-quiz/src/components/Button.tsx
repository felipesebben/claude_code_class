import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router'
import ui from './ui.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'

function classes(variant: ButtonVariant, extra?: string) {
  return [ui.button, ui[variant], extra].filter(Boolean).join(' ')
}

export function Button({
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={classes(variant, className)} {...props} />
}

/** A router link styled as a button. */
export function ButtonLink({
  variant = 'primary',
  className,
  ...props
}: LinkProps & { variant?: ButtonVariant }) {
  return <Link className={classes(variant, className)} {...props} />
}
