// src/__tests__/api/generate.test.ts

import { POST } from '@/app/api/generate/route'
import * as fileParser from '@/lib/fileParser'
import * as claudeClient from '@/lib/claudeClient'

jest.mock('@/lib/fileParser')
jest.mock('@/lib/claudeClient')

const mockArtifacts = {
  checklist: '## Setup & Auth\n- [ ] item',
  testCases: '## Happy Paths\n1. test',
  progressTracker: '| Area | Status | Owner | Notes |',
  communications: { internal: '- status', carrierEmail: 'Hi carrier' },
}

function makeFormData(overrides: Record<string, string> = {}) {
  const fd = new FormData()
  fd.append('carrierName', overrides.carrierName ?? 'XYZ')
  fd.append('region', overrides.region ?? 'APAC')
  fd.append('goLiveDate', overrides.goLiveDate ?? '2026-04-30')
  fd.append('capabilities', JSON.stringify({ labelPrint: true, tracking: false, webhooks: false, cod: false, returns: false, multiParcel: false }))
  return fd
}

describe('POST /api/generate', () => {
  it('returns 400 when no files and no URL provided', async () => {
    const req = new Request('http://localhost/api/generate', {
      method: 'POST',
      body: makeFormData(),
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toMatch(/file or URL/)
  })

  it('returns 400 when more than 10 files provided', async () => {
    const fd = makeFormData()
    for (let i = 0; i < 11; i++) {
      fd.append('files', new File(['content'], `file${i}.md`, { type: 'text/markdown' }))
    }
    const req = new Request('http://localhost/api/generate', { method: 'POST', body: fd })
    const res = await POST(req)
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error).toMatch(/10 files/)
  })

  it('calls Claude and returns artifacts on valid input', async () => {
    ;(fileParser.parseFile as jest.Mock).mockResolvedValue({
      name: 'doc.md', type: 'text', content: 'api docs content',
    })
    ;(claudeClient.generateArtifacts as jest.Mock).mockResolvedValue(mockArtifacts)

    const fd = makeFormData()
    fd.append('files', new File(['content'], 'doc.md', { type: 'text/markdown' }))
    const req = new Request('http://localhost/api/generate', { method: 'POST', body: fd })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.checklist).toContain('Setup & Auth')
  })
})
