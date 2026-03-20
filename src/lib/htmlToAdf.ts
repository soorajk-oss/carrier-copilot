// src/lib/htmlToAdf.ts
// Converts TipTap HTML output to Atlassian Document Format (ADF)

import * as cheerio from 'cheerio'

type AdfNode = {
  type: string
  attrs?: Record<string, unknown>
  content?: AdfNode[]
  text?: string
  marks?: { type: string; attrs?: Record<string, unknown> }[]
}

type AdfDoc = {
  version: 1
  type: 'doc'
  content: AdfNode[]
}

export function htmlToAdf(html: string): AdfDoc {
  const $ = cheerio.load(`<body>${html}</body>`, { xmlMode: false })
  const content: AdfNode[] = []

  $('body').children().each((_, el) => {
    const node = convertElement($, el)
    if (node) content.push(node)
  })

  return { version: 1, type: 'doc', content }
}

function makeParagraph(content: AdfNode[]): AdfNode | null {
  if (content.length === 0) return null
  return { type: 'paragraph', content }
}

function convertElement($: cheerio.CheerioAPI, el: cheerio.Element): AdfNode | null {
  if (el.type !== 'tag') return null
  const tag = el.tagName.toLowerCase()

  if (tag === 'p') {
    return makeParagraph(convertInline($, el))
  }

  if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
    const level = parseInt(tag.charAt(1))
    const inlineContent = convertInline($, el)
    if (inlineContent.length === 0) return null
    return { type: 'heading', attrs: { level }, content: inlineContent }
  }

  if (tag === 'ul') {
    const isTaskList = $(el).attr('data-type') === 'taskList'
    if (isTaskList) {
      return {
        type: 'taskList',
        content: $(el).children('li').map((_, li) => convertTaskItem($, li)).get(),
      }
    }
    return {
      type: 'bulletList',
      content: $(el).children('li').map((_, li) => ({
        type: 'listItem',
        content: [makeParagraph(convertInline($, li))].filter(Boolean),
      })).get(),
    }
  }

  if (tag === 'ol') {
    return {
      type: 'orderedList',
      content: $(el).children('li').map((_, li) => ({
        type: 'listItem',
        content: [makeParagraph(convertInline($, li))].filter(Boolean),
      })).get(),
    }
  }

  if (tag === 'table') {
    return {
      type: 'table',
      content: $(el).find('tr').map((_, tr) => ({
        type: 'tableRow',
        content: $(tr).children('th, td').map((_, cell) => {
          const isHeader = cell.tagName.toLowerCase() === 'th'
          return {
            type: isHeader ? 'tableHeader' : 'tableCell',
            content: [makeParagraph(convertInline($, cell))].filter(Boolean),
          }
        }).get(),
      })).get(),
    }
  }

  // Fallback: render as paragraph
  const text = $(el).text().trim()
  if (!text) return null
  return { type: 'paragraph', content: [{ type: 'text', text }] }
}

function convertTaskItem($: cheerio.CheerioAPI, li: cheerio.Element): AdfNode {
  const isChecked = $(li).attr('data-checked') === 'true'
  return {
    type: 'taskItem',
    attrs: { state: isChecked ? 'DONE' : 'TODO' },
    content: convertInline($, li),
  }
}

function convertInline($: cheerio.CheerioAPI, el: cheerio.Element): AdfNode[] {
  const nodes: AdfNode[] = []

  $(el).contents().each((_, child) => {
    if (child.type === 'text') {
      const text = (child as cheerio.Text).data
      if (text?.trim()) nodes.push({ type: 'text', text })
      return
    }
    if (child.type !== 'tag') return

    const tag = (child as cheerio.Element).tagName.toLowerCase()
    const innerText = $(child).text()

    if (tag === 'strong' || tag === 'b') {
      nodes.push({ type: 'text', text: innerText, marks: [{ type: 'strong' }] })
    } else if (tag === 'em' || tag === 'i') {
      nodes.push({ type: 'text', text: innerText, marks: [{ type: 'em' }] })
    } else if (tag === 'a') {
      const href = $(child).attr('href')
      nodes.push({ type: 'text', text: innerText, marks: [{ type: 'link', attrs: { href } }] })
    } else {
      nodes.push({ type: 'text', text: innerText })
    }
  })

  return nodes.filter(n => n.text !== '')
}
