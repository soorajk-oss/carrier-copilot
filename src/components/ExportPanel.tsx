// src/components/ExportPanel.tsx
'use client'

import { useState } from 'react'
import { ExportResult } from '@/types'

type ExportAction = 'jira-create' | 'jira-comment' | 'confluence-create' | 'confluence-update'

interface ExportState {
  status: 'idle' | 'loading' | 'success' | 'error'
  result?: ExportResult
  error?: string
}

interface Props {
  checklistHtml: string
  internalHtml: string
  allHtml: string
  carrierName: string
}

export function ExportPanel({ checklistHtml, internalHtml, allHtml, carrierName }: Props) {
  const [projectKey, setProjectKey] = useState('')
  const [workArea, setWorkArea] = useState('')
  const [teamName, setTeamName] = useState('')
  const [track, setTrack] = useState('')
  const [ticketId, setTicketId] = useState('')
  const [pageId, setPageId] = useState('')
  const [states, setStates] = useState<Record<ExportAction, ExportState>>({
    'jira-create': { status: 'idle' },
    'jira-comment': { status: 'idle' },
    'confluence-create': { status: 'idle' },
    'confluence-update': { status: 'idle' },
  })

  function setActionState(action: ExportAction, state: ExportState) {
    setStates(prev => ({ ...prev, [action]: state }))
  }

  async function exportTo(action: ExportAction) {
    setActionState(action, { status: 'loading' })

    let endpoint: string
    let body: Record<string, string>
    const pageTitle = `${carrierName} — Carrier Integration`

    if (action === 'jira-create') {
      endpoint = '/api/export/jira'
      body = { action: 'create', summary: pageTitle, checklistHtml, projectKey, workArea, teamName, track }
    } else if (action === 'jira-comment') {
      endpoint = '/api/export/jira'
      body = { action: 'comment', ticketId, internalHtml }
    } else if (action === 'confluence-create') {
      endpoint = '/api/export/confluence'
      body = { action: 'create', title: pageTitle, allHtml }
    } else {
      endpoint = '/api/export/confluence'
      body = { action: 'update', pageId, title: pageTitle, allHtml }
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()

      if (!res.ok) {
        setActionState(action, { status: 'error', error: data.error ?? 'Export failed' })
        return
      }

      setActionState(action, { status: 'success', result: data as ExportResult })
    } catch (err: unknown) {
      setActionState(action, { status: 'error', error: err instanceof Error ? err.message : String(err) })
    }
  }

  function ActionFeedback({ action }: { action: ExportAction }) {
    const state = states[action]
    if (state.status === 'loading') return <span className="text-sm text-gray-500">Exporting...</span>
    if (state.status === 'success') return (
      <a href={state.result!.url} target="_blank" rel="noreferrer"
        className="text-sm text-green-700 underline">
        ✓ {state.result!.message}
      </a>
    )
    if (state.status === 'error') return <span className="text-sm text-red-600">✗ {state.error}</span>
    return null
  }

  return (
    <div className="space-y-6">
      {/* Jira — Create Ticket */}
      <div className="border rounded-lg p-4 space-y-3">
        <h3 className="font-semibold text-gray-800">Create Jira Ticket</h3>
        <p className="text-sm text-gray-500">Creates a new ticket with the integration checklist as description.</p>
        <div className="grid grid-cols-2 gap-3">
          <input
            value={projectKey}
            onChange={e => setProjectKey(e.target.value.toUpperCase())}
            placeholder="Project key (e.g. DSCO)"
            className="border rounded px-3 py-1.5 text-sm text-gray-900"
          />
          <select value={workArea} onChange={e => setWorkArea(e.target.value)}
            className="border rounded px-3 py-1.5 text-sm text-gray-900">
            <option value="">Work area…</option>
            {['Domain - Shipflex','Domain - Network & Capacity Management','Domain - Misc','Platform BE','Platform FE','Platform DevOps','Platform Mobile','Platform Security','Test Suite','Platform Workflow'].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={teamName} onChange={e => setTeamName(e.target.value)}
            className="border rounded px-3 py-1.5 text-sm text-gray-900">
            <option value="">Team name…</option>
            {['Domain - Encore','Domain - SIQ','BE','FE','DevOps','SDET','Design','Data','Mobile (LOTR)','Algorithm'].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={track} onChange={e => setTrack(e.target.value)}
            className="border rounded px-3 py-1.5 text-sm text-gray-900">
            <option value="">Track…</option>
            {['FR/Client','Platform Roadmap'].map(v => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => exportTo('jira-create')}
            disabled={!projectKey.trim() || !workArea || !teamName || !track || states['jira-create'].status === 'loading'}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
          >
            Create Ticket
          </button>
          <ActionFeedback action="jira-create" />
        </div>
      </div>

      {/* Jira — Add Comment */}
      <div className="border rounded-lg p-4 space-y-3">
        <h3 className="font-semibold text-gray-800">Add Comment to Jira Ticket</h3>
        <p className="text-sm text-gray-500">Posts the internal summary as a comment.</p>
        <div className="flex items-center gap-3">
          <input
            value={ticketId}
            onChange={e => setTicketId(e.target.value)}
            placeholder="Ticket ID (e.g. CI-42)"
            className="border rounded px-3 py-1.5 text-sm w-40 text-gray-900"
          />
          <button
            onClick={() => exportTo('jira-comment')}
            disabled={!ticketId.trim() || states['jira-comment'].status === 'loading'}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
          >
            Add Comment
          </button>
          <ActionFeedback action="jira-comment" />
        </div>
      </div>

      {/* Confluence — Create Page */}
      <div className="border rounded-lg p-4 space-y-3">
        <h3 className="font-semibold text-gray-800">Create Confluence Page</h3>
        <p className="text-sm text-gray-500">Creates a new page in the configured space with all artifacts.</p>
        <div className="flex items-center gap-3">
          <button
            onClick={() => exportTo('confluence-create')}
            disabled={states['confluence-create'].status === 'loading'}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
          >
            Create Page
          </button>
          <ActionFeedback action="confluence-create" />
        </div>
      </div>

      {/* Confluence — Update Page */}
      <div className="border rounded-lg p-4 space-y-3">
        <h3 className="font-semibold text-gray-800">Update Confluence Page</h3>
        <p className="text-sm text-gray-500">Overwrites an existing page with all artifacts.</p>
        <div className="flex items-center gap-3">
          <input
            value={pageId}
            onChange={e => setPageId(e.target.value)}
            placeholder="Page ID (e.g. 12345678)"
            className="border rounded px-3 py-1.5 text-sm w-44 text-gray-900"
          />
          <button
            onClick={() => exportTo('confluence-update')}
            disabled={!pageId.trim() || states['confluence-update'].status === 'loading'}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
          >
            Update Page
          </button>
          <ActionFeedback action="confluence-update" />
        </div>
      </div>
    </div>
  )
}
