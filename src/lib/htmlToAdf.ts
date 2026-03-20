// src/lib/htmlToAdf.ts
// Converts TipTap HTML output to Atlassian Document Format (ADF)

// eslint-disable-next-line @typescript-eslint/no-require-imports
const cheerio = require('cheerio') as typeof import('cheerio')

type CheerioAPI = ReturnType<typeof cheerio.load>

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

// Internal type alias for cheerio element nodes (avoids domhandler version conflict)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CheerioEl = any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CheerioTextNode = any

let _localIdCounter = 0
function localId() { return `local-${++_localIdCounter}` }

export function htmlToAdf(html: string): AdfDoc {
  _localIdCounter = 0
  const $ = cheerio.load(`<body>${html}</body>`, { xmlMode: false })
  const content: AdfNode[] = []

  $('body').children().each((_: number, el: CheerioEl) => {
    const node = convertElement($, el)
    if (node) content.push(node)
  })

  return { version: 1, type: 'doc', content }
}

function makeParagraph(content: AdfNode[]): AdfNode | null {
  if (content.length === 0) return null
  return { type: 'paragraph', content }
}

function convertElement($: CheerioAPI, el: CheerioEl): AdfNode | null {
  if (el.type !== 'tag') return null
  const tag = (el.tagName || el.name || '').toLowerCase()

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
        attrs: { localId: localId() },
        content: $(el).children('li').map((_: number, li: CheerioEl) => convertTaskItem($, li)).get(),
      }
    }
    return {
      type: 'bulletList',
      content: $(el).children('li').map((_: number, li: CheerioEl) => ({
        type: 'listItem',
        content: [makeParagraph(convertInline($, li))].filter(Boolean),
      })).get(),
    }
  }

  if (tag === 'ol') {
    return {
      type: 'orderedList',
      content: $(el).children('li').map((_: number, li: CheerioEl) => ({
        type: 'listItem',
        content: [makeParagraph(convertInline($, li))].filter(Boolean),
      })).get(),
    }
  }

  if (tag === 'table') {
    return {
      type: 'table',
      content: $(el).find('tr').map((_: number, tr: CheerioEl) => ({
        type: 'tableRow',
        content: $(tr).children('th, td').map((_2: number, cell: CheerioEl) => {
          const cellTag = (cell.tagName || cell.name || '').toLowerCase()
          const isHeader = cellTag === 'th'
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

function convertTaskItem($: CheerioAPI, li: CheerioEl): AdfNode {
  const isChecked = $(li).attr('data-checked') === 'true'
  return {
    type: 'taskItem',
    attrs: { localId: localId(), state: isChecked ? 'DONE' : 'TODO' },
    content: convertInline($, li),
  }
}

function convertInline($: CheerioAPI, el: CheerioEl): AdfNode[] {
  const nodes: AdfNode[] = []

  $(el).contents().each((_: number, child: CheerioTextNode) => {
    if (child.type === 'text') {
      const text = child.data as string | undefined
      if (text?.trim()) nodes.push({ type: 'text', text })
      return
    }
    if (child.type !== 'tag') return

    const tag = (child.tagName || child.name || '').toLowerCase()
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
