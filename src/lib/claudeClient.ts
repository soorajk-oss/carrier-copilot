// src/lib/claudeClient.ts

import Anthropic from '@anthropic-ai/sdk'
import { CarrierFormData, GeneratedArtifacts, ParsedFile } from '@/types'

const SYSTEM_PROMPT = `You are a Technical Product Manager for Carrier Integrations at Locus.

Your job is to turn carrier-related inputs (API docs, PDFs, labels, notes, images) into
four structured artifacts. Always return a single JSON object — no other text before or after it.

The JSON must match this exact shape:
{
  "checklist": "<markdown checklist>",
  "testCases": "<markdown test cases>",
  "progressTracker": "<markdown table>",
  "communications": {
    "internal": "<markdown bullet list summary>",
    "carrierEmail": "<markdown email body>"
  }
}

1. checklist — Markdown checklist grouped by these sections (use ## headings):
   - Setup & Auth
   - Label & Manifest Mapping
   - Service Codes & Products
   - Tracking Events & Status Mapping
   - Callbacks / Webhooks
   - Error Handling & Retries
   - Reporting & Reconciliation
   Under each section, list concrete implementation-ready items as - [ ] checkboxes.
   Base items on the provided docs. Label assumptions clearly with "(assumption)".

2. testCases — Numbered Markdown list grouped by:
   - Happy Paths
   - Edge Cases (COD, returns, international, multi-parcel)
   - Failure Scenarios (auth errors, label failures, tracking gaps)
   Each test case: short name, preconditions, expected result.

3. progressTracker — Markdown table:
   | Area | Status | Owner | Notes |
   Pre-fill Area with checklist section names. Set Status to "Not started". Leave Owner blank.
   Add Notes only where something is blocked or unclear from the docs.

4. communications.internal — Short Markdown bullet list (5-8 items using - prefix) of:
   what is understood, what is done, what is pending, what is needed from the carrier.
   Written to be pasted into Jira or Slack.

5. communications.carrierEmail — Polite Markdown email to the carrier asking for
   any missing information or clarifications found in the docs. If nothing is missing, say so.

Style: concise, technical, time-poor audience. Do not invent carrier behaviour.`

export async function generateArtifacts(
  formData: CarrierFormData,
  files: ParsedFile[]
): Promise<GeneratedArtifacts> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  const textFiles = files.filter(f => f.type === 'text')
  const imageFiles = files.filter(f => f.type === 'image')

  const capabilitiesList = Object.entries(formData.capabilities)
    .filter(([, v]) => v)
    .map(([k]) => k)
    .join(', ')

  const textBlock = [
    `Carrier: ${formData.carrierName}`,
    `Region: ${formData.region}`,
    `Go-live: ${formData.goLiveDate}`,
    `Capabilities: ${capabilitiesList}`,
    '',
    ...textFiles.map(f => `--- ${f.name} ---\n${f.content}`),
  ].join('\n')

  type ContentBlock =
    | { type: 'text'; text: string }
    | { type: 'image'; source: { type: 'base64'; media_type: 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp'; data: string } }

  const userContent: ContentBlock[] = [{ type: 'text', text: textBlock }]

  for (const img of imageFiles) {
    userContent.push({
      type: 'image',
      source: { type: 'base64', media_type: img.mediaType! as 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp', data: img.content },
    })
  }

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 8192,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userContent }],
  })

  const rawText = response.content
    .filter(block => block.type === 'text')
    .map(block => (block as { type: 'text'; text: string }).text)
    .join('')

  // Strip markdown code fences (known model behaviour even when instructed otherwise)
  const stripped = rawText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()

  let parsed: GeneratedArtifacts
  try {
    parsed = JSON.parse(stripped)
  } catch {
    throw new Error(`Failed to parse Claude response: ${stripped.slice(0, 200)}`)
  }

  return parsed
}
