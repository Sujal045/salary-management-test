import { expect, test } from '@playwright/test'

// This went wrong once: the second change started from the old address and undid the first one.
// Playwright's own clicks are too slow to show that, so the page makes both changes itself.
test('a filter chosen in the same moment as a search does not undo the search', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox').fill('johnson')
  await expect(page.getByRole('combobox', { name: 'Country' })).toBeEnabled()

  await page.evaluate(async () => {
    document.querySelector('form')!.requestSubmit()
    await Promise.resolve() // two real events are never closer together than this
    const country = document.querySelector('select')!
    country.value = 'CA'
    country.dispatchEvent(new Event('change', { bubbles: true }))
  })

  await expect(page).toHaveURL('/?search=johnson&country=CA')
})
