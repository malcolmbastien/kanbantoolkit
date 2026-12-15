import { useEffect, useRef, useState } from 'react'
import { Paperclip, Trash2, Upload } from 'lucide-react'
import type { Attachment } from '@/domain/types'
import { ApiError } from '@/lib/api'
import {
  MAX_ATTACHMENT_BYTES,
  attachmentHref,
  attachmentProblem,
  attachmentsHosted,
  deleteAttachment,
  fetchAttachments,
  formatSize,
  uploadAttachment,
} from '@/lib/attachments'
import { cn } from '@/lib/utils'
import { Section } from '../ItemHierarchySections'

/**
 * A card's files: list, upload, delete. They are read from the server when the card opens and kept
 * here, not in the store. Without a server (the demo) or without a bucket (503) the section says
 * so in one line and asks for nothing more.
 */
export function Attachments({ itemId, canWrite }: { itemId: string; canWrite: boolean }) {
  const [files, setFiles] = useState<Attachment[]>([])
  const [loading, setLoading] = useState(true)
  // Set when the list could not be had; the sentence replaces the list and the upload control.
  const [unavailable, setUnavailable] = useState<string | undefined>(undefined)
  const [problem, setProblem] = useState<string | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let current = true
    setFiles([])
    setProblem(undefined)
    setUnavailable(undefined)
    if (!attachmentsHosted()) {
      setUnavailable('Files need a server; this workspace keeps its data in this browser.')
      setLoading(false)
      return
    }
    setLoading(true)
    fetchAttachments(itemId)
      .then((list) => current && setFiles(list))
      .catch((error: unknown) => {
        if (current) setUnavailable(attachmentProblem(error))
      })
      .finally(() => current && setLoading(false))
    return () => {
      current = false
    }
  }, [itemId])

  const upload = async (picked: File[]) => {
    if (!canWrite || busy || picked.length === 0) return
    setBusy(true)
    setProblem(undefined)
    const added: Attachment[] = []
    for (const [index, file] of picked.entries()) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setProblem(`${file.name} is over 25 MB and was not sent.`)
        continue
      }
      try {
        added.push(await uploadAttachment(itemId, file))
      } catch (error) {
        const rest = picked.length - index - 1
        const left = rest > 0 ? ` ${rest} more ${rest === 1 ? 'file was' : 'files were'} not sent.` : ''
        setProblem(`${file.name}: ${attachmentProblem(error)}${left}`)
        if (error instanceof ApiError && error.status === 503) setUnavailable(attachmentProblem(error))
        break
      }
    }
    setFiles((list) => [...list, ...added])
    setBusy(false)
  }

  const remove = async (file: Attachment) => {
    if (!window.confirm(`Delete ${file.fileName}?`)) return
    setProblem(undefined)
    try {
      await deleteAttachment(file.id)
      setFiles((list) => list.filter((entry) => entry.id !== file.id))
    } catch (error) {
      // A file that is already gone is what was asked for.
      if (error instanceof ApiError && error.status === 404) setFiles((list) => list.filter((entry) => entry.id !== file.id))
      else setProblem(attachmentProblem(error))
    }
  }

  return (
    <Section label="Files" count={files.length}>
      {unavailable ? (
        <p className="flex items-center gap-1.5 text-meta text-slate-500">
          <Paperclip size={12} className="shrink-0" /> {unavailable}
        </p>
      ) : (
        <>
          {loading && <p className="text-meta text-slate-500">Loading files…</p>}
          {!loading && files.length === 0 && <p className="text-meta text-slate-500">No files on this card.</p>}
          {files.length > 0 && (
            <ul className="space-y-0.5">
              {files.map((file) => (
                <li key={file.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-slate-50">
                  <Paperclip size={12} className="shrink-0 text-slate-400" />
                  <a
                    href={attachmentHref(file.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 flex-1 truncate text-body text-indigo-700 hover:underline"
                    title={file.fileName}
                  >
                    {file.fileName}
                  </a>
                  <span className="shrink-0 text-micro tabular-nums text-slate-500">{formatSize(file.size)}</span>
                  <span className="shrink-0 text-micro text-slate-500">{new Date(file.createdAt).toLocaleDateString()}</span>
                  {canWrite && (
                    <button
                      type="button"
                      onClick={() => void remove(file)}
                      title="Delete file"
                      aria-label={`Delete ${file.fileName}`}
                      className="shrink-0 rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {canWrite && (
            <div
              onDragOver={(e) => {
                if (!e.dataTransfer.types.includes('Files')) return
                e.preventDefault()
                setOver(true)
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                if (!e.dataTransfer.types.includes('Files')) return
                e.preventDefault()
                setOver(false)
                void upload(Array.from(e.dataTransfer.files))
              }}
              className={cn(
                'flex items-center gap-2 rounded-lg border border-dashed px-2 py-2 text-meta text-slate-500 transition',
                over ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300',
              )}
            >
              <input
                ref={input}
                type="file"
                multiple
                hidden
                onChange={(e) => {
                  void upload(Array.from(e.target.files ?? []))
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => input.current?.click()}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-solid-indigo-600 px-2.5 py-1.5 text-meta font-medium text-white transition hover:bg-solid-indigo-500 disabled:pointer-events-none disabled:opacity-40"
              >
                <Upload size={12} /> {busy ? 'Uploading…' : 'Upload'}
              </button>
              <span>or drop files here (up to 25 MB each)</span>
            </div>
          )}
        </>
      )}
      {problem && (
        <p role="alert" className="text-meta text-rose-700">
          {problem}
        </p>
      )}
    </Section>
  )
}
