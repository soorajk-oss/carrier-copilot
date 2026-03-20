import { POST } from '@/app/api/export/confluence/route'
import * as atlassian from '@/lib/atlassian'
import * as htmlToAdfModule from '@/lib/htmlToAdf'

jest.mock('@/lib/atlassian')
jest.mock('@/lib/htmlToAdf')

const mockAdf = { version: 1 as const, type: 'doc' as const, content: [] }

beforeEach(() => {
  ;(htmlToAdfModule.htmlToAdf as jest.Mock).mockReturnValue(mockAdf)
})

describe('POST /api/export/confluence', () => {
  it('creates a new page when action is "create"', async () => {
    ;(atlassian.createConfluencePage as jest.Mock).mockResolvedValue({
      url: 'https://test.atlassian.net/wiki/spaces/TECH/pages/12345',
      message: 'Created page',
    })

    const req = new Request('http://localhost/api/export/confluence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', title: 'XYZ Integration', allHtml: '<p>content</p>' }),
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.url).toContain('atlassian.net')
  })

  it('updates a page when action is "update"', async () => {
    ;(atlassian.updateConfluencePage as jest.Mock).mockResolvedValue({
      url: 'https://test.atlassian.net/wiki/spaces/TECH/pages/99999',
      message: 'Updated page',
    })

    const req = new Request('http://localhost/api/export/confluence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update', pageId: '99999', title: 'XYZ Integration', allHtml: '<p>content</p>' }),
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
  })
})
