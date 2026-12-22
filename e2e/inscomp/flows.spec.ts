import { expect, test, type Page } from '@playwright/test'
import { resolve } from 'node:path'

// Synthetic-only files. The test host serves test-catalog.json under /inscomp/data/.
const fixture = (name: string) => resolve('e2e/inscomp', name)
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' })
const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const charge = (page: Page) => page.getByLabel('כמה משולם בחודש?', { exact: true })
const amount = (page: Page) => page.getByLabel('סכום הביטוח', { exact: true })

async function fits(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth
  )).toBeLessThanOrEqual(1)
}

async function har(page: Page, kind: 'חיים' | 'בריאות' | 'מחלות קשות') {
  await button(page, /יש לכם דוח/).click()
  await page.getByLabel('בחירת קובץ הר הביטוח').setInputFiles(fixture('har.xlsx'))
  await expect(page.locator('.report-count')).toContainText('3 שורות לבדיקה מתוך 4')
  const choices = page.locator('.cc-import-rows button')
  await expect(choices).toHaveCount(3)
  await expect(page.getByText(/כיסוי קבוצתי דורש/)).toBeVisible()
  await expect(choices.filter({ hasText: /שורה 8/ })).toHaveCount(0)
  await fits(page)
  await choices.filter({ hasText: 'הראל · ' + kind }).click()
  await expect(page.locator('.report-fields select').last()).toHaveValue('harel')
  await button(page, 'אישור הפרטים והמשך').click()
}

