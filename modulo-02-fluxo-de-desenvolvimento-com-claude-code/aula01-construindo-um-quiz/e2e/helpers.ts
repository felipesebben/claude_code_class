import { expect, type Page } from '@playwright/test'

/** Plays a whole round with the keyboard only: V on every question, Enter to move on. */
export async function playRoundWithKeyboard(page: Page, mode: string) {
  await page.goto('/')
  // Reach the mode card by pressing Tab, like a keyboard user would.
  const card = page.getByRole('link', { name: new RegExp(`^${mode}`) })
  for (let presses = 0; presses < 20; presses++) {
    await page.keyboard.press('Tab')
    if (await card.evaluate((el) => el === document.activeElement)) break
  }
  await expect(card).toBeFocused()
  await page.keyboard.press('Enter')

  for (let i = 1; i <= 10; i++) {
    await expect(page.getByText(`Pergunta ${i} de 10`)).toBeVisible()
    await page.keyboard.press('v')
    await expect(page.getByText(/Você (acertou|errou)/)).toBeVisible()
    await page.keyboard.press('Enter')
  }
  await expect(page.getByRole('heading', { level: 1, name: 'Resultado' })).toBeVisible()
}
