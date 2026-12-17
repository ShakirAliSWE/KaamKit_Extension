import type { BgRequest, BgResponse } from './types'

export async function sendMessage<T = unknown>(
  request: BgRequest,
): Promise<T> {
  const response = (await chrome.runtime.sendMessage(request)) as BgResponse
  if (!response?.ok) {
    throw new Error(response?.error ?? 'Unknown error')
  }
  return response.data as T
}

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text)
}

export async function copyDataUrl(dataUrl: string): Promise<void> {
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  await navigator.clipboard.write([
    new ClipboardItem({ [blob.type || 'image/png']: blob }),
  ])
}
