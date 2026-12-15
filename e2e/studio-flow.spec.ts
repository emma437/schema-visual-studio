import { expect, test } from '@playwright/test'

test.describe('Schema Visual Studio E2E flows', () => {
  test('renders initial exhibition preset with live mobile preview and auto-switches off-page fields', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { name: 'Schema Visual Studio' })).toBeVisible()
    await expect(page.getByText('2 筆全數通過 · 0 錯誤')).toBeVisible()

    // Mobile preview renders live EX-01 id badge highlighted initially
    await expect(page.locator('[data-highlighted="true"]').first()).toContainText('EX-01')

    // Selecting title highlights home blocks with live EX-01 title
    await page.locator('#field-input-title').click()
    await expect(page.locator('[data-highlighted="true"]').first()).toContainText('極光折射立方體')

    // Clicking an off-page field (galleryZone) auto-switches mobile preview to detail page
    await page.locator('#field-input-galleryZone').click()
    await expect(page.locator('[data-highlighted="true"]')).toContainText('Prism Wing')
  })

  test('loads invalid sample CSV, jumps to error field, and clears error upon live edit', async ({
    page,
  }) => {
    await page.goto('/')

    await page.getByRole('button', { name: '載入含錯範例' }).click()
    await expect(page.getByText('5 項欄位錯誤')).toBeVisible()

    // Click the galleryZone validation error to focus its input
    await page.getByRole('button', { name: /展區\/galleryZone/ }).click()
    const zoneInput = page.locator('#field-input-galleryZone')
    await expect(zoneInput).toBeFocused()

    // Fix galleryZone and verify error count drops from 5 to 4
    await zoneInput.fill('North Hall')
    await expect(page.getByText('4 項欄位錯誤')).toBeVisible()
    await expect(page.locator('[data-highlighted="true"]')).toContainText('North Hall')
  })

  test('switches preset to interactive-story and updates fields and mobile pages', async ({
    page,
  }) => {
    await page.goto('/')

    await page.locator('#preset-select').selectOption('interactive-story')

    await expect(
      page.getByRole('heading', { name: '互動章節範例 (Interactive Story)' }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: '章節目錄頁', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '劇情閱讀頁', exact: true })).toBeVisible()
    await expect(page.locator('[data-highlighted="true"]').first()).toContainText(
      '軌道觀測站的無聲訊號',
    )
  })

  test('tracks live edits in JsonDiffModal and previews full exported JSON', async ({ page }) => {
    await page.goto('/')

    const titleInput = page.locator('#field-input-title')
    await titleInput.fill('極光折射立方體 v2')

    const diffButton = page.getByRole('button', { name: /JSON Diff \/ 匯出/ })
    await expect(diffButton).toContainText('1')
    await diffButton.click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('exhibits[0].title')).toBeVisible()
    await expect(dialog.getByText('"極光折射立方體 v2"')).toBeVisible()

    // Switch to Full JSON Preview tab
    await dialog.getByRole('button', { name: '完整 JSON 預覽' }).click()
    await expect(dialog.locator('pre')).toContainText('"preset": "exhibition-guide"')

    // Close modal with Escape
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })
})
