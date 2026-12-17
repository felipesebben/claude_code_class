# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

This repo is a personal learning workspace for exploring Claude and Claude Code. The user is following Jornada de Dados's **Trilha Claude Code** learning path: https://suajornadadedados.curseduca.pro/m/lessons/trilha-claudecode (behind a login, so it probably can't be fetched; searching the web for public material about it is fine).

## Layout

There's one top-level folder per course section, named in Portuguese (kebab-case, no accents) to match the course:

- `modulo-01` … `modulo-04`: the lesson modules. They cover first steps, the dev workflow, advanced features and spec-driven development.
- `projeto-01` … `projeto-04`: the hands-on projects. They are a full website, data engineering/analysis, a CRM system and a WhatsApp AI agent. Each one is meant to grow into its own self-contained app with its own commands.
- `complemento-projetos-do-zero`: the bonus material on building projects from scratch.

## Working in this repo

- There is no build or lint setup. Each lesson exercise is self-contained in its own folder; add its run/test commands here as it lands.
  - `modulo-01-.../aula-03-fundamentos`: a Snake game in plain HTML/CSS/JS. Open `index.html` in a browser (no server needed). The game logic in `main.js` is DOM-free and exported for Node; test it with `node test_snake.js`.
  - `modulo-02-.../aula01-construindo-um-quiz`: a true/false quiz app (React + Vite + TypeScript + Supabase), built phase by phase from its `prd.md`. Run `npm install` there, then `npm run dev`, `npm run lint` (oxlint), `npm run typecheck`, `npm test` (Vitest) and `npm run test:e2e` (Playwright; needs `npx playwright install chromium` once). Supabase (phase 3): `npm run db:push` (migrations; the CLI targets the local stack unless given `--remote`), `npm run seed`, `npm run check:supabase` (security checklist against the real project; creates and then deletes 2 anonymous users). `supabase login`/`link` are interactive, so the user runs them in their own terminal.
- When a lesson exercise needs it, prefer explaining *why* Claude Code behaves a certain way (features, settings, hooks, skills, MCP, subagents) over just doing the task, since learning is the goal.
- Environment: Windows 11. PowerShell is the primary shell, and Git Bash is also available.
- Git: the repo is published at https://github.com/felipesebben/claude_code_class (public; `main` is the default branch). Claude may create branches and commit; do lesson work on a branch such as `modulo-01/aula-03-fundamentos`, then merge it into `main`. A local `.git/hooks/pre-commit` hook rejects commits made directly on `main`. Git doesn't version hooks, so a fresh clone won't have it.