async function result(page: Page, price: number, smoke = false) {
  await expect(charge(page)).toHaveValue(String(price))
  await expect(amount(page)).toHaveValue(/^1,?000,?000$/)
  await button(page, 'כן').click()
  await page.getByLabel('גיל המבוטח כיום').fill('40')
  await button(page, 'גבר').click()
  const next = button(page, /לתוצאות הבדיקה/)
  await expect(page.getByRole('radio')).toHaveCount(4)
  await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  await next.click()
  await expect(page.locator('#life-error')).toContainText('העישון')
  await button(page, 'עזרה בשאלת העישון').click()
  await expect(page.getByRole('region', { name: 'עזרה בשאלת העישון' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('radiogroup', { name: /עישן/ })
    .getByRole('radio', { name: smoke ? 'כן' : 'לא', exact: true }).check()
  await next.click()
  await expect(page.locator('#life-error')).toContainText('השינוי')
  await expect(page.locator('.lr-pair')).toHaveCount(0)
  await page.getByRole('radiogroup', { name: /שינוי במצב/ })
    .getByRole('radio', { name: smoke ? 'כן' : 'לא', exact: true }).check()
  await next.click()
  await expect(heading(page)).toHaveText('ההשוואה שלכם')
  await expect(page.locator('.lr-current strong')).toContainText(String(price))
  await expect(page.locator('.lr-market strong')).toContainText(smoke ? '92–153' : '57–91')
  await expect(page.locator('.lr-med')).toHaveCount(smoke ? 1 : 0)
  await expect(page.locator('.lr-grid li')).toHaveCount(11)
  await expect(page.locator('.lr-grid [data-own="true"] img')).toHaveAttribute('alt', 'הראל')
  await expect(page.locator('svg.lr-reveal')).toBeVisible()
  await expect(page.locator('svg.lr-reveal .lr-envelope')).toBeVisible()
  await expect(page.locator('svg.lr-reveal image')).toHaveAttribute('href', /reveal\.png$/)
  await expect(page.locator('main')).not.toContainText(/Cheapy|SMS|INSPRICE/i)
  await fits(page)
  await button(page, 'בדיקה חדשה').click()
  await expect(heading(page)).toContainText('איזה ביטוח')
  await expect(page.locator('.lr-pair, .cc-confirm, .cc-import-rows, .dv-risk-option')).toHaveCount(0)
}

async function compare(page: Page, title: string) {
  const choice = page.locator('.ic-alts button').filter({ hasText: title })
  await choice.click()
  await expect(choice).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.cc-compared h3')).toHaveText(title)
  await fits(page)
}

const errorLog = new WeakMap<Page,string[]>()
test.describe('Inscomp', () => {
    test.afterEach(async ({page})=>{ expect(errorLog.get(page) || []).toEqual([]) })
    test.beforeEach(async ({ page }) => {
      const errors: string[] = []
      errorLog.set(page,errors)
      page.on('pageerror', error => { errors.push(error.message); console.log('app error', error.message.slice(0,200)) })
      page.on('requestfailed', req => {
        const url=new URL(req.url())
        if (url.pathname.startsWith('/inscomp/')) console.log('local asset failed', url.pathname, req.failure()?.errorText)
      })
      page.on('response', response => {
        if (new URL(response.url()).pathname.startsWith('/inscomp/') && response.status() >= 400)
          errors.push(response.status() + ' ' + new URL(response.url()).pathname)
      })
      await page.route('**/*', async route => {
        const url = new URL(route.request().url())
        if (url.origin !== 'https://127.0.0.1:4184') return route.abort()
        if (url.pathname.startsWith('/inscomp/')) expect(route.request().method()).toBe('GET')
        return route.continue()
      })
      await page.goto('/inscomp')
      try {
        await expect(heading(page)).toContainText('איזה ביטוח')
      } catch (err) {
        console.log('entry failure', await page.title(), (await page.locator('body').innerText()).slice(0,120), errors)
        throw err
      }
      await fits(page)
    })

    test('SeelD home and tools open the full document', async ({ page }) => {
      for (const path of ['/', '/learn']) {
        await page.goto(path)
        const link = page.locator('a[href="/inscomp"]').first()
        await expect(link).toBeVisible()
        await link.click()
        await expect(heading(page)).toContainText('איזה ביטוח')
        await expect(page.locator('button[data-category]')).toHaveCount(3)
      }
    })

    test('invalid, expired and mixed-insured reports are rejected, then a valid report works', async ({ page }) => {
      await button(page, /יש לכם דוח/).click()
      const input = page.getByLabel('בחירת קובץ הר הביטוח')
      await input.setInputFiles({ name: 'bad.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('invalid') })
      await expect(page.locator('.cc-import-error')).toBeVisible()
      const csv = (data: string) => ({ name: 'test.csv', mimeType: 'text/csv', buffer: Buffer.from('מזהה מבוטח,חברה,סוג ביטוח,מצב פוליסה\n' + data) })
      await input.setInputFiles(csv('A,הראל,חיים,פעיל\nB,כלל,חיים,פעיל'))
      await expect(page.locator('.cc-import-error')).toContainText('כמה מבוטחים')
      await input.setInputFiles(csv('A,הראל,חיים,בוטל'))
      await expect(page.locator('.cc-import-rows button')).toHaveCount(0)
      await expect(page.getByText(/שורות שסומנו/)).toBeVisible()
      await button(page, /הסרת הקובץ/).click()
      await input.setInputFiles(fixture('har.xlsx'))
      await expect(page.locator('.cc-import-rows button')).toHaveCount(3)
      await fits(page)
    })

    test('manual life, required questions, smoker, and reset', async ({ page }) => {
      await page.locator('button[data-category="life"]').click()
      await button(page, 'הראל').click()
      await button(page, /לפרטי המבוטח/).click()
      await expect(page.locator('#life-error')).toBeVisible()
      await charge(page).fill('119')
      await button(page, /1,000,000/).click()
      await result(page, 119, true)
      await page.locator('button[data-category="life"]').click()
      await button(page, 'הראל').click()
      await expect(charge(page)).toHaveValue('')
      await expect(amount(page)).toHaveValue('')
    })

    test('Har life retains only the monthly premium', async ({ page }) => {
      await har(page, 'חיים')
      await expect(amount(page)).toHaveValue('')
      await button(page, /1,000,000/).click()
      await result(page, 119)
    })

    test('clearing PDF requires confirmation after each edit', async ({ page }) => {
      await button(page, /יש לכם דוח/).click()
      await button(page, 'המסלקה הפנסיונית').click()
      page.on('console', msg=>{ if (['error','warning'].includes(msg.type())) console.log('PDF console',msg.text().slice(0,200)) })
      page.on('response', res=>{ if (res.url().includes('/assets/pdf')||res.url().includes('/assets/DocumentView')) console.log('PDF module',new URL(res.url()).pathname,res.status(),res.headers()['content-type']) })
      await page.getByLabel('בחירת קובץ מסלקה').setInputFiles(fixture('clearing.pdf'))
      const pick = page.locator('.dv-risk-option')
      try {
        await expect(pick).toHaveCount(1, { timeout: 18000 })
      } catch (err) {
        console.log('Synthetic PDF diagnostics', {
          stage: await page.locator('[data-pdf-phase]').first().getAttribute('data-pdf-phase',{timeout:300}).catch(()=>null),
          messages: (await page.locator('.cc-upload [role=status], .cc-upload [role=alert], .dv-risk, .cc-upload .dv-warn').allTextContents()).map(v=>v.slice(0,150)),
          canvas: await page.locator('.report-view canvas').count(),
          file: await page.locator('.report-view').count()
        })
        throw err
      }
      await expect(pick).toContainText('הראל')
      await expect(pick).toContainText('1,000,000')
      await expect(pick).toContainText('120')
      await expect(page.locator('.report-view canvas')).toBeVisible()
      await fits(page)
      await pick.getByRole('button', { name: /לבדיקת הפרטים/ }).click()
      const accept = button(page, 'אישור הפרטים והמשך')
      const check = page.locator('.risk-verify input')
      const premium = page.locator('.report-fields input').first()
      await expect(premium).toHaveValue('120')
      await expect(accept).toBeDisabled()
      await check.check()
      await expect(accept).toBeEnabled()
      await premium.fill('121')
      await expect(check).not.toBeChecked()
      await expect(accept).toBeDisabled()
      await premium.fill('120')
      await check.check()
      await accept.click()
      await result(page, 120)
    })

    test('Har health lets the user assemble and compare separate benefits', async ({ page }) => {
      await har(page, 'בריאות')
      const choices = page.locator('.ic-pick')
      await expect(choices).toHaveCount(1)
      await choices.filter({ hasText: 'תרופות בדיקה' }).click()
      await button(page, 'הכול').click()
      await choices.filter({ hasText: 'השתלות בדיקה' }).click()
      await expect(page.locator('.ic-pick[aria-pressed="true"]')).toHaveCount(2)
      await button(page, /לבדיקת הכיסויים/).click()
      await compare(page, 'תרופות חלופה')
      await button(page, /לכיסוי הבא/).click()
      await expect(page.locator('.cc-selected h3')).toHaveText('השתלות בדיקה')
      await button(page, /לסיכום כל הכיסויים/).click()
      await expect(heading(page)).toHaveText('סיכום ביטוח הבריאות')
      await expect(page.locator('.hp-index button')).toHaveCount(2)
      await expect(page.locator('.hp-summary')).toContainText('תרופות חלופה')
      await fits(page)
    })

    test('Har critical comparison, summary and report reuse', async ({ page }) => {
      await har(page, 'מחלות קשות')
      await page.locator('.ic-pick').filter({ hasText: 'מחלות קשות בדיקה' }).click()
      await compare(page, 'מחלות קשות חלופה')
      await button(page, /לסיכום ההשוואה/).click()
      await expect(heading(page)).toHaveText('מה מצאנו בהשוואה?')
      await expect(page.locator('#save-insurance-result')).toBeVisible()
      await fits(page)
      await button(page, 'בדיקת ביטוח נוסף מהדוח').click()
      await expect(page.locator('.cc-import-rows button')).toHaveCount(3)
      await button(page, 'הסרת הקובץ והפרטים שנקראו').click()
      await expect(page.locator('.cc-import-rows')).toHaveCount(0)
    })
  })
