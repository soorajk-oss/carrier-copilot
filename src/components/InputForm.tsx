// src/components/InputForm.tsx
'use client'

import { useState, useRef } from 'react'
import { CarrierFormData } from '@/types'

const IMAGE_TYPES = ['image/png', 'image/jpeg']
const MAX_FILES = 10
const MAX_FILE_SIZE = 4 * 1024 * 1024
const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const MAX_IMAGES = 5

interface Props {
  onSubmit: (formData: CarrierFormData, files: File[]) => void
  loading: boolean
}

export function InputForm({ onSubmit, loading }: Props) {
  const [carrierName, setCarrierName] = useState('')
  const [region, setRegion] = useState('')
  const [goLiveDate, setGoLiveDate] = useState('')
  const [capabilities, setCapabilities] = useState({
    labelPrint: false, tracking: false, webhooks: false,
    cod: false, returns: false, multiParcel: false,
  })
  const [url, setUrl] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [fileError, setFileError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const hasInput = files.length > 0 || url.trim().length > 0

  function validateAndSetFiles(newFiles: File[]) {
    setFileError(null)
    const all = [...files, ...newFiles]
    if (all.length > MAX_FILES) {
      setFileError(`Maximum ${MAX_FILES} files allowed.`)
      return
    }
    const images = all.filter(f => IMAGE_TYPES.includes(f.type))
    if (images.length > MAX_IMAGES) {
      setFileError(`Maximum ${MAX_IMAGES} images allowed.`)
      return
    }
    for (const f of newFiles) {
      const limit = IMAGE_TYPES.includes(f.type) ? MAX_IMAGE_SIZE : MAX_FILE_SIZE
      if (f.size > limit) {
        setFileError(`"${f.name}" exceeds the size limit.`)
        return
      }
    }
    setFiles(all)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    validateAndSetFiles(Array.from(e.dataTransfer.files))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    onSubmit({ carrierName, region, goLiveDate, capabilities, url: url || undefined }, files)
  }

  const capabilityLabels: Record<keyof typeof capabilities, string> = {
    labelPrint: 'Label Print', tracking: 'Tracking', webhooks: 'Webhooks',
    cod: 'COD', returns: 'Returns', multiParcel: 'Multi-Parcel',
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-8 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Carrier Integration Copilot</h1>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Carrier Name *</label>
          <input
            required
            value={carrierName}
            onChange={e => setCarrierName(e.target.value)}
            className="mt-1 block w-full rounded border-gray-300 shadow-sm p-2 border"
            placeholder="e.g. XYZ Express"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Region *</label>
          <input
            required
            value={region}
            onChange={e => setRegion(e.target.value)}
            className="mt-1 block w-full rounded border-gray-300 shadow-sm p-2 border"
            placeholder="e.g. APAC, SEA, India"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Go-Live Date *</label>
          <input
            required
            type="date"
            value={goLiveDate}
            onChange={e => setGoLiveDate(e.target.value)}
            className="mt-1 block w-full rounded border-gray-300 shadow-sm p-2 border"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Capabilities</label>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(capabilities) as Array<keyof typeof capabilities>).map(cap => (
            <label key={cap} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={capabilities[cap]}
                onChange={e => setCapabilities(prev => ({ ...prev, [cap]: e.target.checked }))}
              />
              {capabilityLabels[cap]}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Upload Documents</label>
        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          onClick={() => fileInputRef.current?.click()}
          className="mt-1 border-2 border-dashed border-gray-300 rounded p-6 text-center cursor-pointer hover:border-blue-400"
        >
          <p className="text-sm text-gray-500">
            Drop files here or click to upload<br />
            PDF, Word, Excel, Markdown, Images (PNG/JPG)
          </p>
          {files.length > 0 && (
            <ul className="mt-2 text-sm text-left space-y-1">
              {files.map(f => (
                <li key={f.name} className="text-gray-700">✓ {f.name}</li>
              ))}
            </ul>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.xlsx,.md,.txt,.png,.jpg,.jpeg"
          className="hidden"
          onChange={e => validateAndSetFiles(Array.from(e.target.files ?? []))}
        />
        {fileError && <p className="mt-1 text-sm text-red-600">{fileError}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">API Docs URL (optional)</label>
        <input
          type="url"
          value={url}
          onChange={e => setUrl(e.target.value)}
          className="mt-1 block w-full rounded border-gray-300 shadow-sm p-2 border"
          placeholder="https://carrier.example.com/api-docs"
        />
      </div>

      <button
        type="submit"
        disabled={!hasInput || loading}
        className="w-full bg-blue-600 text-white py-2 px-4 rounded font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Generating...' : 'Generate Artifacts'}
      </button>
    </form>
  )
}
