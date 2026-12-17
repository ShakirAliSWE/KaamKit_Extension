export interface JsonResult {
  ok: boolean
  text: string
  error?: string
}

export function formatJson(input: string, minify = false): JsonResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, text: input, error: 'Paste some JSON first.' }
  }

  try {
    const parsed: unknown = JSON.parse(trimmed)
    const text = minify
      ? JSON.stringify(parsed)
      : JSON.stringify(parsed, null, 2)
    return { ok: true, text }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON'
    return { ok: false, text: input, error: message }
  }
}

export function validateJson(input: string): JsonResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, text: input, error: 'Paste some JSON first.' }
  }
  try {
    JSON.parse(trimmed)
    return { ok: true, text: input }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON'
    return { ok: false, text: input, error: message }
  }
}
