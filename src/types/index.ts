// src/types/index.ts

export interface CarrierFormData {
  carrierName: string
  region: string
  goLiveDate: string
  capabilities: {
    labelPrint: boolean
    tracking: boolean
    webhooks: boolean
    cod: boolean
    returns: boolean
    multiParcel: boolean
  }
  url?: string
}

export interface GeneratedArtifacts {
  checklist: string        // Markdown
  testCases: string        // Markdown
  progressTracker: string  // Markdown table
  communications: {
    internal: string       // Markdown bullet list
    carrierEmail: string   // Markdown
  }
}

export interface ArtifactContextValue {
  formData: CarrierFormData | null
  artifacts: GeneratedArtifacts | null
  setFormData: (data: CarrierFormData) => void
  setArtifacts: (artifacts: GeneratedArtifacts) => void
  clearArtifacts: () => void
}

export interface ParsedFile {
  name: string
  type: 'text' | 'image'
  content: string        // text content or base64 string
  mediaType?: string     // for images: 'image/png' | 'image/jpeg'
}

export interface ExportResult {
  url: string
  message: string
}

// Extends GeneratedArtifacts to carry TipTap HTML for export
export interface ArtifactsWithHtml extends GeneratedArtifacts {
  _editedHtml: {
    checklist?: string
    testCases?: string
    progressTracker?: string
    internal?: string
    carrierEmail?: string
  }
}
