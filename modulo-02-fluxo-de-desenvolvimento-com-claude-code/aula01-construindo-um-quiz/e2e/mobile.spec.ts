import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true })

test('mobile smoke: answers by tapping and nothing overflows', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /^Iniciante/ }).tap()
  await expect(page.getByText('Pergunta 1 de 10')).toBeVisible()

  const trueButton = page.getByRole('button', { name: 'Verdadeiro' })
  const box = await trueButton.boundingBox()
  expect(box!.height).toBeGreaterThanOrEqual(44)

  await trueButton.tap()
  await expect(page.getByText(/Você (acertou|errou)/)).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})
