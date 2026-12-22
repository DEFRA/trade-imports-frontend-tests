import { expect } from '@wdio/globals'
import {
  initialiseAccessibilityChecking,
  analyseAccessibility,
  generateAccessibilityReports,
  generateAccessibilityReportIndex
} from '../accessibility-checking.js'
import { sendIpaffMessageFromFile } from '../utils/ipaffsMessageHandler.js'
import { sendCdsMessageFromFile } from '../utils/soapMessageHandler.js'
import { processorPostMatchedGmrFromFile } from '../utils/processorClient.js'
import {
  generateMrn,
  generateGmr,
  generateChed,
  generateVrn,
  generateCorrelationId
} from '../utils/id-generator.js'

import HomePage from 'page-objects/home.page.js'
import SearchPage from 'page-objects/search.page.js'
import VrnTrnSearchResultsPage from '../page-objects/vrn-trn-search-results-page.js'

describe('Accessibility Testing for VRN and TRN Page', () => {
  const vrn = generateVrn()
  const mrn = generateMrn()
  const transitMrn = generateMrn()
  const gmrId = generateGmr()
  let ched

  before(async () => {
    ched = await generateChed()
    await sendCdsMessageFromFile('../data/gmr/clearance-gmr.xml', {
      mrn,
      ched,
      correlationId: generateCorrelationId()
    })
    await sendCdsMessageFromFile('../data/gmr/clearance-gmr-1.xml', {
      mrn,
      ched,
      correlationId: generateCorrelationId()
    })
    await sendIpaffMessageFromFile('../data/gmr/ipaff-gmr.json', { ched })
    await processorPostMatchedGmrFromFile('../data/gmr/gmr.json', {
      gmrId,
      customs: [mrn],
      transits: [transitMrn],
      vrn
    })

    await initialiseAccessibilityChecking()
    await HomePage.open()

    if (!(await SearchPage.sessionActive())) {
      await HomePage.login()
      await HomePage.gatewayLogin()
      await HomePage.loginRegisteredUser()
    }
  })
  it('Should check VRN search results for accessibility issues', async () => {
    await SearchPage.open()
    await SearchPage.search(vrn)
    expect(await VrnTrnSearchResultsPage.getResultText()).toBe(
      `Showing result for\n${vrn}`
    )
    await analyseAccessibility()
  })
  after(async () => {
    generateAccessibilityReports('vrn-trn-tests')
    generateAccessibilityReportIndex()
  })
})
