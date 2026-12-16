import styles from './HomePage.module.css'

export function HomePage() {
  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <h1 className={styles.title}>Quiz Claude Code</h1>
        <p className={styles.lead}>
          10 afirmações, verdadeiro ou falso, com explicação a cada resposta.
        </p>
        <p className={styles.privacy}>
          Suas respostas são registradas de forma anônima para melhorar as perguntas.
        </p>
      </div>
    </main>
  )
}
