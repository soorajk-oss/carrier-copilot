// src/app/page.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { InputForm } from '@/components/InputForm'
import { useArtifacts } from '@/context/ArtifactContext'
import { CarrierFormData, GeneratedArtifacts } from '@/types'

export default function HomePage() {
  const router = useRouter()
  const { setFormData, setArtifacts } = useArtifacts()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(formData: CarrierFormData, files: File[]) {
    setLoading(true)
    setError(null)

    const fd = new FormData()
    fd.append('carrierName', formData.carrierName)
    fd.append('region', formData.region)
    fd.append('goLiveDate', formData.goLiveDate)
    fd.append('capabilities', JSON.stringify(formData.capabilities))
    if (formData.url) fd.append('url', formData.url)
    files.forEach(f => fd.append('files', f))

    try {
      const res = await fetch('/api/generate', { method: 'POST', body: fd })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Generation failed. Please try again.')
        return
      }

      setFormData(formData)
      setArtifacts(data as GeneratedArtifacts)
      router.push('/review')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <InputForm onSubmit={handleSubmit} loading={loading} />
      {error && (
        <div className="max-w-2xl mx-auto px-8 mt-4">
          <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded p-3">{error}</p>
        </div>
      )}
    </div>
  )
}
