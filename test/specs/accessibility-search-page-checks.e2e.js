import { expect } from '@wdio/globals'
import {
  initialiseAccessibilityChecking,
  analyseAccessibility,
  generateAccessibilityReports,
  generateAccessibilityReportIndex
} from '../accessibility-checking.js'
import { sendCdsMessageFromFile } from '../utils/soapMessageHandler.js'
import { waitForDeclaration } from '../utils/processorClient.js'
import {
  generateChed,
  generateCorrelationId,
  generateDucr,
  generateMrn
} from '../utils/id-generator.js'

import HomePage from 'page-objects/home.page.js'
import SearchPage from 'page-objects/search.page.js'
import SearchResultsPage from '../page-objects/searchResultsPage.js'

describe('Accessibility Testing for Search Page', () => {
  const mrn = generateMrn()

  before(async () => {
    await sendCdsMessageFromFile('../data/search/cds.xml', {
      mrn,
      ducr: generateDucr(),
      ched: await generateChed(),
      correlationId: generateCorrelationId()
    })
    await waitForDeclaration(mrn)
    await initialiseAccessibilityChecking()
    await HomePage.open()

    if (!(await SearchPage.sessionActive())) {
      await HomePage.login()
      await HomePage.gatewayLogin()
      await HomePage.loginRegisteredUser()
    }
  })
  it('Should check Search page for accessibility issues', async () => {
    await SearchPage.open()
    await analyseAccessibility()
  })
  it('Should check Search Results page for accessibility issues', async () => {
    await SearchPage.open()
    await SearchPage.search(mrn)
    expect(await SearchResultsPage.getResultText()).toContain(mrn)
    await analyseAccessibility()
  })
  after(async () => {
    generateAccessibilityReports('search-tests')
    generateAccessibilityReportIndex()
  })
})
