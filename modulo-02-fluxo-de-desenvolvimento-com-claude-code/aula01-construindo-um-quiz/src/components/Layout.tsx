import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { Footer } from './Footer'
import styles from './Layout.module.css'

export function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className={styles.skip} href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className={styles.header}>
        <nav className={styles.nav} aria-label="Principal">
          <NavLink to="/" className={styles.brand} end>
            Quiz Claude Code
          </NavLink>
          <span className={styles.links}>
            <NavLink to="/historico">Histórico</NavLink>
            <NavLink to="/ranking">Ranking</NavLink>
          </span>
        </nav>
      </header>
      <main id="conteudo" className={styles.main}>
        {children}
      </main>
      <Footer />
    </>
  )
}
