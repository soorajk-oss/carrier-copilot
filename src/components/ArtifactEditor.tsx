// src/components/ArtifactEditor.tsx
'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { Table } from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import { Markdown } from 'tiptap-markdown'
import { useEffect } from 'react'

interface Props {
  label: string
  markdown: string
  onChange: (html: string) => void
}

export function ArtifactEditor({ label, markdown, onChange }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: false }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Markdown,
    ],
    content: markdown,
    editorProps: {
      attributes: { class: 'prose max-w-none p-4 min-h-[200px] focus:outline-none' },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  // Update content when markdown prop changes (e.g. fresh generation)
  useEffect(() => {
    if (editor && markdown) {
      editor.commands.setContent(markdown)
    }
  }, [markdown]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-gray-700">{label}</h3>
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
