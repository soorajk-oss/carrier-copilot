// src/__tests__/lib/htmlToAdf.test.ts

import { htmlToAdf } from '@/lib/htmlToAdf'

describe('htmlToAdf', () => {
  it('wraps output in a valid ADF document envelope', () => {
    const result = htmlToAdf('<p>Hello</p>')
    expect(result.version).toBe(1)
    expect(result.type).toBe('doc')
    expect(Array.isArray(result.content)).toBe(true)
  })

  it('converts <p> to ADF paragraph node', () => {
    const result = htmlToAdf('<p>Hello world</p>')
    expect(result.content[0]).toEqual({
      type: 'paragraph',
      content: [{ type: 'text', text: 'Hello world' }],
    })
  })

  it('converts <h2> to ADF heading node with level 2', () => {
    const result = htmlToAdf('<h2>Section Title</h2>')
    expect(result.content[0]).toEqual({
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Section Title' }],
    })
  })

  it('converts <ul><li> to ADF bulletList + listItem', () => {
    const result = htmlToAdf('<ul><li>Item one</li><li>Item two</li></ul>')
    expect(result.content[0].type).toBe('bulletList')
    expect(result.content[0].content).toHaveLength(2)
    expect(result.content[0].content[0].type).toBe('listItem')
  })

  it('converts TipTap taskItem to ADF taskList + taskItem with inline content (not paragraph-wrapped)', () => {
    const result = htmlToAdf(
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="false">Do this</li></ul>'
    )
    expect(result.content[0].type).toBe('taskList')
    expect(result.content[0].content[0].type).toBe('taskItem')
    expect(result.content[0].content[0].attrs.state).toBe('TODO')
    // taskItem content must be inline nodes, NOT a paragraph wrapper
    expect(result.content[0].content[0].content[0].type).toBe('text')
    expect(result.content[0].content[0].content[0].text).toBe('Do this')
  })

  it('converts checked taskItem to state DONE', () => {
    const result = htmlToAdf(
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="true">Done</li></ul>'
    )
    expect(result.content[0].content[0].attrs.state).toBe('DONE')
  })

  it('omits empty paragraph nodes', () => {
    const result = htmlToAdf('<p>Content</p><p></p><p>More</p>')
    expect(result.content).toHaveLength(2)
    expect(result.content[0].content[0].text).toBe('Content')
    expect(result.content[1].content[0].text).toBe('More')
  })

  it('converts <table> to ADF table with rows and cells', () => {
    const result = htmlToAdf(
      '<table><tr><th>Area</th><th>Status</th></tr><tr><td>Auth</td><td>Not started</td></tr></table>'
    )
    expect(result.content[0].type).toBe('table')
    expect(result.content[0].content[0].type).toBe('tableRow')
    expect(result.content[0].content[0].content[0].type).toBe('tableHeader')
    expect(result.content[0].content[1].content[0].type).toBe('tableCell')
  })

  it('converts <strong> to ADF text with strong mark', () => {
    const result = htmlToAdf('<p><strong>Bold text</strong></p>')
    const textNode = result.content[0].content[0]
    expect(textNode.text).toBe('Bold text')
    expect(textNode.marks).toEqual([{ type: 'strong' }])
  })
})
