import { htmlToAdf } from '@/lib/htmlToAdf'
import { createConfluencePage, updateConfluencePage } from '@/lib/atlassian'

export async function POST(req: Request) {
  const body = await req.json()
  const { action } = body

  try {
    if (action === 'create') {
      const { title, allHtml } = body
      const adf = htmlToAdf(allHtml)
      const result = await createConfluencePage(title, adf)
      return Response.json(result)
    }

    if (action === 'update') {
      const { title, allHtml, pageId } = body
      const adf = htmlToAdf(allHtml)
      const result = await updateConfluencePage(pageId, title, adf)
      return Response.json(result)
    }

    return Response.json({ error: `Unknown action: ${action}` }, { status: 400 })
  } catch (err: unknown) {
    return Response.json({ error: err instanceof Error ? err.message : String(err) }, { status: 500 })
  }
}
