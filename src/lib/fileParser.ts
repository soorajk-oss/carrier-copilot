// src/lib/fileParser.ts

import { ParsedFile } from '@/types'
import * as cheerio from 'cheerio'

const SUPPORTED_IMAGE_TYPES = ['image/png', 'image/jpeg']
const FETCH_TIMEOUT_MS = 10_000

export async function parseFile(file: File): Promise<ParsedFile> {
  const mimeType = file.type

  if (SUPPORTED_IMAGE_TYPES.includes(mimeType)) {
    const buffer = await file.arrayBuffer()
    const base64 = Buffer.from(buffer).toString('base64')
    return { name: file.name, type: 'image', content: base64, mediaType: mimeType as 'image/png' | 'image/jpeg' }
  }

  if (mimeType === 'text/markdown' || mimeType === 'text/plain') {
    const text = await file.text()
    return { name: file.name, type: 'text', content: text }
  }

  if (mimeType === 'application/pdf') {
    const buffer = Buffer.from(await file.arrayBuffer())
    const { PDFParse } = await import('pdf-parse')
    const parser = new PDFParse({ data: new Uint8Array(buffer) })
    const result = await parser.getText()
    const text = result.text ?? ''
    if (!text.trim()) throw new Error(`No text could be extracted from PDF: ${file.name}`)
    return { name: file.name, type: 'text', content: text }
  }

  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const buffer = await file.arrayBuffer()
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer: Buffer.from(buffer) })
    if (!result.value.trim()) throw new Error(`No text could be extracted from Word document: ${file.name}`)
    return { name: file.name, type: 'text', content: result.value }
  }

  if (mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
    const buffer = await file.arrayBuffer()
    const XLSX = await import('xlsx')
    const workbook = XLSX.read(buffer)
    const text = workbook.SheetNames.map((name) => {
      const sheet = workbook.Sheets[name]
      return `Sheet: ${name}\n${XLSX.utils.sheet_to_csv(sheet)}`
    }).join('\n\n')
    if (!text.trim()) throw new Error(`No text could be extracted from Excel file: ${file.name}`)
    return { name: file.name, type: 'text', content: text }
  }

  throw new Error(`Unsupported file type: ${mimeType}`)
}

export async function fetchUrl(url: string): Promise<string> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

  let response: Response
  try {
    response = await fetch(url, { signal: controller.signal })
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`URL fetch timed out after ${FETCH_TIMEOUT_MS / 1000}s: ${url}`)
    }
    throw err
  } finally {
    clearTimeout(timeout)
  }

  if (!response.ok) {
    throw new Error(`URL fetch failed with status ${response.status} ${response.statusText}: ${url}`)
  }

  const html = await response.text()
  const $ = cheerio.load(html)
  $('script, style, nav, footer, header').remove()
  return $('body').text().replace(/\s+/g, ' ').trim()
}
