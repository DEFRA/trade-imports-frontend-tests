import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import test from 'node:test'
import * as domutils from 'domutils'

const wdioRequire = createRequire(import.meta.resolve('@wdio/cli'))
const webdriverRequire = createRequire(wdioRequire.resolve('webdriverio'))
const cheerioRequire = createRequire(webdriverRequire.resolve('cheerio'))
const { load } = webdriverRequire('cheerio')
const { parseDocument } = cheerioRequire('htmlparser2')

test('Cheerio selectors and traversal work with the patched DOM utilities', () => {
  const $ = load(
    '<ul><li class="first">A &amp; B</li><li data-id="x">C</li></ul>'
  )

  assert.equal($('ul > li.first:first-child').text(), 'A & B')
  assert.equal($('li[data-id="x"]').prev().text(), 'A & B')
  assert.equal($('li').filter(':contains(B)').length, 1)

  $('ul').append('<li>D</li>')
  assert.equal($('li:last-child').text(), 'D')
})

test('DOM utilities handle deeply nested documents', () => {
  const depth = 15000
  const document = parseDocument(
    '<div>'.repeat(depth) + 'text' + '</div>'.repeat(depth)
  )

  assert.equal(
    domutils.findAll((element) => element.name === 'div', document.children)
      .length,
    depth
  )
  assert.equal(domutils.textContent(document), 'text')
})
