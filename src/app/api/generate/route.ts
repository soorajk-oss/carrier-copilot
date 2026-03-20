// src/app/api/generate/route.ts

import { parseFile, fetchUrl } from '@/lib/fileParser'
import { generateArtifacts } from '@/lib/claudeClient'
import { CarrierFormData, ParsedFile } from '@/types'

const MAX_FILES = 10
const MAX_FILE_SIZE = 4 * 1024 * 1024       // 4MB for non-images
const MAX_IMAGE_SIZE = 5 * 1024 * 1024      // 5MB for images
const MAX_IMAGES = 5
const IMAGE_TYPES = ['image/png', 'image/jpeg']

export async function POST(req: Request) {
  const formData = await req.formData()

  const carrierName = formData.get('carrierName') as string
  const region = formData.get('region') as string
  const goLiveDate = formData.get('goLiveDate') as string
  const capabilities = JSON.parse(formData.get('capabilities') as string)
  const url = formData.get('url') as string | null

  const files = formData.getAll('files') as File[]

  if (files.length === 0 && !url) {
    return Response.json({ error: 'Please provide at least one file or URL.' }, { status: 400 })
  }

  if (files.length > MAX_FILES) {
    return Response.json({ error: `Maximum ${MAX_FILES} files allowed.` }, { status: 400 })
  }

  const imageFiles = files.filter(f => IMAGE_TYPES.includes(f.type))
  const nonImageFiles = files.filter(f => !IMAGE_TYPES.includes(f.type))

  for (const file of nonImageFiles) {
    if (file.size > MAX_FILE_SIZE) {
      return Response.json(
        { error: `File "${file.name}" exceeds the 4MB limit.` },
        { status: 400 }
      )
    }
  }

  if (imageFiles.length > MAX_IMAGES) {
    return Response.json({ error: `Maximum ${MAX_IMAGES} images allowed.` }, { status: 400 })
  }

  for (const file of imageFiles) {
    if (file.size > MAX_IMAGE_SIZE) {
      return Response.json(
        { error: `Image "${file.name}" exceeds the 5MB limit.` },
        { status: 400 }
      )
    }
  }

  const parsedFiles: ParsedFile[] = []

  for (const file of files) {
    try {
      parsedFiles.push(await parseFile(file))
    } catch (err: unknown) {
      return Response.json(
        { error: `Could not parse file "${file.name}": ${(err as Error).message}` },
        { status: 400 }
      )
    }
  }

  if (url) {
    try {
      const text = await fetchUrl(url)
      parsedFiles.push({ name: url, type: 'text', content: text })
    } catch (err: unknown) {
      return Response.json({ error: (err as Error).message }, { status: 400 })
    }
  }

  const carrierFormData: CarrierFormData = { carrierName, region, goLiveDate, capabilities, url: url ?? undefined }

  try {
    const artifacts = await generateArtifacts(carrierFormData, parsedFiles)
    return Response.json(artifacts)
  } catch (err: unknown) {
    console.error('[generate] ERROR:', err)
    return Response.json(
      { error: `Generation failed: ${(err as Error).message}` },
      { status: 500 }
    )
  }
}
