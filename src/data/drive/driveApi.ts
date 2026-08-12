const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3'

export interface DriveFile {
  id: string
  name: string
  mimeType: string
  size: string | undefined
  modifiedTime: string
}

export class DriveApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'DriveApiError'
    this.status = status
  }
}

const FOLDER_LINK_PATTERNS = [
  /\/folders\/([a-zA-Z0-9_-]+)/,
  /[?&]id=([a-zA-Z0-9_-]+)/,
]

export function parseDriveFolderId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed) && !trimmed.includes('/')) {
    return trimmed
  }

  for (const pattern of FOLDER_LINK_PATTERNS) {
    const match = trimmed.match(pattern)
    if (match) return match[1]
  }
  return null
}

const AUDIO_MIME_PREFIXES = ['audio/']

function isAudioFile(mimeType: string): boolean {
  return AUDIO_MIME_PREFIXES.some((prefix) => mimeType.startsWith(prefix))
}

async function driveFetch(url: string): Promise<Response> {
  let response: Response
  try {
    response = await fetch(url)
  } catch {
    throw new DriveApiError('Network request to Google Drive failed. Check your connection.', 0)
  }

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new DriveApiError(
        'Google Drive denied access. Make sure the folder is shared as "Anyone with the link" and the API key is valid.',
        response.status,
      )
    }
    if (response.status === 404) {
      throw new DriveApiError('Drive folder or file not found.', 404)
    }
    throw new DriveApiError(`Google Drive API error (${response.status}).`, response.status)
  }
  return response
}

export async function listAudioFilesInFolder(folderId: string, apiKey: string): Promise<DriveFile[]> {
  const files: DriveFile[] = []
  let pageToken: string | undefined

  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false`,
      fields: 'nextPageToken, files(id, name, mimeType, size, modifiedTime)',
      pageSize: '1000',
      key: apiKey,
    })
    if (pageToken) params.set('pageToken', pageToken)

    const response = await driveFetch(`${DRIVE_API_BASE}/files?${params.toString()}`)
    const data = (await response.json()) as { files: DriveFile[]; nextPageToken?: string }
    files.push(...data.files.filter((f) => isAudioFile(f.mimeType)))
    pageToken = data.nextPageToken
  } while (pageToken)

  return files
}

export function getDriveFileDownloadUrl(fileId: string, apiKey: string): string {
  const params = new URLSearchParams({ alt: 'media', key: apiKey })
  return `${DRIVE_API_BASE}/files/${fileId}?${params.toString()}`
}

export async function fetchDriveFileBlob(fileId: string, apiKey: string): Promise<Blob> {
  const response = await driveFetch(getDriveFileDownloadUrl(fileId, apiKey))
  return response.blob()
}
