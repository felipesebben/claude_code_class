import styles from './Footer.module.css'

/** Shown on every screen (PRD 10.5). */
export function Footer() {
  return (
    <footer className={styles.footer}>
      <p>
        Projeto de estudo independente, sem afiliação com a Anthropic. Claude e Claude Code são
        marcas da Anthropic.
      </p>
    </footer>
  )
}
