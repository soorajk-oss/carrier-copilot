// src/app/export/page.tsx
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ExportPanel } from '@/components/ExportPanel'
import { useArtifacts } from '@/context/ArtifactContext'
import { ArtifactsWithHtml } from '@/types'

// Combine all artifact sections into one HTML block for Confluence full-page export
function buildAllHtml(artifacts: ArtifactsWithHtml): string {
  const h = artifacts._editedHtml ?? {}
  return [
    h.checklist ?? '',
    h.testCases ?? '',
    h.progressTracker ?? '',
    h.internal ?? '',
    h.carrierEmail ?? '',
  ].join('\n')
}

export default function ExportPage() {
  const router = useRouter()
  const { artifacts, formData } = useArtifacts()

  useEffect(() => {
    if (!artifacts) router.replace('/')
  }, [artifacts, router])

  if (!artifacts || !formData) return null

  const withHtml = artifacts as ArtifactsWithHtml
  const h = withHtml._editedHtml ?? {}

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Export Artifacts</h1>
        <button
          onClick={() => router.push('/review')}
          className="px-4 py-2 text-sm text-gray-600 border rounded hover:bg-gray-50"
        >
          ← Back to Review
        </button>
      </div>
      <p className="text-sm text-gray-500">
        Carrier: <strong>{formData.carrierName}</strong> · {formData.region} · Go-live: {formData.goLiveDate}
      </p>
      <ExportPanel
        checklistHtml={h.checklist ?? ''}
        internalHtml={h.internal ?? ''}
        allHtml={buildAllHtml(withHtml)}
        carrierName={formData.carrierName}
      />
    </div>
  )
}
