// src/app/review/page.tsx
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArtifactEditor } from '@/components/ArtifactEditor'
import { useArtifacts } from '@/context/ArtifactContext'
import { GeneratedArtifacts } from '@/types'

export default function ReviewPage() {
  const router = useRouter()
  const { artifacts, setArtifacts } = useArtifacts()
  const [editedHtml, setEditedHtml] = useState<Record<string, string>>({})

  // Guard: redirect if no artifacts (e.g. direct URL access or refresh)
  useEffect(() => {
    if (!artifacts) {
      router.replace('/')
    }
  }, [artifacts, router])

  if (!artifacts) return null

  function handleChange(key: string, html: string) {
    setEditedHtml(prev => ({ ...prev, [key]: html }))
  }

  function handleProceed() {
    // Merge HTML edits back into artifacts for export screen
    setArtifacts({
      ...artifacts!,
      _editedHtml: editedHtml,
    } as GeneratedArtifacts & { _editedHtml: Record<string, string> })
    router.push('/export')
  }

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Review & Edit Artifacts</h1>
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/')}
            className="px-4 py-2 text-sm text-gray-600 border rounded hover:bg-gray-50"
          >
            ← Back
          </button>
          <button
            onClick={handleProceed}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Proceed to Export →
          </button>
        </div>
      </div>

      <ArtifactEditor
        label="Integration Checklist"
        markdown={artifacts.checklist}
        onChange={html => handleChange('checklist', html)}
      />
      <ArtifactEditor
        label="Test Scenarios"
        markdown={artifacts.testCases}
        onChange={html => handleChange('testCases', html)}
      />
      <ArtifactEditor
        label="Progress Tracker"
        markdown={artifacts.progressTracker}
        onChange={html => handleChange('progressTracker', html)}
      />
      <ArtifactEditor
        label="Internal Summary"
        markdown={artifacts.communications.internal}
        onChange={html => handleChange('internal', html)}
      />
      <ArtifactEditor
        label="Carrier Email Draft"
        markdown={artifacts.communications.carrierEmail}
        onChange={html => handleChange('carrierEmail', html)}
      />
    </div>
  )
}
