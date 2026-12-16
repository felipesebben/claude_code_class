import { Link } from 'react-router'
import { PageTitle } from '../../components/PageTitle'
import ui from '../../components/ui.module.css'
import { MODE_LABELS } from '../../domain/labels'
import type { Mode } from '../../domain/types'
import styles from './HomePage.module.css'

const MODE_INFO: Record<Mode, { audience: string; topics: string }> = {
  beginner: {
    audience: 'Para quem está conhecendo o Claude Code.',
    topics: 'Fundamentos e negócio, Uso diário',
  },
  intermediate: {
    audience: 'Para quem já usa no dia a dia.',
    topics: 'Uso diário, Extensibilidade e um pouco de tudo',
  },
  advanced: {
    audience: 'Para quem configura e automatiza.',
    topics: 'Extensibilidade, Automação avançada',
  },
  mixed: {
    audience: 'Um pouco de cada nível: 3 + 4 + 3 perguntas.',
    topics: 'Todos os temas',
  },
}

const MODES: Mode[] = ['beginner', 'intermediate', 'advanced', 'mixed']

export function HomePage() {
  return (
    <div className={`${ui.page} ${ui.stack}`}>
      <PageTitle documentTitle="Quiz Claude Code" focusOnMount={false}>
        Quiz Claude Code
      </PageTitle>
      <p className={ui.subtitle}>
        10 afirmações, verdadeiro ou falso, com explicação a cada resposta.
      </p>

      <h2 className={styles.heading}>Escolha um nível</h2>
      <ul className={styles.modes}>
        {MODES.map((mode) => (
          <li key={mode}>
            <Link to={`/quiz/${mode}`} className={styles.mode}>
              <span className={styles.modeName}>{MODE_LABELS[mode]}</span>
              <span>{MODE_INFO[mode].audience}</span>
              <span className={ui.muted}>Temas: {MODE_INFO[mode].topics}</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className={ui.muted}>
        Suas respostas são registradas de forma anônima para melhorar as perguntas.
      </p>
    </div>
  )
}
