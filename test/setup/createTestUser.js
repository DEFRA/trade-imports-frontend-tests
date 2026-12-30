import HomePage from '../page-objects/home.page.js'
import { browser, $ } from '@wdio/globals'

const testEmailPrefix = 'front-end-tests-'
const testEmailPattern = new RegExp(
  `^${testEmailPrefix}(\\d{4})(\\d{2})(\\d{2})(\\d{2})(\\d{2})@example\\.com$`
)
const staleAfterMs = 10 * 60 * 1000

// Formatted as YYYYDDMMHHmm in UTC, so ages compare correctly across machines
function timestamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0')

  return [
    date.getUTCFullYear(),
    pad(date.getUTCDate()),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes())
  ].join('')
}

function isStaleTestEmail(email) {
  const match = testEmailPattern.exec(email)

  if (!match) {
    return false
  }

  const [, year, day, month, hours, minutes] = match.map(Number)
  const createdAt = Date.UTC(year, month - 1, day, hours, minutes)

  return Date.now() - createdAt > staleAfterMs
}

export const testEmail = `${testEmailPrefix}${timestamp()}@example.com`

const testUser = {
  email: testEmail,
  firstName: 'fName',
  lastName: 'lName',
  enrolmentCount: '1',
  enrolmentRequestCount: '1',
  relationshipId: 'REL12345',
  organisationId: 'e852b6d3-5f5e-4b90-9932-c2e2350d1099',
  organisationName: 'Equal Experts'
}

export async function ensureTestUserExists() {
  await browser.waitUntil(
    async () =>
      (await $('#email').isExisting()) ||
      (await $(
        'a.govuk-link[href="/cdp-defra-id-stub/register"]'
      ).isExisting()),
    {
      timeout: 10000,
      timeoutMsg: 'Defra ID stub login or registration page did not load'
    }
  )

  if (!(await HomePage.signInBasedOnTestEmail.isExisting())) {
    await expireStaleTestUsers()
    await createTestUser(testUser)
  }
}

async function expireStaleTestUsers() {
  const rows = await browser.$$(
    `//tr[th[starts-with(normalize-space(), "${testEmailPrefix}")]]`
  )
  const expireUrls = []

  // Collect every URL first, as expiring a user navigates away from the list
  for (const row of rows) {
    const email = await row.$('th').getText()

    if (isStaleTestEmail(email.trim())) {
      expireUrls.push(await row.$('a[href$="/expire"]').getProperty('href'))
    }
  }

  for (const url of expireUrls) {
    await browser.url(url)
  }
}

async function createTestUser(user) {
  // If not already at registration form, click registration link
  const emailInput = await $('#email')
  if (!(await emailInput.isExisting())) {
    const registrationLink = await $(
      'a.govuk-link[href="/cdp-defra-id-stub/register"]'
    )
    await registrationLink.click()
  }

  // Fill registration form
  await $('#email').setValue(user.email)
  await $('#firstName').setValue(user.firstName)
  await $('#lastName').setValue(user.lastName)
  await $('#enrolmentCount').setValue(user.enrolmentCount)
  await $('#enrolmentRequestCount').setValue(user.enrolmentRequestCount)
  await $('button[type="submit"].govuk-button').click() // Continue button

  // Fill relationship form
  await $('#relationshipId').setValue(user.relationshipId)
  await $('#organisationId').setValue(user.organisationId)
  await $('#organisationName').setValue(user.organisationName)
  await $('button[type="submit"].govuk-button').click() // Add relationship button

  // Finish setup
  const finishLink = await $('=Finish')
  await finishLink.click()

  // Navigate back to login page
  await HomePage.open()
  await HomePage.login()
  await HomePage.gatewayLogin()
}
