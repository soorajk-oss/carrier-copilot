// src/__tests__/lib/atlassian.test.ts

import {
  createJiraTicket,
  addJiraComment,
  createConfluencePage,
  getConfluencePageVersion,
  updateConfluencePage,
} from '@/lib/atlassian'

const mockAdf = { version: 1 as const, type: 'doc' as const, content: [] }

beforeEach(() => {
  process.env.ATLASSIAN_BASE_URL = 'https://test.atlassian.net'
  process.env.ATLASSIAN_EMAIL = 'test@test.com'
  process.env.ATLASSIAN_API_TOKEN = 'token123'
  process.env.CONFLUENCE_SPACE_KEY = 'TECH'
  process.env.JIRA_PROJECT_KEY = 'CI'
})

describe('createJiraTicket', () => {
  it('posts to Jira REST API and returns ticket URL', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ key: 'CI-42', self: 'https://test.atlassian.net/rest/api/3/issue/CI-42' }),
    } as Response)

    const result = await createJiraTicket('Integration: XYZ Express', mockAdf)
    expect(result.url).toBe('https://test.atlassian.net/browse/CI-42')
    const call = (global.fetch as jest.Mock).mock.calls[0]
    expect(call[0]).toBe('https://test.atlassian.net/rest/api/3/issue')
    const body = JSON.parse(call[1].body)
    expect(body.fields.project.key).toBe('CI')
    expect(body.fields.description).toEqual(mockAdf)
  })
})

describe('addJiraComment', () => {
  it('posts comment to ticket and returns comment URL', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: '10001', self: 'https://test.atlassian.net/rest/api/3/issue/CI-42/comment/10001' }),
    } as Response)

    const result = await addJiraComment('CI-42', mockAdf)
    expect(result.url).toContain('CI-42')
    const call = (global.fetch as jest.Mock).mock.calls[0]
    expect(call[0]).toContain('/issue/CI-42/comment')
  })
})

describe('getConfluencePageVersion', () => {
  it('returns current version number from Confluence API', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ version: { number: 5 } }),
    } as Response)

    const version = await getConfluencePageVersion('12345')
    expect(version).toBe(5)
    const call = (global.fetch as jest.Mock).mock.calls[0]
    expect(call[0]).toContain('/wiki/rest/api/content/12345?expand=version')
  })
})

describe('updateConfluencePage', () => {
  it('fetches current version then updates page with incremented version', async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ version: { number: 3 } }) } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: '12345', _links: { webui: '/spaces/TECH/pages/12345' } }) } as Response)

    const result = await updateConfluencePage('12345', 'Updated Title', mockAdf)
    expect(result.url).toContain('atlassian.net')

    const updateCall = (global.fetch as jest.Mock).mock.calls[1]
    const body = JSON.parse(updateCall[1].body)
    expect(body.version.number).toBe(4) // incremented from 3
  })
})
