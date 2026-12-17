import { existsSync, readFileSync } from 'node:fs'

/**
 * Reads a variable for the local scripts: the process environment first, then `.env`.
 * Values are never printed; a missing one stops the script with its name only.
 */
export function requireEnv(name: string, file = '.env'): string {
  const value = process.env[name]?.trim() || readEnvFile(file)[name]
  if (!value) throw new Error(`Defina ${name} no ${file} (veja .env.example).`)
  return value
}

function readEnvFile(file: string): Record<string, string> {
  if (!existsSync(file)) return {}
  const values: Record<string, string> = {}
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
    if (!match) continue
    const raw = match[2].replace(/\s+#.*$/, '').trim()
    values[match[1]] = raw.replace(/^(['"])(.*)\1$/, '$2')
  }
  return values
}
