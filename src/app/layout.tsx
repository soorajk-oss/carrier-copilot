import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { ArtifactProvider } from '@/context/ArtifactContext'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Carrier Integration Copilot',
  description: 'Generate carrier integration artifacts with Claude',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ArtifactProvider>
          <main className="min-h-screen bg-gray-50">{children}</main>
        </ArtifactProvider>
      </body>
    </html>
  )
}
