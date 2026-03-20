'use client'

import { createContext, useContext, useState, ReactNode } from 'react'
import { ArtifactContextValue, CarrierFormData, GeneratedArtifacts } from '@/types'

const ArtifactContext = createContext<ArtifactContextValue | null>(null)

export function ArtifactProvider({ children }: { children: ReactNode }) {
  const [formData, setFormData] = useState<CarrierFormData | null>(null)
  const [artifacts, setArtifacts] = useState<GeneratedArtifacts | null>(null)

  return (
    <ArtifactContext.Provider
      value={{
        formData,
        artifacts,
        setFormData,
        setArtifacts,
        clearArtifacts: () => setArtifacts(null),
      }}
    >
      {children}
    </ArtifactContext.Provider>
  )
}

export function useArtifacts(): ArtifactContextValue {
  const ctx = useContext(ArtifactContext)
  if (!ctx) throw new Error('useArtifacts must be used inside ArtifactProvider')
  return ctx
}
