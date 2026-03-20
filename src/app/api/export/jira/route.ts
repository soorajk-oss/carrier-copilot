import { htmlToAdf } from '@/lib/htmlToAdf'
import { createJiraTicket, addJiraComment } from '@/lib/atlassian'

export async function POST(req: Request) {
  const body = await req.json()
const { action } = body

  try {
    if (action === 'create') {
      const { summary, checklistHtml, projectKey, workArea, teamName, track } = body
      const adf = htmlToAdf(checklistHtml)
      console.log('[jira create] adf:', JSON.stringify(adf).slice(0, 500))
      const result = await createJiraTicket(summary, adf, projectKey, { workArea, teamName, track })
      return Response.json(result)
    }

    if (action === 'comment') {
      const { ticketId, internalHtml } = body
      const adf = htmlToAdf(internalHtml)
      const result = await addJiraComment(ticketId, adf)
      return Response.json(result)
    }

    return Response.json({ error: `Unknown action: ${action}` }, { status: 400 })
  } catch (err: unknown) {
    console.error('[jira]', err instanceof Error ? err.message : err)
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 })
  }
}
