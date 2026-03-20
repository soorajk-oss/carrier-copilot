import { POST } from '@/app/api/export/jira/route'
import * as atlassian from '@/lib/atlassian'
import * as htmlToAdfModule from '@/lib/htmlToAdf'

jest.mock('@/lib/atlassian')
jest.mock('@/lib/htmlToAdf')

const mockAdf = { version: 1 as const, type: 'doc' as const, content: [] }

beforeEach(() => {
  ;(htmlToAdfModule.htmlToAdf as jest.Mock).mockReturnValue(mockAdf)
})

describe('POST /api/export/jira', () => {
  it('creates a Jira ticket when action is "create"', async () => {
    ;(atlassian.createJiraTicket as jest.Mock).mockResolvedValue({
      url: 'https://test.atlassian.net/browse/CI-1',
      message: 'Created CI-1',
    })

    const req = new Request('http://localhost/api/export/jira', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', summary: 'XYZ Integration', checklistHtml: '<p>checklist</p>' }),
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.url).toBe('https://test.atlassian.net/browse/CI-1')
  })

  it('adds a comment when action is "comment"', async () => {
    ;(atlassian.addJiraComment as jest.Mock).mockResolvedValue({
      url: 'https://test.atlassian.net/browse/CI-42?focusedCommentId=1',
      message: 'Commented on CI-42',
    })

    const req = new Request('http://localhost/api/export/jira', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'comment', ticketId: 'CI-42', internalHtml: '<p>summary</p>' }),
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.url).toContain('CI-42')
  })

  it('returns 400 for unknown action', async () => {
    const req = new Request('http://localhost/api/export/jira', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'unknown' }),
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })
})
