import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RichText } from './RichText'

describe('RichText', () => {
  it('renders backtick spans as <code>', () => {
    const { container } = render(<RichText text="Rode `claude -p` ou `/init` agora." />)
    expect([...container.querySelectorAll('code')].map((c) => c.textContent)).toEqual([
      'claude -p',
      '/init',
    ])
    expect(container.textContent).toBe('Rode claude -p ou /init agora.')
  })

  it('keeps unpaired backticks as plain text', () => {
    const { container } = render(<RichText text="um ` solto" />)
    expect(container.querySelector('code')).toBeNull()
    expect(container.textContent).toBe('um ` solto')
  })

  it('never interprets HTML', () => {
    const { container } = render(<RichText text="`<img src=x onerror=alert(1)>`" />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('code')?.textContent).toBe('<img src=x onerror=alert(1)>')
  })
})
