import HomePage from '../page-objects/home.page.js'
import { browser, $ } from '@wdio/globals'

// Formatted as YYYYDDMMHHmm
function timestamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0')

  return [
    date.getFullYear(),
    pad(date.getDate()),
    pad(date.getMonth() + 1),
    pad(date.getHours()),
    pad(date.getMinutes())
  ].join('')
}

export const testEmail = `front-end-tests-${timestamp()}@example.com`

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
    await createTestUser(testUser)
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
