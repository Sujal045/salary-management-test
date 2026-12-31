import { expect, test } from '@playwright/test'

test('HR finds an employee, changes the salary, and sees it in the history and the list', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('searchbox').fill('johnson')
  await page.getByRole('button', { name: 'Search' }).click()
  await page.getByRole('combobox', { name: 'Country' }).selectOption('Canada')
  await expect(page.getByText('1–1 of 1')).toBeVisible()
  await expect(page).toHaveURL('/?search=johnson&country=CA')

  await page.getByRole('link', { name: 'Johnson' }).click()
  await page.getByRole('textbox', { name: 'New yearly salary in CAD' }).fill('123456.50')
  await page.getByLabel('Effective date').fill('2026-01-15')
  await page.getByRole('textbox', { name: 'Reason' }).fill('New role')
  await page.getByRole('button', { name: 'Save salary change' }).click()
  await expect(page.getByText('Salary change saved')).toBeVisible()

  // After a refresh, so it comes from the database and not from the page's memory
  await page.reload()
  const history = page.getByRole('table', { name: 'Salary history' })
  await expect(history.getByRole('row').nth(1)).toHaveText(/2026-01-15.*Current.*CAD.123,456\.50.*New role/)

  await page.goBack()
  await expect(page).toHaveURL('/?search=johnson&country=CA')
  await expect(page.getByRole('row').filter({ hasText: 'Johnson' })).toContainText(/CAD.123,456\.50/)
})
