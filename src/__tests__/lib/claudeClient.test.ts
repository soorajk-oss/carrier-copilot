// src/__tests__/lib/claudeClient.test.ts

import { generateArtifacts } from '@/lib/claudeClient'
import { CarrierFormData, ParsedFile } from '@/types'
import Anthropic from '@anthropic-ai/sdk'

jest.mock('@anthropic-ai/sdk')

const mockFormData: CarrierFormData = {
  carrierName: 'XYZ Express',
  region: 'APAC',
  goLiveDate: '2026-04-30',
  capabilities: { labelPrint: true, tracking: true, webhooks: true, cod: true, returns: false, multiParcel: false },
}

const mockFiles: ParsedFile[] = [
  { name: 'api-docs.md', type: 'text', content: '# XYZ API\nPOST /shipments' },
]

const mockValidResponse = JSON.stringify({
  checklist: '## Setup & Auth\n- [ ] Configure API key',
  testCases: '## Happy Paths\n1. Create shipment',
  progressTracker: '| Area | Status | Owner | Notes |\n|---|---|---|---|\n| Setup & Auth | Not started | | |',
  communications: {
    internal: '- Integration kicked off\n- Auth pending',
    carrierEmail: 'Hi XYZ team, please confirm auth method.',
  },
})

describe('generateArtifacts', () => {
  it('returns parsed GeneratedArtifacts on valid Claude response', async () => {
    const mockCreate = jest.fn().mockResolvedValue({
      content: [{ type: 'text', text: mockValidResponse }],
    })
    ;(Anthropic as jest.Mock).mockImplementation(() => ({
      messages: { create: mockCreate },
    }))

    const result = await generateArtifacts(mockFormData, mockFiles)
    expect(result.checklist).toContain('Setup & Auth')
    expect(result.testCases).toContain('Happy Paths')
    expect(result.progressTracker).toContain('Not started')
    expect(result.communications.internal).toContain('Auth pending')
  })

  it('strips ```json fences before parsing', async () => {
    const fencedResponse = '```json\n' + mockValidResponse + '\n```'
    const mockCreate = jest.fn().mockResolvedValue({
      content: [{ type: 'text', text: fencedResponse }],
    })
    ;(Anthropic as jest.Mock).mockImplementation(() => ({
      messages: { create: mockCreate },
    }))

    const result = await generateArtifacts(mockFormData, mockFiles)
    expect(result.checklist).toBeDefined()
  })

  it('throws when Claude returns malformed JSON', async () => {
    const mockCreate = jest.fn().mockResolvedValue({
      content: [{ type: 'text', text: 'not json at all' }],
    })
    ;(Anthropic as jest.Mock).mockImplementation(() => ({
      messages: { create: mockCreate },
    }))

    await expect(generateArtifacts(mockFormData, mockFiles)).rejects.toThrow('Failed to parse Claude response')
  })

  it('includes image content blocks for image files', async () => {
    const mockCreate = jest.fn().mockResolvedValue({
      content: [{ type: 'text', text: mockValidResponse }],
    })
    ;(Anthropic as jest.Mock).mockImplementation(() => ({
      messages: { create: mockCreate },
    }))

    const filesWithImage: ParsedFile[] = [
      ...mockFiles,
      { name: 'label.png', type: 'image', content: 'abc123', mediaType: 'image/png' },
    ]

    await generateArtifacts(mockFormData, filesWithImage)

    const callArgs = mockCreate.mock.calls[0][0]
    const userContent = callArgs.messages[0].content
    const imageBlock = userContent.find((b: { type: string }) => b.type === 'image')
    expect(imageBlock).toBeDefined()
    expect(imageBlock.source.type).toBe('base64')
    expect(imageBlock.source.media_type).toBe('image/png')
  })
})
