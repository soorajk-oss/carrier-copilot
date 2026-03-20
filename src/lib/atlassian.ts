// src/lib/atlassian.ts

import { ExportResult } from '@/types'

type AdfDoc = { version: 1; type: 'doc'; content: unknown[] }

function authHeader(): string {
  const email = process.env.ATLASSIAN_EMAIL!
  const token = process.env.ATLASSIAN_API_TOKEN!
  return 'Basic ' + Buffer.from(`${email}:${token}`).toString('base64')
}

function baseUrl(): string {
  return process.env.ATLASSIAN_BASE_URL!
}

async function atlassianFetch(url: string, options: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers ?? {}),
      'Authorization': authHeader(),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Atlassian API error ${res.status}: ${body}`)
  }
  return res
}

interface JiraCustomFields {
  workArea?: string
  teamName?: string
  track?: string
}

export async function createJiraTicket(summary: string, descriptionAdf: AdfDoc, projectKey?: string, customFields?: JiraCustomFields): Promise<ExportResult> {
  const resolvedKey = projectKey || (process.env.JIRA_PROJECT_KEY ?? '').split(',')[0].trim()
  const res = await atlassianFetch(`${baseUrl()}/rest/api/3/issue`, {
    method: 'POST',
    body: JSON.stringify({
      fields: {
        project: { key: resolvedKey },
        summary,
        description: descriptionAdf,
        issuetype: { name: 'Story' },
        ...(customFields?.workArea && { customfield_12093: { value: customFields.workArea } }),
        ...(customFields?.teamName && { customfield_12129: { value: customFields.teamName } }),
        ...(customFields?.track && { customfield_12699: { value: customFields.track } }),
      },
    }),
  })
  const data = await res.json()
  return {
    url: `${baseUrl()}/browse/${data.key}`,
    message: `Created Jira ticket ${data.key}`,
  }
}

export async function addJiraComment(ticketId: string, bodyAdf: AdfDoc): Promise<ExportResult> {
  const res = await atlassianFetch(`${baseUrl()}/rest/api/3/issue/${ticketId}/comment`, {
    method: 'POST',
    body: JSON.stringify({ body: bodyAdf }),
  })
  const data = await res.json()
  return {
    url: `${baseUrl()}/browse/${ticketId}?focusedCommentId=${data.id}`,
    message: `Added comment to ${ticketId}`,
  }
}

export async function createConfluencePage(title: string, bodyAdf: AdfDoc): Promise<ExportResult> {
  const res = await atlassianFetch(`${baseUrl()}/wiki/rest/api/content`, {
    method: 'POST',
    body: JSON.stringify({
      type: 'page',
      title,
      space: { key: process.env.CONFLUENCE_SPACE_KEY },
      body: { atlas_doc_format: { value: JSON.stringify(bodyAdf), representation: 'atlas_doc_format' } },
    }),
  })
  const data = await res.json()
  return {
    url: `${baseUrl()}/wiki${data._links.webui}`,
    message: `Created Confluence page: ${title}`,
  }
}

export async function getConfluencePageVersion(pageId: string): Promise<number> {
  const res = await atlassianFetch(
    `${baseUrl()}/wiki/rest/api/content/${pageId}?expand=version`,
    { method: 'GET' }
  )
  const data = await res.json()
  return data.version.number
}

export async function updateConfluencePage(
  pageId: string,
  title: string,
  bodyAdf: AdfDoc
): Promise<ExportResult> {
  const currentVersion = await getConfluencePageVersion(pageId)
  const res = await atlassianFetch(`${baseUrl()}/wiki/rest/api/content/${pageId}`, {
    method: 'PUT',
    body: JSON.stringify({
      type: 'page',
      title,
      version: { number: currentVersion + 1 },
      body: { atlas_doc_format: { value: JSON.stringify(bodyAdf), representation: 'atlas_doc_format' } },
    }),
  })
  const data = await res.json()
  return {
    url: `${baseUrl()}/wiki${data._links.webui}`,
    message: `Updated Confluence page: ${title}`,
  }
}
