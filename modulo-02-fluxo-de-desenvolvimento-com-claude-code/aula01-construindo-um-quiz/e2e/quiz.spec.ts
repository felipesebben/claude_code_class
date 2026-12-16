import { expect, test } from '@playwright/test'
import { playRoundWithKeyboard } from './helpers.ts'

test.describe('quiz', () => {
  test('plays a beginner round using only the keyboard', async ({ page }) => {
    await playRoundWithKeyboard(page, 'Iniciante')
    await expect(page.getByText(/^\d+ de 10$/)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Placar por tema' })).toBeVisible()
    const topics = page.getByRole('heading', { name: 'Placar por tema' }).locator('+ ul > li')
    await expect(topics).not.toHaveCount(0)
    // Answers per topic add up to the 10 questions of the round.
    const totals = await topics
      .locator('span')
      .filter({ hasText: /\d+\/\d+/ })
      .allTextContents()
    expect(totals.reduce((sum, t) => sum + Number(t.match(/\/(\d+)/)![1]), 0)).toBe(10)
  })

  test('publishes to the ranking and highlights "você"', async ({ page }) => {
    await playRoundWithKeyboard(page, 'Misto')
    await page.getByRole('button', { name: 'Publicar no ranking' }).click()
    const dialog = page.getByRole('dialog', { name: 'Publicar no ranking' })
    await dialog.getByLabel('Apelido').fill('Tester E2E')
    await dialog.getByRole('button', { name: 'Publicar' }).click()
    await expect(dialog.getByRole('status')).toContainText('Publicado!')
    await dialog.getByRole('link', { name: 'Ver ranking' }).click()

    await expect(page.getByRole('tab', { name: 'Misto' })).toHaveAttribute('aria-selected', 'true')
    const row = page.getByRole('row', { name: /Tester E2E/ })
    await expect(row).toContainText('(você)')
  })

  test('history lists the round and opens its result', async ({ page }) => {
    await playRoundWithKeyboard(page, 'Avançado')
    const score = await page.getByText(/^\d+ de 10$/).textContent()

    await page.getByRole('link', { name: 'Histórico' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Histórico' })).toBeVisible()
    const entry = page.getByRole('link', { name: /Avançado/ })
    await expect(entry).toContainText(score!)
    await entry.click()
    await expect(page.getByRole('heading', { level: 1, name: 'Resultado' })).toBeVisible()
    await expect(page.getByText(score!, { exact: true })).toBeVisible()
  })

  test('deep links work and the footer is on every screen', async ({ page }) => {
    for (const path of ['/', '/historico', '/ranking']) {
      await page.goto(path)
      await expect(page.getByRole('contentinfo')).toContainText('sem afiliação com a Anthropic')
    }
  })
})
