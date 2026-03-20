import { htmlToAdf } from '@/lib/htmlToAdf'
import { createConfluencePage, updateConfluencePage } from '@/lib/atlassian'

export async function POST(req: Request) {
  const body = await req.json()
  const { action, title, allHtml } = body

  try {
    const adf = htmlToAdf(allHtml)

    if (action === 'create') {
      const result = await createConfluencePage(title, adf)
      return Response.json(result)
    }

    if (action === 'update') {
      const { pageId } = body
      const result = await updateConfluencePage(pageId, title, adf)
      return Response.json(result)
    }

    return Response.json({ error: `Unknown action: ${action}` }, { status: 400 })
  } catch (err: unknown) {
    return Response.json({ error: (err as Error).message }, { status: 500 })
  }
}
