// src/__tests__/lib/fileParser.test.ts

import { parseFile, fetchUrl } from '@/lib/fileParser'

describe('parseFile', () => {
  it('reads markdown files as plain text', async () => {
    const mockFile = new File(['# Hello\n- item'], 'test.md', { type: 'text/markdown' })
    const result = await parseFile(mockFile)
    expect(result.type).toBe('text')
    expect(result.content).toBe('# Hello\n- item')
    expect(result.name).toBe('test.md')
  })

  it('converts images to base64 with correct media type', async () => {
    const bytes = new Uint8Array([137, 80, 78, 71]) // PNG magic bytes
    const mockFile = new File([bytes], 'label.png', { type: 'image/png' })
    const result = await parseFile(mockFile)
    expect(result.type).toBe('image')
    expect(result.mediaType).toBe('image/png')
    expect(result.content).toMatch(/^[A-Za-z0-9+/]+=*$/) // valid base64
  })

  it('throws for unsupported file types', async () => {
    const mockFile = new File(['data'], 'file.xyz', { type: 'application/xyz' })
    await expect(parseFile(mockFile)).rejects.toThrow('Unsupported file type')
  })
})

describe('fetchUrl', () => {
  it('strips HTML tags and returns plain text', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      text: async () => '<html><body><h1>API Docs</h1><p>Overview</p></body></html>',
    } as Response)

    const result = await fetchUrl('https://example.com/api-docs')
    expect(result).toContain('API Docs')
    expect(result).toContain('Overview')
    expect(result).not.toContain('<h1>')
    expect(result).not.toContain('<p>')
  })

  it('throws when URL returns non-200 status', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
    } as Response)

    await expect(fetchUrl('https://example.com/missing')).rejects.toThrow('404')
  })

  it('throws when fetch times out', async () => {
    global.fetch = jest.fn().mockRejectedValue(new DOMException('The operation was aborted', 'AbortError'))
    await expect(fetchUrl('https://example.com/slow')).rejects.toThrow('timed out')
  })
})
