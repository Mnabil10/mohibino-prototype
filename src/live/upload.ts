import { ApiError, type Api } from './api'
import type { UploadSession } from './types'

export const ACCEPTED_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'] as const

export type UploadPhase = 'preparing' | 'uploading' | 'finishing' | 'done' | 'failed'
export interface UploadProgress {
  phase: UploadPhase
  partsDone: number
  partCount: number
}

/**
 * Same file -> same fingerprint, so starting again after a reload or a dropped connection
 * resumes the open upload on the server instead of starting over.
 */
export async function fileFingerprint(file: File): Promise<string> {
  const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer())
  const meta = new TextEncoder().encode(`${file.name}|${file.size}|${file.lastModified}|${file.type}|`)
  const all = new Uint8Array(meta.length + head.length)
  all.set(meta)
  all.set(head, meta.length)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', all))
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('')
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(t)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })

/** PUT one part straight to storage (an S3 presigned URL, or the dev storage). Retries network errors. */
async function putPart(url: string, body: Blob, signal: AbortSignal | undefined, fetchImpl: typeof fetch): Promise<'ok' | 'expired'> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetchImpl(url, { method: 'PUT', body, signal, headers: { 'content-type': 'application/octet-stream' }, credentials: 'omit' })
      if (res.ok) return 'ok'
      if (res.status === 403) return 'expired'
      if (res.status < 500 || attempt >= 3) throw new ApiError(res.status, 'part_failed', 'A part of the video could not be uploaded')
    } catch (error) {
      if ((error as Error).name === 'AbortError' || error instanceof ApiError || attempt >= 3) throw error
    }
    await sleep(1000 * 2 ** attempt, signal)
  }
}

/**
 * Uploads a file through the API's resumable upload contract:
 * start (or resume) -> ask the server which parts it already has -> PUT the missing parts ->
 * complete. The client never sends ETags: the server lists the parts from storage.
 */
export async function runUpload(opts: {
  api: Api
  file: File
  start: (fingerprint: string) => Promise<{ upload: UploadSession }>
  onProgress?: (p: UploadProgress) => void
  signal?: AbortSignal
  fetchImpl?: typeof fetch
}): Promise<{ assetId: string; uploadId: string }> {
  const { api, file, onProgress, signal } = opts
  const fetchImpl = opts.fetchImpl ?? ((...a: Parameters<typeof fetch>) => globalThis.fetch(...a))
  onProgress?.({ phase: 'preparing', partsDone: 0, partCount: 0 })
  const fingerprint = await fileFingerprint(file)
  const { upload } = await opts.start(fingerprint)
  const { uploadId, partSize, partCount } = upload

  const status = await api.uploadStatus(uploadId)
  const expectedSize = (n: number) => (n < partCount ? partSize : file.size - partSize * (partCount - 1))
  const have = new Set(status.completedParts.filter((p) => p.size === expectedSize(p.partNumber)).map((p) => p.partNumber))
  let missing = Array.from({ length: partCount }, (_, i) => i + 1).filter((n) => !have.has(n))
  onProgress?.({ phase: 'uploading', partsDone: partCount - missing.length, partCount })

  for (let round = 0; missing.length > 0 && round < 4; round++) {
    const failed: number[] = []
    for (let i = 0; i < missing.length; i += 10) {
      const batch = missing.slice(i, i + 10)
      const { parts } = await api.partUrls(uploadId, batch)
      for (const part of parts) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
        const n = part.partNumber
        const result = await putPart(part.url, file.slice((n - 1) * partSize, n * partSize), signal, fetchImpl)
        if (result === 'expired') failed.push(n)
        else {
          have.add(n)
          onProgress?.({ phase: 'uploading', partsDone: have.size, partCount })
        }
      }
    }
    missing = failed
  }
  if (missing.length) throw new ApiError(409, 'parts_missing', 'Some parts could not be uploaded. Try again.')

  onProgress?.({ phase: 'finishing', partsDone: partCount, partCount })
  for (let attempt = 0; ; attempt++) {
    try {
      const done = await api.completeUpload(uploadId)
      onProgress?.({ phase: 'done', partsDone: partCount, partCount })
      return { assetId: done.asset.id, uploadId }
    } catch (error) {
      // Another tab or a retried request is completing it: wait and ask again.
      if (error instanceof ApiError && error.code === 'upload_completing' && attempt < 10) {
        await sleep(1500, signal)
        continue
      }
      onProgress?.({ phase: 'failed', partsDone: have.size, partCount })
      throw error
    }
  }
}
