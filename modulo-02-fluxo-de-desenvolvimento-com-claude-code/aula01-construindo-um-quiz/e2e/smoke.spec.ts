import { expect, test } from '@playwright/test'

test('home page loads with title and footer', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Quiz Claude Code/)
  await expect(page.getByRole('heading', { level: 1, name: 'Quiz Claude Code' })).toBeVisible()
  await expect(page.getByRole('contentinfo')).toContainText('sem afiliação com a Anthropic')
})

test('deep links are served by the SPA', async ({ page }) => {
  await page.goto('/ranking')
  await expect(page.getByRole('heading', { level: 1, name: 'Quiz Claude Code' })).toBeVisible()
})
